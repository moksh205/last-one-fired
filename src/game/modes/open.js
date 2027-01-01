// The two open cities: go where you like, start missions, stop crimes, find towers and lost things.
// The host runs the missions and tells everybody what changed. What you find is your own.
import { scene, world, bits } from '../core/stage3d.js';
import { HeroCity } from '../city/HeroCity.js';
import { GoldCity } from '../city/GoldCity.js';
import { bookOf, findsOf, CRIMES } from '../city/book.js';
import { Stuff } from '../city/stuff.js';
import { G, S, NET, seat, human } from '../core/state.js';
import { save, store, level, HATS_BY_LEVEL } from '../core/save.js';
import { setUi, getUi } from '../core/store.js';
import { R, pick, clamp, angDiff } from '../core/util.js';
import { snd, boom, big, emit, say, stamp, shake, note, news } from '../fx.js';
import { audio, sfx } from '../core/audio.js';
import { hold, bump, hurt } from '../weapons.js';
import { cast } from '../people/looks.js';
import { words } from '../core/theme.js';
import { orbit } from '../core/orbit.js';

let city = null, book = [], stuff = null, finds = [], mine = null, talkT = 0, next = null, radio = 0; // mine: what you did in this city, from your own save
export const cityNow = () => city, bookNow = () => book, myCity = () => mine, findsNow = () => finds;
const people = () => S.all.filter(f => f.human && !f.empty && f.alive), crew = () => S.all.filter(f => f.crook && !f.empty), spare = () => crew().filter(f => !f.alive);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ready = b => !b.need || mine.done.length >= b.need || mine.done.includes(b.id), stepOf = q => q && (q.k === undefined ? book.find(b => b.id === q.id)?.steps[q.i] : q.i ? null : crimeStep(q)); // a crime has one step
const crimeStep = q => { const c = CRIMES[city.kind][q.k]; return c.t === 'fight' ? { ...c, at: { x: q.x, y: 0, z: q.z } } : { ...c, path: q.path }; };
const talk = (who, text, long = 7) => { talkT = long; setUi({ talk: { who, text, id: R() } }); if (text) sfx.pickup(); };

/* ---------- News from the host, for every browser ---------- */
let last = null; // the step everybody was told about last
function tell(d) { emit('q', d); hear(d, true); }
function hear(d, own = false) {
  if (!city) return; if (!own && d.q !== undefined) { G.q = d.q ? { ...d.q, step: stepOf(d.q) } : null; if (G.q?.at) G.q.step = { ...G.q.step, at: G.q.at }; }
  const was = last; last = G.q ? { id: G.q.id, i: G.q.i } : null;
  if (d.crime !== undefined) { G.crime = d.crime; if (d.crime) { news(`${CRIMES[city.kind][d.crime.k].name} Look for the red light.`); sfx.alarm(); } }
  if (d.cast) for (const [i, role] of Object.entries(d.cast)) if (S.all[i]?.crook) cast(S.all[i], role);
  const b = book.find(q => q.id === (d.done || G.q?.id)), step = G.q?.step, fresh = step && (!was || was.id !== G.q.id || was.i !== G.q.i);
  if (fresh) { if (step.say) talk(step.t === 'boss' ? step.name : b?.who || 'Radio', step.say); if (!was) big((b?.name || CRIMES[city.kind][G.q.k]?.name || '').toUpperCase(), 'good'); }
  if (d.fail) { talk(b?.who || 'Radio', d.fail); big('TRY AGAIN!', 'warn'); sfx.no(); }
  if (d.pop) { sfx.gem(); bits.burst(d.pop[0], d.pop[1], d.pop[2], 16, ['#ffd84d', '#ffffff', '#ff8fa3'], { speed: 5, up: 5, size: .22, life: .7 }); }
  if (d.done) reward(d.done === 'crime' ? { name: 'Crime stopped!', pay: 20, who: 'Radio' } : b, d.done);
}
function reward(b, id) {
  if (!b) return; const first = id !== 'crime' && !mine.done.includes(id), pay = first || id === 'crime' ? b.pay : Math.round(b.pay / 3), was = level(); if (first) mine.done = [...mine.done, id];
  save.coins += pay; save.xp += Math.round(pay * 1.4); const now = level(); keep(); sfx.win(); const c = (S.seen || S.me).centre; bits.burst(c.x, c.y + 1.5, c.z, 40, ['#ff4f9a', '#ffc61a', '#2ed16b', '#2f8bff', '#ffffff'], { speed: 7, up: 11, size: .3, flat: true, life: 2.2, drag: 1, grav: 11 });
  setUi({ won: { name: b.name, pay, id: R(), left: book.filter(q => !mine.done.includes(q.id)).length, up: now > was ? HATS_BY_LEVEL[now][1] : '' } }); setTimeout(() => setUi({ won: null }), 4200);
  const last = b.steps?.at(-1); if (last?.win) talk(b.who, last.win, 9); else if (first && book.some(q => q.need === mine.done.length)) talk(book.at(-1).who, `You are ready for the big one: “${book.at(-1).name}”. Look for the star.`, 9); choose(null);
}
const keep = () => { save.city = { ...save.city, [city.kind]: mine }; store(); };
// The mission your pin points to when nothing is going on: the one you chose, or the first you have not done.
export function choose(id) { next = id ? book.find(b => b.id === id) : book.find(b => !mine.done.includes(b.id) && ready(b)) || null; }
export const chosen = () => next;

