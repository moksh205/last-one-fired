// Fists, weapons, dives, and what happens when they hit.
import * as THREE from 'three';
import { merged, paint, box, cyl, ball } from './world/shapes.js';
import { HX, HZ } from './world/World.js';
import { G, S, NET, human, seat, tough } from './core/state.js';
import { scene, world, bits, camera } from './core/stage3d.js';
import { R, pick, angDiff } from './core/util.js';
import { snd, boom, shake, say, stamp, hud, puff, stinkBits, hitMark, emit, LINES } from './fx.js';
import { RULES } from './modes/index.js';
import { SHAPES, GUNS } from './squad/guns.js';

export const GEO = {
  stapler: merged([[box(.2, .14, .72), '#e5383b', [0, .12, .12]], [box(.2, .07, .78), '#1d2433', [0, -.04, .12]], [box(.12, .1, .12), '#d7dbe0', [0, .04, .46]]]),
  keyboard: merged([[box(.42, .09, 1.35), '#e9ecef', [0, 0, .62]], ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => [-1, 0, 1].map(j => [box(.1, .05, .13), i === 6 && j === 1 ? '#e5383b' : '#59667a', [j * .13, .06, .08 + i * .18]]))]),
  chair: merged([[box(.8, .16, .8), '#e5383b', [0, .5, 0]], [box(.76, .8, .14), '#e5383b', [0, 1.05, -.36]], [cyl(.06, .06, .4), '#1d2433', [0, .25, 0]], [box(.95, .07, .12), '#1d2433', [0, .08, 0]], [box(.12, .07, .95), '#1d2433', [0, .08, 0]], ...[[.44, 0], [-.44, 0], [0, .44], [0, -.44]].map(([x, z]) => [ball(.08, 8), '#1d2433', [x, .03, z]])]),
  lunch: merged([[box(.62, .26, .44), '#8fd3ff'], [box(.54, .08, .36), '#8bbf2f', [0, .15, 0]], [box(.34, .1, .12), '#f59f66', [0, .2, 0], [0, .5, 0]]]),
  coffee: merged([[cyl(.24, .18, .5), '#fdfcf8', [0, .25, 0]], [cyl(.25, .25, .08), '#6b3f1d', [0, .53, 0]], [cyl(.225, .205, .2), '#b9784a', [0, .25, 0]]]),
  extinguisher: merged([[cyl(.2, .2, .62), '#e5383b', [0, -.12, 0]], [ball(.2, 10), '#e5383b', [0, .19, 0]], [cyl(.07, .07, .16), '#d7dbe0', [0, .4, 0]], [box(.09, .09, .42), '#1d2433', [0, .44, .2]], [cyl(.06, .14, .22, 10), '#1d2433', [0, .44, .48], [-1.57, 0, 0]], [cyl(.21, .21, .16), '#ffffff', [0, -.08, 0]]]),
  duck: merged([[cyl(.06, .06, .5), '#3a2015', [0, 0, .15], [1.57, 0, 0]], [ball(.46, 14), '#ffd21f', [0, 0, .85], [0, 0, 0], [1, .8, 1.15]], [ball(.3, 12), '#ffd21f', [0, .46, 1.1]], [box(.24, .09, .26), '#ff8a1a', [0, .42, 1.42]], [ball(.05, 7), '#14181f', [.13, .55, 1.34]], [ball(.05, 7), '#14181f', [-.13, .55, 1.34]], [box(.2, .24, .2), '#ffd21f', [0, .2, .38], [.6, 0, 0]]]),
  cactus: merged([[cyl(.25, .18, .3), '#d9683c'], [new THREE.CapsuleGeometry(.17, .42, 5, 10), '#3f9b4b', [0, .45, 0]], [new THREE.CapsuleGeometry(.08, .16, 4, 8), '#3f9b4b', [.24, .5, 0], [0, 0, .5]], [new THREE.CapsuleGeometry(.08, .16, 4, 8), '#3f9b4b', [-.24, .42, 0], [0, 0, -.5]], [ball(.09, 7), '#ff5fa2', [0, .86, 0]], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [new THREE.ConeGeometry(.02, .12, 4), '#f4f8e8', [Math.sin(i * 2.4) * .19, .25 + i * .06, Math.cos(i * 2.4) * .19], [Math.cos(i * 2.4) * 1.5, 0, -Math.sin(i * 2.4) * 1.5]])]),
  staple: box(.09, .09, .34),
  mop: merged([[cyl(.05, .05, 1.9), '#c98a3a', [0, 0, .75], [1.57, 0, 0]], [box(.62, .14, .22), '#2f8bff', [0, 0, 1.72]], ...[-3, -2, -1, 0, 1, 2, 3].map(i => [box(.06, .08, .42), i % 2 ? '#ffffff' : '#dfe6f5', [i * .085, -.03, 2], [0, i * .09, 0]])]),
  ...SHAPES
};
export const INFO = { stapler: ['Stapler', 16], keyboard: ['Keyboard', 7], chair: ['Office chair', 1], lunch: ['Smelly lunch', 1], extinguisher: ['Extinguisher', 45], duck: ['Giant duck', 4], cactus: ['Desk cactus', 2], mop: ['Wet mop', 5], ...Object.fromEntries(Object.entries(GUNS).filter(([k]) => k !== 'stapler').map(([k, g]) => [k, [g.name, g.size]])) };
export const THROW = ['chair', 'lunch', 'cactus'], SWING = ['keyboard', 'duck', 'mop'];

