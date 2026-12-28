// The adventure courses. Like the race course they grow from a seed, and everything that moves
// depends only on the clock, so everybody in a room sees the same blades and guards.
// Every section also leaves a trail of steps (way) that shows the bots how to get through it.
import * as THREE from 'three';
import { Course } from './Course.js';
import { merged, mesh, toy, box, cyl, ball, cap, cone, torus } from './shapes.js';
import { onion, archway, roofShape, stones, glow, lightPool } from './scenes.js';
import { clamp, shuffle } from '../core/util.js';

const TAU = Math.PI * 2, GOLD = '#f2b632', wave = (t, speed, phase = 0) => Math.sin(t * speed + phase);
const LOOK = {
  palace: { stone: 1, slabs: ['#f4d59b', '#eec988', '#f0d3a4'], side: '#dba765', deep: '#b97f45', trim: '#1f9c94', rest: '#fbe9c4', lamp: '#ffb52e', post: '#f7deb0', cloth: '#c8344a' },
  night: { stone: 2, slabs: ['#8a4d6e', '#74609f', '#5f78a8'], side: '#6d78b6', deep: '#454f8a', trim: '#8f9ad6', rest: '#9aa5de', lamp: '#ffcf5c', post: '#3a3168', cloth: '#c23a55' }
};
const gemShape = merged([[new THREE.OctahedronGeometry(.27), '#ff3d5a', [0, 0, 0], [0, 0, 0], [1, 1.25, 1]], [new THREE.OctahedronGeometry(.14), '#ffb3c0', [0, .03, .1]]]), purseShape = merged([[ball(.25, 12), '#d98a2b', [0, -.04, 0], [0, 0, 0], [1, .95, 1]], [cyl(.12, .16, .12, 10), '#d98a2b', [0, .2, 0]], [torus(.13, .035, 12), GOLD, [0, .16, 0], [1.57, 0, 0]], [cyl(.13, .13, .05, 12), '#ffd84d', [0, 0, .23], [1.57, 0, 0]]]);
const gemLook = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#ffffff', emissive: '#3a1008' });

export class Trail extends Course {
  get trail() { return true; }
  get look() { return LOOK[this.world]; }
  init() { this.gems = []; this.way = []; this.ropes = []; this.guards = []; this.piles = []; this.shine = []; this.tint = 0; this.pools = []; }

