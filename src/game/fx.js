// Everything you see and hear that is not a person: sounds, sparks, words, news.
// In a room, the host's browser also puts each effect in a list for the friends.
import * as THREE from 'three';
import { audio, sfx } from './core/audio.js';
import { G, S, NET, seat, human, here } from './core/state.js';
import { bits, touch } from './core/stage3d.js';
import { setUi, getUi, dom } from './core/store.js';
import { save } from './core/save.js';
import { clamp, pick, ord } from './core/util.js';
import { bubble, stampAt } from './labels.js';
import { colorOf } from './people/looks.js';

export const emit = (...e) => { if (NET.live && NET.role === 'host' && NET.ev.length < 150) NET.ev.push(e); };
export const buzz = ms => { if (touch && save.sound) try { navigator.vibrate?.(ms); } catch { /* no motor */ } };

// who: the people involved hear it loud, everyone else quiet. null: everyone loud.
export function snd(name, who = null, loud = 1, quiet = .35) {
  const v = !who || who.includes(S.me) || (S.seen && who.includes(S.seen)) ? loud : quiet; // the person you watch sounds close too
  if (v) sfx[name](v);
  emit('s', name, who && who.map(seat), loud, quiet);
}
export const BOOM = {
  hit: [6, ['#fff', '#ffe27a'], { speed: 5, up: 4, size: .15, life: .5 }],
  paper: [26, ['#ffffff', '#ffd6de', '#fff3c4'], { speed: 6, up: 11, size: .4, flat: true, life: 2.6, drag: 1.4, grav: 9 }],
  duck: [9, ['#ffd21f', '#fff3b0'], { speed: 6, up: 6, size: .15 }],
  keys: [9, ['#59667a', '#e9ecef', '#e5383b'], { speed: 6, up: 6, size: .15 }],
  coffee: [8, ['#b9784a', '#fff'], { speed: 3, up: 5, size: .14 }],
  water: [22, ['#8ad8ff', '#c9f0ff'], { speed: 6, up: 8, size: .2, life: 1.2 }],
  spikes: [14, ['#3f9b4b', '#d9683c', '#f4f8e8'], { speed: 7, up: 6, size: .18 }],
  splat: [16, ['#8bbf2f', '#f59f66', '#8fd3ff'], { speed: 6, up: 6, size: .22 }],
  glass: [24, ['#d8f5ff', '#ffffff', '#a8e2f7'], { speed: 6, up: 5, size: .26, flat: true, life: 1.3 }],
  party: [46, ['#ff4f9a', '#ffc61a', '#2ed16b', '#2f8bff', '#8a4dff', '#ffffff'], { speed: 9, up: 13, size: .3, flat: true, life: 2.6, drag: 1, grav: 11 }],
  hay: [30, ['#ffe08a', '#d9a93f', '#fff3c4'], { speed: 7, up: 8, size: .26, flat: true, life: 1.4, drag: 1.2, grav: 11 }],
  smoke: [34, ['#cfd6f5', '#8f9ad6', '#ffffff'], { speed: 3.4, up: 2.6, size: .75, life: 2.1, grav: -.8, drag: 2.2 }],
  dust: [7, ['#ffffff', '#eaf1ff'], { speed: 3, up: 2, size: .2, life: .45, grav: 4 }]
};
export function boom(key, x, y, z) { bits.burst(x, y, z, ...BOOM[key]); emit('b', key, +x.toFixed(2), +y.toFixed(2), +z.toFixed(2)); }
export function shake(n, who = null) {
  if (!who || who.includes(S.me) || (S.seen && who.includes(S.seen))) G.shake = Math.min(1, Math.max(G.shake, n));
  if (who?.includes(S.me)) buzz(28);
  emit('h', +n.toFixed(2), who && who.map(seat));
}
export const beat = n => { audio.tempo(n); emit('m', n); };

// The crosshair jumps when your staple lands.
export const hitMark = () => dom.cross?.animate?.([{ scale: 1.9, color: '#ff3d5a' }, { scale: 1, color: '#fff' }], { duration: 180 });

/* ---------- Words ---------- */
export const LINES = {
  hit: ['Ow!', 'My back!', 'Per my last email!', 'Not the face!', 'I have a mortgage!', 'HR!', 'Rude!', 'I just sat down!'],
  got: ['Circle back to THAT!', 'Synergy!', 'Meeting adjourned!', 'Noted!', 'Any questions?', 'Cc that!'],
  fired: ['Worth it!', 'I quit anyway!', 'My plant!', 'Tell my inbox I love it!', 'Weekend!', 'I left soup in the fridge!'],
  car: ['Is that MY car?!', 'I use the bus!', 'Slow down!'],
  smell: ['Who microwaved FISH?!', 'My eyes!', 'That is NOT lunch!', 'Open a window!'],
  edge: ['Not again!', 'Budget cuts!', 'Whoa!'],
  goal: ['GOOOAL!', 'Put it on my résumé!', 'Teamwork!', 'Employee of the month!']
};
export function say(f, text) { if (G.state === 'count') return; emit('y', seat(f), text); bubble(f, text); }
export function stamp(f, text, cls, at) { const c = at || f.centre; emit('t', text, cls, +c.x.toFixed(1), +c.y.toFixed(1), +c.z.toFixed(1)); stampAt(text, cls, c); }
let words = 0;
export function big(text, cls = '') { emit('g', text, cls); setUi({ big: { text, cls, id: ++words } }); }

