// Is there a newer game online than the one this page is playing? A phone can keep an old page open
// for days, so the menu asks now and then and shows a button.
const FILE = /assets\/index-[\w-]+\.js/;
let last = -Infinity, found = false;
export async function newer() {
  if (found || performance.now() - last < 20000) return found; last = performance.now();
  try {
    const mine = [...document.scripts].map(s => s.src.match(FILE)?.[0]).find(Boolean); if (!mine) return false; // not on your own computer while you build it
    const r = await fetch(location.pathname + '?now=' + Date.now(), { cache: 'no-store' }), theirs = r.ok && (await r.text()).match(FILE)?.[0];
    found = !!theirs && theirs !== mine;
  } catch { /* no internet: play on */ }
  return found;
}