  /* ---------- Building blocks ---------- */
  next() { if (!this.gems) this.init(); this.colors = this.look.slabs[this.tint++ % 3]; }
  flush() {
    if (this.parts.length) { const m = this.add(new THREE.Mesh(merged(this.parts), stones[this.look.stone])); m.castShadow = true; this.parts = []; }
    if (this.shine.length) { this.scene.add(this.keep(new THREE.Mesh(merged(this.shine), glow))); this.shine = []; }
  }
  keep(m) { this.meshes.push(m); return m; }
  // A floor is one slab on a tall block of stone, with a colored line round the top.
  tilesOf(w, len, color = this.colors) {
    const L = this.look, out = [[box(w, .34, len, .06), color, [0, -.17, 0]]];
    if (w > 2.2) out.push([box(w - .06, .22, len - .06), L.trim, [0, -.44, 0]]);
    out.push([box(w - .24, 3.4, len - .24), L.side, [0, -2.2, 0]]); if (w > 2.2) out.push([box(w - .9, 14, len - .9), L.deep, [0, -10.5, 0]]);
    return out;
  }
  floor(o) { const p = super.floor(o); p.th = o.thin ? .5 : 3; p.soft = o.soft; return p; }
  slab(o) { // a thin floor with nothing under it
    const keep = this.tilesOf; this.tilesOf = (w, len, c = this.colors) => [[box(w, .4, len, .1), c, [0, -.2, 0]], [box(w * .8, .3, len * .8), this.look.side, [0, -.5, 0]]]; const p = this.floor({ ...o, thin: true }); this.tilesOf = keep; return p;
  }
  // A wall you can run along. side: -1 left, 1 right. face: how far from the middle.
  runwall(side, face, from, len, up = 6, down = 7) {
    const L = this.look, x = side * (face + .6), z = from - len / 2, parts = [[box(1.2, up + down, len, .08), L.side, [0, (up - down) / 2, 0]], [box(1.5, .5, len + .3), L.post, [0, up, 0]], [box(1.34, .34, len + .1), L.trim, [0, .25, 0]], [box(1.34, .34, len + .1), L.trim, [0, 3.35, 0]]], n = Math.max(1, Math.round(len / 3));
    for (let i = 0; i < n; i++) { const at = -len / 2 + (len / n) * (i + .5); this.world === 'palace' ? parts.push([archway(1.1, 2.1, .1, .16), L.post, [-side * .62, .75, at], [0, Math.PI / 2, 0]], [onion(10), i % 2 ? L.trim : GOLD, [0, up + .2, at], [0, 0, 0], [1, .9, 1]]) : parts.push([box(.1, 1.5, 1), '#4a4278', [-side * .62, 1.8, at]]); if (this.world === 'night') this.shine.push([box(.06, 1.2, .72), (i * 7 + this.tint) % 3 ? '#ffc95c' : '#3a4480', [x - side * .7, this.y + 1.8, z + at]]); }
    const p = this.wall(x, z, 1.2, len, up, parts); p.base = this.y - down; p.th = up + down; p.run = true; return p;
  }
  gem(x, y, z) { this.gems.push({ x, y, z }); }
  gemLine(x0, y0, z0, x1, y1, z1, n, arc = 0) { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : .5; this.gem(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * arc, z0 + (z1 - z0) * k); } }
  // Steps for the bots. act: jump, wall (jump onto a wall), push (off a wall), wait (until ok(t) is true).
  step(x, z, act = '', more = {}) { this.way.push({ x, z, y: this.y, act, ...more }); }
  lamp(x, z, h = 2.6) {
    const L = this.look, y = this.y;
    if (this.world === 'palace') { this.parts.push([cyl(.1, .17, h, 8), '#8a5a1c', [x, y + h / 2, z]], [cyl(.4, .16, .34, 10), GOLD, [x, y + h, z]]); this.shine.push([ball(.24, 8), L.lamp, [x, y + h + .36, z], [0, 0, 0], [1, 1.6, 1]], [ball(.13, 7), '#fff2b8', [x, y + h + .32, z + .1], [0, 0, 0], [1, 1.5, 1]]); }
    else { this.parts.push([cyl(.08, .11, h, 7), L.post, [x, y + h / 2, z]], [cone(.34, .3, 4), L.post, [x, y + h + .5, z], [0, .785, 0]]); this.shine.push([box(.34, .46, .34), L.lamp, [x, y + h + .14, z]]); this.pools.push([x - Math.sign(x) * .9, y, z]); }
  }
  rest() { // a carpet where you come back if you fall
    const z = this.z, L = this.look; this.next(); this.floor({ w: 9, len: 5, colors: L.rest });
    this.parts.push([box(3.4, .05, 4), L.cloth, [0, this.y + .02, z - 2.5]], [box(2.8, .06, 3.4), this.world === 'palace' ? '#e0607a' : '#3f57a8', [0, this.y + .025, z - 2.5]], [box(1.6, .07, 2.2), GOLD, [0, this.y + .025, z - 2.5]]);
    for (const x of [-4, 4]) this.lamp(x, z - 2.5);
    this.flush(); this.stops.push({ z: z - 2.5, y: this.y }); this.step(0, z - 2.5); this.gem(-1.6, this.y + 1.1, z - 2.5); this.gem(1.6, this.y + 1.1, z - 2.5);
  }
  sign(x, z, text) { // the gate at the start and at the end
    const end = text !== 'GO!', L = this.look, y = this.y, parts = this.world === 'palace'
      ? [[archway(8.6, 6.2, 1.2, 1.5), L.post, [0, 0, 0]], [box(12.6, .6, 1.8), L.trim, [0, 8.2, 0]], ...[-6.2, 6.2].flatMap(s => [[cyl(.95, 1.1, 8.4, 14), L.side, [s, 4.2, 0]], [onion(14), end ? GOLD : L.trim, [s, 8.4, 0], [0, 0, 0], [2.4, 2.4, 2.4]]]), [onion(16), GOLD, [0, 8.4, 0], [0, 0, 0], [end ? 4.6 : 3, end ? 4 : 2.6, end ? 4.6 : 3]], [box(8.4, .25, .3), GOLD, [0, 6.1, .7]]]
      : [[box(1.6, 8, 1.8), L.side, [-5.4, 4, 0]], [box(1.6, 8, 1.8), L.side, [5.4, 4, 0]], [box(12.8, 1.1, 1.5), L.trim, [0, 7.4, 0]], [roofShape(2.6, 1.6, 13.4), '#8a3f63', [0, 7.9, 0], [0, 1.571, 0]], ...[-5.4, 5.4].map(s => [cone(1.5, 2.6, 4), '#4b3f86', [s, 9.6, 0], [0, .785, 0]])];
    const g = this.add(mesh(parts, stones[L.stone])); g.position.set(x, y, z);
    const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 1024; c.height = 176; const word = end ? (this.world === 'palace' ? 'The Golden Gate' : 'The Hideout') : (this.world === 'palace' ? 'Sand Palace' : 'Night Rooftops');
    q.fillStyle = this.world === 'palace' ? '#a62a3c' : '#2a2560'; q.fillRect(0, 0, 1024, 176); q.strokeStyle = GOLD; q.lineWidth = 8; q.strokeRect(14, 14, 996, 148); q.font = this.world === 'palace' ? '112px Rakkas, Georgia, serif' : '700 118px "Grenze Gotisch", Georgia, serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#ffe9b0'; q.fillText(word, 512, 94);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const s = new THREE.MeshLambertMaterial({ color: GOLD }), f = new THREE.MeshBasicMaterial({ map: tex }), b = this.add(new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.45, .2), [s, s, s, s, f, f])); b.position.set(x, y + (this.world === 'palace' ? 7.15 : 6), z + (this.world === 'palace' ? .85 : .9)); b.userData.tex = tex;
    this.tall.push({ z, meshes: [g, b] }); for (const s2 of [-4.2, 4.2]) this.lamp(s2, z + 2.2, 2.2); if (end) { this.step(0, z - 1.5); this.step(0, z - 5); this.gemLine(-3, y + 1.1, z + 2, 3, y + 1.1, z + 2, 5); }
  }
  banner(x, y, z, w = 1.4, h = 3.6, color = this.look.cloth) { this.parts.push([box(w, h, .1), color, [x, y - h / 2, z]], [box(w, .22, .14), GOLD, [x, y - h + .3, z]], [cap(.08, w + .3, 6), GOLD, [x, y + .05, z], [0, 0, 1.57]]); }

  /* ---------- Shared sections ---------- */
  chasm() { // two holes that are too wide to jump: run along the walls
    const s = this.rnd() < .5 ? 1 : -1, w = 8.6;
    for (const side of [s, -s]) {
      const lead = side === s ? 0 : 3, z = this.z - lead; this.floor({ w, len: 3.4 + lead }); this.runwall(side, 3.3, z - .6, 14.2); this.step(side * 2.3, z - 1, '', { tight: true }); this.step(side * 2.6, z - 2.9, 'wall', { side });
      this.gemLine(side * 2.75, this.y + 1.9, z - 5, side * 2.75, this.y + 1.7, z - 11.5, 5, .7); this.z -= 9; this.step(side * 2.2, z - 13.6); if (side === -s) this.floor({ w, len: 2.4 });
    }
  }
  zigzag() { // jump from wall to wall
    const s = this.rnd() < .5 ? 1 : -1, z = this.z; this.floor({ w: 7.4, len: 3 });
    this.runwall(s, 2.5, z - .4, 9.4); this.runwall(-s, 2.5, z - 7.6, 11.4); this.step(s * 1.7, z - .8, '', { tight: true }); this.step(s * 1.8, z - 2.5, 'wall', { side: s }); this.step(s * 2, z - 8, 'push', { side: -s });
    this.gemLine(s * 1.9, this.y + 1.9, z - 4.4, s * 1.9, this.y + 2.2, z - 7.4, 3, .3); this.gemLine(-s * 1.9, this.y + 2.6, z - 11, -s * 1.9, this.y + 1.8, z - 15.6, 4, .4);
    this.z -= 14.8; this.step(-s * 1.2, z - 18.8); this.floor({ w: 7.4, len: 3 });
  }
  stairs(steps, rise, w = 7.6, len = 4.4) { // blocks to pull yourself up
    for (let i = 0; i < steps; i++) { const z = this.z; this.y += rise; this.next(); const x = ((i % 2) * 2 - 1) * (steps > 1 ? .7 : 0); this.floor({ x, w, len, at: z }); this.z = z - len; this.step(x, z + 1.05, 'jump', { climb: true }); this.step(x, z - 1.5); this.gem(x, this.y + 1.1, z - len / 2); }
  }

  /* ---------- Clock ---------- */
  update(t) {
    super.update(t); if (!this.gemMesh) this.lastly();
    const m = this.gemMesh, M = this.M; for (let i = 0; i < this.gems.length; i++) { const g = this.gems[i], k = g.got ? 0 : 1; M.makeRotationY(t * 2.4 + i * .5); if (!k) M.scale(this.zero); M.setPosition(g.x, g.y + Math.sin(t * 2.6 + i * .7) * .09, g.z); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true;
    for (const g of this.guards) g.update(t);
  }
  lastly() { this.M = new THREE.Matrix4(); this.zero = new THREE.Vector3(0, 0, 0); this.gemMesh = new THREE.InstancedMesh(this.world === 'palace' ? gemShape : purseShape, gemLook, this.gems.length); this.gemMesh.frustumCulled = false; this.gemMesh.castShadow = true; this.scene.add(this.gemMesh); if (this.pools.length) this.scene.add(this.keep(lightPool(this.pools))); this.way.sort((a, b) => b.z - a.z); }
  dispose() { if (this.gemMesh) this.scene.remove(this.gemMesh); this.gemMesh?.dispose(); for (const g of this.guards) for (const m of g.meshes) { this.scene.remove(m); m.geometry.dispose(); } super.dispose(); }

  /* ---------- Questions the body asks ---------- */
  runWall(x, y, z, side) { return this.near(z).find(p => p.run && Math.sign(p.x - x) === side && Math.abs(x - p.x) - p.hx < 1.2 && Math.abs(z - p.z) < p.hz && y > p.base + 1 && y + 1.2 < p.top) || null; }
  ropeAt(x, y, z) { return this.ropes.find(r => z < r.z0 && z > r.z1 && Math.abs(x - r.x) < 1 && Math.abs(y - r.at(z)) < .55) || null; }
  ledge(x, z, y, dx, dz) { // how far above your feet the edge in front of you is, or 0
    const px = x + dx * .68, pz = z + dz * .68; let top = -99;
    for (const p of this.near(pz)) { if (p.off || p.smooth || Math.abs(px - p.x) > p.hx || Math.abs(pz - p.z) > p.hz) continue; const t = this.topAt(p, pz); if (t > y + .3 && t - p.th < y + 1.6) top = Math.max(top, t); }
    return top > -99 ? top - y : 0;
  }
  killY(z) { let y = this.stops[this.stopFor(z)].y; for (const p of this.near(z)) if (p.kind === 'floor' && !p.run) y = Math.min(y, p.top); return y - 5; }
  hidden(x, z, y) { return this.piles.some(p => Math.hypot(x - p.x, z - p.z) < p.r && Math.abs(y - p.y) < 1.4); }
  watched(x, z, y, t) { // 0 to 1: how well a guard can see you
    let most = 0; if (this.hidden(x, z, y)) return 0;
    for (const g of this.guards) most = Math.max(most, g.sees(x, z, y, t)); return most;
  }
}