const stapleMat = new THREE.MeshLambertMaterial({ color: '#f4f6f8', emissive: '#777' });
export function thing(kind) { const m = new THREE.Mesh(GEO[kind], kind === 'staple' ? stapleMat : paint); m.scale.setScalar(1.18); m.castShadow = kind !== 'staple'; m.rotation.order = kind === 'staple' ? 'YXZ' : 'XYZ'; scene.add(m); return m; }
const discGeo = new THREE.RingGeometry(.5, .68, 24).rotateX(-Math.PI / 2), discMat = new THREE.MeshBasicMaterial({ color: '#fff6c9', transparent: true, opacity: .85, depthWrite: false });
export function disc() { const d = new THREE.Mesh(discGeo, discMat); scene.add(d); return d; }

/* ---------- Things on the floor and in hands ---------- */
export function addItem(kind) {
  const s = world.randomSpot();
  if (S.items.some(i => Math.hypot(i.x - s.x, i.z - s.z) < 2)) return;
  S.items.push({ kind, m: thing(kind), d: disc(), ...s, t: R() * 6, id: NET.id++ & 255 });
}
export function dropItem(i) { scene.remove(i.m, i.d); S.items.splice(S.items.indexOf(i), 1); }
export function clearThings() { [...S.items].forEach(dropItem); S.shots.forEach(s => scene.remove(s.m)); S.shots = []; S.stinks = []; }
export function hold(f, kind) {
  if (f.heldMesh) { scene.remove(f.heldMesh); f.heldMesh = null; }
  f.item = kind; f.ammo = kind ? INFO[kind][1] : 0;
  if (kind) f.heldMesh = thing(kind); if (RULES[G.kind].drive && kind) f.ammo = GUNS[kind]?.size || f.ammo;
  if (f === S.me) hudWeapon();
}
export function hudWeapon() {
  const { item, ammo } = S.me;
  hud({ weapon: item ? INFO[item][0] : 'Fists', ammo: item ? (THROW.includes(item) ? 'throw it' : item === 'extinguisher' ? Math.round((ammo / 45) * 100) + '%' : ammo ? ammo + ' left' : 'reloading…') : 'no weapon' });
}

