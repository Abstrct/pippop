/* Only observers. These toys can see the same public ticks and moves as the rooms,
 * and have no access to the action queue. A quiet tick can still wind a spring. */
import { live, type LiveTx } from '../chain/live';
import { kids, type Kid } from '../realm';

export type Pulse = 'dig' | 'build' | 'move' | 'battle' | 'tick';
export function movement(tx: LiveTx): Pulse {
  const has = (re: RegExp) => re.test(tx.action || '') || tx.events.some(e => re.test(e.type));
  if (has(/Attack|Raid|Theft|Destroyed/)) return 'battle';
  if (has(/OreMine|AlphaRefine|Production|OreRefinery/)) return 'dig';
  if (has(/FleetMove|Explore|StructMove/)) return 'move';
  if (has(/Build|EventStruct$/)) return 'build';
  if (has(/Fleet|Planet/)) return 'move';
  return 'tick';
}

export function listen(react: (kind: Pulse, height: number, owner?: string) => void) {
  const offTx = live.onTx(tx => {
    if (document.hidden) return;
    let owner: string | undefined;
    for (const { data } of tx.events) {
      const d = data?.eventAttackDetail ?? data?.structure ?? data?.fleet ?? data?.production ?? data?.player ?? data;
      const id = d?.attackerPlayerId ?? d?.playerId ?? d?.owner ?? d?.id;
      if (typeof id === 'string' && /^1-\d+$/.test(id)) { owner = id; break; }
    }
    react(movement(tx), tx.height, owner);
  });
  const offBlock = live.onBlock(b => {
    if (!document.hidden && !b.txCount && !(b.height % 8)) react('tick', b.height);
  });
  return () => { offTx(); offBlock(); };
}

// Sort by the public pet number, independent of local filters, club or who is looking.
// One landing per eight ticks. Reopening the room mid-flight finds the same visitor.
export function duckTrip(land: (pet: Kid, before: Kid, after: Kid) => void) {
  let roster: Kid[] = [], stopped = false, stop = -1;
  // Match the 400-player window read by kids(). A new arrival swaps just
  // their own seat. It doesn't offset the entire route for cached readers.
  const seats = new Map<number, Kid>();
  function visit() {
    if (stopped || !roster.length || !live.height) return;
    const step = Math.floor(live.height / 8);
    if (stop === step) return;
    stop = step;
    const at = (i: number) => seats.get(i % 400) ?? roster[(i + roster.length) % roster.length];
    land(at(step), at(step - 1), at(step + 1));
  }
  function read() {
    void kids().then(list => {
      if (stopped) return;
      roster = [...list].sort((a, b) => Number(a.id.slice(2)) - Number(b.id.slice(2)));
      seats.clear();
      for (const pet of roster) seats.set(Number(pet.id.slice(2)) % 400, pet);
      visit();
    }).catch(() => {}); // local bath toys still work offline
  }
  read();
  const off = live.onBlock(b => {
    visit();
    if (b.height % (roster.length ? 256 : 32) === 0) read();
  });
  return () => { stopped = true; off(); };
}
