// How the bots decide what to do, one function for each mode.
// Each returns { x, z, hit, dive, jump }, the same buttons a person has.
import { world } from './core/stage3d.js';
import { SOLID, FALLING, NONE, HX } from './world/World.js';
import { G, S, human, tough } from './core/state.js';
import { R, angDiff, clamp, pick } from './core/util.js';
import { THROW, SWING } from './weapons.js';

const still = () => ({ x: 0, z: 0 });

/* ---------- Last One Fired ---------- */
const personNear = f => G.state === 'play' && S.all.some(m => m.human && m.alive && Math.hypot(m.pos.x - f.pos.x, m.pos.z - f.pos.z) < 5);
export function thinkBrawl(f, dt) {
  const b = f.brain, out = still(), skill = tough(), { all, items, shots, time } = S; if (f.state !== 'up') return out;
  b.t -= dt;
  if (b.t <= 0) {
    b.t = personNear(f) ? .14 + R() * .2 : .22 + R() * .35; let s = 1e9; b.target = null;
    for (const e of all) {
      if (e === f || !e.alive) continue;
      const after = all.filter(q => !q.human && q !== f && q.alive && q.brain.target === e).length;
      const d = Math.hypot(e.pos.x - f.pos.x, e.pos.z - f.pos.z) + R() * 3.5 + (human(e) && G.state === 'play' ? (after < Math.round(.6 + skill * 1.1) ? 1.8 - skill * 2.4 : 5) : 0) - (e.stress > 70 ? 2 : 0) + (e === f.lastHit && f.lastHitT < 3 ? -2 : 0);
      if (d < s) { s = d; b.target = e; }
    }
    b.goal = null; let n = f.stress > 55 ? 12 : 8;
    for (const i of items) { if (i.kind === 'coffee' ? f.stress < 35 : f.item) continue; const d = Math.hypot(i.x - f.pos.x, i.z - f.pos.z); if (d < n && world.safe(i.x, i.z)) { n = d; b.goal = i; } }
    b.jit = (R() - .5) * .7; b.go = R() < Math.min(1, .45 + skill * .5);
  }
  const e = b.target; let dx = 0, dz = 0, dist = 99;
  if (e && e.alive) { const c = e.centre; dx = c.x - f.pos.x; dz = c.z - f.pos.z; dist = Math.hypot(dx, dz) || 1; }
  const foe = e && human(e) && G.state === 'play';
  if (foe && dist > 1.5 && !THROW.includes(f.item) && f.item !== 'stapler') { // Come from the middle, so every hit pushes you outwards.
    const l = Math.hypot(e.pos.x, e.pos.z) || 1, w = 1.25 * Math.min(1, skill); dx -= (e.pos.x / l) * w; dz -= (e.pos.z / l) * w; dist = Math.hypot(dx, dz) || 1;
  }
  let mx = dx / dist, mz = dz / dist; const want = { stapler: 6.5, chair: 5.5, lunch: 5.5, cactus: 5.5, extinguisher: 2.8 }[f.item] || 1.3;
  if (dist < want) { const k = f.item && !SWING.includes(f.item) ? -.5 : .15; mx *= k; mz *= k; }
  if (b.goal && items.includes(b.goal) && dist > 2) { const gx = b.goal.x - f.pos.x, gz = b.goal.z - f.pos.z, g = Math.hypot(gx, gz) || 1; mx = gx / g; mz = gz / g; }
  const cs = Math.cos(b.jit || 0), sn = Math.sin(b.jit || 0), tx = mx * cs - mz * sn; mz = mx * sn + mz * cs; mx = tx;
  // Step back from a loaded keyboard or duck, and sidestep things you throw.
  if (foe && SWING.includes(e.item) && e.atkCd <= 0 && dist < 3 && b.go && f.item !== 'stapler' && b.t > .3 - skill * .12) { mx = -dx / dist; mz = -dz / dist; }
  for (const s of shots) if (s.kind !== 'staple' && human(s.by) && s.t < 1 && G.state === 'play') {
    const px = f.pos.x - s.m.position.x, pz = f.pos.z - s.m.position.z;
    if (px * s.vx + pz * s.vz > 0 && Math.hypot(px, pz) < 7 && (f.name.length + Math.round(time)) % 10 < skill * 6) { const l = Math.hypot(s.vx, s.vz) || 1, side = px * s.vz - pz * s.vx > 0 ? 1 : -1; mx = (s.vz / l) * side; mz = (-s.vx / l) * side; }
  }
  // Keep away from the edge and from tiles that are about to fall.
  const cx = -f.pos.x * .8, cz = -f.pos.z, cl = Math.hypot(cx, cz) || 1, here = world.tileAt(f.pos.x, f.pos.z);
  if (!here || here.state !== SOLID) { mx = cx / cl; mz = cz / cl; }
  else if (!world.safe(f.pos.x + mx * 1.5, f.pos.z + mz * 1.5) || !world.safe(f.pos.x + f.vel.x * .22, f.pos.z + f.vel.z * .22)) { mx = mx * .15 + cx / cl; mz = mz * .15 + cz / cl; }
  if (G.gust > 0) { mx += (cx / cl) * .8 - G.wind[0] * .4; mz += (cz / cl) * .8 - G.wind[1] * .4; }
  if (G.lane !== null && Math.abs(f.pos.z - G.lane) < 2.3) { mz = Math.sign(f.pos.z - G.lane || 1) * 1.2; mx *= .3; }
  if (Math.hypot(mx, mz) > .4 && (f.went || 0) < 1.3) f.stuck += dt; else f.stuck = Math.max(0, f.stuck - dt * 2);
  if (f.stuck > .3) { b.side = b.side || (R() < .5 ? 1 : -1); const t = mx; mx = -mz * b.side + mx * .2; mz = t * b.side + mz * .2; if (f.stuck > .8) { f.stuck = 0; b.side = 0; } }
  out.x = mx; out.z = mz;
  if (e && e.alive && b.go && e.shield <= 0) {
    const off = Math.abs(angDiff(Math.atan2(dx, dz), f.yaw)), rng = { stapler: 9.5, chair: 7.5, lunch: 8, cactus: 8, keyboard: 2.2, duck: 2.4, mop: 2.6, extinguisher: 4 }[f.item] || 1.65;
    if (dist < rng && off < 1 && R() < dt * (f.item === 'extinguisher' ? 40 : f.item === 'stapler' ? 7 + (foe ? skill * 3 : 0) : foe ? 2.5 + skill * 5 : 4)) out.hit = true;
    if (dist > 2.2 && dist < 4.2 && off < .4 && f.grip > .9 && R() < dt * (foe ? .25 + skill * .4 : .5) && world.safe(f.pos.x + Math.sin(f.yaw) * 5.5, f.pos.z + Math.cos(f.yaw) * 5.5)) out.dive = true;
  }
  return out;
}

