// Shift Wars: two teams of four, seen through your own eyes. One team brings a giant alarm clock and
// sets it off at A or B, the other team stops them. Everybody has one life in each round.
// The host decides who hits whom. What everybody has to know is in G.sq, and goes to all friends.
import { world, scene, touch } from '../core/stage3d.js';
import { Depot, SPAWN, inSite } from '../squad/map.js';
import { GUNS, VESTS, POWERS, KEYS } from '../squad/guns.js';
import { Show, flight, CLOUD } from '../squad/powers.js';
import { drawHands, hideHands, recoil, muzzle } from '../squad/hands.js';
import { think, plan, heardNoise } from '../squad/bots.js';
import { G, S, NET, seat, here } from '../core/state.js';
import { save } from '../core/save.js';
import { setUi, getUi, dom } from '../core/store.js';
import { R, clamp, angDiff } from '../core/util.js';
import { emit, big, firedNews, hitMark, buzz, news } from '../fx.js';
import { audio, sfx } from '../core/audio.js';
import { look, lockMouse } from '../core/input.js';
import { hold } from '../weapons.js';
import { dress } from '../people/looks.js';
import { over } from '../match.js';
import * as THREE from 'three';

// Easy to change: rounds to win, when the teams switch sides, and all the times in seconds.
export const WINS = 5, HALF = 4, TIMES = { buy: 14, first: 20, live: 95, fuse: 35, plant: 3, stop: 5, end: 4.6 };
const CASH = { start: 800, win: 3000, lose: 1900, more: 400, kill: 200, plant: 300, top: 9000 };
export const EYE = 1.82, COLORS = ['#2f8bff', '#ff4a5e']; // your team, the other team
let show = null, fx = [], dirty = false, sent = 0, later = [], past = [], zoom = 0, rec = [0, 0], white = 0, heardAt = 0, lastBeep = 0;
const V = new THREE.Vector3(), of = f => G.sq?.p[seat(f)], alive = t => here().filter(f => f.team === t && !of(f)?.x);
export const mates = f => S.all.filter(o => !o.empty && o.team === f.team), foes = f => S.all.filter(o => !o.empty && o.team !== f.team && !o.dead && o.alive);
const facing = side => (side ? Math.PI : 0);