/* ---------- The host: running a mission ---------- */
const share = (more = {}) => { const { step, ...q } = G.q; tell({ q, ...more }); };
function start(b) { G.q = { id: b.id }; G.crime = null; go(0); }
function go(i) {
  const id = G.q.id, k = G.q.k, s = (G.q.step = stepOf({ ...G.q, i })), old = G.q; if (!s) return finish();
  const q = { id, i, t: +G.ct.toFixed(2), n: 0, ...(k !== undefined ? { k, x: old.x, z: old.z, path: old.path } : {}) }; if (s.time) q.until = q.t + s.time; let more = {};
  if (s.t === 'collect') q.got = []; if (s.t === 'carry') { q.holder = old.holder ?? -1; if (q.holder < 0) q.lie = old.lie || null; }
  if (s.t === 'van') q.van = { t: q.t + 1.2, hp: s.hits }; else if (s.van && old.van) q.van = old.van;
  if (s.t === 'fight' && (s.van || s.here)) { const p = s.van ? vanAt(old, book.find(b => b.id === id).steps[i - 1]) : S.all[old.seat]?.pos || people()[0].pos; q.at = { x: +p.x.toFixed(1), y: 0, z: +p.z.toFixed(1) }; }
  if (s.t === 'chase' || s.t === 'tail') { const f = spare()[0]; if (!f) return quit('There is nobody to follow. Try again in a moment.'); const [x, z] = s.path[0]; q.seat = seat(f); more = { cast: { [seat(f)]: s.t === 'chase' ? 'thief' : 'merchant' } }; for (const o of crew()) if (o !== f) away(o); f.spawn(x, z, Math.PI, 0); Object.assign(f, { wp: 1, pace: s.pace, weak: 6, team: 9, bored: 0, home: null }); }
  else for (const f of crew()) away(f);
  G.q = { ...q, step: s }; if (q.at) G.q.step = { ...s, at: q.at }; share(more);
}
function finish() { const id = G.q.id; for (const f of crew()) away(f, true); G.q = null; G.calm = 26 + R() * 20; tell({ q: null, done: id }); }
export function quit(why = '') { if (!G.q) return; for (const f of crew()) away(f); G.q = null; G.calm = 25; tell({ q: null, ...(why ? { fail: why } : {}) }); }
const away = (f, puff = false) => { if (f.alive && puff) { const c = f.centre; boom('smoke', c.x, c.y, c.z); } hold(f, null); f.state = 'out'; f.outT = 99; f.ko = 0; f.rope = null; f.hide(); };
// Where the van is. It drives its round by the clock, so nobody has to be told.
function vanAt(q = G.q, s = q?.step) {
  if (!q?.van) return null; const path = (s?.path ? s : book.find(b => b.id === q.id)?.steps.find(p => p.t === 'van'))?.path, full = (s?.path ? s : book.find(b => b.id === q.id).steps.find(p => p.t === 'van')), speed = full.speed * (.45 + .55 * (q.van.hp / full.hits)); if (!path) return null; // every hit makes it slower
  const len = path.slice(1).map((p, i) => Math.abs(p[0] - path[i][0]) + Math.abs(p[1] - path[i][1])), all = len.reduce((a, b) => a + b, 0), stop = q.van.stop, d = (stop ?? (q.van.d || 0) + Math.max(0, G.ct - q.van.t) * speed) % all; let k = d, i = 0; while (k > len[i]) k -= len[i++];
  const [a, b] = [path[i], path[i + 1]], ux = Math.sign(b[0] - a[0]), uz = Math.sign(b[1] - a[1]), wide = city.kind === 'hero' ? 2.4 : 0, go = stop === undefined && G.ct > q.van.t; return { x: a[0] + ux * k - uz * wide, z: a[1] + uz * k + ux * wide, a: Math.atan2(ux, uz), vx: go ? ux * speed : 0, vz: go ? uz * speed : 0, go, d };
}
function moveVan() { const v = vanAt(), m = (city.movers[0] ||= { hx: 1, hz: 1, top: 2.65, on: false }); m.on = !!v; if (v) Object.assign(m, { x: v.x, z: v.z, vx: v.vx, vz: v.vz, hx: Math.abs(v.vx) > 0 || Math.abs(Math.sin(v.a)) > .5 ? 2.7 : 1.3, hz: Math.abs(Math.sin(v.a)) > .5 ? 1.3 : 2.7 }); return v; }

