// Cars and people that fill the streets. Where they are depends only on the clock, so they cost
// nothing to send to friends.
import * as THREE from 'three';
import { merged, box, cyl, ball, cap, cone, toy, paint } from '../world/shapes.js';
import { tier } from '../core/device.js';
import { MID } from './City.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
const put = (m, i, x, y, z, a, s = 1, lean = 0) => { Q.setFromAxisAngle(Y, a); m.setMatrixAt(i, M.compose(P.set(x, y, z), Q, S.setScalar(s))); };
const many = (city, parts, n, material = toy) => { const m = new THREE.InstancedMesh(merged(parts), material, n); m.castShadow = true; m.frustumCulled = false; return city.keep(m); };

/* ---------- Cars: the lights change every 7 seconds, and everybody waits in line ---------- */
const wheels = (l, w) => [-1, 1].flatMap(a => [-1, 1].map(b => [cyl(.42, .42, .3, 12), '#23202e', [a * w, .42, b * l], [0, 0, 1.57]]));
const lights = l => [[box(.4, .22, .1), '#fff6cf', [.62, .85, l]], [box(.4, .22, .1), '#fff6cf', [-.62, .85, l]], [box(.36, .2, .1), '#e8333c', [.66, .88, -l]], [box(.36, .2, .1), '#e8333c', [-.66, .88, -l]]];
const CARS = {
  car: [[box(1.95, .75, 4.3, .3), '#ffffff', [0, .82, 0]], [box(1.7, .72, 2.2, .3), '#29354d', [0, 1.46, -.2]], [box(1.55, .16, 1.9), '#ffffff', [0, 1.85, -.2]], ...wheels(1.35, .9), ...lights(2.13)],
  taxi: [[box(1.95, .75, 4.4, .3), '#ffc51f', [0, .82, 0]], [box(1.7, .72, 2.3, .3), '#29354d', [0, 1.46, -.2]], [box(1.55, .16, 2), '#ffc51f', [0, 1.85, -.2]], [box(.8, .3, .4), '#fff6cf', [0, 2.06, -.2]], [box(2, .16, 4), '#2a2438', [0, .74, 0]], ...wheels(1.35, .9), ...lights(2.18)],
  bus: [[box(2.4, 2.5, 8.4, .3), '#ffffff', [0, 1.7, 0]], [box(2.46, .9, 7.6), '#29354d', [0, 2.15, 0]], [box(2.46, .3, 8.44), '#ff4f6a', [0, 1.25, 0]], ...wheels(2.8, 1.12), ...lights(4.2)]
};
const TINTS = ['#ff5a5f', '#3f8cff', '#ffffff', '#2ec4a6', '#ff9f43', '#9d7bff', '#e9edf5', '#4b5568'], CYCLE = 14, MOVE = 6;
export function traffic(city) {
  const list = [], n = [2, 3, 4][tier]; let k = 0;
  for (let line = -3; line <= 2; line++) for (const way of [1, -1]) for (const axis of [0, 1]) for (let i = 0; i < n; i++) list.push({ axis, way, at: 22 + 44 * line, slot: ((i * 7 + line * 3 + (way > 0 ? 1 : 4) + axis * 2) % 7 + 7) % 7, q: 0, kind: k++ % 9 === 4 ? 'bus' : k % 4 === 0 ? 'taxi' : 'car' });
  const taken = new Map(); for (const c of list) { const id = [c.axis, c.way, c.at, c.slot].join(), l = taken.get(id) || 0; c.q = l; taken.set(id, l + (c.kind === 'bus' ? 1.8 : 1)); }
  const meshes = {}; for (const kind in CARS) { const mine = list.filter(c => c.kind === kind); if (!mine.length) continue; const m = many(city, CARS[kind], mine.length); mine.forEach((c, i) => { c.i = i; m.setColorAt(i, C.set(kind === 'taxi' ? '#ffffff' : TINTS[(i * 5 + 2) % 8])); }); meshes[kind] = m; }
  city.cars = list;
  // at: where a car is and how fast it goes. North and south drive first, then east and west.
  const place = (c, t) => {
    const u = t / CYCLE + (c.axis ? .5 : 0), whole = Math.floor(u), k = Math.min(1, ((u - whole) * CYCLE) / MOVE), e = k * k * (3 - 2 * k), rest = 22 - 44 * 3 - (8.5 + 6.2 * c.q);
    let s = rest + (((c.slot + whole) % 7 + 7) % 7 + e) * 44; if (s > 156) s -= 308; const mid = c.axis ? 0 : MID, side = -c.way * 2.4;
    c.v = k < 1 ? (44 / MOVE) * 6 * k * (1 - k) : 0; c.size = Math.min(1, Math.max(0, (157 - Math.abs(s)) / 5)); // small at the edge of the map, where they turn around
    if (c.axis) { c.x = c.way * s; c.z = MID + c.at + c.way * 2.4; c.a = c.way * Math.PI / 2; } else { c.x = c.at + side; c.z = mid + c.way * s; c.a = c.way > 0 ? 0 : Math.PI; } c.len = c.kind === 'bus' ? 4.3 : 2.2;
  };
  return t => { for (const c of list) { place(c, t); put(meshes[c.kind], c.i, c.x, 0, c.z, c.a, c.size); } for (const k in meshes) meshes[k].instanceMatrix.needsUpdate = true; };
}