/* ---------- News from the host, for every browser ---------- */
function tell(d) { emit('q', d); hear(d, true); }
function flush() { const d = {}; if (fx.length) { d.fx = fx; fx = []; } if (dirty && (dirty === 2 || S.time - sent > .12)) { d.q = G.sq; dirty = false; sent = S.time; } if (d.fx || d.q) tell(d); }
const change = (now = false) => { dirty = now ? 2 : dirty || 1; };
function hear(d, own = false) {
  if (d.q && typeof d.q === 'object' && Array.isArray(d.q.p)) { const was = G.sq?.told || {}; if (!own) { G.sq = d.q; } const q = G.sq; turnOf(q, was); q.told = { ph: q.ph, round: q.round, b: q.bomb.s }; S.all.forEach((f, i) => { const x = !!q.p[i]?.x; if (x && !f.fell) { f.fell = f.pos.clone(); f.fellAt = S.time; } else if (!x) f.fell = null; f.dead = x; }); }
  if (Array.isArray(d.fx)) for (const e of d.fx.slice(0, 80)) if (Array.isArray(e)) seen(e);
}
// Something big happened: a new round, the clock is ringing, somebody won.
function turnOf(q, was) {
  const me = S.me, side = me.team === q.att, course = world.course; if (!course?.shut) return; course.shut(q.ph === 'buy');
  if (q.round !== was.round) { look.yaw = facing(side ? 1 : 0); look.pitch = 0; rec = [0, 0]; white = 0; big(q.round === HALF + 1 ? 'SWITCH SIDES!' : `ROUND ${q.round}`, ''); setUi({ shop: q.round < 3 || q.round === HALF + 1 }); lastBeep = 0; }
  if (q.ph !== was.ph) {
    if (q.ph === 'live') { if (getUi().shop && !touch) setTimeout(lockMouse, 30); setUi({ shop: false }); big(side ? 'SET THE CLOCK AT A OR B!' : 'GUARD A AND B!', side ? 'warn' : ''); sfx.go(); }
    if (q.ph === 'set') { big(side ? 'THE CLOCK IS SET! GUARD IT!' : 'TURN OFF THE CLOCK!', side ? 'good' : 'warn'); sfx.alarm(); audio.tempo(1.25); }
    if (q.ph === 'end') { const won = q.win === me.team; big(won ? 'ROUND WON!' : 'ROUND LOST', won ? 'good' : 'warn'); won ? sfx.win() : sfx.fired(.7); audio.tempo(1); if (q.why === 'boom') { show?.explode(q.bomb.x, q.bomb.z); near('bang', q.bomb.x, 1, q.bomb.z, 1, 200); G.shake = 1; } }
  }
}
// Shots, throws and flashes. Your own shots are drawn the moment you press, so they are skipped here.
function seen(e) {
  const [t, a, b, c, d, g, h] = e, f = S.all[a], me = S.me;
  if (t === 's' && f && [b, c, d].every(Number.isFinite)) { const gun = GUNS[f.item] || GUNS.stapler; if (f !== me || !S.eyes) { f.hand(V); show?.streak(V.x, V.y + .1, V.z, b, c, d, f.team === me.team ? '#bfe0ff' : '#ffd0c4'); if (!h) near(gun.sound, f.pos.x, f.pos.y, f.pos.z, .85, 70); if (g === 0) show?.chips(b, c, d); f.atk = .5; } }
  else if (t === 'h') { const by = S.all[b]; if (by === me) { hitMark(); d ? sfx.headk() : sfx.hitk(); } if (f === me && by) { point(by); buzz(35); near('punch', f.pos.x, f.pos.y, f.pos.z, .5, 9); } }
  else if (t === 'k' && f) { const by = S.all[b]; firedNews(by && by !== f ? by : null, f); if (by === me && f !== me) { sfx.killk(); setUi({ kill: { name: f.name, head: !!c, id: R() } }); setTimeout(() => setUi({ kill: null }), 1700); } near('chute', f.pos.x, 1, f.pos.z, .6, 30); }
  else if (t === 't' && f && [c, d, g].every(Number.isFinite)) { show?.throwIt(b, f.pos.x, f.pos.y + EYE, f.pos.z, f.yaw, f.pitch || 0, { x: c, y: d, z: g }, clamp(+h || 1, .2, 2)); near('whoosh', f.pos.x, 1, f.pos.z, 1, 18); }
  else if (t === 'f' && [a, b, c].every(Number.isFinite)) { show?.bang(a, b, c); near('flashk', a, b, c, 1, 40); const k = glare(me, a, b, c, look.yaw); if (k > .1 && S.eyes) { white = Math.max(white, k); sfx.ring(k); } }
  else if (t === 'c' && [b, c].every(Number.isFinite)) near(a === 'smoke' ? 'smoke' : 'slam', b, 1, c, 1, 30);
}
// How much a flash blinds you: not behind a wall, less if you look away.
function glare(f, x, y, z, yaw) { const { pos: p } = f, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || .01, c = world.course; if (f.dead || !c.clear(p.x, p.y + EYE, p.z, x, y + .3, z)) return 0; const a = Math.abs(angDiff(Math.atan2(dx, dz), yaw)); return (a < .75 ? 1 : a < 1.5 ? .55 : .12) * (d < 18 ? 1 : .65); }
// A sound that comes from somewhere: quieter far away, and left or right.
export function near(name, x, y, z, loud = 1, reach = 40) { const e = S.eyes || !S.seen ? S.me : S.seen, dx = x - e.pos.x, dz = z - e.pos.z, d = Math.hypot(dx, dz), v = loud * Math.max(0, 1 - d / reach) ** 1.5; if (v < .02) return; const yaw = S.eyes ? look.yaw : e.yaw, side = d < 1 ? 0 : -(dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d; audio.from(side * .85, () => sfx[name]?.(v)); }
function point(by) { const a = angDiff(Math.atan2(by.pos.x - S.me.pos.x, by.pos.z - S.me.pos.z), look.yaw); setUi({ from: { a: -a, id: R() } }); }

/* ---------- The host: a match ---------- */
function start() {
  G.sq = { ph: 'buy', round: 0, att: G.seed % 2, score: [0, 0], lost: [0, 0], bomb: { s: 'none' }, smokes: [null, null, null, null, null, null], walls: [], use: null, win: -1, why: '', end: 0, p: S.all.map(() => ({ $: CASH.start, g: 'stapler', v: 0, w: 'smoke', u: 2, r: 0, k: 0, d: 0, x: false, b: '' })) };
  const kinds = Object.keys(POWERS); S.all.forEach((f, i) => { G.sq.p[i].w = f.human ? 'smoke' : kinds[(i * 3 + G.seed) % 4]; }); G.sq.p[seat(S.me)].w = POWERS[save.power] ? save.power : 'smoke'; nextRound();
}
function nextRound() {
  const q = G.sq; q.round++; if (q.round === HALF + 1) { q.att = 1 - q.att; q.lost = [0, 0]; for (const p of q.p) Object.assign(p, { $: CASH.start, g: 'stapler', v: 0, x: true }); }
  Object.assign(q, { ph: 'buy', end: G.ct + (q.round === 1 ? TIMES.first : TIMES.buy), smokes: q.smokes.map(() => null), walls: [], use: null, win: -1, why: '' }); later = []; past = []; const n = [0, 0];
  for (const f of here()) { const p = of(f), side = f.team === q.att ? 1 : 0, [x, z] = SPAWN[side][n[side]++ % 4], { kills } = f; if (p.x) { p.g = 'stapler'; p.v = 0; } Object.assign(p, { x: false, u: POWERS[p.w].uses, r: 0, b: '' }); f.spawn(x, z, facing(side)); Object.assign(f, { kills, dead: false, dieT: 0, gcd: 0, load: 0, trig: false, blind: 0, pace: 1, pw: false, weak: 1 }); hold(f, p.g); }
  const team = here().filter(f => f.team === q.att), one = team.find(f => !f.human) && !team.some(f => f.human) ? team[(R() * team.length) | 0] : team.filter(f => f.human)[(R() * team.filter(f => f.human).length) | 0]; q.bomb = one ? { s: 'held', by: seat(one) } : { s: 'none' };
  for (const f of here()) if (!f.human) shopping(f); plan(q); change(true);
}
function shopping(f) { // computer players buy what they can pay
  const p = of(f), list = p.g === 'rifle' || p.g === 'ruler' ? [] : p.$ >= 5200 && R() < .16 ? ['ruler'] : p.$ >= 3200 ? ['rifle'] : p.$ >= 2000 && G.sq.lost[f.team] ? [R() < .6 ? 'speedy' : 'shredder'] : p.$ >= 1300 && R() < .5 ? ['speedy'] : []; for (const k of [...list, 'heavy', 'light']) buy(f, k);
}
export function buy(f, k) {
  const p = of(f); if (!p || G.sq.ph !== 'buy' || p.x) return false;
  if (Object.hasOwn(POWERS, k)) { p.w = k; p.u = POWERS[k].uses; if (f === S.me) save.power = k; change(true); return true; }
  if (Object.hasOwn(VESTS, k)) { const v = VESTS[k]; if (p.v >= v.armor || p.$ < v.price) return false; p.$ -= v.price; p.v = v.armor; change(true); return true; }
  if (!Object.hasOwn(GUNS, k)) return false; const back = p.b ? GUNS[p.b].price : 0; if (k === p.g && p.b === k) { p.$ += back; p.b = ''; p.g = 'stapler'; } else { if (k === p.g || p.$ + back < GUNS[k].price) return false; p.$ += back - GUNS[k].price; p.g = k; p.b = GUNS[k].price ? k : ''; } hold(f, p.g); f.load = 0; change(true); return true;
}
function win(team, why) {
  const q = G.sq; if (q.ph === 'end') return; Object.assign(q, { ph: 'end', win: team, why, use: null, end: G.ct + TIMES.end }); q.score[team]++; q.lost[team] = 0; for (const f of here()) { const p = of(f), won = f.team === team; p.$ = Math.min(CASH.top, p.$ + (won ? CASH.win : CASH.lose + CASH.more * Math.min(2, q.lost[1 - team]))); if (won && !p.x) f.cheer = 2; } q.lost[1 - team]++; change(true);
}
function kill(f, by, head, dx, dz) {
  const q = G.sq, p = of(f); if (p.x) return; p.x = true; p.d++; f.dead = true; f.dieT = 1.5; const i = seat(f), l = Math.hypot(dx, dz) || 1; hold(f, null); f.knock(dx / l, dz / l, head ? 9 : 7); f.downT = 99; if (q.use?.s === i) q.use = null;
  if (by && by !== f && by.team !== f.team) { by.kills++; const b = of(by); b.k++; b.$ = Math.min(CASH.top, b.$ + CASH.kill); } fx.push(['k', i, by ? seat(by) : i, head ? 1 : 0]); if (q.bomb.s === 'held' && q.bomb.by === i) q.bomb = { s: 'down', x: +f.pos.x.toFixed(1), z: +f.pos.z.toFixed(1) }; heardNoise(f.pos.x, f.pos.z, 1 - f.team, 22); change(true);
}
function tick(dt) {
  G.t += dt; const q = G.sq, ct = G.ct; if (!q) return;
  if (ct - (past.at(-1)?.t ?? -1) > .03) { past.push({ t: ct, p: S.all.map(f => (f.dead || f.empty ? null : [f.pos.x, f.pos.y, f.pos.z])) }); if (past.length > 20) past.shift(); }
  for (const f of S.all) { if (f.dieT > 0 && (f.dieT -= dt) <= 0) { f.state = 'out'; f.outT = 99; f.hide(); } if (f.blind > 0) f.blind -= dt; f.pace = q.use?.s === seat(f) ? 0 : of(f).r > ct ? 1.34 : 1; if (!f.dead && !f.empty && f.pos.y < -3) kill(f, null, false, 0, 1); }
  for (const l of [...later]) if (ct >= l.at) { later.splice(later.indexOf(l), 1); l.run(); }
  if (q.walls.length && q.walls[0].end < ct) { q.walls.shift(); change(); }
  const A = q.att, up = alive(A).length, down = alive(1 - A).length, b = q.bomb;
  if (b.s === 'down') { const f = alive(A).find(o => Math.hypot(o.pos.x - b.x, o.pos.z - b.z) < 1.3 && o.pos.y < 1); if (f) { q.bomb = { s: 'held', by: seat(f) }; near('pickup', b.x, 0, b.z, 1, 20); change(true); } }
  if (q.ph === 'buy') { if (ct >= q.end) { q.ph = 'live'; q.end = ct + TIMES.live; change(true); } }
  else if (q.ph === 'live') { if (!up && here().some(f => f.team === A)) win(1 - A, 'out'); else if (!down) win(A, 'out'); else if (ct >= q.end) win(1 - A, 'time'); }
  else if (q.ph === 'set') { if (ct >= b.at) { for (const f of here()) if (!of(f).x) { const dx = f.pos.x - b.x, dz = f.pos.z - b.z; if (Math.hypot(dx, dz) < 13) kill(f, null, false, dx, dz); } q.bomb = { ...b, s: 'boom' }; win(A, 'boom'); } else if (!down) win(A, 'out'); }
  else if (q.ph === 'end' && ct >= q.end) { if (Math.max(...q.score) >= WINS) return finish(); nextRound(); }
  if (![0, 1].every(t => here().some(f => f.team === t))) { q.score[here()[0]?.team ?? 0] = WINS; change(true); return finish('A whole team left the match.'); }
  flush();
}
function finish(why = '') { const [a, b] = G.sq.score, t = S.me.team, w = a > b ? 0 : 1; flush(); over(t === w, why || `The match ended ${Math.max(a, b)} to ${Math.min(a, b)}.`); } // everybody reads the same words

/* ---------- Buttons ---------- */
// The same for you, friends and computer players. Returns what your feet do.
function drive(f, inp, dt) {
  const q = G.sq, i = seat(f), p = q?.p[i], out = { x: inp.x || 0, z: inp.z || 0, jump: !!(f.human && !G.auto ? inp.dive : inp.jump), yaw: inp.yaw ?? f.yaw, walk: !!(inp.walk || inp.zoom) }; if (!p || p.x || f.state !== 'up' || G.state !== 'play') return { x: 0, z: 0 };
  f.zoomed = !!inp.zoom; f.quiet = out.walk;
  const b = q.bomb, side = f.team === q.att, plant = q.ph === 'live' && side && b.s === 'held' && b.by === i && inSite(f.pos.x, f.pos.z) && f.ground, stop = q.ph === 'set' && !side && b.s === 'set' && Math.hypot(f.pos.x - b.x, f.pos.z - b.z) < 1.9;
  if (inp.use && (plant || stop) && (!q.use || q.use.s === i)) { if (!q.use) { q.use = { s: i, k: plant ? 'plant' : 'stop', t: +G.ct.toFixed(2) }; change(true); } const len = plant ? TIMES.plant : TIMES.stop; if (G.ct - q.use.t >= len) { q.use = null; if (plant) { const s = inSite(f.pos.x, f.pos.z); q.bomb = { s: 'set', x: +f.pos.x.toFixed(1), z: +(f.pos.z).toFixed(1), at: +(G.ct + TIMES.fuse).toFixed(2), site: s }; q.ph = 'set'; q.end = q.bomb.at; for (const o of here()) if (o.team === f.team) of(o).$ = Math.min(CASH.top, of(o).$ + CASH.plant); plan(q); change(true); } else { q.bomb = { ...b, s: 'off' }; f.kills++; win(f.team, 'off'); } } return { ...out, x: 0, z: 0, jump: false }; }
  if (q.use?.s === i) { q.use = null; change(true); }
  if (inp.power && !f.pw && q.ph !== 'buy' && p.u > 0) power(f, p); f.pw = !!inp.power;
  gunStep(f, inp, dt, p.r > G.ct, q.ph === 'buy' ? null : shoot); return out;
}
// Shooting and reloading. It runs on the host for everybody, and in your own browser for you.
function gunStep(f, inp, dt, fast, fire) {
  const g = GUNS[f.item]; if (!g) return; f.gcd = Math.max(0, (f.gcd || 0) - dt); f.heat = Math.max(0, (f.heat || 0) - dt * 5);
  if (f.load > 0) { f.load -= dt * (fast ? 1.6 : 1); if (f.load <= 0) { f.load = 0; f.ammo = g.size; } else return; }
  if ((inp.reload && f.ammo < g.size) || f.ammo <= 0) { f.load = g.load; if (f === S.me) sfx.reload(g.load / (fast ? 1.6 : 1)); else near('reloadk', f.pos.x, 1, f.pos.z, .6, 16); return; }
  const go = inp.hit && (g.auto || !f.trig || (touch && f === S.me)); f.trig = !!inp.hit; if (!go || f.gcd > 0 || !fire) return;
  f.gcd = g.gap; f.ammo--; f.heat = Math.min(9, f.heat + 1); f.atk = .6; fire(f, inp);
}
const wide = (f, g, speed) => (g.scope && f.zoomed ? .0004 : g.wide) + g.run * clamp((speed - 1.2) / 5, 0, 1) * (f.zoomed ? .6 : 1) + (f.ground ? 0 : .07) + (g.auto ? Math.min(.016, f.heat * .0022) : 0);
function lines(f, yaw, pitch, g, speed) { const s = wide(f, g, speed); return Array.from({ length: g.pellets || 1 }, () => { const a = R() * 6.283, r = Math.sqrt(R()) * s, y = yaw + Math.cos(a) * r, p = pitch + Math.sin(a) * r; return [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; }); }
// Who stands in the way of a shot: a ball for the head and a post for the body.
function target(f, ox, oy, oz, [dx, dy, dz], max, where) {
  let best = null, t = max, head = false; for (const e of S.all) { if (e === f || e.empty || e.dead || e.team === f.team || e.state !== 'up') continue; const p = where(e); if (!p) continue; const [x, y, z] = p;
    { const lx = x - ox, ly = y + 2.03 - oy, lz = z - oz, m = lx * dx + ly * dy + lz * dz, d2 = lx * lx + ly * ly + lz * lz - m * m; if (m > 0 && d2 < .165) { const k = m - Math.sqrt(.165 - d2); if (k < t) { t = k; best = e; head = true; } } }
    { const a = dx * dx + dz * dz || 1e-6, lx = ox - x, lz = oz - z, b = lx * dx + lz * dz, c = lx * lx + lz * lz - .17, D = b * b - a * c; if (D > 0) { const k = (-b - Math.sqrt(D)) / a, h = oy + dy * k - y; if (k > 0 && k < t && h > .05 && h < 1.68) { t = k; best = e; head = false; } } } } return { best, t, head };
}
const nowAt = e => [e.pos.x, e.pos.y, e.pos.z];
function shoot(f, inp) {
  const g = GUNS[f.item], { x, y, z } = f.pos, oy = y + EYE, i = seat(f), pitch = inp.pitch ?? f.pitch ?? 0, back = f.guest ? clamp(inp.late || 0, 0, .4) : 0, old = back > .02 ? past.reduce((a, b) => (Math.abs(b.t - (G.ct - back)) < Math.abs(a.t - (G.ct - back)) ? b : a), past[0]) : null; let n = 0, sum = new Map();
  for (const d of lines(f, inp.yaw ?? f.yaw, pitch, g, Math.hypot(f.vel.x, f.vel.z))) {
    const wall = world.course.ray(x, oy, z, ...d), { best, t, head } = target(f, x, oy, z, d, wall, old ? e => old.p[seat(e)] : nowAt); if (best) { const s = sum.get(best) || { n: 0, head: false, d }; s.n += head ? g.head : g.hit; s.head ||= head; sum.set(best, s); }
    if (n++ < 4) fx.push(['s', i, +(x + d[0] * t).toFixed(1), +(oy + d[1] * t).toFixed(1), +(z + d[2] * t).toFixed(1), best ? 1 : 0, n > 1 ? 1 : 0]); }
  for (const [e, s] of sum) harm(e, f, s.n, s.head, s.d); if (f === S.me) feel(f, g); heardNoise(x, z, 1 - f.team, 45);
}
function harm(e, by, n, head, d) { const p = of(e), soak = Math.min(p.v, Math.round(n * .5)); p.v -= soak; e.stress += n - soak; e.lastHit = by; e.lastHitT = 0; if (e.brain) e.brain.hurt = { x: by.pos.x, z: by.pos.z, t: S.time }; e.kick.x += d[0] * 1.4; e.kick.z += d[2] * 1.4; e.slow = .12; fx.push(['h', seat(e), seat(by), head ? 1 : 0]); if (soak) change(); if (e.stress >= 100) { e.stress = 100; kill(e, by, head, d[0], d[2]); } }
// The kick in your own hands, sound and a line of light.
function feel(f, g) {
  sfx[g.sound](1); recoil(g.kick * 40); const k = (touch ? .55 : 1) * (f.zoomed ? .7 : 1), n = Math.min(8, f.heat), up = g.kick * k * (g.auto ? .55 + n * .1 : 1), side = g.auto ? Math.sin(f.heat * .9 + (f.ammo % 5)) * g.kick * .5 * k * Math.min(1, n / 5) : 0; look.pitch = clamp(look.pitch + up, -.9, .9); look.yaw += side; rec[0] += up; rec[1] += side; if (save.shake) G.shake = Math.max(G.shake, g.kick * 5); buzz(12);
}
function guess(f, inp) { // a friend's own browser draws the shot at once, the host decides later
  const g = GUNS[f.item], { x, y, z } = f.pos, oy = y + EYE; muzzle(V); for (const d of lines(f, inp.yaw, inp.pitch, g, Math.hypot(f.vel.x, f.vel.z)).slice(0, 5)) { const wall = world.course.ray(x, oy, z, ...d), { best, t } = target(f, x, oy, z, d, wall, nowAt); show?.streak(V.x, V.y, V.z, x + d[0] * t, oy + d[1] * t, z + d[2] * t); if (!best) show?.chips(x + d[0] * t, oy + d[1] * t, z + d[2] * t); } feel(f, g);
}

/* ---------- Powers ---------- */
function power(f, p) {
  const q = G.sq, i = seat(f), { x, y, z } = f.pos, oy = y + EYE, yaw = f.yaw, pitch = f.pitch || 0; p.u--; change(true);
  if (p.w === 'smoke') { const e = flight(x, oy, z, yaw, pitch, 17, 1), slot = q.smokes.findIndex(s => !s || s.end < G.ct), n = slot < 0 ? 0 : slot; q.smokes[n] = { x: +e.x.toFixed(1), z: +e.z.toFixed(1), t: +(G.ct + 1).toFixed(2), end: +(G.ct + 14.5).toFixed(2) }; fx.push(['t', i, 'smoke', +e.x.toFixed(1), +e.y.toFixed(1), +e.z.toFixed(1), 1]); later.push({ at: G.ct + 1, run: () => fx.push(['c', 'smoke', +e.x.toFixed(1), +e.z.toFixed(1)]) }); }
  else if (p.w === 'flash') { const e = flight(x, oy, z, yaw, pitch + .1, 19, .75), at = [+e.x.toFixed(1), +(e.y + .5).toFixed(1), +e.z.toFixed(1)]; fx.push(['t', i, 'flash', ...at, .75]); later.push({ at: G.ct + .75, run: () => { fx.push(['f', ...at]); for (const o of here()) if (!o.human && !o.dead) { const k = glare(o, ...at, o.yaw); if (k > .2) o.blind = k * 2.1; } } }); }
  else if (p.w === 'wall') { const a = Math.abs(Math.sin(yaw)) > Math.abs(Math.cos(yaw)) ? 1 : 0, d = 2.3, wx = x + (a ? Math.sign(Math.sin(yaw)) * d : 0), wz = z + (a ? 0 : Math.sign(Math.cos(yaw)) * d), slot = [0, 1, 2, 3, 4, 5, 6, 7].find(n => !q.walls.some(w => w.i === n)) ?? 0; q.walls = [...q.walls.filter(w => w.i !== slot), { i: slot, x: +wx.toFixed(1), z: +wz.toFixed(1), a, t: +G.ct.toFixed(2), end: +(G.ct + 12).toFixed(2) }]; fx.push(['c', 'wall', +wx.toFixed(1), +wz.toFixed(1)]); }
  else { p.r = +(G.ct + 6).toFixed(2); near('coffee', x, 1, z, 1, 14); }
}
export function smoky(ax, az, bx, bz) { // is there a cloud between two people?
  for (const s of G.sq?.smokes || []) { if (!s || G.ct < s.t + .2 || G.ct > s.end - .4) continue; const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = clamp(((s.x - ax) * dx + (s.z - az) * dz) / l, 0, 1), d = Math.hypot(ax + dx * t - s.x, az + dz * t - s.z); if (d < CLOUD * .82) return true; } return false;
}

/* ---------- What your own browser does every moment ---------- */
function local(dt) {
  const q = G.sq, me = S.me; if (!q || !show) return; show.update(dt, q); if (world.remote) { me.pace = q.use?.s === seat(me) ? 0 : q.p[seat(me)].r > G.ct ? 1.34 : 1; for (const f of S.all) if (f.dead && f.alive) f.zoomed = false; }
  for (const f of S.all) { if (f.empty || f.dead || f.hidden) { f.sx = null; continue; } if (f.sx == null) { f.sx = f.pos.x; f.sz = f.pos.z; f.walkd = 0; continue; } const d = Math.hypot(f.pos.x - f.sx, f.pos.z - f.sz); f.sx = f.pos.x; f.sz = f.pos.z; if (d > 2) continue; const v = d / (dt || .016); if (!f.ground || v < 4.1) { f.walkd = Math.min(f.walkd, 1); continue; } f.walkd += d; if (f.walkd > 2.3) { f.walkd = 0; near('step', f.pos.x, f.pos.y, f.pos.z, f === me ? .3 : .95, f === me ? 9 : 17); } }
  const want = me.zoomed && S.eyes && !(me.load > 0) ? 1 : 0; zoom += (want - zoom) * (1 - Math.exp(-dt * 16)); if (zoom < .01) zoom = 0; if (me.gcd <= 0 && rec[0] > 0) { const k = 1 - Math.exp(-dt * 7); look.pitch -= rec[0] * k * .8; look.yaw -= rec[1] * k * .6; rec[0] *= 1 - k; rec[1] *= 1 - k; }
  if (touch && S.eyes) helpThumbs(dt);
  white = Math.max(0, white - dt * (white > .7 ? .35 : .8)); if (dom.white) dom.white.style.opacity = S.eyes ? Math.min(1, white * 1.5) : 0;
  const b = q.bomb; if (b.s === 'set') { const left = b.at - G.ct, gap = clamp(left / 24, .13, 1); if (S.time - lastBeep > gap) { lastBeep = S.time; near('beepk', b.x, 0, b.z, .9, 46); } }
  if (q.ph === 'buy') { const n = Math.ceil(q.end - G.ct); if (n !== heardAt && n > 0 && n < 4) sfx.tick(); heardAt = n; }
}
// Thumbs are slow, so on a phone the view turns slower on a target, and follows it a little while you shoot.
let sticky = 0;
export const thumbSlow = () => (G.sq ? (1 - sticky * .45) * (1 - zoom * .5) : 1);
function helpThumbs(dt) {
  const me = S.me, p = me.pos; let best = null, off = .11; if (!me.dead) for (const e of foes(me)) { const dx = e.pos.x - p.x, dz = e.pos.z - p.z, d = Math.hypot(dx, dz), a = Math.abs(angDiff(Math.atan2(dx, dz), look.yaw)); if (a < off + .5 / (d + 2) - .04 && a < .3 && !smoky(p.x, p.z, e.pos.x, e.pos.z) && world.course.clear(p.x, p.y + EYE, p.z, e.pos.x, e.pos.y + 1.4, e.pos.z)) { off = a; best = [Math.atan2(dx, dz), Math.atan2(e.pos.y + 1.4 - p.y - EYE, d)]; } }
  sticky += ((best ? 1 : 0) - sticky) * Math.min(1, dt * 12); if (best && me.trig) { const k = 1 - Math.exp(-dt * 3.2); look.yaw += angDiff(best[0], look.yaw) * k; look.pitch += (best[1] - look.pitch) * k; }
}
// The view through your eyes, after the camera has moved.
export function eyes(dt) { const me = S.me, g = GUNS[me.item]; drawHands(dt, me, zoom, me.load > 0 && g ? 1 - me.load / g.load : 0, !!g?.scope && zoom > .75); }
export const lens = () => { const g = GUNS[S.me.item]; return 78 + ((g?.zoom || 66) - 78) * zoom; };
export const zoomed = () => zoom;

export const squad = {
  fpp: true, primary: 'shoot', theme: 'squad', squad: true, think, drive, local, colors: COLORS,
  tip: ['<b>W A S D</b> move, <b>mouse</b> aim and shoot', '<b>Right click</b> zoom, <b>R</b> reload, <b>Shift</b> walk quietly', '<b>Q</b> your power, <b>F</b> set or stop the clock', '<b>B</b> buy, before each round'],
  // Who plays with whom: friends together against the bots, or friends against each other.
  teams(seats) { const people = seats.map((s, i) => (s && s.b === undefined ? i : -1)).filter(i => i >= 0), bots = seats.map((s, i) => (s && s.b !== undefined ? i : -1)).filter(i => i >= 0), n = [0, 0], put = (i, g) => { seats[i] = { ...seats[i], g }; n[g]++; }, apart = NET.split || people.length > 4 || !bots.length; people.forEach((i, k) => put(i, apart ? k % 2 : 0)); for (const i of bots) put(i, n[0] <= n[1] ? 0 : 1); },
  setup() {
    world.prepare({ course: new Depot(scene) }); scene.fog.near = 70; scene.fog.far = 240; const sh = world.sun.shadow.camera; Object.assign(sh, { left: -30, right: 30, top: 26, bottom: -26, far: 80 }); sh.updateProjectionMatrix(); show?.dispose(); show = new Show();
    S.all.forEach((f, i) => { const s = NET.seats[i]; f.team = s?.g ?? i % 2; f.dead = false; }); suits(); Object.assign(G, { clock: .5, lastBeep: 1, sq: null }); fx = []; dirty = false; later = []; past = []; zoom = 0; white = 0; rec = [0, 0]; setUi({ shop: false, kill: null, board2: false });
  },
  clean() { show?.dispose(); show = null; hideHands(); scene.fog.near = 45; scene.fog.far = 150; const sh = world.sun.shadow.camera; Object.assign(sh, { left: -20, right: 20, top: 17, bottom: -17, far: 60 }); sh.updateProjectionMatrix(); G.sq = null; setUi({ shop: false, kill: null, board2: false }); for (const f of S.all) Object.assign(f, { dead: false, pace: 1, load: 0, zoomed: false }); },
  spots() { const n = [0, 0], a = G.seed % 2; return here().map(f => { const side = f.team === a ? 1 : 0, [x, z] = SPAWN[side][n[side]++ % 4]; return [x, z, facing(side)]; }); },
  frame(dt) { if (dt === 0 && !world.remote && !G.sq) start(); if (dt > 0 && !world.remote) flush(); }, tick, hear, fell(f) { kill(f, null, false, 0, 1); },
  // A friend's own gun, worked out in their browser. sync: the host's count wins when you stop shooting.
  mine(inp, dt) { const f = S.me, q = G.sq; if (!q || f.dead || f.state !== 'up' || G.state !== 'play' || q.use?.s === seat(f)) return; f.zoomed = !!inp.zoom; const was = f.gcd; gunStep(f, inp, dt, q.p[seat(f)].r > G.ct, q.ph === 'buy' ? null : guess); if (f.gcd > was) f.shotAt = performance.now(); },
  sync(f, c) { if (performance.now() - (f.shotAt || 0) > 600 && !(f.load > 0)) f.ammo = c.ammo; },
  rank() { const [a, b] = G.sq.score, w = a > b ? 0 : 1; for (const f of here()) f.place = f.team === w ? 1 : 4; }, watch: f => f.team === S.me.team,
  tag: f => f !== S.me && f.team === S.me.team && !f.dead,
  info() {
    const q = G.sq, me = S.me, i = seat(me), p = q?.p[i]; if (!p) return null; const g = GUNS[me.item] || GUNS[p.g], T = me.team, side = T === q.att, b = q.bomb, u = q.use, len = u?.k === 'plant' ? TIMES.plant : TIMES.stop, near2 = b.s === 'set' && Math.hypot(me.pos.x - b.x, me.pos.z - b.z) < 1.9, canPlant = q.ph === 'live' && side && b.s === 'held' && b.by === i && inSite(me.pos.x, me.pos.z), col = f => (f.team === T ? COLORS[0] : COLORS[1]);
    return { sq: { ph: q.ph, round: q.round, left: Math.max(0, Math.ceil((b.s === 'set' && q.ph === 'set' ? b.at : q.end) - G.ct)), score: [q.score[T], q.score[1 - T]], side, hp: p.x ? 0 : Math.max(1, Math.round(100 - me.stress)), armor: p.v, gun: p.g, name: g.name, ammo: me.load > 0 ? 0 : me.ammo, size: g.size, load: me.load > 0 ? Math.round((1 - me.load / g.load) * 20) / 20 : 0, cash: p.$, bought: p.b, power: p.w, uses: p.u, rush: p.r > G.ct, dead: p.x, use: u ? { k: u.k, t: Math.round(clamp((G.ct - u.t) / len, 0, 1) * 25) / 25, me: u.s === i, mate: S.all[u.s]?.team === T } : null, prompt: p.x || u ? '' : canPlant ? 'plant' : near2 && !side && q.ph === 'set' ? 'stop' : '', carry: b.s === 'held' && b.by === i, bomb: b.s, site: b.site || '', zoom: g.scope && me.zoomed && !(me.load > 0),
      team: S.all.map((f, k) => (f.empty ? null : { n: f.name.split(',')[0], mine: f.team === T, me: f === me, x: q.p[k].x, k: f.kills, d: q.p[k].d, $: f.team === T ? q.p[k].$ : -1, g: f.team === T ? GUNS[q.p[k].g]?.name : '', w: q.p[k].w, clock: b.s === 'held' && b.by === k && f.team === T, c: col(f), human: f.human })).filter(Boolean), why: q.why, win: q.ph === 'end' ? q.win === T : null, all: WINS } };
  },
  // Wishes from the shop. A friend's wishes come here through the room.
  ask(f, m) { if (!m || typeof m !== 'object') return; if (m.a === 'buy') buy(f, String(m.k)); else if (m.a === 'power' && Object.hasOwn(POWERS, String(m.k))) buy(f, String(m.k)); },
  note: () => ({ sq: G.sq && { ...G.sq, told: undefined } }), take(n) { if (n?.sq && Array.isArray(n.sq.p)) { G.sq = n.sq; turnOf(G.sq, {}); G.sq.told = { ph: n.sq.ph, round: n.sq.round, b: n.sq.bomb.s }; S.all.forEach((f, i) => { f.dead = !!n.sq.p[i]?.x; }); if (n.sq.ph !== 'buy') look.yaw = S.me.yaw; } },
  // You are the host now: everybody keeps what they have.
  carry() { const q = G.sq; if (!q) return start(); fx = []; later = []; past = []; for (const f of S.all) Object.assign(f, { gcd: .3, load: 0, trig: false, blind: 0, pw: false, dieT: f.dead && f.alive ? .3 : 0 }); if (q.ph === 'live' || q.ph === 'set') plan(q); change(true); },
  // Somebody comes in the middle and takes over a computer player, or leaves and gives them back.
  free() { const n = [0, 1].map(t => here().filter(f => f.human && f.team === t).length), bots = S.all.map((f, i) => i).filter(i => !S.all[i].human && !S.all[i].empty && S.all[i].team !== undefined); return bots.sort((a, b) => (NET.split ? n[S.all[a].team] - n[S.all[b].team] : n[S.all[b].team] - n[S.all[a].team]) || S.all[a].dead - S.all[b].dead)[0] ?? -1; },
  reseat(f, s) { f.team = s.g ?? f.team ?? 0; const { state } = f; suits([f]); f.state = state; f.brain ||= { t: 0 }; }
};
// Vests in the color of your own team, or of the other one.
function suits(list = S.all) { const mine = S.me.team; for (const f of list) { const s = NET.seats[S.all.indexOf(f)]; if (s) { const { guest } = f; dress(f, s, f === S.me, COLORS[f.team === mine ? 0 : 1]); f.guest = guest; } } }
export function askSquad(m) { if (NET.role === 'guest') NET.guest.say({ t: 'ask', ...m }); else squad.ask(S.me, m); }
export function shopKeys(code) { const n = +code.slice(5); if (G.sq?.ph !== 'buy' || !(n >= 1 && n <= 6) || !getUi().shop) return false; order(KEYS[n - 1]); return true; }
export function order(k) { const p = of(S.me); if (!p) return; const price = GUNS[k]?.price ?? VESTS[k]?.price ?? 0, back = p.b && GUNS[k] ? GUNS[p.b].price : 0, sell = k === p.b; if (!POWERS[k] && !sell && (p.$ + back < price || (VESTS[k] && p.v >= VESTS[k].armor) || (GUNS[k] && p.g === k))) return sfx.no(); sfx.coin(); if (POWERS[k]) save.power = k; askSquad({ a: 'buy', k }); }
export function openShop2(on) { if (G.sq?.ph !== 'buy' && on) { news('You can only buy before a round.'); return; } sfx.click(); setUi({ shop: on }); }