function spawnWave(q, s) {
  const n = s.waves[q.n], at = s.at, list = spare().slice(0, n); q.live = list.length; const roles = {};
  list.forEach((f, i) => { const a = (i / list.length) * 6.28 + q.n, r = Math.min(s.r || 6, 6) * .7; let x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r, y = at.y || 0; if (!y) { const p = city.streetBy(x, z); x = p.x; z = p.z; } f.spawn(x, z, a + Math.PI, y, 4); Object.assign(f, { pace: .74, weak: 3.7, team: 9, home: { x: at.x, z: at.z, y: at.y || 0 }, brain: { t: R() } }); roles[seat(f)] = 'crook'; }); if (!list.length) return go(q.i + 1); share({ cast: roles });
}
function run(dt) {
  const q = G.q, s = q.step, all = people(), left = q.until ? q.until - G.ct : 1; if (left <= 0) return quit(pick(['Too slow! But the next try is free.', 'Time is up. Take a breath and try again!'])); if (!all.length) return;
  const at = (p, r, h = 4) => all.find(f => flat(f.pos, p) < r && Math.abs(f.pos.y - (p.y || 0)) < h);
  if (s.sneak) { for (const g of city.guards) for (const f of all) { const see = f.shield > 0 ? 0 : g.sees(f.pos.x, f.pos.z, f.pos.y, G.ct); if (see) f.seen = (f.seen || 0) + see * dt * 2.2; } for (const f of all) { f.seen = Math.max(0, (f.seen || 0) - dt * .5); f.stress = Math.min(99, f.seen * 99); if (f.seen >= 1) { f.seen = f.stress = 0; snd('spot', [f], 1, .5); stamp(f, 'Seen!', 'red'); return quit('The guards saw you! Wait until they turn around, or use the roofs.'); } } }
  if (s.t === 'go') { const f = at(s.at, s.r || 3.4); if (f) { if (s.item) q.holder = seat(f); snd('coin', [f], 1, .5); go(q.i + 1); } }
  else if (s.t === 'rings') { const r = city.kind === 'hero' ? 5 : 3.2, hit = p => p && all.some(f => Math.hypot(f.pos.x - p[0], f.pos.y + 1 - p[1], f.pos.z - p[2]) < r), skip = !hit(s.pts[q.n]) && hit(s.pts[q.n + 1]) ? 1 : 0, [x, y, z] = s.pts[q.n + skip]; if (skip || hit(s.pts[q.n])) { q.n += 1 + skip; /* one missed ring is fine */ if (q.n >= s.pts.length) { tell({ pop: [x, y, z] }); return go(q.i + 1); } share({ pop: [x, y, z] }); } }
  else if (s.t === 'collect') { s.pts.forEach((p, i) => { if (!G.q || G.q !== q || q.got.includes(i)) return; const f = all.find(f => Math.hypot(f.pos.x - p.x, f.pos.y + 1 - p.y, f.pos.z - p.z) < (s.r || 2.8)); if (!f) return; q.got = [...q.got, i]; q.n++; if (q.n >= s.pts.length) { tell({ pop: [p.x, p.y, p.z] }); go(q.i + 1); } else share({ pop: [p.x, p.y, p.z] }); }); }
  else if (s.t === 'carry') {
    const f = S.all[q.holder]; if (q.holder >= 0 && (!f || f.empty || f.ko || !f.alive)) { q.holder = -1; q.lie = f ? { x: +f.pos.x.toFixed(1), y: +f.pos.y.toFixed(1), z: +f.pos.z.toFixed(1) } : s.to; return share(); }
    if (q.holder < 0) { const g = at(q.lie || s.to, 2.4); if (g) { q.holder = seat(g); snd('pickup', [g], 1, .4); share(); } } else if (flat(f.pos, s.to) < 3.4 && Math.abs(f.pos.y - (s.to.y || 0)) < 3) go(q.i + 1);
  } else if (s.t === 'fight') {
    if (!q.live) { if (at(s.at, (s.r || 7) + 5, 7)) spawnWave(q, s); return; } const up = crew().filter(f => f.alive && !f.ko).length; if (up !== q.live) { q.live = up; if (up) share(); } if (!up) { q.n++; q.live = 0; if (q.n >= s.waves.length) go(q.i + 1); else { note('More are coming!'); spawnWave(q, s); } }
  } else if (s.t === 'chase') { const f = S.all[q.seat]; if (!f?.crook) return quit(); if (all.some(p => flat(p.pos, f.pos) < 1.7 && Math.abs(p.pos.y - f.pos.y) < 2) || f.stress >= 60 || f.ko) { f.ko = 0; stamp(f, 'Caught!', 'gold'); snd('coin', null, 1); f.knock(0, 1, 5); go(q.i + 1); } else if (f.wp >= s.path.length) quit('He got away! Try a shorter way over the roofs.'); }
  else if (s.t === 'tail') { const f = S.all[q.seat]; if (!f?.crook) return quit(); const d = Math.min(...all.map(p => Math.hypot(p.pos.x - f.pos.x, p.pos.y - f.pos.y, p.pos.z - f.pos.z))); f.bored = clamp((f.bored || 0) + (d < 5 ? .55 : d > 30 ? .3 : -.22) * dt, 0, 1); q.near = Math.round(f.bored * 20) / 20; if (Math.abs(q.near - (q.told || 0)) >= .1) { q.told = q.near; share(); } if (f.bored >= 1) quit(d < 5 ? 'Too close! He noticed you.' : 'You lost him. Stay a little closer.'); else if (f.wp >= s.path.length) go(q.i + 1); }
  else if (s.t === 'leap') { const f = all.find(f => f.justSoft); if (f) go(q.i + 1); }
  else if (s.t === 'boss') {
    if (!q.live) { if (!at(s.at, s.r + 2, 6)) return; const f = spare()[0]; if (!f) return quit(); q.live = 1; q.seat = seat(f); f.spawn(s.at.x, s.at.z, 0, s.at.y || 0, 9); Object.assign(f, { pace: .8, weak: tough(), team: 9, boss: true, home: { x: s.at.x, z: s.at.z, y: s.at.y || 0 }, slamT: 4, brain: { t: 0 } }); return share({ cast: { [q.seat]: 'boss' } }); }
    const f = S.all[q.seat]; if (!f?.crook) return quit(); q.hp = 100 - Math.round(f.stress / 5) * 5; if (q.hp !== q.toldHp) { q.toldHp = q.hp; share(); if ((q.hp === 65 || q.hp === 30) && !q['h' + q.hp]) { q['h' + q.hp] = 1; helpers(q, s); } } if (f.ko) { finishBoss(f); return; }
    f.slamT -= dt; if (f.slamT < .9 && !f.warned && f.state === 'up') { f.warned = true; say(f, pick(['Deadline!', 'Overtime!', 'Sign here!'])); stamp(f, 'Jump!', 'gold'); f.vel.y = 13; f.ground = false; } if (f.slamT <= 0 && f.ground) { f.slamT = 4.6; f.warned = false; const { x, y, z } = f.pos; q.wave = { t: +G.ct.toFixed(2), x: +x.toFixed(1), y: +y.toFixed(1), z: +z.toFixed(1) }; share(); snd('slam', null, 1); shake(.7); boom('dust', x, y + .3, z); for (const p of all) if (p.ground && flat(p.pos, f.pos) < 8.5 && Math.abs(p.pos.y - y) < 1.4) hurt(f, p, p.pos.x - x, p.pos.z - z, { stress: 24, power: 8, down: true, kind: 'slam' }); }
  }
  if (G.q?.step.t === 'van') { const v = vanAt(); if (v) for (const f of all) if (f.pos.y < 1.6 && Math.abs(f.pos.x - v.x) < 2.4 && Math.abs(f.pos.z - v.z) < 2.4 && v.go) bump(f, Math.cos(v.a), -Math.sin(v.a), 6); }
}
const tough = () => .92 / Math.sqrt(people().length || 1); // a boss is stronger against more people
function helpers(q, s) { const roles = {}; for (const f of spare().slice(0, 2)) { const a = R() * 6; f.spawn(s.at.x + Math.cos(a) * 5, s.at.z + Math.sin(a) * 5, a, s.at.y || 0, 5); Object.assign(f, { pace: .74, weak: 3.7, team: 9, boss: false, home: { x: s.at.x, z: s.at.z, y: s.at.y || 0 }, brain: { t: R() } }); roles[seat(f)] = 'crook'; } share({ cast: roles }); }
function finishBoss(f) { stamp(f, 'Out!', 'red'); snd('fired', null, 1); boom('party', f.pos.x, f.pos.y + 2, f.pos.z); go(G.q.i + 1); }

