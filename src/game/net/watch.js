// What a friend's browser does: draw the host's pictures smoothly, and move your own
// person right away instead of waiting for the host to answer.
import * as THREE from 'three';
import { unpack, packKeys, KINDS, STATES } from './snapshot.js';
import { G, S, NET } from '../core/state.js';
import { world, bits, scene } from '../core/stage3d.js';
import { angDiff, clamp } from '../core/util.js';
import { input } from '../core/input.js';
import { Fighter } from '../people/Fighter.js';
import { WARN, SOLID, FALLING, NONE } from '../world/World.js';
import { hud, roster, puff, gustBits, stinkBits } from '../fx.js';
import { GEO, INFO, thing, disc, dropItem, hold, hudWeapon } from '../weapons.js';
import { RULES } from '../modes/index.js';

const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
let W = null; // the pictures and clocks of this round
export function startWatching() { W = { snaps: [], off: null, rt: null, jit: 4, lag: 60, last: performance.now(), slow: false, log: [], sent: 0, was: {}, ct: null, own: null }; }
export function stopWatching() { W = null; }
export const watchState = () => W;
// The last thing the host showed, for when you take over (see handover.js).
export function lastPictures() {
  if (!W) return {}; const q = W.snaps, last = q.at(-1), fresh = performance.now() - W.last < 700; if (!fresh) W.own = null;
  if (last) show(last, last, 0, .016, last); return { last, before: q.at(-2) || W.prev, own: W.own };
}

export function picture(b) {
  const s = NET.live && W && unpack(b); if (!s || s.round !== NET.round) return;
  const now = performance.now(), off = now - s.t, q = W.snaps; W.last = now;
  // A new stage of Full Shift starts its clock again.
  if (q.length && s.ct < q.at(-1).ct - 2 && s.t > q.at(-1).t) { q.length = 0; W.ct = null; W.own = null; }
  W.off = W.off === null || off < W.off ? off : W.off + (off - W.off) * .015; W.jit += (Math.max(0, off - W.off) - W.jit) * .08; W.lag += (clamp(42 + W.jit * 2.2, 45, 200) - W.lag) * .1;
  let i = q.length; while (i > 0 && q[i - 1].t > s.t) i--; if (!i || q[i - 1].t !== s.t) q.splice(i, 0, s); if (q.length > 60) q.shift();
}

export function watch(dt, now) {
  if (!W) return;
  S.time += dt; buttons(dt, now);
  const q = W.snaps, slow = now - W.last > 1500, rule = RULES[G.kind];
  if (q.length) {
    const newest = q.at(-1), want = now - W.off - W.lag, next = (W.rt ?? want) + dt * 1000; W.rt = Math.abs(want - next) > 400 ? want : next + (want - next) * Math.min(1, dt * 5);
    while (q.length > 1 && q[1].t <= W.rt) W.prev = q.shift();
    const A = q[0], B = q[1] || A, a = B === A ? 0 : clamp((W.rt - A.t) / (B.t - A.t), 0, 1), ahead = foresee(newest, dt);
    if (world.course) { const goal = newest.ct + ahead; W.ct = W.ct === null || Math.abs(goal - W.ct) > .5 ? goal : W.ct + dt + (goal - W.ct - dt) * Math.min(1, dt * 4); G.ct = W.ct; world.course.update(W.ct); }
    show(A, B, a, dt, newest); rule.readExtra?.((a < .5 ? A : B).ex); rule.local?.(dt);
  }
  for (const s of S.stinks) stinkBits(s, dt);
  if (G.gust > 0) gustBits();
  world.update(dt, S.time); bits.update(dt, world);
  if (slow !== W.slow) hud({ spec: slow ? 'Slow connection. Waiting…' : '' }); W.slow = slow;
}

/* ---------- Your own person ---------- */
function buttons(dt, now) {
  const rule = RULES[G.kind], me = S.me; let i = G.auto && !me.empty ? rule.think(me, dt) : input(); if (G.auto && rule.jump) i = { ...i, hit: i.jump };
  const hit = !!i.hit, dive = !!i.dive; if (rule.drive) { i.seen = (W.rt || 0) | 0; rule.mine(G.auto ? { ...i, dive: i.jump } : i, dt); }
  if (now - W.sent >= 30 || hit !== W.was.hit || dive !== W.was.dive || i.emote !== W.was.emote) { W.sent = now; W.was = { hit, dive, emote: i.emote }; NET.guest.data(packKeys(++NET.n, i)); }
  W.log.push({ n: NET.n, dt, x: clamp(i.x, -1, 1), z: clamp(i.z, -1, 1), jump: !!(rule.fpp ? dive : rule.jump && hit), zip: !!(rule.open && dive && !W.press && !me.ground && me.diveCd <= .05), walk: !!(rule.drive && (i.walk || i.zoom)) }); W.press = dive; if (W.log.length > 60) W.log.shift();
}
const ghost = Object.create(Fighter.prototype);
Object.assign(ghost, { pos: new THREE.Vector3(), vel: new THREE.Vector3(), kick: new THREE.Vector3(), grip: 1, atk: 0, phase: 0 }); ghost.tumble = () => { ghost.lost = true; };