/* ---------- Being hit ---------- */
export function hurt(by, f, dx, dz, o) {
  if (!f.alive || f.shield > 0 || f.done || G.state === 'count') return false;
  const l = Math.hypot(dx, dz) || 1, rule = RULES[G.kind]; dx /= l; dz /= l;
  const ease = by && !human(by) && human(f) ? .52 + tough() * .42 : 1;
  f.emote = 0; // being hit ends an emote
  if (rule.stress) f.stress = Math.min(100, f.stress + o.stress * ease * .58 * (f.weak || 1));
  if (by && by !== f) { f.lastHit = by; f.lastHitT = 0; f.lastKind = o.kind; }
  const boost = rule.stress ? .74 + (f.stress / 100) * 1.05 + (f.stress >= 100 ? .45 : 0) : .82, power = o.power * boost * (human(f) ? .78 + tough() * .2 : 1), who = [f, by].filter(Boolean);
  if (o.down || power > 9.5) {
    f.knock(dx, dz, power); if (f.item && R() < .5) hold(f, null);
    shake(.3 + power * .03, who); if ((f === S.me || by === S.me) && !NET.role) G.stop = .05 + Math.min(.06, power * .003);
    snd('slam', who); if (R() < .3) say(f, pick(LINES.hit)); else if (by && by !== f && R() < .16) say(by, pick(LINES.got));
    if (f.stress >= 100 && !f.burnt && !rule.open) { f.burnt = true; stamp(f, 'BURNOUT!', 'burn'); }
  } else { f.kick.x += dx * power * 1.5; f.kick.z += dz * power * 1.5; f.slow = .16; f.grip = Math.min(f.grip, .55); }
  const c = f.centre; boom('hit', c.x, c.y + .3, c.z);
  return true;
}
// Hit by part of the race course.
export function bump(f, dx, dz, power) {
  if (!f.alive || f.shield > 0 || f.done || f.bumpT > S.time) return;
  const l = Math.hypot(dx, dz) || 1, c = f.centre; f.bumpT = S.time + .9;
  f.knock(dx / l, dz / l, power); snd('slam', [f], 1, .22); shake(.35 + power * .025, [f]); boom('hit', c.x, c.y + .3, c.z);
  if (R() < .3) say(f, pick(LINES.hit));
}

/* ---------- Hitting ---------- */
function aimAt(f, range, cone) {
  let best = null, score = 1e9;
  for (const e of S.all) {
    if (e === f || !e.alive || e.done || (f.team !== undefined && e.team === f.team)) continue;
    const c = e.centre, dx = c.x - f.pos.x, dz = c.z - f.pos.z, d = Math.hypot(dx, dz), a = Math.abs(angDiff(Math.atan2(dx, dz), f.yaw)), s = d + a * 3 + (e.state === 'down' ? 2 : 0);
    if (d < range && a < cone && s < score) { score = s; best = e; }
  }
  return best;
}
function face(f, e) { const c = e.centre; f.yaw = Math.atan2(c.x - f.pos.x, c.z - f.pos.z); }