/* ---------- Crimes that pop up ---------- */
function trouble(dt) {
  if (G.crime) { const c = G.crime, near = people().find(f => flat(f.pos, c) < 26 && f.pos.y < 45); if (near) { G.q = { id: 'crime', k: c.k, x: c.x, z: c.z, path: c.path }; G.crime = null; tell({ crime: null }); go(0); } else if (G.ct > c.until) { G.crime = null; G.calm = 30; tell({ crime: null }); } return; }
  G.calm -= dt; if (G.calm > 0 || spare().length < 2) return; const f = pick(people()); if (!f) return; const k = (R() * CRIMES[city.kind].length) | 0, a = R() * 6.28, r = 55 + R() * 45, p = city.streetBy(clamp(f.pos.x + Math.cos(a) * r, -130, 130), clamp(f.pos.z + Math.sin(a) * r, -225, 25)); let path;
  if (CRIMES[city.kind][k].t === 'chase') { const g = city.kind === 'hero' ? 44 : 32, h = g / 2, X = clamp(Math.round((p.x - h) / g) * g + h, -110, 110), Z = clamp(Math.round((p.z + 100 - h) / g) * g + h, -110, 110) - 100, e = city.kind === 'hero' ? 6 : 0, w = X > 0 ? -1 : 1, d = Z > -100 ? -1 : 1; path = [[X + e, Z + e], [X + e, Z + d * g + e], [X + w * g + e, Z + d * g + e], [X + w * g + e, Z + d * 2 * g + e], [X + w * 2 * g + e, Z + d * 2 * g + e], [X + w * 2 * g + e, Z + d * g + e]].filter(([x, z]) => city.kind === 'hero' || Math.abs(x) > 47 || Math.abs(z + 100) > 47); [p.x, p.z] = path[0]; }
  G.crime = { k, x: +p.x.toFixed(1), z: +p.z.toFixed(1), path, until: G.ct + 80 }; tell({ crime: G.crime });
}

