// WebKit can keep a failed module preload even across a page reload.
// Remember only the site's own missing scripts, never every asset.
export const missed = new Set<string>();
window.addEventListener('error', e => {
  const link = e.target;
  if (link instanceof HTMLLinkElement && link.rel === 'modulepreload' &&
      link.href.startsWith(location.origin + import.meta.env.BASE_URL + 'assets/')) missed.add(link.href);
}, true);
