import { confirmBox } from './dom';
import { audio } from './audio';
import { missed } from './missed';

// A toy that's still playable always gets a way to stay where it is.
export async function retryPage(hash: string, current: () => boolean, ask = true) {
  const here = location.href;
  const stillHere = () => current() && here === location.href && !document.hidden;
  if (!navigator.onLine || ask && !await confirmBox('Again?', '', 'Yes', 'player', { icon: 'gift' })) return;
  try {
    const signal = AbortSignal.timeout(4500);
    if (!ask || (await fetch(here, { method: 'HEAD', mode: 'same-origin', cache: 'no-store', signal })).ok) {
      if (!stillHere()) return;
      await Promise.all([...missed].map(async url => {
        const script = await fetch(url, { cache: 'reload', mode: 'same-origin', signal });
        await script.arrayBuffer();
      }));
      if (!stillHere()) return;
      history.replaceState(null, '', hash);
      location.reload();
      return;
    }
  } catch { /* Stay with the working toy if the site is still unavailable. */ }
  if (stillHere()) audio.chime('uh');
}
