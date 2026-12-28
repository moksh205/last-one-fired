// The things every part of the game shares.
import { save } from './save.js';

// The round.
export const G = {
  state: 'menu', // menu, shop, count, play, over, board, done
  kind: 'brawl', seed: 1, t: 0, ct: 0, clock: 0, wait: 0, won: false, total: 8, cup: null,
  paused: false, frozen: false, hold: 0, begged: false, settled: false, stop: 0, shake: 0, auto: false,
  gust: 0, wind: [0, 0], lane: null, laneT: 0, dir: 1, ring: 0, stat: {}
};
// People and things on the floor. all[0] is you, except in a friend's room, where the host picks your seat.
// seen: who you watch once you are out, wide: watching everybody at once.
export const S = { all: [], me: null, seen: null, wide: false, cut: false, time: 0, items: [], shots: [], stinks: [] };
// The room.
export const NET = { role: '', live: false, host: null, guest: null, self: null, code: '', round: 0, ev: [], list: [], note: null, place: 'auto', kind: 'brawl', bots: true, split: false, id: 1, you: 0 };

export const human = f => !!f?.human;
export const seat = f => S.all.indexOf(f);
export const living = () => S.all.filter(f => f.alive);
export const here = () => S.all.filter(f => !f.empty);
// How good the bots are: it follows how you do alone, and stays fixed in a room.
export const tough = () => (NET.role ? .85 : save.skill);
