// One reversible sheet in this tab. The easel holds it while it's open.
// A washed painting belongs to Duck alone until the child brings it back.
interface Page { sheet: HTMLCanvasElement; washed: boolean }
let page: Page | undefined;

export function putAway(drawing: Page) {
  page = drawing;
}

export function unroll() {
  const drawing = page;
  page = undefined;
  return drawing;
}

export function scenery() {
  return page?.washed ? undefined : page?.sheet;
}