/* ---------- People: they walk around their block, and wave when you land next to them ---------- */
const person = (shirt, pants, hair, skin, extra = []) => [[cap(.27, .42, 7), shirt, [0, 1.02, 0], [0, 0, 0], [1.05, 1, .8]], [cap(.12, .5, 5), pants, [.14, .4, .06], [.25, 0, 0]], [cap(.12, .5, 5), pants, [-.14, .4, -.06], [-.25, 0, 0]], [cap(.085, .42, 4), shirt, [.36, 1.02, -.08], [-.35, 0, .2]], [cap(.085, .42, 4), shirt, [-.36, 1.02, .08], [.35, 0, -.2]], [ball(.33, 9), skin, [0, 1.72, 0]], [ball(.345, 9), hair, [0, 1.79, -.06], [0, 0, 0], [1, .9, 1]], [ball(.05, 5), '#1d1830', [.12, 1.72, .3]], [ball(.05, 5), '#1d1830', [-.12, 1.72, .3]], ...extra];
const FOLK = {
  hero: [person('#ff5a7a', '#3a4570', '#5b3a22', '#f6c9a0'), person('#ffd23e', '#2b3444', '#1d1a1a', '#8d5a3b'), person('#4aa3ff', '#e9edf5', '#e8c56a', '#ffd9b8', [[box(.4, .34, .14), '#7a4a2a', [.46, .72, 0]]]), person('#ffffff', '#33405e', '#3b2616', '#c98a5e', [[cap(.06, .26, 6), '#e5383b', [0, 1.08, .22]]]), person('#7ee0a4', '#51406e', '#d98a35', '#6f4530', [[cyl(.36, .36, .1, 12), '#ff7a3a', [0, 1.98, 0]]])],
  gold: [person('#fbf3e2', '#e9d5a8', '#1f9c94', '#c98a5e', [[ball(.3, 10), '#1f9c94', [0, 2, -.02], [0, 0, 0], [1.1, .6, 1.1]], [cone(.42, 1, 10), '#fbf3e2', [0, .55, 0]]]), person('#c8344a', '#8b2440', '#3b2616', '#8d5a3b', [[cone(.44, 1, 10), '#c8344a', [0, .55, 0]], [ball(.3, 10), '#f2b632', [0, 2, -.02], [0, 0, 0], [1.1, .6, 1.1]]]), person('#8b5fbf', '#5b3a86', '#1d1a1a', '#e9b083', [[cone(.46, 1.1, 10), '#8b5fbf', [0, .6, 0]], [ball(.37, 10), '#6d469c', [0, 1.78, -.08]]]), person('#d98a2b', '#7a4a1c', '#2a1a10', '#6f4530', [[cyl(.24, .3, .5, 10), '#b5722f', [0, 2.3, 0]]])]
};
// loops: [x, z, half width, half depth] of each walk.
export function people(city, look, loops, each = 1) {
  const kinds = FOLK[look], list = loops.flatMap(([x, z, w, d], n) => Array.from({ length: each }, (_, i) => ({ x, z, w, d, s: ((n * 37 + i * 61) % 100) / 100, way: (n + i) % 2 ? 1 : -1, v: 1.1 + ((n * 13 + i * 7) % 5) * .14, k: (n * 3 + i) % kinds.length })));
  const meshes = kinds.map((parts, k) => { const mine = list.filter(p => p.k === k); mine.forEach((p, i) => { p.i = i; }); return mine.length ? many(city, parts, mine.length, paint) : null; });
  city.people = list;
  const corner = (p, t) => { // walking around a rectangle
    const { w, d } = p, round = 4 * (w + d); let s = ((p.s * round + p.way * p.v * t) % round + round) % round; const f = p.way > 0 ? 0 : Math.PI;
    if (s < 2 * w) return [p.x - w + s, p.z - d, Math.PI / 2 + f]; s -= 2 * w; if (s < 2 * d) return [p.x + w, p.z - d + s, f]; s -= 2 * d; if (s < 2 * w) return [p.x + w - s, p.z + d, -Math.PI / 2 + f]; s -= 2 * w; return [p.x - w, p.z + d - s, Math.PI + f];
  };
  return (t, eye) => {
    for (const p of list) {
      const far = Math.abs(p.x - eye.x) + Math.abs(p.z - eye.z) > 170; if (far && p.off) continue; p.off = far; // too far to see
      let [x, z, a] = corner(p, t), y = Math.abs(Math.sin(t * p.v * 5 + p.s * 9)) * .08; p.px = x; p.pz = z; const dx = eye.x - x, dz = eye.z - z; if (eye.y < 6 && dx * dx + dz * dz < 30) { a = Math.atan2(dx, dz); y = Math.abs(Math.sin(t * 9 + p.s * 9)) * .45; } // they jump for joy
      put(meshes[p.k], p.i, x, y, z, a, far ? 0 : 1);
    }
    for (const m of meshes) if (m) m.instanceMatrix.needsUpdate = true;
  };
}
// The same thing in many places: trees, lamps, palms. spots: [x, y, z, size, turn].
// Many of the same thing, one group for each part of the city, so only the groups you can see are drawn.
export function rows(city, parts, spots, material = paint) {
  const parted = new Map(), shape = spots.length && merged(parts); for (const q of spots) { const k = `${Math.floor((q[0] + 162) / 81)},${Math.floor((q[2] - MID + 162) / 81)}`; parted.get(k)?.push(q) || parted.set(k, [q]); }
  for (const list of parted.values()) { const m = new THREE.InstancedMesh(shape, material, list.length); list.forEach(([x, y, z, s = 1, a = 0], i) => put(m, i, x, y, z, a, s)); m.instanceMatrix.needsUpdate = true; m.castShadow = true; m.computeBoundingSphere(); city.keep(m); }
}