/* ---------- The Sand Palace ---------- */
export class Palace extends Trail {
  get world() { return 'palace'; }
  spikes() { // rows of spikes that come out of the floor
    const z = this.z, len = 23; this.floor({ w: 8.4, len }); const beat = .34 + this.rnd() * .06;
    for (let i = 0; i < 5; i++) {
      const at = z - 3.2 - i * 4.2, half = i % 2 ? 1 : 0, phase = i * .37 + this.rnd() * .2, y = this.y, parts = [];
      const strips = half ? [[-2.1, 3.9, 0], [2.1, 3.9, .5]] : [[0, 8, 0]];
      for (const [x, w, off] of strips) {
        const list = []; for (let a = 0; a < Math.round(w / .62); a++) for (let b = 0; b < 3; b++) list.push([cone(.15, .95, 6), b % 2 ? '#e9ecf5' : '#c7cede', [-w / 2 + .31 + a * .62, .45, (b - 1) * .58]]);
        const m = this.add(mesh(list, toy)), up = t => { const k = (((t * beat + phase + off) % 1) + 1) % 1; return k < .42 ? Math.min(1, k * 16) : k < .5 ? 1 - (k - .42) * 12.5 : k > .93 ? .16 : 0; };
        this.parts.push([box(w, .05, 1.9), '#8a4a2c', [x, y + .015, at]], [box(w - .2, .06, 1.7), '#5b2b1c', [x, y + .02, at]]);
        this.hazards.push({ z: at, reach: 2, spike: up, x, w, update: t => m.position.set(x, y - 1 + up(t), at), test: (px, pz, feet, t) => (up(t) > .4 && Math.abs(px - x) < w / 2 && Math.abs(pz - at) < 1.05 && feet - y < .62 ? [(px - x) * .1, 1, 6.6] : null) });
      }
      this.step(half ? 2.1 : 0, at + 1.75, 'wait', { ok: t => { const k = this.hazards.filter(h => h.spike && h.z === at && Math.abs(h.x - (half ? 2.1 : 0)) < h.w / 2)[0]; return k.spike(t + .1) < .3 && k.spike(t + .5) < .3; } }); this.step(half ? 2.1 : 0, at - 1.6);
      if (half) this.gem(-2.1, y + 1.5, at); else this.gem(this.rnd() < .5 ? -2 : 2, y + 1.7, at);
    }
    for (const x of [-4.6, 4.6]) for (let i = 0; i < 4; i++) { const at = z - 2 - i * 6.3; this.parts.push([cyl(.42, .5, 5.4, 12), this.look.post, [x, this.y + 2.6, at]], [cyl(.66, .46, .5, 12), GOLD, [x, this.y + 5.5, at]], [onion(10), this.look.trim, [x, this.y + 5.7, at], [0, 0, 0], [1.1, 1.1, 1.1]]); }
  }
  blades() { // a narrow bridge under swinging blades, with saws between them
    const z = this.z, y = this.y; this.floor({ w: 4.4, len: 23 });
    [4.6, 11.4, 18.2].forEach((d, i) => this.scythe(z - d, 1.55 + this.rnd() * .35, i * 2.1 + this.rnd() * 2));
    [8, 14.8].forEach((d, i) => {
      const at = z - d, sp = 1.5 + this.rnd() * .4, ph = this.rnd() * TAU, parts = [[cyl(.82, .82, .1, 20), '#dfe5f0', [0, 0, 0], [1.57, 0, 0]], [cyl(.3, .3, .16, 12), GOLD, [0, 0, 0], [1.57, 0, 0]], ...Array.from({ length: 12 }, (_, k) => [cone(.15, .3, 3), '#aab4c8', [Math.cos(k * .5236) * .88, Math.sin(k * .5236) * .88, 0], [0, 0, k * .5236 - 1.57]])], m = this.add(mesh(parts, toy)), x = t => wave(t, sp, ph) * 1.55;
      this.parts.push([box(4.1, .04, .26), '#5b2b1c', [0, y + .02, at]]); this.gem(0, y + 2.4, at);
      this.hazards.push({ z: at, reach: 1.6, update: t => { m.position.set(x(t), y + .34, at); m.rotation.z = -t * 9; }, test: (px, pz, feet, t) => (Math.hypot(px - x(t), 0) < 1.05 && Math.abs(pz - at) < .5 && feet - y < 1.05 ? [px - x(t), .7, 6.2] : null) });
      this.step(0, at + 1.6, 'wait', { ok: t => Math.abs(x(t + .3)) > .4 || true, hop: true });
    });
  }
  scythe(z, speed, phase) {
    const y = this.y, L = 5.2, py = y + 6.4, swing = 1.15, half = (r, t) => new THREE.CylinderGeometry(r, r, t, 26, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2);
    const m = this.add(mesh([[cyl(.1, .1, L - .6, 8), '#8a5a1c', [0, -(L - .6) / 2, 0]], [cyl(.2, .2, .5, 10), GOLD, [0, -L + .9, 0]], [half(1.62, .05), '#ffffff', [0, -L + .75, 0]], [half(1.46, .12), '#b9c4d8', [0, -L + .75, 0]], [half(.7, .2), GOLD, [0, -L + .76, 0]], [box(3.3, .2, .16), '#8a5a1c', [0, -L + .8, 0]], ...[-1, 1].map(s => [ball(.16, 8), GOLD, [s * 1.66, -L + .8, 0]])], toy)); m.position.set(0, py, z);
    const g = this.add(mesh([[box(9.6, .5, .6), this.look.trim, [0, 6.6, 0]], ...[-1, 1].flatMap(s => [[cyl(.34, .42, 9, 12), this.look.post, [s * 4.4, 2, 0]], [onion(10), GOLD, [s * 4.4, 6.8, 0], [0, 0, 0], [1, 1, 1]]])], stones[1])); g.position.set(0, y, z); this.tall.push({ z, meshes: [m, g] });
    const at = t => swing * wave(t, speed, phase), hit = (px, pz, feet, t) => { const a = at(t), hx = Math.sin(a) * L, hy = py - Math.cos(a) * L; return Math.abs(px - hx) < 1.5 && Math.abs(pz - z) < .62 && hy - feet < 2.4 && feet - hy < 1.3; };
    this.hazards.push({ z, reach: 2, swing: true, update: t => { m.rotation.z = at(t); }, test: (px, pz, feet, t) => (hit(px, pz, feet, t) ? [Math.sign(Math.cos(t * speed + phase)) || 1, .3, 9] : null) });
    this.step(0, z + 1.9, 'wait', { ok: t => [.12, .22, .32, .42, .5].every(d => !hit(0, z + 1.9 - d * 6 + (d > .4 ? .4 : 0), y, t + d) || Math.abs(z + 1.9 - d * 6 - z) > .8) && Math.abs(Math.sin(at(t + .3)) * L) > 1.75 }); this.step(0, z - 1.4);
  }
  crushers() { // walls that slam together
    const z = this.z, y = this.y; this.floor({ w: 7, len: 23 });
    for (let i = 0; i < 4; i++) {
      const at = z - 3.6 - i * 5.2, sp = .27 + this.rnd() * .06, ph = i * .31 + this.rnd() * .2, shut = t => { const k = (((t * sp + ph) % 1) + 1) % 1; return k < .5 ? 0 : k < .56 ? (k - .5) / .06 : k < .72 ? 1 : Math.max(0, 1 - (k - .72) / .22); };
      for (const s of [-1, 1]) { const p = this.wall(s * 5, at, 3.2, 2.1, 4.4, [[box(3.2, 4.4, 2.1), '#d39a58', [0, 2.2, 0]], [box(.3, 4.5, 2.2), '#8b2440', [-s * 1.5, 2.2, 0]], ...[1, 2.2, 3.4].map(h => [cone(.22, .5, 5), '#eef2fa', [-s * 1.85, h, 0], [0, 0, s * 1.57]]), [archway(1.3, 2.6, .1, .2), GOLD, [0, .7, 1.05]]], t => [-s * shut(t) * 3.28, 0, 0], 0); p.smooth = true; }
      this.hazards.push({ z: at, reach: 2.2, update: () => {}, test: (px, pz, feet, t) => (shut(t) > .72 && Math.abs(pz - at) < 1.2 && feet - y < 4 ? [px * .1, Math.sign(pz - at) || 1, 8] : null) });
      this.step(0, at + 2.2, 'wait', { ok: t => [0, .2, .4, .65].every(d => shut(t + d) < .25) }); this.step(0, at - 1.9); this.gem(0, y + 1.1, at);
    }
  }
  sands() { // rivers of sand that carry you to the side
    const z = this.z, y = this.y, first = this.rnd() < .5 ? 1 : -1; this.next(); this.floor({ w: 9.4, len: 1.6, at: z });
    for (let i = 0; i < 4; i++) {
      const at = z - 1.6 - i * 5.2, d = (i % 2 ? 1 : -1) * first, v = 3.5 + this.rnd() * .8; this.floor({ w: 9.4, len: 4, at, belt: [d * v, 0], colors: '#e8b04e' }); this.floor({ w: 9.4, len: 1.2, at: at - 4 });
      const list = []; for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) list.push([cap(.05, .9, 5), '#ffe0a0', [k * 1.6 - 4 + (j % 2) * .8, 0, -.8 - j * 1.2], [0, 0, 1.57], [1, 1, 1]]); const m = this.add(mesh(list, toy, false));
      this.hazards.push({ z: at - 2, reach: 0, update: t => m.position.set(d * ((t * v) % 1.6 - .8), y + .03, at), test: () => null });
      const px = -d * (1.2 + this.rnd() * 1.6); this.wall(px + d * 2.4, at - 2, 1.3, 1.3, 2.6, [[cyl(.62, .72, 2.6, 12), this.look.post, [0, 1.3, 0]], [cyl(.85, .62, .4, 12), GOLD, [0, 2.6, 0]]]);
      this.step(px * .8, at + .5); this.step(px * .8, at - 4.5); this.gem(px - d * 1.4, y + 1.1, at - 2);
    }
    this.z = z - 1.6 - 4 * 5.2;
  }
  boulders() { // run uphill while stone balls roll down
    const z = this.z, y = this.y, len = 23, rise = 4; this.floor({ w: 9.6, len, rise }); const height = pz => y + rise * clamp((z - pz) / len, 0, 1);
    for (const x of [-4.95, 4.95]) this.wall(x, z - len / 2, .5, len, rise + 1.2, [[box(.5, 1.1, len + .3), this.look.post, [0, rise / 2 + .5, 0], [Math.atan2(rise, len), 0, 0]]]).smooth = true;
    [-3.3, 0, 3.3].forEach((x, i) => {
      const speed = 5 + this.rnd() * 1.4, cycle = len + 12 + this.rnd() * 6, phase = this.rnd() * cycle, at = t => (((t * speed + phase) % cycle) + cycle) % cycle, m = this.add(mesh([[ball(1.22, 14), '#b07b48'], [torus(1.2, .13, 24), '#7a4a2a', [0, 0, 0], [0, 1.57, 0]], ...[-.75, .75].map(o => [torus(.95, .09, 20), '#d9a765', [o, 0, 0], [0, 1.57, 0]])], toy));
      this.hazards.push({ z: z - len / 2, reach: len / 2 + 3, lane: x, at: t => z - len + at(t), update: t => { const s = at(t); m.visible = s < len + 1.5; m.position.set(x, height(z - len + s) + 1.2 - Math.max(0, s - len) * 1.2, z - len + s); m.rotation.x = s / 1.2; }, test: (px, pz, feet, t) => { const s = at(t), hz = z - len + s; return s > len + .4 || Math.abs(px - x) > 1.3 || Math.abs(pz - hz) > 1.35 || feet - height(hz) > 2.1 ? null : [(px - x) * .6, 1, 8.2]; } });
    });
    this.lanes = [-1.65, 1.65]; for (let d = 2; d < len; d += 3) this.step(d % 2 ? 1.65 : 1.65, z - d); this.gemLine(1.65, y + 1.9, z - 5, 1.65, y + rise + .6, z - 19, 6);
  }
  pillars() { // pillars that rise and sink
    const z = this.z;
    for (let r = 0; r < 5; r++) {
      const at = z - 1.4 - r * 4.4, speed = .9 + this.rnd() * .4, phase = this.rnd() * TAU;
      for (const i of [0, 1]) { const x = i ? 2.3 : -2.3, off = i * Math.PI; this.floor({ x, w: 3.1, len: 3, at, move: t => [0, (wave(t, speed, phase + off) - 1) * .75, 0], reach: 0, colors: (r + i) % 2 ? '#2fb0a6' : '#f0c36a' }); this.gem(x, this.y + 1.4, at - 1.5); }
      const x = r % 2 ? 2.3 : -2.3; this.step(x, at + 1.85, 'jump', { hopTo: true }); this.step(x, at - 1.6);
    }
    this.z = z - 1.4 - 5 * 4.4 + .1; this.step(0, this.z + 1.75, 'jump', { hopTo: true });
  }
  climb() { this.floor({ w: 8, len: 3 }); this.step(0, this.z + 1.4); this.stairs(3, 2.75); this.floor({ w: 7.6, len: 3 }); for (const x of [-3.2, 3.2]) this.banner(x, this.y + 4.4, this.z + .2); }
}

