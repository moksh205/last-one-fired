// The curly phone cord between your hand and the building you swing from.
import * as THREE from 'three';
import { scene } from '../core/stage3d.js';
import { S } from '../core/state.js';
import { merged, cap, ball, toy } from '../world/shapes.js';
import { colorOf } from './looks.js';

class Curl extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const a = t * Math.PI * 2 * 26; return o.set(Math.cos(a) * .1, t, Math.sin(a) * .1); } }
let shape = null, phone = null; const cords = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function cordOf(f) {
  let c = cords.get(f); if (c) return c; shape ||= new THREE.TubeGeometry(new Curl(), 420, .032, 4); phone ||= merged([[cap(.1, .5, 8), '#ffffff', [0, 0, 0], [0, 0, 1.57]], [ball(.19, 10), '#ffffff', [.32, -.08, 0], [0, 0, 0], [.8, 1, 1]], [ball(.19, 10), '#ffffff', [-.32, -.08, 0], [0, 0, 0], [.8, 1, 1]]]);
  c = { line: new THREE.Mesh(shape, new THREE.MeshLambertMaterial({ emissive: '#222' })), end: new THREE.Mesh(phone, toy.clone()), k: 0 }; c.line.frustumCulled = c.end.frustumCulled = false; scene.add(c.line, c.end); cords.set(f, c); return c;
}
export function drawCords(dt) {
  for (const f of S.all) {
    const r = f.rope && !f.hidden ? f.rope : null, c = r ? cordOf(f) : cords.get(f); if (!c) continue; c.line.visible = c.end.visible = !!r; if (!r) { c.k = 0; continue; }
    c.k = Math.min(1, c.k + dt * 9); f.hand(A); B.set(r.x, r.y, r.z).sub(A).multiplyScalar(c.k); const l = B.length() || .01; c.line.position.copy(A); c.line.quaternion.setFromUnitVectors(UP, B.clone().normalize()); c.line.scale.set(1, l, 1); const color = colorOf(f); c.line.material.color.set(color === '#ffffff' ? '#ff4f6a' : color); c.end.material.color.set(c.line.material.color); c.end.position.copy(A).add(B); c.end.rotation.y = f.yaw;
  }
}
