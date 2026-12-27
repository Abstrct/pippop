/** Recognise a few broad back-and-forth strokes. Count turns, never
 * pointer events, so a 30 Hz screen and a stylus get the same toy. */
export function rocking(distance: number, shake: () => void) {
  let travel = 0, last = -Infinity, blocked = 0, turns = 0, side = 0;
  function reset() { travel = turns = side = 0; }
  function push(dx: number) {
    const now = performance.now();
    if (!dx || now < blocked) return;
    if (now - last > 350) reset();
    last = now;
    if (side && Math.sign(dx) === side) {
      travel = -side * Math.max(0,Math.abs(travel) - Math.abs(dx));
      return;
    }
    travel += dx;
    if (Math.abs(travel) < distance) return;
    side = Math.sign(travel);
    travel = 0;
    if (++turns < 3) return;
    blocked = now + 1450;
    reset();
    shake();
  }
  return { push, reset };
}