// Takes the host's last answer and plays your newer buttons on top of it.
function foresee(s, dt) {
  const rule = RULES[G.kind], i = S.all.indexOf(S.me), own = s.f[i]?.own, log = W.log; if (!own) { W.own = null; const l = log.length ? Math.min(.25, log.slice(-12).reduce((t, e) => t + e.dt, 0)) : .1; return l * .7; }
  const n = NET.n - ((NET.n - own.n) & 65535); let ahead = 0;
  ghost.pos.set(...own.pos); ghost.vel.set(...own.vel); ghost.kick.set(own.kick[0], 0, own.kick[1]); ghost.lost = false; ghost.item = S.me.item; ghost.slow = 0; ghost.yaw = 0; ghost.base = own.pos[1]; Object.assign(ghost, own.trail); ghost.rope = s.f[i].rope ? { ...s.f[i].rope } : null; ghost.pace = rule.drive ? S.me.pace ?? 1 : 1; const open = !!world.course?.city; if (open) ghost.yaw = S.me.yaw;
  const g = world.ground(ghost.pos.x, ghost.pos.z, ghost.pos.y); ghost.ground = g !== NONE && ghost.pos.y <= g + .06 && own.vel[1] <= .05; ghost.air = ghost.ground ? 0 : 1; ghost.want = 0; ghost.jw = own.trail.held;
  for (const e of log) {
    if (e.n <= n) continue; ahead += e.dt; if (G.state !== 'play' || ghost.lost || S.me.done) continue;
    ghost.walk(e.dt, world, { x: e.x, z: e.z, jump: e.jump, zip: e.zip, walk: e.walk, yaw: rule.drive ? 0 : undefined });
  }
  if (G.state === 'play' && !S.me.done) for (const o of S.all) if (o !== S.me && o.state === 'up' && !o.empty) { // do not walk into people
    const dx = ghost.pos.x - o.pos.x, dz = ghost.pos.z - o.pos.z, d = Math.hypot(dx, dz) || .01; if (d < .9 && Math.abs(o.pos.y - ghost.pos.y) < 1.2) { ghost.pos.x = o.pos.x + (dx / d) * .9; ghost.pos.z = o.pos.z + (dz / d) * .9; }
  }
  const P = ghost.pos, O = (W.own ||= P.clone()); if (O.distanceTo(P) > (open ? 7 : 3)) O.copy(P); if (open) { S.me.vel.copy(ghost.vel); S.me.act = ghost.act; S.me.rope = ghost.rope; }
  O.x += (ghost.vel.x + ghost.kick.x) * dt; O.z += (ghost.vel.z + ghost.kick.z) * dt; O.y += ghost.ground ? 0 : ghost.vel.y * dt; O.lerp(P, 1 - Math.exp(-dt * 15));
  return ahead;
}

