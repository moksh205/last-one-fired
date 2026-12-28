// What the React screens show. The game writes here with setUi, and components read with useUi.
import { useSyncExternalStore } from 'react';

let state = {
  screen: 'menu', // menu, modes, shop, room, hud, ask, end, stop
  join: null, // the "Play with friends" box: { msg, wait, code } or null
  theme: '', wipe: 0, rewind: 0, // the world you are in (see theme.js), and two moments that play an effect
  relay: '', // on, off or bad: can friends join from another internet?
  view: { w: 0, h: 0, side: false, tall: false, short: false, tiny: false },
  save: null, // copy of the saved progress
  hud: { kind: 'brawl', left: 8, faces: [], weapon: 'Fists', ammo: 'no weapon', spec: '', primary: 'hit', stress: true, online: false },
  info: null, // numbers that change during a round: rank, timer, score, color call
  sheet: '', fps: 0, big: null, where: null, feed: [], tip: '',
  room: { role: '', code: '', list: [], you: 0, place: 'auto', kind: 'brawl', bots: true, busy: false },
  end: null, ask: null, board: null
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