/* ---------- Rush Hour ---------- */
export function thinkRace(f, dt) {
  const c = world.course, b = f.brain, out = still(), skill = Math.min(1.1, tough()); if (f.state !== 'up' || !c) return out;
  const { x, y, z } = f.pos, t = G.ct, floor = (px, pz) => c.ground(px, pz, y + .3) !== NONE;
  b.pace ??= .82 + skill * .1 + R() * .07; b.wish ??= x * .6 + (R() - .5) * 3; b.nerve ??= clamp(.4 + skill * .4 + (R() - .5) * .3, .25, .94);
  b.t -= dt; if (b.t <= 0) { b.t = .16 + R() * .16; b.look = R() < b.nerve; }

  // At an edge or in the air: head for the next piece of floor.
  const edge = !floor(x, z - .75) || !floor(x, z), under = f.ground && floor(x, z) ? c.under : null;
  if (edge || !f.ground) {
    let next = null, score = 1e9;
    for (const p of [...c.near(z), ...c.near(z - 5)]) {
      const far = z - (p.z + p.hz), top = c.topAt(p, p.z + p.hz); // far: how far away its front edge is
      if (p.kind !== 'floor' || far > 4.2 || z < p.z - p.hz + .3 || top > y + 1.4 || top < y - 4 || (far < .3 && (p === under || Math.abs(x - p.x) > p.hx + .4))) continue;
      if (p.on && (!p.on(t + .35) || !p.on(t + .8))) continue;
      const s = Math.max(0, Math.abs(p.x + p.vx * .6 - x) - p.hx + .5) * 1.6 + Math.max(0, far) * .3 + (b.look ? 0 : R() * 2); if (s < score) { score = s; next = p; }
    }
    if (next) {
      const px = next.x + next.vx * .55, goal = clamp(x, px - next.hx + .75, px + next.hx - .75), side = goal - x, far = z - (next.z + next.hz);
      out.x = clamp(side * 1.3, -1, 1); out.z = -1;
      if (f.ground) {
        if (Math.abs(side) > 3 && floor(x + Math.sign(side) * .8, z)) out.z = 0; // too far to the side: walk over first
        else if (!floor(x, z - .5) && far > .55) out.jump = true;
        else if (far <= .55 && Math.abs(side) > .3 && !floor(x + Math.sign(side) * .7, z - .7)) out.jump = true;
      } else if (z < next.z + next.hz - .5 && z > next.z - next.hz + 1) out.z = -.35; // land, do not fly over it
      if (!f.ground && f.vel.y < -3 && far > 1 && far < 2.6 && !floor(x, z) && f.diveCd <= 0 && R() < dt * 7 * skill) { f.yaw = Math.atan2(out.x, out.z); out.dive = true; } // save a short jump
    } else if (f.ground) out.z = floor(x, z - .45) ? -.3 : .15; // wait for the floor to come back
    if (next || f.ground) return out;
  }

  // Pick a lane that is free of walls and rolling donuts.
  let best = x, score = 1e9;
  for (let i = -6; i <= 6; i++) {
    const px = b.wish * .15 + x * .85 + i * 1.05; let s = Math.abs(px - x) * .55 + Math.abs(px - b.wish) * .12;
    if (c.wallAt(px, z - 1.3, y) || c.wallAt(px, z - 2.4, y)) s += 9;
    if (c.wallAt((px + x) / 2, z - .3, y)) s += 5;
    if (!floor(px, z)) s += 7;
    if (b.look) for (const h of c.hazards) if (h.lane !== undefined && Math.abs(h.lane - px) < 1.6 && Math.abs(z - h.z) < h.reach) { const d = z - h.at(t); if (d > -1 && d < 9) s += 6 - d * .4; }
    if (s < score) { score = s; best = px; }
  }
  const side = clamp((best - x) * 1.6, -1, 1); out.x = side; out.z = -1;
  if (Math.abs(best - x) > 1 && c.wallAt(x, z - 1.1, y)) out.z = -.15;
  const l = Math.hypot(out.x, out.z) || 1; out.x *= b.pace / l; out.z *= b.pace / l;

  if (f.ground) {
    const vx = f.vel.x * .16, vz = Math.min(-.3, f.vel.z * .16);
    if (b.look) {
      const soon = c.hazardAt(x + vx, z + vz, y, t + .16) || c.hazardAt(x, z, y, t + .2), above = !c.hazardAt(x + vx * 2, z + vz * 2, y + 1.3, t + .32);
      if (soon && above) out.jump = true;
      else if (!c.hazardAt(x, z, y, t + .3) && [.25, .35, .45].some(d => c.hazardAt(x, z - d * 6, y, t + d))) out.z = .05; // let the hammer pass
    }
    if (c.near(z).some(p => p.kind === 'wall' && !p.move && p.th < 1.2 && Math.abs(x - p.x) < p.hx + .3 && z - p.z > 0 && z - p.z < 1.25)) out.jump = true; // boxes on the belts
    if (f.pos.z > (b.bestZ ?? 99) - .02) b.stuck = (b.stuck || 0) + dt; else { b.stuck = 0; b.bestZ = f.pos.z; }
    if (b.stuck > 1.4) { b.stuck = .6; b.bestZ = f.pos.z; out.jump = R() < .5; b.wish = (R() - .5) * 8; }
  }
  return out;
}

