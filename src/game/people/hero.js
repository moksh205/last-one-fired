// How you move in the open cities: running, climbing any wall, swinging on a phone cord and falling
// a very long way. Like the other moves it only needs your buttons and a few small facts about you,
// so a friend's browser can work it out ahead of the host.
//   last: 1 while you hold on to a wall. wr: a short wait before the next cord. rope: the cord.
import { NONE } from '../world/World.js';
import { angDiff } from '../core/util.js';
import { pace } from './gait.js';

export const FEEL = {
  hero: { run: 9.4, jump: 11, grav: 23, climb: 10.5, swing: true, hard: -22, fall: -48 },
  gold: { run: 8, jump: 10, grav: 24, climb: 5.6, swing: false, hard: -21, fall: -42 }
};
const PAD = .42, REEL = 17, TOP = 31;

function letGo(f, up = true) { const v = f.vel; f.rope = null; f.wr = .14; if (up) { v.x *= 1.07; v.z *= 1.07; v.y = Math.min(17, Math.max(v.y, 2) + 3.4); } }
// Throws the cord. The real end sits on a building, but you swing around a point nearly straight
// above your path. Otherwise every swing would end in a wall.
function throwCord(f, c, ix, iz) {
  const p = f.pos, v = f.vel, l = Math.hypot(ix, iz), h = Math.hypot(v.x, v.z); let dx = Math.sin(f.yaw), dz = Math.cos(f.yaw); if (l > .2) { dx = ix / l; dz = iz / l; } else if (h > 3) { dx = v.x / h; dz = v.z / h; }
  const a = c.hook(p, dx, dz, h); if (!a) return false;
  const rx = a.x - p.x, rz = a.z - p.z, along = Math.max(7, rx * dx + rz * dz), sx = rx - dx * (rx * dx + rz * dz), sz = rz - dz * (rx * dx + rz * dz), px = p.x + dx * along + sx * .22, pz = p.z + dz * along + sz * .22;
  const far = Math.hypot(px - p.x, a.y - p.y, pz - p.z), under = Math.max(0, c.ground(px, pz, p.y)), want = Math.min(24, far * .8, a.y - under - 2.7); if (want < 4.5) return false;
  f.rope = { x: a.x, y: a.y, z: a.z, px, pz, len: far, want }; if (h < 7) { v.x += dx * 5; v.z += dz * 5; } return true;
}
function swing(f, c, ix, iz, dt) {
  const r = f.rope, p = f.pos, v = f.vel; r.len = Math.max(r.want, r.len - REEL * dt); v.y -= 21 * dt;
  const h = Math.hypot(v.x, v.z) || .01, was = v.length(), push = was < 21 ? 12 : 3; v.x += ((v.x / h) * .5 + ix * .9) * push * dt; v.z += ((v.z / h) * .5 + iz * .9) * push * dt;
  let x = p.x + v.x * dt, y = p.y + v.y * dt, z = p.z + v.z * dt; const dx = x - r.px, dy = y - r.y, dz = z - r.pz, d = Math.hypot(dx, dy, dz) || .01;
  if (d > r.len) { const k = r.len / d, nx = dx / d, ny = dy / d, nz = dz / d, out = v.x * nx + v.y * ny + v.z * nz; x = r.px + dx * k; y = r.y + dy * k; z = r.pz + dz * k; if (out > 0) { v.x -= nx * out; v.y -= ny * out; v.z -= nz * out; const now = v.length() || .01; v.multiplyScalar(1 + .55 * (Math.min(was, TOP) / now - 1)); } }
  const s = v.length(); if (s > TOP) v.multiplyScalar(TOP / s);
  const ahead = (dx * v.x + dz * v.z) / (Math.hypot(v.x, v.z) || 1); if ((v.y > 0 && (ahead > r.len * .8 || dy > -r.len * .35)) || dy > -.8) letGo(f);
  return [x, y, z];
}