export function attack(f) {
  if (f.atkCd > 0 || f.state !== 'up' || f.grip < .35 || f.done) return;
  const mine = f === S.me, k = f.item, fpp = !!RULES[G.kind].fpp, own = fpp && human(f); // own: aimed by a person, so no help
  if (fpp && k === 'stapler' && f.ammo <= 0) return;
  const ballNear = G.ball && Math.hypot(G.ball.pos.x - f.pos.x, G.ball.pos.z - f.pos.z) < 3;
  const aim = ballNear || own ? null : aimAt(f, k === 'stapler' ? 13 : THROW.includes(k) ? 10 : k === 'extinguisher' ? 5 : 3.2, k === 'stapler' ? .7 : 1.3);
  if (aim) face(f, aim);
  if (ballNear) f.yaw = Math.atan2(G.ball.pos.x - f.pos.x, G.ball.pos.z - f.pos.z);
  if (aim && !human(f) && G.state === 'play' && human(aim)) { // Bots aim where you are going, not where you are.
    const q = aim.centre, d = Math.hypot(q.x - f.pos.x, q.z - f.pos.z), t = (d / (k === 'stapler' ? 24 : k === 'chair' ? 17 : 11)) * Math.min(1, tough());
    if (d > 2.5) f.yaw = Math.atan2(q.x + aim.vel.x * t - f.pos.x, q.z + aim.vel.z * t - f.pos.z);
  }
  if (fpp && !own) f.yaw += (R() - .5) * Math.max(.2, .6 - tough() * .25); // bots miss sometimes
  const sx = Math.sin(f.yaw), sz = Math.cos(f.yaw);
  f.atk = 1; if (mine && k) G.stat.used?.add(k);
  if (k === 'extinguisher') {
    f.atk = 0; f.atkCd = .07; f.spray = .12; puff(f); f.kick.x -= sx * .3; f.kick.z -= sz * .3;
    for (const e of S.all) {
      if (e === f || !e.alive || e.shield > 0) continue;
      const ec = e.centre, dx = ec.x - f.pos.x, dz = ec.z - f.pos.z, d = Math.hypot(dx, dz) || 1; if (d > 4.6 || (dx * sx + dz * sz) / d < .78 || ec.y > 3) continue;
      e.lastHit = f; e.lastHitT = 0; e.lastKind = k; e.stress = Math.min(100, e.stress + .7);
      if (e.state === 'up') { e.kick.x += sx * 2.7; e.kick.z += sz * 2.7; e.slow = .15; e.grip = Math.min(e.grip, .6); } else for (let i = 0; i < 13; i++) { e.o[i * 3] -= sx * .022; e.o[i * 3 + 2] -= sz * .022; }
    }
  } else if (k === 'stapler') {
    f.atk = fpp ? .6 : 0; f.atkCd = human(f) ? .15 : fpp ? .9 : .24;
    const m = thing('staple'), a = f.yaw + (R() - .5) * (fpp ? .012 : .09), p = own ? f.pitch : 0, sp = fpp ? 40 : 24, flat = Math.cos(p) * sp;
    if (fpp) m.position.set(f.pos.x + sx * .6, f.pos.y + 1.66 + Math.sin(p) * .6, f.pos.z + sz * .6); else m.position.set(f.pos.x + sx - sz * .2, 1.42, f.pos.z + sz + sx * .2);
    m.rotation.set(-p, a, 0);
    S.shots.push({ kind: 'staple', m, by: f, vx: Math.sin(a) * flat, vy: Math.sin(p) * sp, vz: Math.cos(a) * flat, t: 0, id: NET.id++ & 255 }); snd('staple', [f]);
  } else if (THROW.includes(k)) {
    f.atkKind = 'throw'; f.atkCd = .5;
    const m = thing(k); m.position.set(f.pos.x + sx * .5, 2.3, f.pos.z + sz * .5); m.rotation.y = f.yaw;
    const c = aim?.centre, d = aim ? Math.hypot(c.x - f.pos.x, c.z - f.pos.z) : 7, sp = k === 'chair' ? 17 : k === 'cactus' ? 13 : 10, T = d / sp;
    S.shots.push({ kind: k, m, by: f, vx: sx * sp, vz: sz * sp, vy: k === 'chair' ? Math.max(1.2, T * 9 - 1.4 / Math.max(.2, T)) : 11 * T - 1.6 / Math.max(.25, T), t: 0, hit: new Set(), id: NET.id++ & 255 }); snd('whoosh', [f]);
  } else { // Fists, keyboard or duck. Every third punch knocks people down.
    const big = SWING.includes(k);
    f.atkKind = big ? 'swing' : 'punch'; f.swing *= -1; f.atkCd = big ? .5 : .32; f.pend = .09; f.pendK = big ? k : ''; f.combo = S.time - (f.comboT || 0) < 1.1 ? (f.combo || 0) + 1 : 1; f.comboT = S.time;
    f.kick.x += sx * 2.6; f.kick.z += sz * 2.6; snd('whoosh', [f], .7, .25);
  }
  const empty = !!k && !SWING.includes(k) && --f.ammo <= 0;
  if (empty && !fpp) hold(f, null); else { if (empty) f.atkCd = 1.3; if (mine) hudWeapon(); } // first person reloads
}

const EMOTES = ['', 'Hi!', 'Dance break!', 'HA HA HA!'];
export function emote(f, n) {
  if (!EMOTES[n] || f.state !== 'up' || f.done || S.time < f.emoteReady) return;
  f.emote = n; f.emoteT = 2.4; f.emoteReady = S.time + 1.5; say(f, EMOTES[n]);
}