/* ---------- The people of a mission ---------- */
function think(f, dt) {
  const out = { x: 0, z: 0 }; if (f.state !== 'up' || !f.crook || !city) return out; const q = G.q, s = q?.step, b = f.brain, p = f.pos;
  if (s?.path && q.seat === seat(f)) { // walking or running along a path
    const w = s.path[f.wp]; if (!w) return out; const dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz); if (d < 1.6) { f.wp++; return out; } out.x = dx / d; out.z = dz / d; if (s.t === 'tail') { const u = (G.ct * .11 + 1) % 1; if (u > .9) { out.x = out.z = 0; f.yaw += angDiff(Math.atan2(-dx, -dz), f.yaw) * dt * 6; } } if ((f.went || 0) < 1 && out.x + out.z) { b.stuck = (b.stuck || 0) + dt; if (b.stuck > .4) { out.jump = true; b.stuck = 0; } } return out;
  }
  let foe = null, near = 30; for (const e of people()) { const d = flat(e.pos, p) + Math.abs(e.pos.y - p.y) * 2 + (e.ko ? 50 : 0); if (d < near) { near = d; foe = e; } } b.t -= dt; b.side ||= 1; const h = f.home || p, far = flat(h, p);
  if (b.t <= 0) { b.t = .5 + R() * .8; b.side = R() < .5 ? -1 : 1; b.back = R() < (f.boss ? .12 : .3); }
  if (!foe || far > 17) { if (far > 3) { out.x = (h.x - p.x) / far; out.z = (h.z - p.z) / far; } return safe(f, out); }
  const dx = foe.pos.x - p.x, dz = foe.pos.z - p.z, d = Math.hypot(dx, dz) || 1, others = crew().filter(o => o !== f && o.alive && flat(o.pos, p) < 1.5).length, go = d > 1.45 ? 1 : 0; out.x = (dx / d) * go; out.z = (dz / d) * go;
  if (d < 4 && (b.back || others) && !f.boss) { out.x = (dz / d) * b.side * .8 - (dx / d) * .3; out.z = (-dx / d) * b.side * .8 - (dz / d) * .3; }
  if ((f.went || 0) < .9 && go) { b.stuck = (b.stuck || 0) + dt; if (b.stuck > .35) { b.stuck = 0; b.round = .9; b.side = R() < .5 ? -1 : 1; } } else b.stuck = 0; if ((b.round = (b.round || 0) - dt) > 0) { out.x = (dz / d) * b.side + (dx / d) * .2; out.z = (-dx / d) * b.side + (dz / d) * .2; } // around the van
  if (d < 1.9 && Math.abs(foe.pos.y - p.y) < 1.2 && R() < dt * (f.boss ? 3.4 : 1.7)) out.hit = true; return safe(f, out);
}
function safe(f, out) { const g = city.ground(f.pos.x + out.x * 1.6, f.pos.z + out.z * 1.6, f.pos.y); if (f.ground && g < f.pos.y - 2 && f.pos.y > 4.5) { out.x *= -.6; out.z *= -.6; } return out; } // they do not run off the roof, but they do step down from an awning

// Your second button: start a mission, hit, or pull yourself forward in the air.
const foeBy = (f, r) => { let best = null, s = r; for (const e of crew()) if (e.alive && !e.ko && Math.abs(e.pos.y - f.pos.y) < 3.5) { const d = flat(e.pos, f.pos) - (Math.abs(angDiff(Math.atan2(e.pos.x - f.pos.x, e.pos.z - f.pos.z), f.yaw)) < 1 ? 1 : 0); if (d < s) { s = d; best = e; } } return best; };
export const markBy = f => (!G.q && book.find(b => ready(b) && flat(b.at, f.pos) < 3.6 && Math.abs(b.at.y - f.pos.y) < 3)) || null;
function keys(f, inp) {
  const tap = inp.dive && !f.btn, out = { x: inp.x, z: inp.z, jump: inp.hit }; f.btn = inp.dive; if (f.ko) return { x: 0, z: 0 };
  if (f.strike > 0 && (f.strike -= 1 / 60) <= 0) out.hit = true; if (!inp.dive) return out;
  const b = tap && markBy(f); if (b) { start(b); return out; }
  const v = G.q?.step.t === 'van' && vanAt(); if (v && flat(v, f.pos) < 4.4 && f.pos.y < 5) { if (S.time > (f.vanT || 0)) { f.vanT = S.time + .4; f.atk = 1; f.atkKind = 'punch'; f.swing *= -1; snd('slam', [f], 1, .5); shake(.5, [f]); boom('hit', v.x, 2.8, v.z); G.q.van.d = v.d; G.q.van.t = Math.max(G.q.van.t, +G.ct.toFixed(2)); if (--G.q.van.hp <= 0) { G.q.van.stop = v.d; boom('smoke', v.x, 2.6, v.z); snd('glass', null, .8); go(G.q.i + 1); } else share(); } return out; }
  const e = foeBy(f, 8.5); if (e) { if (f.atkCd <= 0 && !(f.strike > 0)) { const dx = e.pos.x - f.pos.x, dz = e.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1; if (d > 1.7) { const k = Math.min(34, (d - 1.2) * 6.4); f.kick.x += (dx / d) * k; f.kick.z += (dz / d) * k; if (e.pos.y > f.pos.y + .5) f.vel.y = 7; f.strike = .15; snd('whoosh', [f], .7, .2); } else out.hit = true; f.yaw = Math.atan2(dx, dz); } return out; }
  if (tap) { if (f.ground) out.hit = true; else if (city.kind === 'hero' && f.diveCd <= 0) { out.zip = true; f.diveCd = 1; snd('dive', [f], 1, .25); } } return out;
}
// Back on your feet at a safe place.
function home(f, why) { const { kills } = f, p = city.land(f.pos.x, f.pos.z) ? city.streetBy(f.pos.x, f.pos.z) : city.streetBy(clamp(f.pos.x, -140, 140), clamp(f.pos.z, -240, 40)); f.spawn(p.x, p.z, 0, 0, 2.5); Object.assign(f, { kills, shield: 2.6, ko: 0, team: 8 }); if (why) say(f, why); }