/* ---------- News in the corner ---------- */
function post(parts) {
  const id = ++words;
  setUi({ feed: [{ id, parts }, ...getUi().feed].slice(0, 4) });
  setTimeout(() => setUi({ feed: getUi().feed.filter(x => x.id !== id) }), 5200);
}
const nameTag = f => ({ t: f.name, cls: human(f) ? (f === S.me ? 'me' : 'pal') : '' });
export const note = text => { post([{ t: text }]); emit('n', text); };
export function firedNews(by, f) { post(by ? [nameTag(by), { t: ' fired ' }, nameTag(f)] : [nameTag(f), { t: ' fell off the job' }]); roster(); }
export function doneNews(f) { post([nameTag(f), { t: ` finished ${ord(f.place)}` }]); roster(); }
// A card in the middle of the screen about the room itself. busy: it stays until the next one.
let newsT = 0;
export function news(text, busy = false) { clearTimeout(newsT); setUi({ news: text ? { text, busy } : null }); if (text && !busy) newsT = setTimeout(() => setUi({ news: null }), 3600); }

/* ---------- The panels around the screen ---------- */
export const hud = patch => setUi({ hud: { ...getUi().hud, ...patch } });
export function roster() {
  const list = here();
  hud({ left: list.filter(f => f.alive).length, total: list.length, faces: list.map(f => ({ color: f === S.me ? '#ffd84d' : colorOf(f), out: !f.alive, done: !!f.done })) });
}

const WHITE = ['#ffffff', '#eef6fb', '#dfeaf2'], R = Math.random;
// White cloud from the extinguisher.
export function puff(f) {
  sfx.spray(f === S.me ? 1 : .35);
  const sx = Math.sin(f.yaw), sz = Math.cos(f.yaw);
  for (let i = 0; i < 2; i++) { const q = 1 + R() * 3.2, w = (R() - .5) * q * .7; bits.burst(f.pos.x + sx * q + sz * w, 1.1 + R() * .4, f.pos.z + sz * q - sx * w, 1, WHITE, { speed: 1.5, up: 1.5, size: .5, life: .5, grav: -1, drag: 2 }); }
}
export function gustBits() {
  if (R() > .5) return;
  const [wx, wz] = G.wind, a = (R() - .5) * 26, b = -12;
  bits.burst(wx * b + wz * a, .6 + R() * 2.4, wz * b + wx * a, 1, ['#ffffff', '#ffe9d6'], { speed: 0, up: 0, size: .32, flat: true, life: 1.1, grav: 0 });
  const q = bits.list[(bits.next + bits.max - 1) % bits.max]; q.vx = wx * 22; q.vz = wz * 22; q.vy = 0;
}
export function stinkBits(s, dt) {
  s.puff -= dt; if (s.puff > 0) return;
  s.puff = .07; bits.burst(s.x + (R() - .5) * 3.6, .3, s.z + (R() - .5) * 3.6, 1, ['#a4d63a', '#7fb52a', '#c9ea6b'], { speed: .5, up: 1.4, size: .55, life: 1, grav: -1.2, drag: 1 });
}

// Plays one effect from the host's list, after checking it.
export function act(e, news) {
  const [t, a, b, c, d, g] = e, f = S.all[a], text = x => String(x).slice(0, 60), mine = l => !Array.isArray(l) || l.includes(seat(S.me)) || (S.seen && l.includes(seat(S.seen)));
  if (t === 's') { const v = clamp(+(mine(b) ? c : d) || 0, 0, 1); if (v && Object.hasOwn(sfx, a)) sfx[a](v); }
  else if (t === 'b') { if (Object.hasOwn(BOOM, a) && [b, c, d].every(Number.isFinite)) boom(a, b, c, d); }
  else if (t === 'y') { if (f) say(f, text(b)); }
  else if (t === 't') { if ([c, d, g].every(Number.isFinite)) stampAt(text(a), ['red', 'burn', 'gold'].includes(b) ? b : 'red', new THREE.Vector3(c, d, g)); }
  else if (t === 'g') big(text(a), ['warn', 'blow', 'good'].includes(b) ? b : '');
  else if (t === 'h') { if (mine(b)) shake(clamp(+a || 0, 0, 1)); }
  else if (t === 'm') audio.tempo(clamp(+a || 1, 1, 1.6));
  else if (t === 'n') note(text(a));
  else if (t === 'w') { if (a === seat(S.me)) { setUi({ rewind: Math.random() }); buzz(60); } }
  else if (t === 'k') { if (a === seat(S.me)) hitMark(); }
  else news(t, a, b, c);
}
export { pick };