/* ---------- Everything else ---------- */
function show(A, B, a, dt, newest) {
  const C = a < .5 ? A : B, mix = (x, y) => x + (y - x) * a, turn = (x, y) => x + angDiff(y, x) * a, all = S.all, me = S.me; let count = false;
  G.state = STATES[C.state] || 'play'; if (!world.course) G.ct = C.ct;
  all.forEach((f, i) => {
    const x = A.f[i], y = B.f[i], c = C.f[i], was = f.alive;
    if (c.s === 3) { if (!f.hidden) { f.state = 'out'; f.outT = 9; if (f.item) hold(f, null); f.hide(); } if (was !== f.alive) count = true; return; }
    if (f.hidden) f.unhide();
    const near = x.p && y.p && Math.hypot(x.p[9] - y.p[9], x.p[10] - y.p[10], x.p[11] - y.p[11]) < (world.course?.city ? 9 : 3), u = near ? x.p : c.p, w = near ? y.p : c.p, p = f.p; for (let j = 0; j < 39; j++) p[j] = u[j] + (w[j] - u[j]) * a;
    const kind = INFO[KINDS[c.item - 1]] ? KINDS[c.item - 1] : null;
    f.state = ['up', 'down', 'out'][c.s]; f.stress = Math.min(100, c.stress); f.kills = c.kills; f.diveCd = (c.cd / 100) * 1.7; f.shield = c.fl & 1; f.atk = c.fl & 4 ? .5 : 0; f.done = !!(c.fl & 8); f.yaw = near ? turn(x.yaw, y.yaw) : c.yaw; f.chute.visible = c.s === 2; if (f !== me) f.rope = c.rope || null;
    if (f.item !== kind) hold(f, kind); if (f === me && RULES[G.kind].sync) RULES[G.kind].sync(f, c); else if (f.ammo !== c.ammo) { f.ammo = c.ammo; if (f === me) hudWeapon(); }
    if (f === me && W.own && c.s === 0 && newest.f[i].own && !f.done) { // draw yourself where your buttons have already taken you
      const h = x.own && y.own && near ? [0, 1, 2].map(k => mix(x.own.pos[k], y.own.pos[k])) : c.own?.pos; if (h) { const d = [W.own.x - h[0], W.own.y - h[1], W.own.z - h[2]]; for (let j = 0; j < 39; j++) p[j] += d[j % 3]; }
    }
    f.pos.set((p[9] + p[12]) / 2, (p[10] + p[13]) / 2 - .86, (p[11] + p[14]) / 2); const g = world.ground(f.pos.x, f.pos.z, f.pos.y + .3); f.ground = g !== NONE && f.pos.y < g + .25; if (f.ground) f.base = g;
    if (c.fl & 2) { f.pf = (f.pf || 0) - dt; if (f.pf <= 0) { f.pf = .07; puff(f); } }
    f.outT = f.state === 'out' ? f.outT + dt : 0; if (was !== f.alive) count = true;
  });
  if (count) roster();

  if (C.tiles && !world.course) {
    world.tiles.forEach((t, k) => {
      const s = C.tiles[k]; if (s === t.state) return;
      if (s === FALLING && t.state < FALLING) world.dropTile(t); else if (s > FALLING && t.state < FALLING) t.state = s;
      else if (s < FALLING) { if (t.state >= FALLING) world.growTile(t); t.state = s === WARN ? WARN : SOLID; t.t = 0; }
    });
    let cut = false; world.panes.forEach((p, k) => { if (p.ok && !C.panes[k]) { p.ok = false; cut = true; } }); if (cut) world.drawPanes();
  }
  if (G.ball && C.ball) {
    const b = G.ball, s = A.ball && B.ball && A.ball.live === B.ball.live, x = s ? mix(A.ball.x, B.ball.x) : C.ball.x, y = s ? mix(A.ball.y, B.ball.y) : C.ball.y, z = s ? mix(A.ball.z, B.ball.z) : C.ball.z;
    b.vel.set((x - b.pos.x) / (dt || .016), 0, (z - b.pos.z) / (dt || .016)); if (b.vel.length() > 40) b.vel.set(0, 0, 0); b.pos.set(x, y, z); b.live = b.mesh.visible = C.ball.live; b.draw(dt);
  }
  if (C.brawl) showBrawl(A.brawl || C.brawl, B.brawl || C.brawl, C.brawl, mix, turn, dt);
}
function showBrawl(A, B, C, mix, turn, dt) {
  const by = (l, q) => l.find(z => z.id === q.id) || q, at = (l, q) => l.find(z => z.i === q.i) || q; G.dir = C.car.dir;
  for (const q of C.props) { const p = world.props[q.i]; if (!p) continue; const x = at(A.props, q), y = at(B.props, q); p.pos.set(mix(x.x, y.x), mix(x.y, y.y), mix(x.z, y.z)); p.mesh.position.copy(p.pos); p.mesh.rotation.x = turn(x.rx, y.rx); p.mesh.rotation.z = turn(x.rz, y.rz); p.mesh.visible = q.y > -40; }
  const car = world.car; car.visible = C.car.on;
  if (C.car.on) { const s = A.car.on && B.car.on && A.car.dir === B.car.dir; car.position.set(s ? mix(A.car.x, B.car.x) : C.car.x, s ? mix(A.car.y, B.car.y) : C.car.y, C.car.z); car.rotation.set(0, (C.car.dir * Math.PI) / 2, 0); }
  world.lane.visible = C.lane > 0 && Math.sin(S.time * 18) > -.3; if (C.lane) world.lane.position.set(0, .04, C.lane === 1 ? -1 : 1); G.gust = C.gust ? 1 : 0; if (C.gust) G.wind = WAYS[C.gust - 1] || WAYS[0];
  for (const i of [...S.items]) if (!C.items.some(q => q.id === i.id)) dropItem(i);
  for (const q of C.items) {
    const kind = KINDS[q.k]; if (!GEO[kind]) continue; let i = S.items.find(z => z.id === q.id); if (!i) { i = { id: q.id, kind, m: thing(kind), d: disc(), x: q.x, z: q.z, t: q.id }; S.items.push(i); }
    i.t += dt; i.m.position.set(i.x, .35 + Math.sin(i.t * 3) * .12, i.z); i.m.rotation.y = i.t * 1.6; i.d.position.set(i.x, .03, i.z);
  }
  for (const s of [...S.shots]) if (!C.shots.some(q => q.id === s.id)) { scene.remove(s.m); S.shots.splice(S.shots.indexOf(s), 1); }
  for (const q of C.shots) {
    const kind = KINDS[q.k]; if (!GEO[kind]) continue; let s = S.shots.find(z => z.id === q.id); if (!s) S.shots.push((s = { id: q.id, kind, m: thing(kind), vx: 0, vz: 0, t: 9 }));
    const x = by(A.shots, q), y = by(B.shots, q); s.m.position.set(mix(x.x, y.x), mix(x.y, y.y), mix(x.z, y.z)); s.m.rotation.set(turn(x.rx, y.rx), turn(x.ry, y.ry), turn(x.rz, y.rz));
  }
  S.stinks = C.stinks.map((s, i) => ({ x: s.x, z: s.z, puff: S.stinks[i]?.puff || 0 }));
}