/* ---------- Boss Says ---------- */
export function thinkSays(f, dt) {
  const s = G.says, b = f.brain, out = still(), skill = tough(); if (f.state !== 'up' || !s) return out;
  if (b.round !== s.round || b.phase !== s.phase) {
    b.round = s.round; b.phase = s.phase;
    if (s.phase === 'call') { b.wait = Math.max(.12, .75 - skill * .35 + R() * .6); b.wrong = R() < .035 + s.round * .012 * (1.5 - Math.min(1, skill)); b.spot = null; }
    if (s.phase === 'show') { b.spot = pick(s.cells.map((c, i) => i)); b.wait = R() * .8; }
  }
  b.wait -= dt; if (b.wait > 0) return out;
  const at = i => [((i % 7) - 3) * 4, (((i / 7) | 0) - 2) * 4];
  if (b.spot === null || b.spot === undefined) {
    let n = 1e9;
    s.cells.forEach((c, i) => {
      if ((c === s.color) === !!b.wrong) return;
      const [x, z] = at(i), crowd = S.all.filter(e => e !== f && e.alive && Math.hypot(e.pos.x - x, e.pos.z - z) < 2).length, d = Math.hypot(x - f.pos.x, z - f.pos.z) + crowd * 1.4 + R() * 2;
      if (d < n) { n = d; b.spot = i; }
    });
    b.ox = (R() - .5) * 1.7; b.oz = (R() - .5) * 1.7;
  }
  const [x, z] = at(b.spot ?? 17), dx = x + (b.ox || 0) - f.pos.x, dz = z + (b.oz || 0) - f.pos.z, d = Math.hypot(dx, dz);
  if (d > .35) { const k = Math.min(1, d) * (s.phase === 'show' ? .55 : 1); out.x = (dx / d) * k; out.z = (dz / d) * k; }
  if (s.phase === 'call' && d > 5 && R() < dt * .5) out.jump = true;
  // Shove somebody off a good spot.
  if (s.phase === 'call' && d < 1.2 && f.diveCd <= 0 && R() < dt * .22 * skill) { const e = S.all.find(q => q !== f && q.alive && Math.hypot(q.pos.x - f.pos.x, q.pos.z - f.pos.z) < 2.4); if (e) { f.yaw = Math.atan2(e.pos.x - f.pos.x, e.pos.z - f.pos.z); out.dive = true; } }
  return out;
}

