// How the computer players of Shift Wars think. They only know what they can see and hear: walls and
// smoke hide you, footsteps and shots give you away. Each returns the same buttons a person has.
import { G, S, seat, tough } from '../core/state.js';
import { world } from '../core/stage3d.js';
import { R, pick, clamp, angDiff } from '../core/util.js';
import { GUNS } from './guns.js';
import { HOLD, SITES, spot, inSite } from './map.js';
import { smoky, foes, EYE, TIMES } from '../modes/squad.js';

let P = null; // the plan of this round: where the attackers go, and who guards what
const WAYS = { A: [[[2.4, 20], [2.5, 14]], [[8, 19.6], [11.5, 17.6], [14, 12.6], [15.5, 7.6]], [[15, 19], [15, 14.4], [15, 7.6]]], B: [[[25, 19.5], [28.2, 14.4]], [[23.5, 15.6], [20.5, 15.6], [17.6, 12.4]], [[15, 19], [17, 13.6], [18, 9]]] };
const clock = () => G.ct, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bot = f => !f.human || G.auto;
// Called when a round starts, and again when the clock is set.
export function plan(q) {
  const team = S.all.filter(f => !f.empty && f.team === q.att), guard = S.all.filter(f => !f.empty && f.team !== q.att), site = q.bomb.site || pick(['A', 'B']); P = { site, at: clock(), known: [null, null], moved: false };
  const pals = team.some(f => f.human), wait = R() < .3 ? 6 + R() * 10 : R() * 2.5; team.filter(bot).forEach((f, i) => { Object.assign(f.brain, { job: 'attack', site, way: pick(WAYS[site]).map(spot), leg: 0, wait: wait + i * .5 + (pals ? 1 : 0), post: null }); });
  let a = 0, b = 0; guard.filter(bot).forEach((f, i) => { const s = a <= b ? (a++, 'A') : (b++, 'B'); Object.assign(f.brain, { job: 'guard', site: s, post: post(s === 'A' && i % 4 === 2 && R() < .5 ? 'mid' : s, guard), wait: 0 }); });
}
function post(k, team) { const free = HOLD[k].filter(h => !team.some(f => f.brain?.post?.h === h)), h = pick(free.length ? free : HOLD[k]), [c, r, lc, lr] = h; return { ...spot([c, r]), look: spot([lc, lr]), h }; }
// A sound that a team can hear: they turn to it, and remember the place.
export function heardNoise(x, z, team, reach) { for (const f of S.all) if (!f.human && !f.empty && !f.dead && f.team === team && Math.hypot(f.pos.x - x, f.pos.z - z) < reach * (.4 + R() * .5) && f.brain) f.brain.noise = { x: x + (R() - .5) * 5, z: z + (R() - .5) * 5, t: S.time }; }

