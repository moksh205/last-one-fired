// Smoke, flashes, walls, staples in the air, and the alarm clock: everything you can see of a fight.
import * as THREE from 'three';
import { scene, world, bits } from '../core/stage3d.js';
import { G, S } from '../core/state.js';
import { merged, box, paint, toy } from '../world/shapes.js';
import { SHAPES } from './guns.js';

const V = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1);
export const CLOUD = 3.7; // how wide a smoke is
// Where something you throw ends up: it flies in a bow, and stops at a wall or on the floor.
export function flight(x, y, z, yaw, pitch, speed, time) {
  let vx = Math.sin(yaw) * Math.cos(pitch) * speed, vy = Math.sin(pitch) * speed + 3.2, vz = Math.cos(yaw) * Math.cos(pitch) * speed; const c = world.course, dt = 1 / 30;
  for (let t = 0; t < time; t += dt) { const d = Math.hypot(vx, vy, vz) * dt || .001, n = c.ray(x, y, z, vx * dt / d, vy * dt / d, vz * dt / d, d + .2); if (n < d + .18) { if (y + vy * dt < .3) { y = .25; vy = Math.abs(vy) * .3; vx *= .5; vz *= .5; } else { vx *= -.25; vz *= -.25; } } else { x += vx * dt; y += vy * dt; z += vz * dt; } vy -= 17 * dt; } return { x, y: Math.max(.25, y), z };
}
export class Show {
  constructor() {
    this.bag = []; const keep = m => { scene.add(m); this.bag.push(m); return m; }; this.lines = []; this.nextLine = 0; this.fly = [];
    this.clouds = [0, 1, 2, 3, 4, 5].map(() => { const g = keep(new THREE.Group()); g.visible = false; const mat = new THREE.MeshLambertMaterial({ color: '#e8ecf6', emissive: '#8a93ac', emissiveIntensity: .55, side: THREE.DoubleSide }), geo = new THREE.IcosahedronGeometry(1, 2); for (let i = 0; i < 11; i++) { const m = new THREE.Mesh(geo, mat), a = i * 2.4, r = i ? .42 + (i % 3) * .16 : 0; m.position.set(Math.cos(a) * r, .1 + ((i * 5) % 7) * .1, Math.sin(a) * r); m.scale.setScalar(i ? .5 + (i % 4) * .07 : .8); g.add(m); } return g; });
    this.walls = [0, 1, 2, 3, 4, 5, 6, 7].map(() => { const m = keep(new THREE.Mesh(merged([[box(3.4, 2.5, .22), '#8fb4d8', [0, 1.35, 0]], [box(3.5, .16, .3), '#f4f6fb', [0, 2.66, 0]], [box(3.5, .16, .3), '#f4f6fb', [0, .12, 0]], ...[-1, 1].map(s => [box(.16, 2.7, .3), '#f4f6fb', [s * 1.7, 1.35, 0]]), [box(.7, .5, .26), '#ffe27a', [-.7, 1.7, 0], [0, 0, .08]], [box(.5, .6, .26), '#ffb3c4', [.5, 1.5, 0], [0, 0, -.06]]]), paint)); m.visible = false; m.castShadow = true; return m; });
    this.streaks = Array.from({ length: 28 }, () => { const m = keep(new THREE.Mesh(new THREE.BoxGeometry(.028, .028, 1), new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true, depthWrite: false }))); m.visible = false; return { m, t: 0 }; });
    this.clock = keep(new THREE.Mesh(SHAPES.clock, toy)); this.clock.castShadow = true; this.ring = keep(new THREE.Mesh(new THREE.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff4a5e', transparent: true, depthWrite: false }))); this.flash = keep(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }))); this.flash.visible = false; this.boomT = 0; this.star = 0;
  }
  streak(x, y, z, bx, by, bz, color = '#fff3c0') { const s = this.streaks[this.nextLine++ % this.streaks.length]; V.set(bx - x, by - y, bz - z); const d = V.length(); if (d < 1.2) return; s.m.quaternion.setFromUnitVectors(UP, V.normalize()); s.from = [x, y, z]; s.dir = [V.x, V.y, V.z]; s.far = d; s.t = 0; s.m.material.color.set(color); s.m.visible = true; }
  chips(x, y, z) { bits.burst(x, y, z, 4, ['#ffffff', '#d9dde8', '#c9b79a'], { speed: 2.4, up: 1.6, size: .09, life: .4 }); }
  throwIt(kind, x, y, z, yaw, pitch, end, time) { const m = new THREE.Mesh(kind === 'smoke' ? new THREE.CylinderGeometry(.09, .09, .24, 10) : new THREE.BoxGeometry(.2, .14, .16), new THREE.MeshLambertMaterial({ color: kind === 'smoke' ? '#8f9ad6' : '#ffd84d' })); scene.add(m); this.fly.push({ m, x, y, z, end, time, t: 0, up: 1.4 + Math.sin(pitch) * 2 }); }
  bang(x, y, z) { this.star = .16; this.flash.position.set(x, y, z); }
  explode(x, z) { this.boomT = 1.6; this.boomAt = [x, z]; for (let i = 0; i < 5; i++) bits.burst(x, 1.4, z, 40, ['#ff4a5e', '#ffc51f', '#ffffff', '#ff8a2a'], { speed: 14, up: 12, size: .5, life: 1.8, drag: 1, grav: 10 }); }
  // q: the shared state of the round (see modes/squad.js).
  update(dt, q) {
    const ct = G.ct; this.clouds.forEach((g, i) => { const s = q?.smokes[i]; g.visible = !!s && ct > s.t && ct < s.end; if (!g.visible) return; const k = Math.min(1, (ct - s.t) * 2.6, (s.end - ct) * 1.4), w = CLOUD * (.4 + .6 * k) * (k > .02 ? 1 : 0); g.position.set(s.x, .9, s.z); g.scale.set(w * (1 + Math.sin(S.time * .9 + i) * .02), w * .86, w); g.rotation.y = S.time * .1; });
    this.walls.forEach((m, i) => { const w = q?.walls.find(v => v.i === i), b = world.course?.shields[i]; m.visible = !!w && ct > w.t && ct < w.end; if (b) b.on = m.visible; if (!m.visible) return; const k = Math.min(1, (ct - w.t) * 5, (w.end - ct) * 4); m.position.set(w.x, (k - 1) * 2.7, w.z); m.rotation.y = w.a ? Math.PI / 2 : 0; if (b) Object.assign(b, { x: w.x, z: w.z, hx: w.a ? .14 : 1.72, hz: w.a ? 1.72 : .14 }); });
    for (const s of this.streaks) { if (!s.m.visible) continue; s.t += dt * 150; const len = Math.min(5, s.far * .5), at = Math.min(s.far, s.t); if (s.t > s.far + len) { s.m.visible = false; continue; } const from = Math.max(0, s.t - len), mid = (from + at) / 2; s.m.position.set(s.from[0] + s.dir[0] * mid, s.from[1] + s.dir[1] * mid, s.from[2] + s.dir[2] * mid); s.m.scale.z = Math.max(.05, at - from); }
    for (const f of [...this.fly]) { f.t += dt; const k = Math.min(1, f.t / f.time); f.m.position.set(f.x + (f.end.x - f.x) * k, f.y + (f.end.y - f.y) * k + Math.sin(k * Math.PI) * f.up, f.z + (f.end.z - f.z) * k); f.m.rotation.set(f.t * 11, f.t * 7, 0); if (k >= 1) { scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); this.fly.splice(this.fly.indexOf(f), 1); } }
    this.star = Math.max(0, this.star - dt); this.flash.visible = this.star > 0; if (this.star > 0) { this.flash.scale.setScalar(.4 + (.16 - this.star) * 9); this.flash.material.opacity = this.star / .16; }
    const b = q?.bomb, c = this.clock; c.visible = !!b && ['down', 'set', 'off'].includes(b.s); this.ring.visible = false; if (c.visible) { const live = b.s === 'set', left = Math.max(0, b.at - ct), rate = live ? 3 + (1 - Math.min(1, left / 35)) * 16 : 0; c.position.set(b.x, live ? Math.abs(Math.sin(ct * rate)) * .07 : 0, b.z); c.rotation.set(b.s === 'down' ? -.5 : 0, b.s === 'down' ? S.time : 0, live ? Math.sin(ct * rate * 2.2) * .09 : 0); if (live) { const k = (ct * rate * .16) % 1; this.ring.visible = true; this.ring.position.set(b.x, .04, b.z); this.ring.scale.setScalar(.6 + k * 3); this.ring.material.opacity = 1 - k; } }
    if (this.boomT > 0) { this.boomT -= dt; const k = 1 - this.boomT / 1.6; this.ring.visible = true; this.ring.position.set(this.boomAt[0], .3, this.boomAt[1]); this.ring.scale.setScalar(1 + k * 26); this.ring.material.opacity = 1 - k; }
  }
  dispose() { for (const m of this.bag) { scene.remove(m); m.geometry?.dispose(); } for (const f of this.fly) scene.remove(f.m); this.fly = []; }
}