// A punch or swing connects.
export function land(f) {
  const kb = f.pendK, duck = kb === 'duck', mop = kb === 'mop', reach = duck ? 2.7 : mop ? 2.9 : kb ? 2.35 : 1.75, sx = Math.sin(f.yaw), sz = Math.cos(f.yaw); let any = false;
  if (G.ball?.kick(f, sx, sz)) any = true;
  for (const e of S.all) {
    if (e === f || !e.alive || (f.team !== undefined && e.team === f.team)) continue;
    const c = e.centre, dx = c.x - f.pos.x, dz = c.z - f.pos.z, d = Math.hypot(dx, dz);
    if (d > reach || Math.abs(c.y - 1.1 - f.pos.y) > 1.4 || (d > .5 && (dx * sx + dz * sz) / d < (kb ? .1 : .45))) continue;
    if (hurt(f, e, dx + sx * .6, dz + sz * .6, kb ? { stress: duck ? 15 : mop ? 9 : 11, power: duck ? 10.5 : mop ? 8.4 : 7.2, down: true, kind: kb } : f.combo % 3 === 0 ? { stress: 10, power: 6.6, down: true, kind: 'fists' } : { stress: 6, power: 4.3, kind: 'fists' })) any = true;
  }
  if (!world.course) for (const p of world.props) if (!p.gone) {
    const dx = p.pos.x - f.pos.x, dz = p.pos.z - f.pos.z;
    if (Math.hypot(dx, dz) < reach && dx * sx + dz * sz > 0) { world.hitProp(p, sx, sz, 8); any = true; }
  }
  if (!any) return;
  if (kb) {
    snd(duck ? 'squeak' : mop ? 'splat' : 'keys', [f]); const h = f.hand(new THREE.Vector3()); boom(duck ? 'duck' : mop ? 'water' : 'keys', h.x, h.y, h.z);
    if (f.item === kb && --f.ammo <= 0) hold(f, null); else if (f === S.me) hudWeapon();
  } else if (f.combo % 3 === 0) snd('slam', [f], .8, .28); else snd('punch', [f]);
}
export function dive(f) {
  const air = RULES[G.kind].jump;
  if (f.diveCd > 0 || f.state !== 'up' || (!f.ground && !air) || f.grip < .5 || f.done) return;
  f.knock(Math.sin(f.yaw), Math.cos(f.yaw), 8.4, f.ground ? .62 : .42); f.downT = .62; f.dive = .5; f.diveCd = 1.7; f.diveHit = new Set([f]); snd('dive', [f], 1, .3); if (f.item === 'chair') hold(f, null);
}

/* ---------- People and things bumping into each other ---------- */
export function collide() {
  const all = S.all, time = S.time;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j]; if (!a.alive || !b.alive || a.done || b.done) continue;
    if (a.state === 'up' && b.state === 'up') {
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || .01;
      if (d < .9 && Math.abs(a.pos.y - b.pos.y) < 1.2) { const k = ((.9 - d) / d) * .5; a.pos.x -= dx * k; a.pos.z -= dz * k; b.pos.x += dx * k; b.pos.z += dz * k; }
    }
    if (RULES[G.kind].drive) continue;
    for (const [f, e] of [[a, b], [b, a]]) if (f.state === 'down' && e.state === 'up') {
      const c = f.centre, dx = e.pos.x - c.x, dz = e.pos.z - c.z, up = c.y - e.pos.y; if (Math.hypot(dx, dz) > 1.05 || up > 2.3 || up < -.3) continue;
      const vx = (f.p[9] - f.o[9]) * 60, vz = (f.p[11] - f.o[11]) * 60, sp = Math.hypot(vx, vz);
      if (f.dive > 0) { if (!f.diveHit.has(e)) { f.diveHit.add(e); if (f.team === undefined || f.team !== e.team) hurt(f, e, vx || dx, vz || dz, { stress: 11, power: 6.4, down: true, kind: 'dive' }); } }
      else if (sp > 7.5 && f.lastHit !== e && !(e.bowl > time)) { e.bowl = time + .8; hurt(f.lastHit, e, vx, vz, { stress: 6, power: 5.4, down: true, kind: f.lastKind }); }
    }
  }
  if (world.course) return;
  for (const p of world.props) if (!p.gone && p.pos.y > -1) for (const f of all) if (f.alive) {
    const c = f.centre, dx = f.pos.x - p.pos.x, dz = f.pos.z - p.pos.z, d = Math.hypot(dx, dz) || .01; if (d > .85) continue;
    if (f.state === 'up' && !p.loose) { const k = (.85 - d) / d; f.pos.x += dx * k; f.pos.z += dz * k; }
    else if (f.state === 'down' && c.y < 1.6) {
      const vx = (f.p[9] - f.o[9]) * 60, vz = (f.p[11] - f.o[11]) * 60, s = Math.hypot(vx, vz);
      if (s > 4 && !(p.wait > time)) { p.wait = time + .5; world.hitProp(p, vx / s, vz / s, s * .8); snd('punch', null, .4); if (p.type === 'cooler') boom('water', p.pos.x, 1.2, p.pos.z); }
    }
  }
}

