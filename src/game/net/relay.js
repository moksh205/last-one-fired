// Finds the way between two browsers. STUN tells a browser its own address, which is enough on some
// networks. The relay (TURN) carries the game when the two networks do not let each other in.
import { RELAY_APP, RELAY_KEY } from '../../relay.js';

const STUN = { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] };
const app = RELAY_APP.trim().replace(/^https?:\/\//, '').replace(/[./].*$/, ''), key = RELAY_KEY.trim(), KEEP = 600000;
let asked = null, at = 0;

async function ask() {
  if (!app || !key) return { state: 'off', list: [STUN] };
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 6000);
  try {
    const r = await fetch(`https://${app}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(key)}`, { signal: stop.signal });
    const all = r.ok ? await r.json() : [], list = (Array.isArray(all) ? all : []).filter(s => /^turns?:/.test(s?.urls) && s.username && s.credential).map(s => ({ urls: s.urls, username: s.username, credential: s.credential }));
    return list.length ? { state: 'on', list: [STUN, ...list] } : { state: 'bad', list: [STUN] };
  } catch { return { state: 'bad', list: [STUN] }; } finally { clearTimeout(t); }
}
// state: on (friends can be anywhere), off (no key yet), bad (the key or the service did not work).
export function findRelay() {
  if (!asked || performance.now() - at > KEEP) { at = performance.now(); const now = (asked = ask()); now.then(r => { if (r.state === 'bad' && asked === now) asked = null; }); }
  return asked;
}
