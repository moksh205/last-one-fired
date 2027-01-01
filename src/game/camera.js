// The camera, and the ring and arrow that mark you.
import { save } from './core/save.js';
import * as THREE from 'three';
import { G, S, NET, living } from './core/state.js';
import { camera, scene, touch, world } from './core/stage3d.js';
import { clamp, R } from './core/util.js';
import { NONE } from './world/World.js';
import { RULES } from './modes/index.js';
import { TEAMS } from './modes/football.js';
import { eyes, lens as squadLens, EYE } from './modes/squad.js';
import { look as aim, turnKeys } from './core/input.js';
import { orbit, showTurned } from './core/orbit.js';
import { spin } from './core/spin.js';

const eye = new THREE.Vector3(0, 24, 26), look = new THREE.Vector3(), E = new THREE.Vector3(), L = new THREE.Vector3();
export const jumpTo = (x, y, z) => eye.set(x, y, z);

// Your own turn of the camera, on top of the view that each mode picks. It goes around you, or around
// the middle of the action in an arena, and rises when a wall is in the way.
const pivot = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3(), T = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
let yaw = 0, tilt = 0, rise = 0, want = 0, turn = 0;
function around(dt, who, k) {
  if (RULES[G.kind].drive && !(S.seen && S.seen.alive)) { camera.position.copy(eye); T.copy(look); return; }
  const free = !!world.course?.city, c = who.centre, close = !!world.course || (!!RULES[G.kind].fpp && !!S.seen); P.set(close ? c.x : L.x, c.y, close ? c.z : L.z); if (S.cut) pivot.copy(P); else pivot.lerp(P, k);
  turnKeys(dt); if (free) follow(dt, who); const near = 1 - Math.exp(-dt * 16), d = orbit.yaw - yaw; yaw += Math.atan2(Math.sin(d), Math.cos(d)) * near; tilt += (orbit.tilt - tilt) * near; rise += (want - rise) * (1 - Math.exp(-dt * 7));
  showTurned(!free && (Math.abs(orbit.yaw) > .3 || Math.abs(orbit.tilt) > .25));
  if (!free && Math.abs(yaw) < .002 && Math.abs(tilt) < .002 && rise < .002 && (world.course || !close)) { want = rise = 0; camera.position.copy(eye); T.copy(look); return; }
  T.copy(look).sub(pivot).applyAxisAngle(UP, yaw).add(pivot); V.copy(eye).sub(pivot).applyAxisAngle(UP, yaw).add(pivot).sub(T);
  const r = V.length(), flat = Math.hypot(V.x, V.z) || .01, up = Math.asin(clamp(V.y / r, -1, 1)), put = (out, more) => { const a = clamp(up + tilt + more, .1, 1.5), w = (Math.cos(a) * r) / flat; return out.set(T.x + V.x * w, T.y + Math.sin(a) * r, T.z + V.z * w); };
  if (free && S.tour > 0) { // you opened a tower: one slow circle around it
    S.tour -= dt; if (Math.hypot(who.vel.x, who.vel.z) > 3 || who.pos.y < S.tourY - 4) S.tour = Math.min(S.tour, .01); orbit.yaw += dt * 1.45; orbit.at = performance.now(); far += (1 - far) * (1 - Math.exp(-dt * 1.8)); put(camera.position, .12); camera.position.sub(T).multiplyScalar(1 + far * 2.1).add(T); room = 1; return;
  }
  if (free && far > .01) { far *= Math.exp(-dt * 4); put(camera.position, .12 * far); camera.position.sub(T).multiplyScalar(1 + far * 2.1).add(T); return; }
  if (free) { P.set(c.x, c.y + .7, c.z); if (turn++ % 3 === 0) { let best = -1; for (const a of [0, .22, .45, .7, 1]) { const k = Math.min(.8, world.course.clip(P, put(camera.position, a))) - a * .16; if (k > best + .03) { best = k; want = a; } } } // a wall behind you: look from higher up
    put(camera.position, rise); const k = Math.max(.2, world.course.clip(P, camera.position)); room = k < room ? k : room + (k - room) * (1 - Math.exp(-dt * 2.6)); camera.position.lerpVectors(P, camera.position, room); if (camera.position.y < .5) camera.position.y = .5; return; } // a house is in the way: come closer
  if (close && turn++ % 3 === 0) { want = 0; P.set(c.x, c.y + .5, c.z); while (want < 1.2 && world.between(P, put(camera.position, want))) want += .15; }
  put(camera.position, rise);
}

