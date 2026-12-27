/** Fit a room between the real controls. In a short window the six
 * pictures sit on the right and their bottom inset clears the home bar.
 * Reading the tray keeps CSS and raycasting in sync after a rotation. */
export function roomSpace(el: HTMLElement, gap = 12) {
  const top = document.querySelector('.top')!;
  const dock = document.querySelector('.dock')!;
  const r = dock.getBoundingClientRect();
  const side = r.left > innerWidth / 2;
  const above = Math.ceil(top.getBoundingClientRect().bottom + 10);
  const below = side ? Math.ceil(parseFloat(getComputedStyle(dock).bottom)) : Math.ceil(innerHeight - r.top + gap);
  const right = side ? Math.ceil(innerWidth - r.left + 12) : 0;
  el.style.setProperty('--above', above+'px');
  el.style.setProperty('--below', below+'px');
  el.style.setProperty('--tray', right+'px');
  return {above, below, right};
}

/** Include the header padding in the measured size. The cutout can
 * change it a frame after the viewport rotates. */
export function observeRoom(frame: () => void, ...parts: Element[]) {
  const observer = new ResizeObserver(frame);
  for (const node of [document.querySelector('.top')!, document.querySelector('.dock')!, ...parts])
    observer.observe(node, {box:'border-box'});
  return observer;
}