/* ---------- Night Rooftops ---------- */
const guardBody = () => merged([[cyl(.34, .55, 1.15, 14), '#a62a3c', [0, .85, 0]], [ball(.36, 14), '#a62a3c', [0, 1.42, 0], [0, 0, 0], [1.15, .8, .9]], [cyl(.4, .4, .12, 14), GOLD, [0, .95, 0]], ...[-1, 1].flatMap(s => [[ball(.2, 10), '#3a2a22', [s * .2, .16, .06], [0, 0, 0], [1, .7, 1.4]], [cap(.11, .42, 8), '#8b2235', [s * .44, 1.15, .14], [-.7, 0, s * .25]], [ball(.12, 8), '#f0c39a', [s * .48, .95, .38]]]), [ball(.4, 18), '#f0c39a', [0, 1.95, 0]], [ball(.1, 8), '#e2a27c', [0, 1.9, .4]], [cap(.075, .22, 8), '#4a2a1c', [.13, 1.78, .36], [0, .3, 1.25]], [cap(.075, .22, 8), '#4a2a1c', [-.13, 1.78, .36], [0, -.3, -1.25]], ...[-1, 1].flatMap(s => [[ball(.065, 8), '#ffffff', [s * .15, 2.03, .35]], [ball(.036, 6), '#1a1433', [s * .15, 2.03, .405]], [cap(.03, .1, 5), '#4a2a1c', [s * .15, 2.14, .37], [0, 0, s * 1.3]]]), [ball(.43, 16), '#8a93ad', [0, 2.08, -.02], [0, 0, 0], [1, .72, 1]], [cyl(.52, .52, .06, 18), '#8a93ad', [0, 2.12, 0]], [cone(.08, .34, 8), GOLD, [0, 2.5, 0]], [cyl(.045, .045, 2.7, 6), '#5b3a22', [-.6, 1.35, .32]], [cone(.11, .4, 4), '#dfe5f0', [-.6, 2.85, .32]], [cyl(.02, .02, .3, 5), '#2a2350', [.5, .95, .55]], [cyl(.16, .16, .05, 8), '#2a2350', [.5, .78, .55]]]);
export class Guard {
  // Walks from z0 to z1 and back, and turns round at each end.
  constructor(course, x, z0, z1, phase, range = 7.6) {
    Object.assign(this, { x, z0, z1, phase, range, y: course.y, course, half: .5 }); const len = Math.abs(z1 - z0), walk = len / 2.5; this.turn = 1.1; this.cycle = 2 * (walk + this.turn); this.walk = walk;
    this.body = new THREE.Mesh(guardBody(), toy); this.body.castShadow = true; this.lamp = new THREE.Mesh(merged([[box(.24, .34, .24), '#ffe08a', [.5, .58, .55]]]), glow);
    const cone = new THREE.CircleGeometry(range, 22, Math.PI / 2 - this.half, this.half * 2).rotateX(-Math.PI / 2).rotateY(Math.PI), n = cone.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([1, 1, 1, i ? .1 : .8], i * 4); cone.setAttribute('color', new THREE.BufferAttribute(c, 4));
    this.light = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: '#ffd45e', vertexColors: true, transparent: true, opacity: .72, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); this.meshes = [this.body, this.lamp, this.light]; course.scene.add(...this.meshes); this.alarm = 0;
  }
  at(t) { // where the guard is and which way he looks (0 is towards the start)
    const { walk: w, turn, cycle, z0, z1 } = this, k = (((t + this.phase * cycle) % cycle) + cycle) % cycle, s = z1 < z0 ? Math.PI : 0;
    if (k < w) return [z0 + (z1 - z0) * (k / w), s]; if (k < w + turn) return [z1, s + ((k - w) / turn) * Math.PI];
    if (k < 2 * w + turn) return [z1 + (z0 - z1) * ((k - w - turn) / w), s + Math.PI]; return [z0, s + Math.PI + ((k - 2 * w - turn) / turn) * Math.PI];
  }
  sees(x, z, y, t) {
    const [gz, a] = this.at(t), dx = x - this.x, dz = z - gz, d = Math.hypot(dx, dz); if (d > this.range || Math.abs(y - this.y) > 2.2) return 0;
    const ahead = (dx * Math.sin(a) + dz * Math.cos(a)) / (d || 1); if (d > 1 && ahead < Math.cos(this.half)) return 0; if (d <= 1 && ahead < 0) return 0;
    for (let k = 1; k < 6; k++) if (this.course.wallAt(this.x + (dx * k) / 6, gz + (dz * k) / 6, this.y + .4, .05)) return 0; // something is in between
    return clamp(1.25 - d / this.range, .3, 1);
  }
  update(t) {
    const [z, a] = this.at(t), bob = Math.abs(Math.sin(t * 6)) * .07; for (const m of this.meshes) { m.position.set(this.x, this.y + (m === this.light ? .07 : bob), z); m.rotation.y = a; }
    this.light.material.color.set(this.alarm > 0 ? '#ff4a3d' : '#ffd45e'); this.light.material.opacity = this.alarm > 0 ? .95 : .72;
  }
}
export class Rooftops extends Trail {
  get world() { return 'night'; }
  hay(x, z, r = 1.7) {
    const y = this.y; this.piles.push({ x, z, r: r * .95, y }); const parts = [[ball(r, 14), '#d9a93f', [0, .05, 0], [0, 0, 0], [1, .62, 1]], [ball(r * .72, 12), '#efc65a', [r * .2, r * .34, .1], [0, 0, 0], [1, .55, 1]], [ball(r * .55, 10), '#e4b64a', [-r * .4, r * .22, -.2], [0, 0, 0], [1, .6, 1]]];
    for (let i = 0; i < 16; i++) { const a = i * 2.4, q = r * (.3 + (i % 5) * .14); parts.push([cap(.03, .5, 4), i % 2 ? '#ffe08a' : '#c98f2a', [Math.cos(a) * q, r * .5 - q * .12, Math.sin(a) * q], [a, 0, .9 + (i % 3) * .4]]); }
    const m = this.add(mesh(parts, toy)); m.position.set(x, y, z);
  }
  crate(x, z, s = 1.5) { this.wall(x, z, s, s, s, [[box(s, s, s), '#8a5c36', [0, s / 2, 0]], [box(s + .08, .2, s + .08), '#5b3c24', [0, .12, 0]], [box(s + .08, .2, s + .08), '#5b3c24', [0, s - .12, 0]], ...[-1, 1].flatMap(k => [[box(.18, s, .1), '#5b3c24', [k * (s / 2 - .12), s / 2, s / 2]], [box(.18, s * 1.3, .08), '#6d4a2c', [0, s / 2, s / 2], [0, 0, k * .78]]])]); }
  chimney(x, z, h = 2.6) { this.wall(x, z, 1.1, 1.1, h, [[box(1.1, h, 1.1), '#5a649e', [0, h / 2, 0]], [box(1.4, .3, 1.4), '#8f9ad6', [0, h, 0]], [cyl(.2, .24, .5, 8), '#8a3f63', [0, h + .35, 0]]]); }
  roofs() { // jump from roof to roof
    let z = this.z; const rise = [0, 1.3, -1, 2.5], w = [8.6, 7, 8, 7];
    rise.forEach((r, i) => { const gap = i ? 3.3 : 0; if (i) this.step(this.lastX, this.z + .55, 'jump', { climb: r > 2 }); this.z -= gap; this.y += r; this.next(); const x = i ? (this.rnd() - .5) * 2.4 : 0; z = this.z; this.floor({ x, w: w[i], len: 4.6, at: z }); this.z = z - 4.6; this.lastX = x; this.step(x, z - 1.4); if (i) this.chimney(x + (i % 2 ? 2.4 : -2.8), z - 2.4); this.gem(x, this.y + 1.1, z - 2.3); if (i) this.gem(x, this.y + 1.6 - r * .3, z + 1.6); });
  }
  patrol() { // guards with lanterns: walk behind them, or hide in the hay
    const z = this.z, len = 25, y = this.y, p = this.rnd(); this.floor({ w: 13, len }); this.hay(0, z - 7.4); this.hay(-4.9, z - 13); this.hay(4.6, z - 17.5); this.crate(4.9, z - 6.4); this.crate(.2, z - 14.4); this.crate(-4.7, z - 19.6, 1.7);
    this.guards.push(new Guard(this, -2.7, z - 4.5, z - 21, p), new Guard(this, 2.7, z - 4.5, z - 21, p + .5)); for (const x of [-6.2, 6.2]) for (const d of [2, 12.5, 23]) this.lamp(x, z - d, 2.2);
    const clear = (x0, z0, x1, z1) => t => { const n = 8, T = Math.hypot(x1 - x0, z1 - z0) / 5.8; for (let i = 1; i <= n; i++) { const k = i / n; if (this.watched(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, y, t + T * k) > .2) return false; } return true; };
    const stops = [[0, z - .6], [0, z - 7.4], [-4.9, z - 13], [4.6, z - 17.5], [0, z - 23.6]]; stops.forEach(([x, q], i) => { const n = stops[i + 1]; this.step(x, q, n ? 'wait' : '', n ? { ok: clear(x, q, ...n), sneak: true } : { tight: true }); });
    this.gem(-4.9, y + 1.6, z - 13); this.gem(4.6, y + 1.6, z - 17.5); this.gem(0, y + 1.6, z - 7.4); this.gem(-5.4, y + 1, z - 21.6); this.gem(5.4, y + 1, z - 10);
  }
  beams() { // narrow beams high over the street
    let z = this.z, x = 0; this.floor({ w: 7, len: 2 }); z = this.z; this.step(0, z + 1);
    for (let i = 0; i < 3; i++) {
      const nx = i === 2 ? 0 : (this.rnd() < .5 ? -1 : 1) * 1.6; this.next(); this.slab({ x, w: 1.25, len: 4.6, at: z, colors: '#a8764a' }); this.step(x, z - .5, '', { tight: true }); this.step(x, z - 4.1, '', { tight: true }); this.gemLine(x, this.y + 1, z - 1.4, x, this.y + 1, z - 3.4, 2);
      this.floor({ x: (x + nx) / 2, w: 3.6 + Math.abs(nx - x), len: 2, at: z - 4.6 }); this.step(nx, z - 5.6, '', { tight: true }); z -= 6.6; x = nx;
    }
    this.z = z; this.floor({ w: 7, len: 1.4 });
    const speed = 1.3 + this.rnd() * .3; [2.3, 8.9, 15.5].forEach((d, i) => this.swinger(this.z + 1.4 + 19.8 - d, speed, i * 2.2, this.y));
  }
  swinger(z, speed, phase, y) { // a shop sign that swings across the beam
    const L = 4, py = y + 5, m = this.add(mesh([[cyl(.05, .05, L - .8, 6), '#2a2350', [-.5, -(L - .8) / 2, 0]], [cyl(.05, .05, L - .8, 6), '#2a2350', [.5, -(L - .8) / 2, 0]], [box(1.7, 1.1, .22), '#8a5c36', [0, -L + .3, 0]], [box(1.4, .8, .26), GOLD, [0, -L + .3, 0]]], toy)); m.position.set(0, py, z);
    const g = this.add(mesh([[cyl(.1, .1, 11, 8), '#3a3168', [0, 5, 0], [0, 0, 1.57]], ...[-1, 1].map(s => [cyl(.14, .18, 9, 8), '#3a3168', [s * 5.4, .6, 0]])], toy)); g.position.set(0, y, z); this.tall.push({ z, meshes: [m, g] });
    const at = t => 1.05 * wave(t, speed, phase), hx = t => Math.sin(at(t)) * L; this.hazards.push({ z, reach: 1.6, swing: true, update: t => { m.rotation.z = at(t); }, test: (px, pz, feet, t) => (Math.abs(px - hx(t)) < 1.05 && Math.abs(pz - z) < .5 && py - Math.cos(at(t)) * L - feet < 2.2 ? [Math.sign(Math.cos(t * speed + phase)) || 1, .1, 6] : null) });
    this.step(this.beamAt(z), z + 1.5, 'wait', { stay: true, ok: t => [.08, .18, .28, .38].every(d => Math.abs(hx(t + d) - this.beamAt(z)) > 1.35) });
  }
  beamAt(z) { const p = this.pieces.find(q => q.hx < .7 && Math.abs(z - q.z) < q.hz); return p ? p.x : 0; }
  zipline() { // climb up, then slide down a rope over the street
    this.floor({ w: 7.6, len: 2.6 }); this.step(0, this.z + 1.5); this.stairs(2, 2.7, 7, 3.4); const y = this.y, z0 = this.z + 1.5, z1 = this.z - 13.2, drop = 5.4, y0 = y + 3.05, y1 = y0 - drop - .4;
    const at = z => y0 + ((z0 - z) / (z0 - z1)) * (y1 - y0), len = Math.hypot(z0 - z1, y1 - y0), a = Math.atan2(y0 - y1, z0 - z1), speed = 10.5; this.ropes.push({ x: 0, z0, z1, at, speed, fall: -speed * Math.tan(a) });
    this.parts.push([cyl(.06, .06, len + 1.5, 6), '#e9d8b0', [0, (y0 + y1) / 2, (z0 + z1) / 2], [Math.PI / 2 - a, 0, 0]], [cyl(.12, .16, 3.4, 8), this.look.post, [-1.1, y + 1.6, z0 + .5]], [cyl(.12, .16, 3.4, 8), this.look.post, [1.1, y + 1.6, z0 + .5]], [cyl(.1, .1, 2.6, 8), this.look.post, [0, y + 3.2, z0 + .5], [0, 0, 1.57]]);
    this.step(0, this.z + 1.3, 'jump', { rope: true }); for (let i = 0; i < 5; i++) { const q = z0 - 3 - i * 2.1; this.gem(0, at(q) - 1.1, q); }
    this.z = z1 + 2.6; this.y = y - drop; this.next(); this.step(0, z1 + .4); this.floor({ w: 8.4, len: 6 }); this.hay(2.7, this.z + 2.2, 1.3);
  }
  awnings() { // bounce on the awnings to reach the next roof
    this.floor({ w: 7.6, len: 2.4 });
    for (let i = 0; i < 2; i++) {
      const z = this.z, y = this.y, x = (this.rnd() - .5) * 3, color = ['#d1495b', '#e2a33c'][i]; this.step(x, z + .5, 'jump', { hopTo: true });
      this.y = y - .7; const p = this.slab({ x, w: 4.6, len: 4.4, at: z - 1.4, colors: color }); p.bounce = 14.4;
      for (let k = 0; k < 4; k++) this.parts.push([box(.55, .1, 4.44), '#fff3d8', [x - 1.7 + k * 1.14, this.y, z - 3.6]]); for (const a of [-2.1, 2.1]) for (const d of [1.6, 5.6]) this.parts.push([cyl(.07, .07, 4.6, 6), this.look.post, [x + a, y - 3.2, z - d]]);
      this.step(x, z - 3.6, '', { bouncy: true }); this.gemLine(x, y + 1.8, z - 4.4, x * .7, y + 4.4, z - 6.4, 3);
      this.y = y + 3.2; this.next(); this.floor({ x: x * .4, w: 7.4, len: 3.6, at: z - 6.6 }); this.z = z - 10.2; this.step(x * .4, z - 8); this.gem(x * .4 + (i ? 2 : -2), this.y + 1.1, z - 8.6);
    }
  }
  tower() { // up the tower, then the big leap into the hay
    this.floor({ w: 8, len: 2.4 }); this.step(0, this.z + 1.4); this.stairs(3, 2.8, 7, 3); const y = this.y, z = this.z; this.next(); this.slab({ w: 1.7, len: 2.6, at: z, colors: '#a8764a' }); this.step(0, z - .8, '', { tight: true }); this.step(0, z - 2, 'jump', { leap: true });
    for (const s of [-1, 1]) { this.parts.push([cyl(.09, .09, 5, 6), this.look.post, [s * 3, y + 2.4, z + 1]]); this.banner(s * 3 + s * .8, y + 4.8, z + 1, 1.3, 2, s > 0 ? '#c23a55' : '#4f7bd1'); }
    const fall = 21; this.y = y - fall; this.next(); this.floor({ w: 14, len: 17, at: z + .1 }); this.z = z - 17; this.hay(0, z - 12.2, 3.3); this.wall(0, z - 12.2, 7.4, .3, .7, [[box(7.4, .7, .3), '#6d4a2c', [0, .35, 0]]]).off = true; this.gemLine(0, y - 1, z - 6, 0, y - fall + 5, z - 11, 6); this.step(0, z - 16); this.leapAt = z - 2; this.landing = { x: 0, z: z - 12.2, y: this.y };
    for (const x of [-6.4, 6.4]) for (const d of [4, 10, 16]) this.lamp(x, z - d, 2.4);
  }
  facade() { this.chasm(); }
}
