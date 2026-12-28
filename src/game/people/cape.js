// The hero's cape: a small piece of cloth. Two chains of points hang from your shoulders and are
// pulled along when you run, swing or fall. Every browser works out its own, it is only for show.
import * as THREE from 'three';
import { scene } from '../core/stage3d.js';
import { S } from '../core/state.js';

const ROWS = 7, LONG = .2, capes = new Map(), A = new THREE.Vector3(), Q = new THREE.Quaternion(), wide = i => .34 + i * .04;
function capeOf(f) {
  let c = capes.get(f); if (c) return c; const geo = new THREE.BufferGeometry(), index = []; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ROWS * 5 * 3), 3));
  for (let i = 0; i < ROWS - 1; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; index.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })); mesh.frustumCulled = false; mesh.castShadow = true; scene.add(mesh);
  c = { mesh, p: Array.from({ length: ROWS * 2 }, () => new THREE.Vector3()), old: Array.from({ length: ROWS * 2 }, () => new THREE.Vector3()), on: false }; capes.set(f, c); return c;
}
export function drawCapes(dt) {
  const step = Math.min(dt, 1 / 30);
  for (const f of S.all) {
    const color = !f.hidden && f.look?.cape, c = color ? capeOf(f) : capes.get(f); if (!c) continue; c.mesh.visible = !!color; if (!color) { c.on = false; continue; }
    const body = f.parts.torso, size = body.scale, put = (x, y, z, o) => o.set(x * size.x, y * size.y, z * size.z).applyQuaternion(body.quaternion).add(body.position); c.mesh.material.color.set(color); Q.copy(body.quaternion).invert();
    put(0, .34, -.33, A); if (!c.on || A.distanceToSquared(c.p[0]) > 16) { c.on = true; for (let i = 0; i < ROWS; i++) for (const s of [0, 1]) { put((s ? 1 : -1) * wide(i), .34 - i * LONG, -.33 - i * .05, c.p[i * 2 + s]); c.old[i * 2 + s].copy(c.p[i * 2 + s]); } }
    const keep = Math.pow(.94, step * 60), wind = Math.min(1.5, f.vel.length() * .06) * step;
    for (let i = 0; i < ROWS; i++) for (const s of [0, 1]) {
      const p = c.p[i * 2 + s], o = c.old[i * 2 + s]; if (!i) { put((s ? 1 : -1) * wide(0), .34, -.33, p); continue; }
      const vx = (p.x - o.x) * keep, vy = (p.y - o.y) * keep, vz = (p.z - o.z) * keep, w = Math.sin(S.time * 13 + i * 1.3 + s) * wind * i * .12; o.copy(p); p.x += vx + w; p.y += vy - 15 * step * step + w * .7; p.z += vz - w;
      const up = c.p[i * 2 - 2 + s], d = p.distanceTo(up) || .01; p.sub(up).multiplyScalar(LONG * 1.12 / d).add(up);
      A.copy(p).sub(body.position).applyQuaternion(Q); const back = -.3 - i * .012; if (A.z > back * size.z && A.y > -1.3) { A.z = back * size.z; p.copy(A).applyQuaternion(body.quaternion).add(body.position); } if (p.y < f.pos.y + .06) p.y = f.pos.y + .06; // not through your back
    }
    for (let i = 1; i < ROWS; i++) { const a = c.p[i * 2], b = c.p[i * 2 + 1]; A.copy(b).sub(a); const d = A.length() || .01, k = (d - wide(i) * 2 * size.x) / d / 2; a.addScaledVector(A, k); b.addScaledVector(A, -k); }
    const pos = c.mesh.geometry.attributes.position; put(0, 0, -1, A); A.sub(body.position).multiplyScalar(.1); // the cloth bends around your back a little
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < 5; j++) { const t = j / 4, a = c.p[i * 2], b = c.p[i * 2 + 1], bend = Math.sin(t * Math.PI) * (.5 + i * .12) + Math.sin(t * 9 + i + S.time * 5) * wind * 2; pos.setXYZ(i * 5 + j, a.x + (b.x - a.x) * t + A.x * bend, a.y + (b.y - a.y) * t + A.y * bend, a.z + (b.z - a.z) * t + A.z * bend); }
    pos.needsUpdate = true; c.mesh.geometry.computeVertexNormals();
  }
}