function sees(f, e, wideEye) {
  const p = f.pos, o = e.pos, d = flat(p, o); if (d > 58) return 0; const a = Math.abs(angDiff(Math.atan2(o.x - p.x, o.z - p.z), f.yaw)); if (a > (wideEye || d < 3 ? 2.9 : 1.05)) return 0; if (smoky(p.x, p.z, o.x, o.z) && d > 2.5) return 0;
  const c = world.course, y = p.y + EYE; return c.clear(p.x, y, p.z, o.x, o.y + 1.15, o.z) ? 2 : c.clear(p.x, y, p.z, o.x, o.y + 2.02, o.z) ? 1 : 0;
}
export function think(f, dt) {
  const q = G.sq, b = f.brain, out = { x: 0, z: 0, yaw: f.yaw, pitch: f.pitch || 0 }; if (!q || f.dead || f.state !== 'up') return out; if (!P || !b.job) plan(q); const i = seat(f), me = q.p[i], skill = clamp(tough(), .35, 1.5), g = GUNS[f.item] || GUNS.stapler, p = f.pos, T = f.team, attack = T === q.att, time = S.time;
  if (f.blind > 0) { b.foe = null; out.x = Math.sin(time * 5 + i) * .8; out.z = Math.cos(time * 4 + i) * .8; out.hit = f.blind > .6 && R() < .1; b.react = -.2; return out; }
  // Look around.
  b.eye = (b.eye || 0) - dt; if (b.eye <= 0) {
    b.eye = .08 + R() * .07; const alert = b.hurt && time - b.hurt.t < 1.2; let best = null, s = 1e9; for (const e of foes(f)) { const v = sees(f, e, alert || b.foe === e); if (!v) continue; const d = flat(p, e.pos) + (e === b.foe ? -6 : 0) + (v === 1 ? 4 : 0); if (d < s) { s = d; best = e; b.part = v; } }
    if (best !== b.foe) { b.foe = best; b.react = 0; } if (best) { b.last = { x: best.pos.x, z: best.pos.z, t: time }; P.known[T] = { x: best.pos.x, z: best.pos.z, t: time, n: (time - (P.known[T]?.t ?? -9) < 3 ? P.known[T].n : 0) + 1 }; }
  }
  const e = b.foe && !b.foe.dead ? b.foe : null; let gx = null, gz = null, want = null, quiet = false; b.react = (b.react || 0) + dt;

  // Where to go.
  const bomb = q.bomb, buyT = q.ph === 'buy', known = P.known[T];
  if (buyT) { if (!attack && b.post) { gx = b.post.x; gz = b.post.z; } else want = attack ? Math.PI : 0; }
  else if (q.ph === 'set') {
    if (!attack) { gx = bomb.x; gz = bomb.z; if (flat(p, bomb) < 1.4) { gx = null; if (!e || q.bomb.at - clock() < TIMES.stop + 1.5) { if (!q.use || q.use.s === i) { out.use = true; out.pitch = -.5; if (!(q.use?.s === i) || clock() - q.use.t < TIMES.stop) return out; } } } }
    else { if (!b.post || b.guardOf !== bomb.site) { b.guardOf = bomb.site; b.post = post(bomb.site, S.all); } if (flat(p, bomb) > 13 || flat(p, b.post) > 1.2) { gx = b.post.x; gz = b.post.z; } }
  } else if (attack) {
    const mine = bomb.s === 'held' && bomb.by === i, s = SITES[P.site], since = clock() - P.at - 14;
    if (bomb.s === 'down' && !S.all.some(o => o !== f && !o.dead && !o.empty && o.team === T && !o.human && flat(o.pos, bomb) < flat(p, bomb))) { gx = bomb.x; gz = bomb.z; }
    else if (mine && inSite(p.x, p.z) && !e) { out.use = true; out.pitch = -.5; return out; }
    else if (since < b.wait && clock() < q.end - 55) { const w = b.way[0]; if (flat(p, w) > 7) { gx = w.x; gz = w.z; } quiet = true; }
    else if (b.leg < b.way.length) { const w = b.way[b.leg]; gx = w.x; gz = w.z; if (flat(p, w) < 2.2) b.leg++; if (clock() > q.end - 30) b.leg = b.way.length; }
    else { const k = mine ? [0, 0] : [Math.sin(i * 2.1) * 3.2, Math.cos(i * 2.1) * 3.2]; gx = s.x + k[0]; gz = s.z + k[1]; if (flat(p, { x: gx, z: gz }) < 1) { gx = null; want = time * .5 + i * 1.6; } }
  } else {
    // Enough of them on the other side? Then help over there.
    if (known && time - known.t < 5 && known.n > 14 && !b.gone) { const s = known.x < -8 && known.z < -84 ? 'A' : known.x > 8 && known.z < -84 ? 'B' : null; if (s && s !== b.site && S.all.filter(o => !o.empty && !o.dead && o.team === T && !o.human && o.brain.site === b.site).length > 1) { b.site = s; b.post = post(s, S.all); b.gone = true; } }
    if (b.post && flat(p, b.post) > .9) { gx = b.post.x; gz = b.post.z; quiet = flat(p, b.post) < 5; }
  }
  if (q.ph === 'live' && b.gone && time - (known?.t ?? 0) > 12) b.gone = false;

  // Fight.
  if (e) {
    const o = e.pos, dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || .1; b.miss = (b.miss || 0) - dt; if (b.miss <= 0) { b.miss = .22 + R() * .3; const k = (.028 + 1.05 / (d + 7) * .3) * (1.75 - skill) * (b.react < 1 ? 1.25 : .8) * (f.vel.length() > 3 ? 1.5 : 1); b.ex = (R() + R() - 1) * k * 1.5; b.ey = (R() + R() - 1) * k; b.high = b.part === 1 || R() < .1 + skill * .22; }
    const lead = clamp(d / 220, 0, .2), tx = Math.atan2(dx + (e.vel?.x || 0) * lead, dz + (e.vel?.z || 0) * lead) + (b.ex || 0), ty = Math.atan2(o.y + (b.high ? 2 : 1.25) - (p.y + EYE), d) + (b.ey || 0), turn = (5 + skill * 7) * dt, off = angDiff(tx, f.yaw); out.yaw = f.yaw + clamp(off, -turn, turn) * (Math.abs(off) < .2 ? .55 : 1); out.pitch = (f.pitch || 0) + (ty - (f.pitch || 0)) * Math.min(1, dt * 12);
    const ready = b.react > .52 - skill * .24 + Math.min(.2, d * .006), on = Math.abs(off) < .045 + .5 / d; b.burst = (b.burst || 0) - dt; if (b.burst < -.24 - d * .006) b.burst = g.auto ? .3 + R() * .45 : .1; out.hit = ready && on && (b.burst > 0 || d < 9) && (g.auto || !f.trig); out.zoom = !!g.scope && d > 9; if (g.scope && !(b.react > .5)) out.hit = false;
    b.side = (b.side || 0) - dt; if (b.side <= 0) { b.side = .35 + R() * .7; b.dir = R() < .4 ? 0 : R() < .5 ? -1 : 1; } const s = b.dir * (g.pellets ? .5 : 1), go = g.pellets && d > 7 ? 1 : d > 34 && !g.scope ? .4 : f.stress > 62 && !g.pellets ? -.6 : 0; out.x = (dz / d) * s + (dx / d) * go; out.z = (-dx / d) * s + (dz / d) * go; if (out.hit && !g.pellets && d > 8) { out.x *= .2; out.z *= .2; }
    if (me.u > 0 && me.w === 'wall' && f.stress > 45 && d > 7 && R() < dt * 2) out.power = true; if (me.u > 0 && me.w === 'rush' && R() < dt) out.power = true; if (f.ammo <= 0 || f.load > 0) { const w = world.course.step(p.x, p.z, ...(b.post ? [b.post.x, b.post.z] : [p.x - dx, p.z - dz])); if (w) { const l = Math.hypot(w.x, w.z) || 1; out.x = w.x / l; out.z = w.z / l; } }
    return unstick(f, b, out, dt);
  }
  if (f.ammo < g.size * .45 && !(f.load > 0)) out.reload = true;
  // Walk, and look where trouble may come from.
  if (gx !== null) { const w = world.course.step(p.x, p.z, gx, gz); if (w) { const l = Math.hypot(w.x, w.z) || 1, slow = quiet || (l < .8 && flat(p, { x: gx, z: gz }) < 1) ? .9 : 1; out.x = (w.x / l) * slow; out.z = (w.z / l) * slow; out.walk = quiet; want ??= Math.atan2(w.x, w.z); } }
  else if (b.post && want === null) want = Math.atan2(b.post.look.x - p.x, b.post.look.z - p.z) + Math.sin(time * .7 + i * 2) * .3;
  const near = b.hurt && time - b.hurt.t < 1.6 ? b.hurt : b.last && time - b.last.t < 2.2 ? b.last : b.noise && time - b.noise.t < 1.8 ? b.noise : null; if (near) want = Math.atan2(near.x - p.x, near.z - p.z);
  if (want !== null) { const off = angDiff(want, f.yaw); out.yaw = f.yaw + clamp(off, -dt * (near ? 9 : 5.5), dt * (near ? 9 : 5.5)); } out.pitch = (f.pitch || 0) * Math.exp(-dt * 6);
  // Powers before going in, or when somebody comes.
  if (me.u > 0 && !buyT) { const s = SITES[attack ? P.site : b.site || 'A'], d = flat(p, s); b.pow = (b.pow ?? 1) - dt; if (attack && q.ph === 'live' && b.leg >= b.way.length - 1 && d < 24 && d > 9 && b.pow <= 0) { if (me.w === 'rush' || Math.abs(angDiff(Math.atan2(s.x - p.x, s.z - p.z), f.yaw)) < .5) { out.power = true; out.pitch = me.w === 'smoke' ? .22 : .16; b.pow = 5 + R() * 6; } } else if (!attack && near && time - near.t < .5 && b.pow <= 0 && me.w !== 'rush') { out.power = Math.abs(angDiff(Math.atan2(near.x - p.x, near.z - p.z), f.yaw)) < .4; out.pitch = .12; if (out.power) b.pow = 7 + R() * 5; } else if (!attack && q.ph === 'set' && me.w === 'rush' && d > 14) out.power = true; }
  return unstick(f, b, out, dt);
}
function unstick(f, b, out, dt) { if (Math.hypot(out.x, out.z) > .4 && (f.went || 0) < .7) { b.stuck = (b.stuck || 0) + dt; if (b.stuck > .5) { b.stuck = 0; b.free = .5; b.fs = R() < .5 ? -1 : 1; } } else b.stuck = 0; if ((b.free = (b.free || 0) - dt) > 0) { [out.x, out.z] = [out.z * b.fs - out.x * .3, -out.x * b.fs - out.z * .3]; } return out; }
