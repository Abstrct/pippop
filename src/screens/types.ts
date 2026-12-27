export interface Ctx {
  /** The room we just left in this tab. Absent on a direct visit. */
  from?: string;
  /** The part after the room ("#/mat/1-1000" → "1-1000"). */
  param?: string;
  go(path: string): void;
}

export interface Screen {
  el: HTMLElement;
  title?: string;
  leave(): void;
}
