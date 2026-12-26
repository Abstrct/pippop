// A minimal Guild API for the devnet guild — just the routes the client uses to bring players in
// and sign them in — plus the guild.json the guild directory reads. No dependencies.
//
//   STRUCTSD=… DEVNET_HOME=… node scripts/devnet/mock-guild.mjs [port=31318]
//
//   GET  /guild.json                                   the devnet guild's self-description
//   GET  /api/timestamp                                {unix_timestamp}
//   GET  /api/guild/this                               the guild row (from the LCD)
//   POST /api/auth/signup                              202, then the guild's job: the owner key broadcasts
//                                                      MsgGuildMembershipJoinProxy (structsd CLI, v0.22+ args:
//                                                      [address] [proof pubkey] [proof signature] --player-name)
//   POST /api/auth/login                               checks the address is this guild's player; sets a session cookie
//   POST /api/auth/logout                              (POST only, like the Guild API since webapp 0.22)
//   GET  /api/auth/player-address/<addr>/guild/<g>/player-id
//   anything else                                      404 in the API's envelope
//
// Signatures are not checked here: the chain checks the signup proof, and a mock session gates nothing.
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] || process.env.MOCK_GUILD_PORT || 41318);
const STRUCTSD = process.env.STRUCTSD || 'structsd';
const HOME = process.env.DEVNET_HOME || join(here, '.home');
const CHAIN_ID = process.env.CHAIN_ID || 'pippop-devnet-1';
const NODE = process.env.NODE_RPC || 'tcp://127.0.0.1:46657';
const LCD = process.env.LCD || 'http://127.0.0.1:41317';
const GUILD_ID = process.env.GUILD_ID || '0-1';
const SIGNER = process.env.GUILD_SIGNER || 'alice';     // the guild owner's key in the devnet keyring
const BASE = `http://127.0.0.1:${PORT}`;

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const lcd = async (p) => { const r = await fetch(LCD + p); if (!r.ok) throw new Error(`LCD ${r.status} ${p}`); return r.json(); };
const sessions = new Map();     // cookie → { playerId, address }