export function things(dt) {
  const { all, me, time } = S;
  for (const i of [...S.items]) {
    i.t += dt; i.m.position.set(i.x, .35 + Math.sin(i.t * 3) * .12, i.z); i.m.rotation.y = i.t * 1.6; i.d.position.set(i.x, .03, i.z);
    if (!world.solid(i.x, i.z)) { dropItem(i); continue; }
    if (G.state === 'count') continue;
    for (const f of all) {
      if (f.state !== 'up' || f.grip < .3 || Math.hypot(f.pos.x - i.x, f.pos.z - i.z) > .95) continue;
      if (i.kind === 'coffee') {
        if (f.stress < 8 && !human(f)) continue;
        f.stress = Math.max(0, f.stress - 40); if (human(f)) { if (f === me) G.stat.coffee++; snd('coffee', [f], 1, 0); say(f, 'Ahh, coffee.'); } boom('coffee', i.x, 1, i.z);
      } else {
        if ((f.item && !human(f)) || (f.item === i.kind && f.ammo === INFO[i.kind][1])) continue;
        hold(f, i.kind); if (human(f)) snd('pickup', [f], 1, 0);
      }
      dropItem(i); break;
    }
  }
  for (const s of [...S.shots]) {
    const m = s.m, light = s.kind === 'staple'; s.t += dt; if (!light) s.vy -= (s.kind === 'chair' ? 18 : 22) * dt;
    m.position.x += s.vx * dt; m.position.y += s.vy * dt; m.position.z += s.vz * dt; if (!light) { m.rotation.x += dt * 9; m.rotation.z += dt * 5; }
    let end = s.t > (light ? .62 : 4) || m.position.y < -30;
    for (const f of all) if (!end && f !== s.by && f.alive && !s.hit?.has(f)) {
      const c = f.centre, d = Math.hypot(c.x - m.position.x, c.z - m.position.z); if (d > (light ? .55 : 1.05) || Math.abs(c.y + .1 - m.position.y) > 1.25 || s.done) continue;
      if (light) {
        const fpp = RULES[G.kind].fpp;
        if (hurt(s.by, f, s.vx, s.vz, { stress: fpp ? (human(s.by) ? 15 : 9) : 3.6, power: 1.9, kind: 'stapler' })) { snd('staple', null, .4); if (fpp) { if (s.by === S.me) hitMark(); emit('k', seat(s.by)); } }
        end = true;
      }
      else if (s.kind === 'chair') { s.hit.add(f); hurt(s.by, f, s.vx, s.vz, { stress: 17, power: 10, down: true, kind: 'chair' }); s.vx *= .45; s.vz *= .45; s.vy = 4; }
      else if (s.kind === 'cactus') { hurt(s.by, f, s.vx, s.vz, { stress: 30, power: 6, down: true, kind: 'cactus' }); say(f, 'SPIKES!'); boom('spikes', m.position.x, m.position.y, m.position.z); end = true; }
      else { splat(s, m); end = true; }
    }
    const p = m.position;
    if (!end && light && ((world.deskAt(p.x, p.z) && p.y < .9) || (p.y < .03 && p.y > -1 && world.solid(p.x, p.z)))) end = true;
    if (!end && !light && p.y < .3 && p.y > -1 && world.solid(p.x, p.z)) {
      if (s.kind === 'lunch') { splat(s, m); end = true; }
      else { p.y = .3; s.vy = Math.abs(s.vy) * .42; s.vx *= .6; s.vz *= .6; if (!s.done) snd('slam', null, .4); if (s.vy < 1.5) { s.done = true; if (s.t > 2.2) end = true; } }
    }
    if (!end && s.kind === 'chair') for (const ax of ['x', 'z']) { const lim = ax === 'x' ? HX : HZ; if (Math.abs(p[ax]) > lim - .3 && Math.abs(p[ax]) < lim + .6 && p.y < 2) { const g = world.paneAt(p.x, p.z, ax); if (g) world.breakPane(g); } }
    if (end) { scene.remove(m); S.shots.splice(S.shots.indexOf(s), 1); }
  }
  for (const s of [...S.stinks]) {
    s.t -= dt; stinkBits(s, dt);
    for (const f of all) if (f.state === 'up' && Math.hypot(f.pos.x - s.x, f.pos.z - s.z) < 2.3) {
      f.stress = Math.min(100, f.stress + dt * 9); f.slow = .2; if (f !== s.by) { f.lastHit = s.by; f.lastHitT = 0; f.lastKind = 'lunch'; }
      if (!(f.smell > time)) { f.smell = time + 5; say(f, pick(LINES.smell)); }
    }
    if (s.t <= 0) S.stinks.splice(S.stinks.indexOf(s), 1);
  }
}
function splat(s, m) {
  const { x, z } = m.position; snd('splat', null, .8); S.stinks.push({ x, z, t: 4.5, puff: 0, by: s.by }); boom('splat', x, .5, z);
  for (const f of S.all) if (f !== s.by && f.alive) { const c = f.centre, dx = c.x - x, dz = c.z - z; if (Math.hypot(dx, dz) < 1.9) hurt(s.by, f, dx || s.vx, dz || s.vz, { stress: 8, power: 4, kind: 'lunch' }); }
}
world.onGlass = p => { snd('glass', null, .6); boom('glass', p.x, 1, p.z); };