const open = {
  open: true, jump: true, primary: 'jump', stress: 'bar', think, keys,
  setup() {
    city?.dispose(); world.prepare({ course: (city = this.build()) }); scene.fog.near = this.fog[0]; scene.fog.far = this.fog[1]; const sh = world.sun.shadow.camera; Object.assign(sh, { left: -34, right: 34, top: 30, bottom: -30, far: 90 }); sh.updateProjectionMatrix();
    book = bookOf(city); finds = findsOf(city);
    const m = save.city?.[city.kind], entries = key => new Set(Array.isArray(m?.[key]) ? m[key] : []);
    const done = entries('done'), towers = entries('towers'), found = entries('finds');
    mine = {
      done: book.filter(mission => done.has(mission.id)).map(mission => mission.id),
      towers: city.towers.map((_, i) => i).filter(i => towers.has(i)),
      finds: [...found].filter(i => Number.isInteger(i) && i >= 0 && i < finds.length)
    };
    stuff?.dispose(); stuff = new Stuff(scene, city, book, finds, new Set(mine.finds)); stuff.done = { has: id => mine.done.includes(id) };
    Object.assign(G, { q: null, crime: null, calm: 45, clock: .6, lastBeep: 1, told: false }); S.tour = 0; choose(null); last = null; setUi({ talk: null, won: null, map: false });
  },
  clean() { if (!city) return; stuff?.dispose(); stuff = null; scene.fog.near = 45; scene.fog.far = 150; const sh = world.sun.shadow.camera; Object.assign(sh, { left: -20, right: 20, top: 17, bottom: -17, far: 60 }); sh.updateProjectionMatrix(); G.q = G.crime = null; setUi({ talk: null, won: null, map: false }); city = null; for (const f of S.all) Object.assign(f, { pace: 1, weak: 1, crook: false, boss: false, rope: null }); },
  spots() { const s = city.spots.start; const w = Math.min(2, (s.hx - 1) / 1.6), d = Math.min(1.8, (s.hz - 1) / 2); return [0, 1, 2, 3, 4, 5, 6, 7].map(i => [s.x + [0, -1, 1][i % 3] * w, s.z + s.hz - 1.4 - ((i / 3) | 0) * d, this.face, s.top]); },
  frame(dt) {
    if (dt === 0) { for (const f of S.all) if (!f.empty) { Object.assign(f, { team: f.crook ? 9 : 8, weak: f.crook ? 3.7 : 1.5, pace: 1, ko: 0, btn: false, strike: 0, boss: false }); if (f.crook) { f.state = 'out'; f.outT = 99; f.hide(); } } return; }
    if (world.remote) return; for (const f of S.all) if (f.crook && f.human) f.crook = false;
  },
  tick(dt) {
    G.t += dt;
    for (const f of S.all) {
      if (f.empty || !f.alive) continue; const { x, y, z } = f.pos; f.justSoft = false;
      if (f.boing) { f.boing = false; snd('squeak', [f], .7, .12); }
      if (f.soft) { f.soft = false; f.justSoft = true; snd('hay', [f], 1, .3); boom('hay', x, y + .6, z); if (f.human) stamp(f, 'Perfect leap!', 'gold'); }
      if (f.slam) { f.slam = false; snd('slam', [f], 1, .25); boom('dust', x, y + .3, z); shake(.5, [f]); if (city.kind === 'gold' && f.human) { f.shield = 0; bump(f, Math.sin(f.yaw), Math.cos(f.yaw), 3); f.stress = Math.min(95, f.stress + 18); } }
      if (y < -1.4) { boom('water', x, .2, z); snd('splat', [f], 1, .3); if (f.crook) { away(f); continue; } home(f, pick(['Brrr!', 'I cannot swim!', 'My phone!'])); continue; }
      if (f.crook && f.home?.y > 6 && y < f.home.y - 4) { if (f.boss) { boom('smoke', x, y + 1, z); f.spawn(f.home.x, f.home.z, 0, f.home.y, 5); Object.assign(f, { stress: Math.min(94, f.was + 6), pace: .8, weak: tough(), team: 9, boss: true }); say(f, 'Nice try!'); } else { if (f.lastHit?.human) f.lastHit.kills++; snd('coin', null, .6); away(f, true); } continue; } f.was = f.stress; // off the roof
      if (f.stress >= 100 && !f.ko) { f.ko = S.time; if (f.state === 'up') f.knock(Math.sin(f.yaw + 3), Math.cos(f.yaw + 3), 6); if (f.crook && !f.boss) { snd('coin', null, .6); if (f.lastHit?.human) f.lastHit.kills = Math.min(250, f.lastHit.kills + 1); say(f, pick(['I quit!', 'My mom was right!', 'Not the hair!', 'Okay, okay!'])); } else if (f.human) stamp(f, 'Knocked out!', 'red'); }
      if (f.ko) { if (f.state === 'down') f.downT = 9; f.stress = 100; if (f.crook && !f.boss && S.time - f.ko > 1.2) { away(f, true); continue; } if (f.human && S.time - f.ko > 2.4) { home(f, 'Ouch!'); continue; } }
      else if (f.human && f.lastHitT > 4) f.stress = Math.max(0, f.stress - dt * 14);
      if (f.human && y < 1.4 && f.state === 'up' && city.cars) for (const c of city.cars) { if (c.v < 2 || !(S.time > (f.honk || 0))) continue; const ax = Math.abs(c.axis ? z - c.z : x - c.x), al = c.axis ? (x - c.x) * c.way : (z - c.z) * c.way; if (ax < 1.3 && al > -c.len && al < c.len + 1) { f.honk = S.time + 1.2; const s = Math.sign(c.axis ? z - c.z : x - c.x) || 1; if (c.axis) f.kick.z += s * 17; else f.kick.x += s * 17; f.vel.y = 5; f.ground = false; snd('horn', [f], .7, .2); } }
    }
    if (G.q) run(dt); else trouble(dt);
  },
  fell(f) { if (f.crook) away(f); else home(f, 'Whoa!'); },
  // In every browser: the van, the signs, and what you find for yourself.
  local(dt) {
    if (!city || !stuff) return; city.live(G.ct); moveVan(); if (G.q) G.q.step ||= stepOf(G.q); if (G.q?.at && !G.q.step.at) G.q.step = { ...G.q.step, at: G.q.at }; stuff.update(S.time, ready, vanAt); const me = S.me, p = me.pos; talkT -= dt; if (talkT <= 0 && getUi().talk) setUi({ talk: null }); if (me.empty || !me.alive || G.state !== 'play') return;
    finds.forEach((f, i) => { if (mine.finds.includes(i) || Math.hypot(f.x - p.x, f.y - p.y - 1, f.z - p.z) > 2.2) return; mine.finds = [...mine.finds, i]; stuff.found.add(i); save.coins += 5; keep(); sfx.gem(); bits.burst(f.x, f.y, f.z, 12, ['#ffffff', '#ffd84d'], { speed: 4, up: 4, size: .18, life: .6 }); news(`${words().find} ${mine.finds.length} of ${finds.length}. +5 coins`); });
    city.towers.forEach((t, i) => { if (mine.towers.includes(i) || Math.hypot(t.x - p.x, t.z - p.z) > 6 || Math.abs(t.y - p.y) > 3) return; mine.towers = [...mine.towers, i]; save.coins += 15; save.xp += 15; keep(); sfx.win(); S.tour = 4.4; S.tourY = t.y; big('MAP OPENED!', 'good'); talk(words().guide, city.kind === 'hero' ? `${t.name} is on. The map around you is open now, and you can travel here from the map.` : `The ${t.name}! What a view. The map is open here now. And there is hay below, if you are brave.`); });
    if (!G.told && G.ct > 2.5) { G.told = true; talk(words().guide, mine.done.length || mine.towers.length ? words().again : words().hello, 11); }
    for (const g of city.guards) g.alarm = me.state === 'up' && G.q?.step.sneak && g.sees(p.x, p.z, p.y, G.ct) ? .15 : Math.max(0, g.alarm - dt);
    if (getUi().hud.fly !== (!me.ground && me.act !== 'crawl')) setUi({ hud: { ...getUi().hud, fly: !me.ground && me.act !== 'crawl' } });
  },
  info() {
    if (!city) return null; const q = G.q, s = q?.step, me = S.me, b = q && book.find(m => m.id === q.id), mark = markBy(me), pals = people().length; let of = 0, n = q?.n || 0, meter = null;
    if (s) { if (s.t === 'rings' || s.t === 'collect') of = s.pts.length; else if (s.t === 'fight') { of = s.waves.length > 1 ? s.waves.length : 0; n = q.n + (q.live ? 1 : 0); } if (s.t === 'van') meter = ['Van', (q.van.hp / s.hits) * 100]; else if (s.t === 'boss' && q.live) meter = [s.name, q.hp ?? 100]; else if (s.t === 'tail') meter = ['He notices you', (q.near || 0) * 100, true]; else if (s.sneak) meter = ['The guards see you', me.stress, true]; }
    return { quest: s ? { name: b?.name || CRIMES[city.kind][q.k]?.name, text: s.text, n, of, left: q.until ? Math.max(0, Math.ceil(q.until - G.ct)) : 0, meter: meter && [meter[0], Math.round(meter[1]), !!meter[2]], foes: s.t === 'fight' && q.live ? q.live : 0 } : null, next: !q && next ? next.name : '', mark: mark ? { name: mark.name, icon: mark.icon, pay: mark.pay, done: mine.done.includes(mark.id) } : null, stress: Math.round(me.stress / 5) * 5, act: mark ? 'start' : foeBy(me, 9) || (s?.t === 'van' && vanAt() && flat(vanAt(), me.pos) < 5) ? 'hit' : !me.ground && city.kind === 'hero' ? 'zip' : 'hit', done: mine.done.length, of: book.length, pals };
  },
  // Where the pin on the screen points.
  goal() {
    if (!city) return null; const q = G.q, s = q?.step; if (!s) { if (G.crime) return { x: G.crime.x, y: 2, z: G.crime.z, kind: 'crime' }; return next ? { x: next.at.x, y: next.at.y + 2, z: next.at.z, kind: next.icon } : null; }
    if (s.t === 'rings') { const p = s.pts[q.n]; return p && { x: p[0], y: p[1], z: p[2], kind: 'goal' }; } if (s.t === 'collect') { const e = S.me.pos, l = s.pts.map((p, i) => [p, i]).filter(([, i]) => !q.got.includes(i)).sort(([a], [c]) => Math.hypot(a.x - e.x, a.y - e.y, a.z - e.z) - Math.hypot(c.x - e.x, c.y - e.y, c.z - e.z))[0]; return l && { ...l[0], kind: 'goal' }; }
    if (s.t === 'van') { const v = vanAt(); return v && { x: v.x, y: 4, z: v.z, kind: 'van' }; } if (s.path || s.t === 'boss' && q.live) { const f = S.all[q.seat]; return f && !f.hidden ? { x: f.pos.x, y: f.pos.y + 3, z: f.pos.z, kind: s.t === 'tail' ? 'eye' : s.t === 'boss' ? 'star' : 'bag' } : null; }
    if (s.t === 'carry') { const p = q.holder >= 0 ? s.to : q.lie || s.to; return { x: p.x, y: (p.y || 0) + 2, z: p.z, kind: 'goal' }; } return s.at ? { x: s.at.x, y: (s.at.y || 0) + 2, z: s.at.z, kind: s.t === 'fight' ? 'fist' : 'goal' } : null;
  },
  view(L, E, f, tall) { const c = f.centre, h = Math.hypot(f.vel.x, f.vel.z), far = 1 + Math.min(.55, h * .016), y = f.state === 'up' ? f.pos.y + 1.1 : c.y; L.set(c.x, y + 1.15, c.z - 1); E.set(c.x, y + 2.9 * far, c.z + 7.6 * far * (.75 + tall * .25)); world.focus(c.x, Math.max(0, y - 3), c.z); },
  // What a new host, or a friend who comes in the middle, has to know.
  note: () => ({ q: G.q ? (({ step, ...q }) => q)(G.q) : null, crime: G.crime, cast: Object.fromEntries(crew().filter(f => f.role).map(f => [seat(f), f.role])) }),
  take(n) { if (!n || !city) return; if (n.cast) for (const [i, role] of Object.entries(n.cast)) if (S.all[i]?.crook) cast(S.all[i], role); G.crime = n.crime || null; G.q = n.q && (n.q.k !== undefined || book.some(b => b.id === n.q.id)) ? { ...n.q, step: stepOf(n.q) } : null; if (G.q?.at) G.q.step = { ...G.q.step, at: G.q.at }; last = G.q ? { id: G.q.id, i: G.q.i } : null; },
  hear, // from the host
  carry() { G.calm = 20; for (const f of crew()) Object.assign(f, { pace: f.role === 'merchant' ? .36 : f.role === 'thief' ? .9 : .74, weak: f.role === 'boss' ? tough() : f.role === 'thief' ? 6 : 3.7, boss: f.role === 'boss', team: 9, home: G.q?.step?.at || { x: f.pos.x, z: f.pos.z, y: 0 }, slamT: 4, wp: f.role === 'thief' || f.role === 'merchant' ? nearest(G.q?.step?.path, f.pos) : 0 }); for (const f of people()) Object.assign(f, { weak: 1.5, team: 8 }); },
  // Wishes from the map and the menu. A friend's wishes come here over the line.
  ask(f, m) { if (m.a === 'quit') quit(); else if (m.a === 'go' && city.towers[m.i | 0]) { const t = city.towers[m.i | 0], { kills } = f; f.spawn(t.x, t.z, Math.PI, t.y, .5); Object.assign(f, { kills, shield: 2, team: 8 }); } }
};
const nearest = (path, p) => { if (!path) return 0; let best = 1, d = 1e9; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], k = Math.abs(p.x - a[0]) + Math.abs(p.z - a[1]) + Math.abs(p.x - b[0]) + Math.abs(p.z - b[1]) - Math.abs(a[0] - b[0]) - Math.abs(a[1] - b[1]); if (k < d) { d = k; best = i; } } return best; };
export const hero = { ...open, theme: 'hero', fog: [150, 620], face: Math.PI, build: () => new HeroCity(scene), tip: ['<b>W A S D</b> run, <b>Space</b> jump', 'Hold <b>Space</b> in the air to swing', '<b>J</b> or <b>click</b> hit, or zip in the air', 'Run into a wall in the air to climb it'] };
export const gold = { ...open, theme: 'gold', fog: [130, 520], face: Math.PI, build: () => new GoldCity(scene), tip: ['<b>W A S D</b> run, <b>Space</b> jump', 'Jump at any <b>wall</b> to climb it', '<b>J</b> or <b>click</b> hit', 'Hay catches you, from any height'] };
export function ask(m) { if (NET.role === 'guest') NET.guest.say({ t: 'ask', ...m }); else open.ask(S.me, m); }
export { human, orbit, audio };