/* The guild's transaction agent: one broadcast at a time, followed into a block. */
let chain = Promise.resolve();
function agent(args) {
  const run = () => new Promise((resolve) => {
    execFile(STRUCTSD, ['tx', ...args, '--from', SIGNER, '--home', HOME, '--keyring-backend', 'test', '--chain-id', CHAIN_ID, '--node', NODE,
      '--gas', 'auto', '--gas-adjustment', '1.5', '--output', 'json', '--yes'], { timeout: 60_000 }, async (err, stdout, stderr) => {
      const line = String(stdout).split('\n').filter((l) => l.startsWith('{')).pop();
      let res = null; try { res = JSON.parse(line); } catch { /* none */ }
      if (!res?.txhash) { log('agent: refused before broadcast:', (stderr || String(err || stdout)).trim().split('\n').pop()); return resolve(null); }
      if (res.code) { log('agent: CheckTx refused', res.code, res.raw_log); return resolve(null); }
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 500));
        const t = await fetch(`${LCD}/cosmos/tx/v1beta1/txs/${res.txhash}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        if (t?.tx_response) { log(`agent: ${args[1]} ${args[2]} ${t.tx_response.code ? 'FAILED ' + t.tx_response.raw_log : 'ok'} h=${t.tx_response.height} ${res.txhash}`); return resolve(t.tx_response); }
      }
      log('agent: never landed', res.txhash); resolve(null);
    });
  });
  chain = chain.then(run, run);
  return chain;
}

function send(res, status, data, errors = [], extra = {}) {
  res.writeHead(status, { 'content-type': 'application/json', ...extra });
  res.end(JSON.stringify({ success: status < 400, errors, data }));
}
const body = (req) => new Promise((r) => { let s = ''; req.on('data', (c) => (s += c)); req.on('end', () => { try { r(JSON.parse(s || '{}')); } catch { r(null); } }); });
const cookie = (req) => /(?:^|;\s*)PHPSESSID=([^;]+)/.exec(req.headers.cookie || '')?.[1];

async function guildRow() {
  const g = (await lcd(`/structs/guild/${GUILD_ID}`)).Guild;
  return { id: g.id, endpoint: g.endpoint, join_infusion_minimum: g.joinInfusionMinimum, join_infusion_minimum_bypass_by_request: g.joinInfusionMinimumBypassByRequest, join_infusion_minimum_bypass_by_invite: g.joinInfusionMinimumBypassByInvite,
    primary_reactor_id: g.primaryReactorId, entry_substation_id: g.entrySubstationId, creator: g.creator, owner: g.owner, name: 'The Hollow Court', description: 'A coven of the lower clouds.', tag: 'HOLLOW', logo: '',
    socials: '{}', website: '', this_infrastructure: true, status: 'online', default_commission: '0', validator: '', reactor_ratio: '1000' };
}

createServer(async (req, res) => {
  const url = new URL(req.url, BASE);
  const p = url.pathname;
  log(req.method, p);
  try {
    if (p === '/guild.json') {
      return res.writeHead(200, { 'content-type': 'application/json' }), res.end(JSON.stringify({ guild: { id: GUILD_ID, name: 'The Hollow Court', tag: 'HOLLOW', description: 'A coven of the lower clouds.',
        services: { guild_api: `${BASE}/api`, grass_nats_websocket: null, matrix: null } } }));
    }
    if (p === '/api/timestamp') return send(res, 200, { unix_timestamp: Math.floor(Date.now() / 1000) });
    if (p === '/api/guild/this') return send(res, 200, await guildRow());
    if (p === '/api/auth/signup' && req.method === 'POST') {
      const b = await body(req);
      for (const k of ['primary_address', 'signature', 'pubkey', 'guild_id']) if (!b?.[k]) return send(res, 400, null, { [k]: `${k} is required` });
      if (b.guild_id !== GUILD_ID) return send(res, 400, null, { guild_id: 'not this guild' });
      const known = await lcd(`/structs/address/${b.primary_address}`).catch(() => null);
      if (known?.playerId && known.playerId !== '1-0') return send(res, 409, null, { resource_already_exists: 'player exists' });
      const args = ['structs', 'guild-membership-join-proxy', b.primary_address, b.pubkey, b.signature];
      if (b.username) args.push('--player-name', String(b.username));
      if (b.pfp_client_render_attributes) args.push('--player-pfp-client-render-attributes', String(b.pfp_client_render_attributes));
      void agent(args);
      return send(res, 202, null);
    }
    if (p === '/api/auth/login' && req.method === 'POST') {
      const b = await body(req);
      if (!b?.address || !b.signature || !b.pubkey || b.guild_id !== GUILD_ID) return send(res, 401, null, { signature_validation_failed: 'bad request' });
      if (Math.abs(Date.now() / 1000 - Number(b.unix_timestamp)) > 600) return send(res, 401, null, { signature_validation_failed: 'stale timestamp' });
      const a = await lcd(`/structs/address/${b.address}`).catch(() => null);
      if (!a?.playerId || a.playerId === '1-0') return send(res, 401, null, { player_address_does_not_exists: 'unknown address' });
      const pl = (await lcd(`/structs/player/${a.playerId}`)).Player;
      if (pl.guildId !== GUILD_ID) return send(res, 401, null, { player_does_not_exists: 'not in this guild' });
      const sid = randomBytes(16).toString('hex');
      sessions.set(sid, { playerId: a.playerId, address: b.address });
      return send(res, 200, null, [], { 'set-cookie': `PHPSESSID=${sid}; Path=/; HttpOnly; SameSite=Lax` });
    }
    if (p === '/api/auth/logout' && req.method === 'POST') { sessions.delete(cookie(req)); return send(res, 200, null, [], { 'set-cookie': 'PHPSESSID=deleted; Path=/; Max-Age=0' }); }
    const m = /^\/api\/auth\/player-address\/([a-z0-9]+)\/guild\/([0-9-]+)\/player-id$/.exec(p);
    if (m) {
      const a = await lcd(`/structs/address/${m[1]}`).catch(() => null);
      const pl = a?.playerId && a.playerId !== '1-0' ? (await lcd(`/structs/player/${a.playerId}`)).Player : null;
      return send(res, 200, pl && pl.guildId === m[2] ? { player_id: pl.id } : null);
    }
    if (p.startsWith('/api/') && !sessions.has(cookie(req))) return send(res, 401, null, { authentication_error: 'Login required' });
    // The data routes Pip Pop's Sky reads, in the real Guild API's row shapes (structs-webapp
    // TableReadManager / PlayerManager / GuildManager / StructManager), built from the devnet ledger.
    const players = async () => (await lcd('/structs/player?pagination.limit=10000')).Player || [];
    const gridOf = async (attr) => {
      const out = [];
      for (const pl of await players()) {
        const g = (await lcd(`/structs/player/${pl.id}`)).gridAttributes || {};
        if (g[attr] != null && g[attr] !== '0') out.push({ id: `${attr}-${pl.id}`, attribute_type: attr, object_type: 'player', object_index: Number(pl.index), object_id: pl.id, val: String(g[attr]), updated_at: new Date().toISOString() });
      }
      return out;
    };
    if (p === '/api/player/list/all/page/0') return send(res, 200, (await players()).map((pl) => ({ id: pl.id, index: Number(pl.index), creator: pl.creator, primary_address: pl.primaryAddress, guild_id: pl.guildId, guild_rank: 0, substation_id: pl.substationId, planet_id: pl.planetId, fleet_id: pl.fleetId })));
    let g;
    if ((g = /^\/api\/grid\/attribute-type\/(ore|lastAction)\/object-type\/player\/page\/0$/.exec(p))) return send(res, 200, await gridOf(g[1]));
    if ((g = /^\/api\/guild\/([0-9-]+)\/roster$/.exec(p))) return send(res, 200, (await players()).filter((pl) => pl.guildId === g[1]).map((pl) => ({ id: pl.id, guild_id: pl.guildId, username: pl.name || '', pfp: '', pfp_client_render_attributes: '', guild_name: 'The Hollow Court', tag: 'HOLLOW', alpha: 0 })));
    if ((g = /^\/api\/player\/(1-\d+)$/.exec(p))) {
      const pf = await lcd(`/structs/player/${g[1]}`);
      const pl = pf.Player;
      const f = pl.fleetId ? await lcd(`/structs/fleet/${pl.fleetId}`).catch(() => null) : null;
      const fl = f?.Fleet;
      return send(res, 200, { id: pl.id, primary_address: pl.primaryAddress, guild_id: pl.guildId, substation_id: pl.substationId, planet_id: pl.planetId, fleet_id: pl.fleetId, username: pl.name || '',
        fleet: fl ? JSON.stringify({ id: fl.id, owner: fl.owner, status: fl.status, location_type: fl.locationType, location_id: fl.locationId, command_struct: fl.commandStruct }) : null,
        ore: Number(pf.gridAttributes?.ore || 0) });
    }
    if ((g = /^\/api\/struct\/player\/(1-\d+)$/.exec(p))) {
      const pl = (await lcd(`/structs/player/${g[1]}`)).Player;
      const ids = new Set();
      if (pl.planetId) { const pn = (await lcd(`/structs/planet/${pl.planetId}`)).Planet; for (const a of ['space', 'air', 'land', 'water']) for (const id of pn[a] || []) if (id) ids.add(id); }
      if (pl.fleetId) { const fl = (await lcd(`/structs/fleet/${pl.fleetId}`)).Fleet; for (const a of ['space', 'air', 'land', 'water']) for (const id of fl[a] || []) if (id) ids.add(id); if (fl.commandStruct) ids.add(fl.commandStruct); }
      const rows = [];
      for (const id of ids) {
        const s = await lcd(`/structs/struct/${id}`).catch(() => null); if (!s) continue;
        const st = Number(s.structAttributes?.status || 0);
        rows.push({ id: s.Struct.id, index: Number(s.Struct.index), type: Number(s.Struct.type), creator: s.Struct.creator, owner: s.Struct.owner, location_type: s.Struct.locationType, location_id: s.Struct.locationId, operating_ambit: s.Struct.operatingAmbit, slot: Number(s.Struct.slot),
          is_destroyed: !!(st & 32), health: Number(s.structAttributes?.health || 0), status: st, protected_struct_id: null, defending_struct_ids: '[]', fuel: 0 });
      }
      return send(res, 200, rows);
    }
    return send(res, 404, null, { not_found: `the mock guild API does not implement ${p}` });
  } catch (e) {
    return send(res, 500, null, { mock: String(e.message || e) });
  }
}).listen(PORT, '127.0.0.1', () => log(`mock guild API for ${GUILD_ID} on ${BASE} (signer ${SIGNER}, home ${HOME})`));