// Does this jump end on a roof? Then you want to land there, not swing away. far: seconds to look ahead.
function roofAhead(f, c, grav, far) {
  const p = f.pos, v = f.vel; let y0 = p.y;
  for (let t = .06; t <= far; t += .06) { const x = p.x + v.x * t, z = p.z + v.z * t, y = p.y + v.y * t - grav * t * t / 2, g = c.ground(x, z, y0); if (g > 1.5 && y <= g + .05) return true; if (y < .3) return false; if (c.wallAt(x, z, y, 0)) return true; y0 = y; }
  return false;
}
export function cityWalk(f, dt, world, inp) {
  const c = world.course, K = FEEL[c.kind], p = f.pos, v = f.vel, l = Math.hypot(inp.x, inp.z), q = l > 1 ? 1 / l : 1, ix = inp.x * q, iz = inp.z * q, run = K.run * (f.pace || 1) * (f.slow > 0 ? .6 : 1), tap = !!inp.jump && !f.held;
  f.held = !!inp.jump; f.act = ''; f.want = tap ? .13 : Math.max(0, (f.want || 0) - dt); if (!f.ground && v.y > 2) f.want = 0; if (tap && !f.ground && f.air < .1 && v.y <= 0 && !f.rope && f.last !== 1) f.ground = true; /* a moment too late still counts */ f.wr = Math.max(0, f.wr - dt); f.kick.multiplyScalar(Math.exp(-dt * 6)); let y = null, x, z, turn = l > .15 ? Math.atan2(ix, iz) : null;

  if (inp.zip && K.swing && !f.ground) { const a = l > .2 ? Math.atan2(ix, iz) : f.yaw; f.rope = null; f.last = 0; v.set(Math.sin(a) * 25, Math.max(v.y, 0) * .4 + 5.5, Math.cos(a) * 25); f.wr = .2; f.yaw = a; }
  if (f.ground) {
    f.rope = null; f.last = 0; const e = 1 - Math.exp(-dt * 11); v.x += (ix * run - v.x) * e; v.z += (iz * run - v.z) * e;
    if (f.want > 0 && f.grip > .4) { v.y = K.jump; f.ground = false; f.hop = true; f.want = 0; f.air = 1; }
  } else {
    const w = f.rope || f.wr > .16 || f.crook ? null : c.wallBy(p.x, p.z, p.y), into = w ? -(ix * w.nx + iz * w.nz) : 0;
    if (w && (f.last === 1 || into > .3)) { // on a wall
      if (tap && into <= .3) { v.set(w.nx * 7.5 + ix * 2, 9.8, w.nz * 7.5 + iz * 2); f.last = 0; f.wr = .3; f.hop = true; turn = Math.atan2(w.nx, w.nz); }
      else {
        if (tap) { v.y = 12.5; f.hop = true; } // Space while you push into the wall: a leap up
        if (f.last !== 1) { v.y = Math.min(15, Math.max(v.y, Math.hypot(v.x, v.z) * .5)); f.last = 1; } f.act = 'crawl';
        const tx = -w.nz, tz = w.nx, side = ix * tx + iz * tz, edge = w.b.top - p.y < 1.15 && into > .25, goal = into > .15 ? into * K.climb : into < -.4 ? -K.climb * .8 : 0; v.y += ((edge ? 7.4 : goal) - v.y) * (1 - Math.exp(-dt * 8));
        v.x = tx * side * K.climb * .6 - w.nx * (edge ? 5 : 1.5); v.z = tz * side * K.climb * .6 - w.nz * (edge ? 5 : 1.5); turn = Math.atan2(-w.nx, -w.nz);
      }
    } else {
      f.last = 0;
      if (!f.rope && f.held && K.swing && f.wr <= 0 && (tap || v.y < 1.5) && p.y > 1.4 && (Math.hypot(v.x, v.z) > run * 1.35 || !roofAhead(f, c, K.grav, tap ? .4 : 1.3))) throwCord(f, c, ix, iz);
      if (f.rope) f.want = 0; if (f.rope && !f.held) letGo(f);
      if (f.rope) { f.act = 'swing'; [x, y, z] = swing(f, c, ix, iz, dt); turn = Math.atan2(v.x, v.z); }
      else {
        const h = Math.hypot(v.x, v.z), go = Math.max(run * .96, Math.min(h, TOP)), e = 1 - Math.exp(-dt * (h > run * 1.3 ? 1.7 : 5)); if (l > .1) { v.x += (ix * go - v.x) * e; v.z += (iz * go - v.z) * e; } else { const k = Math.exp(-dt * (h > run ? .3 : 1.2)); v.x *= k; v.z *= k; }
        v.y = Math.max(K.fall, v.y - K.grav * dt); if (v.y < -13) f.act = 'fall';
        // Hay pulls you in when you leap from high up.
        if (v.y < -9) for (const a of c.hay) { const gx = a.x - p.x, gz = a.z - p.z, d = Math.hypot(gx, gz), left = p.y - a.y; if (d > 9 || left < 1 || left > 60) continue; const t = Math.max(.12, left / -v.y); v.x += (gx / t - v.x) * Math.min(1, dt * 5); v.z += (gz / t - v.z) * Math.min(1, dt * 5); break; }
      }
    }
  }

  if (y === null) { x = p.x + (v.x + f.kick.x) * dt; z = p.z + (v.z + f.kick.z) * dt; }
  f.moved = Math.hypot(v.x + f.kick.x, v.z + f.kick.z); const ride = f.ground && c.carry(p.x, p.z, p.y); if (ride) { x += ride[0] * dt; z += ride[1] * dt; }
  const wx = x, wz = z; [x, z] = c.block(x, z, y ?? p.y, PAD);
  if (f.rope && c.bumped && Math.hypot(wx - x, wz - z) > .01) { f.rope = null; f.wr = 0; f.last = 1; v.y = Math.max(v.y, Math.hypot(v.x, v.z) * .5); y = p.y; } // swung into a wall: keep running, up
  f.went = Math.hypot(x - p.x, z - p.z) / dt; const floor = c.ground(x, z, p.y), under = c.under; p.x = x; p.z = z;
  if (f.ground && floor !== NONE && p.y - floor < .55) { p.y = floor; v.y = 0; }
  else if (p.y > floor + .01 || v.y > 0) {
    f.ground = false; p.y = y ?? p.y + v.y * dt;
    if (v.y <= 0 && p.y <= floor) {
      p.y = floor; const hit = v.y; f.rope = null; f.last = 0;
      if (under?.bounce && hit < -4) { v.y = under.bounce; f.boing = true; } else { v.y = 0; f.ground = true; if (under?.soft) f.soft = hit < -14; else if (hit < K.hard) f.slam = true; }
    }
  } else { p.y = floor; v.y = 0; f.ground = true; }
  f.air = f.ground ? 0 : (f.air || 0) + dt; if (f.ground) f.base = p.y;
  if (turn !== null && (f.atk || 0) <= .2) f.yaw += angDiff(turn, f.yaw) * (1 - Math.exp(-dt * 13));
  f.phase += dt * (f.act === 'crawl' ? 3 + Math.min(8, Math.abs(v.y)) * 2.1 : pace(f.moved));
}