/* ---------- Shaky Floor ---------- */
export function thinkFloor(f, dt) {
  const b = f.brain, out = still(), skill = tough(); if (f.state !== 'up') return out;
  const ok = (x, z) => world.safe(x, z), up = (x, z) => { const t = world.tileAt(x, z); return !!t && t.state < FALLING; }, { x, z } = f.pos;
  b.t -= dt;
  const here = world.tileAt(x, z);
  if (b.t <= 0 || !b.go || (b.go.r < 2.6 && !up(b.go.x, b.go.z))) {
    b.t = .14 + R() * .2 + Math.max(0, .25 - skill * .2); let best = -1e9; b.go = null;
    for (let a = 0; a < 16; a++) for (const r of [2, 4]) {
      const an = (a / 16) * 6.283 + (b.turn || 0), dx = Math.sin(an), dz = Math.cos(an), px = x + dx * r, pz = z + dz * r; if (!ok(px, pz)) continue;
      let s = R() * (2.2 - Math.min(1.2, skill)); const gap = !up(x + (dx * r) / 2, z + (dz * r) / 2);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (ok(px + i * 2, pz + j * 2)) s += .55;
      for (const e of S.all) if (e !== f && e.alive && Math.hypot(e.pos.x - px, e.pos.z - pz) < 3) s -= .5;
      s += (dx * f.vel.x + dz * f.vel.z) * .1 - (gap ? 1.6 : 0) - (Math.abs(px) > HX - 2 ? .6 : 0);
      if (s > best) { best = s; b.go = { x: px, z: pz, r, dx, dz, gap }; }
    }
    b.turn = R() * .39;
  }
  if (!b.go) { // nothing near: jump towards the closest floor
    let n = 1e9; for (const t of world.tiles) if (t.state === SOLID) { const d = Math.hypot(t.x - x, t.z - z); if (d > 1 && d < n) { n = d; b.go = { x: t.x, z: t.z, r: d, dx: (t.x - x) / d, dz: (t.z - z) / d, gap: true }; } }
    if (!b.go) return out;
  }
  const dx = b.go.x - x, dz = b.go.z - z, d = Math.hypot(dx, dz) || 1; out.x = dx / d; out.z = dz / d;
  if (f.ground && !up(x + out.x * 1.05, z + out.z * 1.05) && up(b.go.x, b.go.z)) out.jump = true;
  if (f.ground && here && here.state !== SOLID && here.t > .42 && !up(x + out.x * 1.6, z + out.z * 1.6)) out.jump = true;
  if (!f.ground && f.vel.y < -4 && !up(x, z) && f.diveCd <= 0 && up(x + out.x * 2.4, z + out.z * 2.4) && R() < .2 * skill) out.dive = true;
  return out;
}

