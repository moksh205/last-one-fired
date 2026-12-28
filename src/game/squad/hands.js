// Your own hands and what they hold, seen through your eyes.
import * as THREE from 'three';
import { scene, camera } from '../core/stage3d.js';
import { S } from '../core/state.js';
import { merged, cap, ball, cyl, paint } from '../world/shapes.js';
import { GEO } from '../weapons.js';
import { SHAPES } from './guns.js';
import { angDiff } from '../core/util.js';

const root = new THREE.Group(), gun = new THREE.Mesh(GEO.stapler, paint), skin = new THREE.MeshLambertMaterial({ vertexColors: true }), arms = [null, null], fire = new THREE.Mesh(new THREE.OctahedronGeometry(.09, 0), new THREE.MeshBasicMaterial({ color: '#fff2b0' })); let look = '', shown = '', draw = 0, bob = 0, sx = 0, sy = 0, was = [0, 0], kick = 0;
root.add(gun, fire); root.visible = false; fire.visible = false; let placed = false;
export const recoil = n => { kick = Math.min(1.4, kick + n); fire.visible = true; fire.rotation.z = Math.random() * 6; fire.scale.setScalar(.8 + Math.random() * .7); };
export const muzzle = o => o.set(.21, -.2, -1).applyQuaternion(camera.quaternion).add(camera.position);
export function hideHands() { root.visible = false; }
// f: you. zoom: 0 to 1. load: how far a reload is, 0 when you do not reload.
export function drawHands(dt, f, zoom, load, scoped) {
  if (!placed) { scene.add(root); placed = true; } root.visible = S.eyes && !scoped && !!f.item; if (!root.visible) return;
  const id = f.look.id + f.team; if (id !== look) { look = id; const { skin: s, arms: a, shirt, hands = s } = f.look, c = a || shirt; for (const i of [0, 1]) { if (arms[i]) { root.remove(arms[i]); arms[i].geometry.dispose(); } arms[i] = new THREE.Mesh(merged([[cap(.085, .5, 10), c, [0, 0, -.3], [1.57, 0, 0]], [cyl(.1, .1, .06, 14), '#ffffff', [0, 0, -.03], [1.57, 0, 0]], [ball(.105, 12), hands, [0, 0, .06]], [ball(.05, 8), hands, [i ? -.05 : .05, .06, .1]]]), skin); root.add(arms[i]); } }
  if (f.item !== shown) { shown = f.item; gun.geometry = SHAPES[f.item] || GEO.stapler; draw = 1; }
  draw = Math.max(0, draw - dt * 3.2); kick *= Math.exp(-dt * 13); fire.visible = fire.visible && kick > .55; const e = camera.rotation, dx = angDiff(e.y, was[0]), dy = e.x - was[1]; was = [e.y, e.x]; sx += (Math.max(-.06, Math.min(.06, dx * 1.4)) - sx) * Math.min(1, dt * 9); sy += (Math.max(-.05, Math.min(.05, dy * 1.4)) - sy) * Math.min(1, dt * 9);
  const go = f.ground ? Math.min(1, Math.hypot(f.vel.x, f.vel.z) / 6) : 0; bob += dt * (4 + go * 7); const k = 1 - zoom * .8, tip = load > 0 ? Math.sin(Math.min(1, load) * Math.PI) : 0, small = f.item === 'stapler';
  root.position.copy(camera.position); root.quaternion.copy(camera.quaternion);
  const x = .25 * (1 - zoom) + sx * k + Math.cos(bob) * .011 * go * k, y = -.29 + zoom * .085 + sy * k + Math.abs(Math.sin(bob)) * .014 * go * k - draw * .4 - tip * .13 + kick * .016, z = -.56 + kick * .075;
  gun.position.set(x, y, z); gun.rotation.set(-kick * .07 + draw * .7 + tip * .55, Math.PI + sx * 1.3 + tip * .35, tip * .5); gun.scale.setScalar(small ? .62 : .6); const s = gun.scale.x;
  const L = small ? [.02, -.09, .02] : [.02, -.05, -.32], grip = [0, -.12, .06]; for (const i of [0, 1]) if (arms[i]) { const q = i ? L : grip; arms[i].position.set(x + q[0] - (i ? .03 : -.01), y + q[1] - (i ? tip * .22 : 0), z + q[2] * s * 1.2); arms[i].rotation.set(i ? .35 : .3, Math.PI + (i ? -.62 : .14), 0); arms[i].scale.setScalar(.72); }
  fire.position.set(x, y + .085, z - (small ? .42 : f.item === 'ruler' ? .95 : .66));
}