// Poses for the air: hanging on the cord, climbing, and spreading your arms on the way down.
export function cityPose(f, P, set, time) {
  const s = Math.sin(f.phase * 1.1), c = Math.cos(f.phase * 1.1), up = Math.max(-1, Math.min(1, f.vel.y / 12));
  if (f.act === 'swing') { set(8, -.12, 2.62, .16); set(7, -.3, 2.15, .02); set(6, .5, 1.5, -.35); set(5, .5, 1.62, -.1); for (const [i, k] of [[9, .3], [10, .75], [11, .12], [12, .5]]) { P[i][2] += -up * k * .9 + (i < 11 ? .25 : -.1); P[i][1] += Math.abs(up) * k * .3 + (i < 11 ? .2 : 0); } return true; }
  if (f.act === 'crawl') { set(6, .34, 2.2 + s * .22, .42); set(5, .5, 1.8 + s * .1, .22); set(8, -.34, 2.2 - s * .22, .42); set(7, -.5, 1.8 - s * .1, .22); P[9][1] += .28 - s * .2; P[9][2] += .3; P[9][0] += .14; P[10][1] += .32 - s * .26; P[10][2] += .22; P[11][1] += .28 + s * .2; P[11][2] += .3; P[11][0] -= .14; P[12][1] += .32 + s * .26; P[12][2] += .22; return true; }
  if (f.act === 'fall') { const w = Math.sin(time * 11) * .05; set(6, .98, 1.72 + w, .1); set(5, .66, 1.62, 0); set(8, -.98, 1.72 - w, .1); set(7, -.66, 1.62, 0); P[9][2] -= .16; P[10][2] -= .55; P[10][1] += .3 + w; P[11][2] -= .05; P[12][2] -= .4; P[12][1] += .16 - w; return true; }
  return false;
}
