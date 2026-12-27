/* Loaded by scripts/player.mjs in its private build only. A full toy tray,
 * five in-flight timers and no credentials, workers or live services. */
import { AMBITS, AMBIT_FLAG, STRUCT_TYPES } from '../../src/data/catalogue';

const rejected = [];
function deny() {
  rejected.push('Unexpected write');
  throw new Error('Offline player test attempted a write');
}
const inert = () => () => {};
const immediate = fn => { fn(); return () => {}; };
const now = Math.floor(Date.now() / 1000);
export const live = { height:5001, start(){}, now:()=>now, onTx:inert, onBlock:inert };

const account = { index:0, playerId:'1-1', address:'fictional', label:'Bumble' };
export const wallet = {
  active:account, accounts:[account], state:'unlocked', unlocked:true, backedUp:true,
  byPlayer:id=>id===account.playerId ? account : undefined, playerIds:()=>[account.playerId],
  onChange:inert, onForget:inert, restore:async()=>{},
  createInstant:deny, forget:deny, revealPhrase:deny, unlock:deny, sign:deny,
};
export const txq = { onSettled:inert, onChange:immediate, jobs:[], active:[], enqueue:deny, retry:deny, cancel:deny };
export const enlisting = { running:false, current:null, onChange:inert };
export const resumeEnlist = () => {}, retryEnlist = deny, enlist = deny;
export const dataGuild = () => null, kidReady = async()=>{}, gget = deny, guildApiBase = deny;
export const guildsNow = () => [], guilds = async()=>[], onGuilds = inert, DEFAULT_GUILD = '0-1', FALLBACK_GRASS = '';
export const guildLabel = () => ({ name:'Duck', tag:'DU' }), safeUrl = () => '', fallbackMeta = guildLabel;

const home = { id:'2-1', owner:account.playerId, locationListStart:'' };
const fleet = { id:'3-1', owner:account.playerId, locationId:home.id, status:'home', locationType:'planet' };
for (const holder of [fleet, home]) for (const ambit of AMBITS) {
  holder[ambit] = [];
  holder[ambit+'Slots'] = '5';
}
const toys = new Map();
const builds = [2,8,19];
for (const type of STRUCT_TYPES) {
  const typeId = type.id, id = '5-'+typeId;
  const holder = type.category==='fleet' ? fleet : home;
  const ambit = typeId===1 ? 'land' : [15,19,21].includes(typeId) ? 'water'
    : AMBITS.find(area => type.possibleAmbit & AMBIT_FLAG[area]);
  const slot = holder[ambit].length;
  if (typeId===1) fleet.commandStruct = id;
  else holder[ambit].push(id);
  const built = !builds.includes(typeId), online = built && typeId!==17;
  toys.set(id,{
    id, typeId, type, locationId:holder.id, locationType:type.category, ambit, slot,
    built, online, status:online ? 7 : built ? 3 : 1, health:type.maxHealth, materialized:true,
    work:null, defenders:[], blockStartBuild:0, protectedStructIndex:0, ore:0,
  });
}
const player = {
  playerId:account.playerId, account:0, address:account.address, name:account.label, guildId:DEFAULT_GUILD,
  substationId:'6-1', planetId:home.id, fleetId:fleet.id, fleet, structs:toys, online:true, lastAction:4978,
  planet:{ Planet:home, gridAttributes:{ ore:'22' }, planetAttributes:{ planetaryShield:'67' } },
  alpha:3500000n, vault:'fictional-purse', retained:0n, ore:11, load:10000n,
  structsLoad:820000n, capacity:1850000n, connectionCapacity:56000n,
  production:{ window:{ deadline:now+28342 }, mine:{ required:3, progress:2 }, refine:{ required:6, progress:2 } },
};
const players = new Set();
export const empire = {
  commander:player, players:new Map([[player.playerId,player]]), commands:id=>id===player.playerId,
  charge:p=>live.height-p.lastAction, refresh:async()=>{},
  onChange(fn) { players.add(fn); fn(); return () => players.delete(fn); },
};
export const isDigger = t => !!t && t.planetaryMining!=='noPlanetaryMining';
export const isPopper = t => !!t && t.planetaryRefinery!=='noPlanetaryRefinery';
export const isRig = t => isDigger(t) || isPopper(t);

const listeners = new Set();
const tasks = [14,15,...builds].map((n,i)=>({
  id:'timer-'+n, account:0, playerId:player.playerId, objectId:'5-'+n, status:'running',
  kind:n===14 ? 'mine' : n===15 ? 'refine' : 'build', frac:.12+i*.16, secs:86+9*i,
}));
export const pow = {
  active:tasks, boost(){}, boosting:false, eta:t=>({ frac:t.frac, secs:t.secs }), say:t=>t.secs+'s',
  onChange(fn) { listeners.add(fn); fn(); return () => listeners.delete(fn); },
};
window.fixture = {
  rejected,
  away(value) {
    fleet.status=value?'away':'home';
    for (const fn of players) fn();
  },
  remove(id) {
    toys.get(id).destroyed = true;
    for (const fn of players) fn();
  },
  timers(n) {
    pow.active = tasks.slice(0,n);
    for (const fn of listeners) fn();
  },
};