/* ---------- Drawing what people hold ---------- */
const h = new THREE.Vector3();
export function drawPeople() {
  for (const f of S.all) {
    if (!f.hidden) f.draw();
    if (f === S.me && !f.hidden) for (const q of Object.values(f.parts)) q.visible = !S.eyes; // you do not see yourself from inside
    const m = f.heldMesh; if (!m) continue;
    if (f === S.me && S.eyes && RULES[G.kind].drive) { m.visible = false; continue; } m.visible = !f.hidden; // (Shift Wars draws your hands too)
    if (f === S.me && S.eyes) { // your own stapler, held in front of the camera
      m.position.set(.36, -.36, -.7 + (f.atk > 0 ? f.atk * .07 : 0)).applyQuaternion(camera.quaternion).add(camera.position);
      m.quaternion.copy(camera.quaternion); m.rotateY(Math.PI); m.scale.setScalar(.45); m.castShadow = false; continue;
    }
    if (f === S.me) m.scale.setScalar(1.18);
    if (f.item === 'chair') { f.hands(h); m.position.set(h.x, h.y + 1.25, h.z); m.rotation.set(Math.PI, f.yaw, 0); }
    else if (f.item === 'lunch' || f.item === 'cactus') { f.hands(h); m.position.set(h.x, h.y + .12, h.z); m.rotation.set(0, f.yaw, 0); }
    else if (SWING.includes(f.item)) { f.hand(h); m.position.copy(h); const a = Math.atan2(h.x - f.pos.x, h.z - f.pos.z); m.rotation.set(f.atk > 0 ? 0 : -.7, f.state === 'up' ? a : f.yaw, 0, 'YXZ'); }
    else { f.hand(h); m.position.set(h.x, h.y + .1, h.z); m.rotation.set(0, f.yaw, 0); }
  }
}
export { bits };
