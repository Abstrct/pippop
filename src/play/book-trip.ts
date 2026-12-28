// Only the drawer can create this invitation. Preserve the exact room link
// (including a visiting actor) and the page the child was browsing.
interface Trip { link:string; num:number; shelf:number; origin?:string; visit?:number }
let trip:Trip|undefined;

export function visitBook(source:Trip) { trip=source; }

export function fromDrawer(from?:string) {
  // The global Play button and this card's curtain can both point to
  // the same toy. Only the drawer button requests a restored page.
  if (trip && (from===trip.link || from?.startsWith('#/play/show-')))
    return {num:trip.num,link:trip.link+'/drawer'};
  trip=undefined;
}

export function backFromBook(from?:string) {
  if (from==='#/book' && trip && location.hash===trip.link+'/drawer') {
    const back=trip;
    trip=undefined;
    return back;
  }
  if (from!=='#/book' || !location.hash.startsWith('#/play/show-')) trip=undefined;
}