// Changes between the wide view from above and the view from your own eyes.
function lens(fov, near, far = 260) { if (camera.fov === fov && camera.far === far) return; camera.fov = fov; camera.near = near; camera.far = far; camera.updateProjectionMatrix(); }
// In the open cities the camera swings round behind you by itself, unless you just turned it.
let zoom = 58, room = 1, far = 0;
function follow(dt, f) {
  const v = f.vel, h = Math.hypot(v.x, v.z), climbing = f.act === 'crawl', rest = performance.now() - orbit.at; if (rest < 900 || (h < 3.5 && !climbing)) return;
  const want = climbing ? f.yaw + Math.PI : Math.atan2(-v.x, -v.z), d = Math.atan2(Math.sin(want - orbit.yaw), Math.cos(want - orbit.yaw)); if (Math.abs(d) > 2.4 && !climbing) return;
  orbit.yaw += d * (1 - Math.exp(-dt * (climbing ? 1.6 : f.ground ? .9 : 1.7) * Math.min(1, .3 + h / 14))); orbit.tilt += ((climbing ? -.28 : v.y < -20 ? .3 : 0) - orbit.tilt) * (1 - Math.exp(-dt * .9));
}
function ownEyes(dt) {
  const f = S.me, { x, y, z } = f.pos, s = Math.sin(aim.yaw), c = Math.cos(aim.yaw);
  const squad = !!RULES[G.kind].drive; showTurned(false); lens(squad ? Math.round(squadLens() * 10) / 10 : 75, .06); camera.position.set(x, y + (squad ? EYE : 1.7), z); camera.rotation.set(aim.pitch, aim.yaw + Math.PI, 0, 'YXZ');
  eye.copy(camera.position); look.set(x + s * 6, y + 1.7, z + c * 6); // so leaving this view glides
  if (G.shake > 0 && save.shake) { G.shake = Math.max(0, G.shake - dt * 2.4); const k = G.shake * G.shake * .25; camera.position.x += (R() - .5) * k; camera.position.y += (R() - .5) * k; }
  camera.updateMatrixWorld(); if (squad) eyes(dt);
}