/* ---------- Office Football ---------- */
export function thinkBall(f, dt) {
  const ball = G.ball, b = f.brain, out = still(), skill = tough(); if (f.state !== 'up' || !ball) return out;
  const way = f.team ? -1 : 1, goal = way * (HX + 1), mates = S.all.filter(e => e.team === f.team && e.alive), p = ball.pos, v = ball.vel; // way: the side we shoot at
  b.t -= dt; if (b.t <= 0) { b.t = .2 + R() * .25; b.ox = (R() - .5) * 1.4; b.oz = (R() - .5) * 1.6; b.lead = .2 + R() * .35; }
  const wide = Math.abs(p.z) > 6.4, bx = p.x + v.x * b.lead, bz = p.z + v.z * b.lead, order = [...mates].sort((q, w) => Math.hypot(q.pos.x - bx, q.pos.z - bz) - Math.hypot(w.pos.x - bx, w.pos.z - bz)), rank = order.indexOf(f), keeper = mates.length > 1 && [...mates].sort((q, w) => q.pos.x * way - w.pos.x * way)[0] === f && !human(f);
  let tx, tz, push = false;
  if (keeper && p.x * way > -5) { tx = -way * (HX - 2.2); tz = clamp(bz * .3 + b.oz, -2.6, 2.6); }
  else if (rank > 1) { tx = bx - way * (4.5 + b.ox * 2); tz = clamp(bz + (rank % 2 ? 4 : -4) + b.oz * 2, -8.5, 8.5); }
  else { // get behind the ball, then run through it
    const gx = wide ? way * 5 : goal - bx, gz = (wide ? 0 : clamp(b.oz * 1.6, -2.6, 2.6)) - bz, // near the side wall, bring it back to the middle first
      gl = Math.hypot(gx, gz) || 1, ux = gx / gl, uz = gz / gl, rx = bx - f.pos.x, rz = bz - f.pos.z, rl = Math.hypot(rx, rz) || 1, line = (rx * ux + rz * uz) / rl;
    if (line > .72) { tx = bx + ux * 2; tz = bz + uz * 2; push = true; }
    else { const s = Math.sign(-uz * rx + ux * rz) || 1; tx = bx - ux * 2 + uz * s * 1.6; tz = bz - uz * 2 - ux * s * 1.6; }
    if (line > .5 && rl < 2.6 && f.atkCd <= 0 && R() < dt * (2.5 + skill * 6)) out.hit = true;
    if (push && rl > 2.4 && rl < 4 && line > .93 && f.diveCd <= 0 && R() < dt * .7 * skill) out.dive = true;
  }
  const dx = tx - f.pos.x, dz = tz - f.pos.z, d = Math.hypot(dx, dz), pace = .8 + Math.min(1, skill) * .16;
  if (d > .4) { out.x = (dx / d) * pace * Math.min(1, d); out.z = (dz / d) * pace * Math.min(1, d); }
  return out;
}
