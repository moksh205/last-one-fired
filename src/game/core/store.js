// What the React screens show. The game writes here with setUi, and components read with useUi.
import { useSyncExternalStore } from 'react';

let state = {
  screen: 'menu', // menu, modes, shop, room, hud, ask, end, stop
  join: null, // the "Play with friends" box: { msg, wait, code } or null
  theme: '', wipe: 0, rewind: 0, // the world you are in (see theme.js), and two moments that play an effect
  relay: '', // on, off or bad: can friends join from another internet?
  online: true, offlineStatus: 'unavailable', installed: false, installPrompt: false, updateReady: false,
  view: { w: 0, h: 0, side: false, tall: false, short: false, tiny: false },
  save: null, // copy of the saved progress
  hud: { kind: 'brawl', left: 8, faces: [], weapon: 'Fists', ammo: 'no weapon', spec: '', primary: 'hit', stress: true, online: false },
  info: null, // numbers that change during a round: rank, timer, score, color call
  sheet: '', fps: 0, big: null, where: null, feed: [], tip: '',
  room: { role: '', code: '', list: [], you: 0, place: 'auto', kind: 'brawl', bots: true, split: false, busy: false },
  end: null, board: null,
  map: false, talk: null, won: null, // open cities: the big map, somebody who talks to you, a mission you finished
  shop: false, kill: null, from: null, board2: false, // Shift Wars: the shop, who you beat, where a shot came from, the score list
  turned: false, // the camera looks another way than usual
  watch: null, // who you watch after you are out: { name, color, pal, line, more }
  news: null // a card about the room, like "Moksh left": { text, busy }
};
const listeners = new Set();

export const getUi = () => state;
export function setUi(patch) {
  state = { ...state, ...patch };
  listeners.forEach(fn => fn());
}
const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const useUi = select => useSyncExternalStore(subscribe, () => select(state));

// Bars that move every frame skip React: components hand over the element, the game sets its style.
export const dom = {};
export const bind = name => el => { dom[name] = el; };