export function moveCamera(dt) {
  S.eyes = !!RULES[G.kind].fpp && ['count', 'play', 'over'].includes(G.state) && S.me.alive && !S.me.empty && !S.me.dead; if (!S.eyes && RULES[G.kind].drive) eyes(dt);
  if (S.eyes) return ownEyes(dt);
  if (world.course?.city && G.state !== 'menu' && G.state !== 'shop') { const f = S.seen || S.me, v = Math.hypot(f.vel.x, f.vel.y * .6, f.vel.z); zoom += (58 + Math.min(16, Math.max(0, v - 9) * .75) - zoom) * (1 - Math.exp(-dt * 3)); lens(Math.round(zoom * 10) / 10, .3, 1100); } else lens(42, .5);
  const { me, time } = S, wide = camera.aspect > 1.05, tall = clamp(1.25 / camera.aspect, 1, 2.05) * (touch && camera.aspect > 1.4 ? .87 : 1); // closer on a sideways phone
  let speed = 4.2;
  if (G.state === 'menu') {
    const n = NET.list.length, portraitHome = !wide && !NET.role;
    const width = n < 2 ? (wide ? 2.7 : 4.1) : n < 4 ? 6.4 : 8.8;
    const distance = Math.max(portraitHome ? 12 : n < 2 ? 7.4 : 8, width / (.768 * camera.aspect * (wide ? .5 : .95)));
    speed = 1.6;
    L.set(n === 2 ? -1.05 : 0, portraitHome ? -.82 : wide ? 1.18 : n < 2 ? .95 : .3, n > 3 ? .6 : 2);
    E.set(L.x + Math.sin(time * .25) * .5, portraitHome ? 3.45 : L.y + distance * (n > 3 ? .34 : .13), L.z + distance);
  } else if (G.state === 'shop') { speed = 6; L.set(wide ? -1.75 : 0, wide ? 1.35 : -.75, 2); const d = wide ? 7 : 9.4, side = camera.aspect > 1.9 ? -.55 : 0; L.x += side; E.set((wide ? -.4 : 0) + side, 2.3 + Math.sin(spin.tilt) * d * .8, 2 + Math.cos(spin.tilt) * d); }
  else {
    const rule = RULES[G.kind], who = S.seen || me, all = S.wide || (!S.seen && !me.alive && me.outT > 1.6); // who: you, or whoever you watch
    if (rule.drive && !(S.seen && S.seen.alive)) { const b = G.sq?.bomb, c = me.fell || me.pos, late = S.time - (me.fellAt || 0) > 3 && b?.s === 'set', x = late ? b.x : c.x, z = late ? b.z : c.z; speed = 2.6; L.set(x, .6, z); E.set(x, 13, z + 7.5); } // out: look down at where it happened, or at the clock
    else if (S.seen && rule.fpp && S.seen.alive) { const c = who.centre, s = Math.sin(who.yaw), k = Math.cos(who.yaw); speed = 5; L.set(c.x + s * 1.6, c.y + .1, c.z + k * 1.6); E.set(c.x - s * 6.4 * tall, c.y + 3.1 * tall, c.z - k * 6.4 * tall); } // over their shoulder
    else if (rule.view && (!all || world.course)) { rule.view(L, E, who, tall); if (world.course) speed = rule.open ? 11 : 5.5; if (rule.open && eye.distanceToSquared(E) > 900) S.cut = true; }
    else if (all) { const a = living().map(f => f.centre), n = a.length || 1, x = a.reduce((s, c) => s + c.x, 0) / n, z = a.reduce((s, c) => s + c.z, 0) / n; L.set(clamp(x, -8, 8) * .6, .5, clamp(z, -5, 5) * .6); E.set(L.x, 21 * tall, L.z + 16.5 * tall); }
    else { const c = who.centre, y = who.alive ? 0 : Math.max(-5, c.y), x = clamp(c.x, -10, 10) * .8, z = clamp(c.z, -7, 7) * .75; L.set(x, y + .5, z + .3); E.set(x * .92, y + 16.5 * tall, z + 12.8 * tall); }
  }
  if (S.cut) { eye.copy(E); look.copy(L); }
  const k = 1 - Math.exp(-dt * speed); eye.lerp(E, k); look.lerp(L, k);
  if (G.state === 'menu' || G.state === 'shop') { camera.position.copy(eye); T.copy(look); yaw = tilt = rise = want = 0; showTurned(false); } else { around(dt, S.seen || me, k); world.course?.clearView((S.seen || me).pos.z, camera.position.z); } S.cut = false;
  if (G.shake > 0 && save.shake) { G.shake = Math.max(0, G.shake - dt * 2.4); const s = G.shake * G.shake * .8; camera.position.x += (R() - .5) * s; camera.position.y += (R() - .5) * s; }
  camera.lookAt(T); camera.updateMatrixWorld(); // so name tags do not trail a frame behind
}

const ringGeo = new THREE.RingGeometry(.62, .82, 28).rotateX(-Math.PI / 2);
const newRing = color => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, depthWrite: false })); m.visible = false; scene.add(m); return m; };
const rings = Array.from({ length: 8 }, () => newRing('#ffffff'));
const arrow = new THREE.Mesh(new THREE.ConeGeometry(.26, .5, 4).rotateX(Math.PI), new THREE.MeshLambertMaterial({ color: '#ffd84d', emissive: '#8a6a00' })); scene.add(arrow);

export function markPeople() {
  const rule2 = RULES[G.kind];
  const idle = G.state === 'menu' || G.state === 'shop';
  S.all.forEach((f, i) => {
    const r = rings[i], mine = f === (S.seen || S.me), on = !idle && f.alive && !f.empty && !(mine && S.eyes) && (mine || f.team < 2); r.visible = false; if (!on || rule2.drive) return;
    const c = f.centre, y = world.ground(c.x, c.z, c.y); if (y === NONE || y > c.y) return;
    r.visible = true; r.position.set(c.x, y + .04, c.z); r.scale.setScalar(mine && f.team < 2 ? 1.35 : 1); r.material.color.set(f.team < 2 ? TEAMS[f.team][1] : '#ffffff'); r.material.opacity = f.shield > 0 ? .4 + Math.sin(S.time * 25) * .4 : .95;
  });
  const me = S.seen || S.me, c = me.centre; arrow.visible = !idle && !S.eyes && me.alive && !me.empty && !S.wide; arrow.position.set(c.x, c.y + 2.95 + Math.sin(S.time * 5) * .1, c.z); arrow.rotation.y = S.time * 2;
}
