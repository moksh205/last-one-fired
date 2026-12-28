// The camera, and the ring and arrow that mark you.
import { save } from './core/save.js';
import * as THREE from 'three';
import { G, S, NET, living } from './core/state.js';
import { camera, scene, touch, world } from './core/stage3d.js';
import { clamp, R } from './core/util.js';
import { NONE } from './world/World.js';
import { RULES } from './modes/index.js';
import { TEAMS } from './modes/football.js';
import { look as aim } from './core/input.js';
import { spin } from './core/spin.js';

const eye = new THREE.Vector3(0, 24, 26), look = new THREE.Vector3(), E = new THREE.Vector3(), L = new THREE.Vector3();
export const jumpTo = (x, y, z) => eye.set(x, y, z);

// Changes between the wide view from above and the view from your own eyes.
function lens(fov, near) { if (camera.fov === fov) return; camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
function ownEyes(dt) {
  const f = S.me, { x, y, z } = f.pos, s = Math.sin(aim.yaw), c = Math.cos(aim.yaw);
  lens(75, .08); camera.position.set(x, y + 1.7, z); camera.rotation.set(aim.pitch, aim.yaw + Math.PI, 0, 'YXZ');
  eye.copy(camera.position); look.set(x + s * 6, y + 1.7, z + c * 6); // so leaving this view glides
  if (G.shake > 0 && save.shake) { G.shake = Math.max(0, G.shake - dt * 2.4); const k = G.shake * G.shake * .25; camera.position.x += (R() - .5) * k; camera.position.y += (R() - .5) * k; }
  camera.updateMatrixWorld();
}

export function moveCamera(dt) {
  S.eyes = !!RULES[G.kind].fpp && ['count', 'play', 'over'].includes(G.state) && S.me.alive && !S.me.empty;
  if (S.eyes) return ownEyes(dt);
  lens(42, .5);
  const { me, time } = S, wide = camera.aspect > 1.05, tall = clamp(1.25 / camera.aspect, 1, 2.05) * (touch && camera.aspect > 1.4 ? .87 : 1); // closer on a sideways phone
  let speed = 4.2;
  if (G.state === 'menu') {
    speed = 1.6; const n = NET.list.length, w = n < 2 ? (wide ? 2.7 : 4.1) : n < 4 ? 6.4 : 8.8, d = Math.max(n < 2 ? 7.4 : 8, w / (.768 * camera.aspect * (wide ? .5 : .95)));
    L.set(n === 2 ? -1.05 : 0, wide ? 1.18 : n < 2 ? .95 : .3, n > 3 ? .6 : 2); E.set(L.x + Math.sin(time * .25) * .5, L.y + d * (n > 3 ? .34 : .13), L.z + d);
  } else if (G.state === 'shop') { speed = 6; L.set(wide ? -1.75 : 0, wide ? 1.35 : -.75, 2); const d = wide ? 7 : 9.4, side = camera.aspect > 1.9 ? -.55 : 0; L.x += side; E.set((wide ? -.4 : 0) + side, 2.3 + Math.sin(spin.tilt) * d * .8, 2 + Math.cos(spin.tilt) * d); }
  else {
    const rule = RULES[G.kind], out = !me.alive && me.outT > 1.6, watch = out && living().filter(f => !f.done).sort((a, b) => a.pos.z - b.pos.z)[0];
    if (rule.view && (!out || world.course)) { rule.view(L, E, out && watch ? watch : me, tall); if (world.course) speed = 5.5; }
    else if (out) { const a = living().map(f => f.centre), n = a.length || 1, x = a.reduce((s, c) => s + c.x, 0) / n, z = a.reduce((s, c) => s + c.z, 0) / n; L.set(clamp(x, -8, 8) * .6, .5, clamp(z, -5, 5) * .6); E.set(L.x, 21 * tall, L.z + 16.5 * tall); }
    else { const c = me.centre, y = me.alive ? 0 : Math.max(-5, c.y), x = clamp(c.x, -10, 10) * .8, z = clamp(c.z, -7, 7) * .75; L.set(x, y + .5, z + .3); E.set(x * .92, y + 16.5 * tall, z + 12.8 * tall); }
  }
  const k = 1 - Math.exp(-dt * speed); eye.lerp(E, k); look.lerp(L, k); camera.position.copy(eye);
  if (G.shake > 0 && save.shake) { G.shake = Math.max(0, G.shake - dt * 2.4); const s = G.shake * G.shake * .8; camera.position.x += (R() - .5) * s; camera.position.y += (R() - .5) * s; }
  camera.lookAt(look); camera.updateMatrixWorld(); // so name tags do not trail a frame behind
}

const ringGeo = new THREE.RingGeometry(.62, .82, 28).rotateX(-Math.PI / 2);
const newRing = color => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, depthWrite: false })); m.visible = false; scene.add(m); return m; };
const rings = Array.from({ length: 8 }, () => newRing('#ffffff'));
const arrow = new THREE.Mesh(new THREE.ConeGeometry(.26, .5, 4).rotateX(Math.PI), new THREE.MeshLambertMaterial({ color: '#ffd84d', emissive: '#8a6a00' })); scene.add(arrow);

export function markPeople() {
  const idle = G.state === 'menu' || G.state === 'shop';
  S.all.forEach((f, i) => {
    const r = rings[i], mine = f === S.me, on = !idle && f.alive && !f.empty && !(mine && S.eyes) && (mine || f.team !== undefined); r.visible = false; if (!on) return;
    const c = f.centre, y = world.ground(c.x, c.z, c.y); if (y === NONE || y > c.y) return;
    r.visible = true; r.position.set(c.x, y + .04, c.z); r.scale.setScalar(mine && f.team !== undefined ? 1.35 : 1); r.material.color.set(f.team !== undefined ? TEAMS[f.team][1] : '#ffffff'); r.material.opacity = f.shield > 0 ? .4 + Math.sin(S.time * 25) * .4 : .95;
  });
  const c = S.me.centre; arrow.visible = !idle && !S.eyes && S.me.alive && !S.me.empty; arrow.position.set(c.x, c.y + 2.95 + Math.sin(S.time * 5) * .1, c.z); arrow.rotation.y = S.time * 2;
}
