// The Rush Hour race course. It is built from a seed, and everything that moves depends only on the
// clock, so all the browsers in a room see the same course without sending it around.
import * as THREE from 'three';
import { seeded, clamp, shuffle } from '../core/util.js';
import { merged, mesh, toy, paint, box, cyl, ball, cap, torus } from './shapes.js';
import { NONE, FOOT } from './World.js';

const COLORS = [['#ff94c4', '#ff7ab2'], ['#5fd0ff', '#3fbcf8'], ['#a593ff', '#8f7bff'], ['#ffdc8f', '#ffcf70'], ['#7ce89b', '#5fdc83'], ['#ffb07a', '#ff9c5c']];
const INK = '#33245f', TAU = Math.PI * 2;
const wave = (t, speed, phase) => Math.sin(t * speed + phase);

export class Course {
  constructor(scene, seed, sections = 8) {
    this.scene = scene; this.rnd = seeded(seed);
    this.pieces = []; this.hazards = []; this.stops = []; this.meshes = []; this.parts = []; this.tall = [];
    this.z = 9; this.y = 0; this.t = 0; this.paletteAt = (this.rnd() * COLORS.length) | 0;

    // Start: a wide floor for eight people.
    this.next(); this.floor({ w: 15, len: 15 }); this.stops.push({ z: 3, y: 0 });
    this.sign(0, -4.6, 'GO!', '#2ed16b'); this.flush();

    const all = ['cabinets', 'bars', 'hammers', 'pads', 'belts', 'donuts', 'drawers', 'blinkers'];
    this.list = Array.isArray(sections) ? sections : shuffle(all, this.rnd).slice(0, sections); // a number, or the exact list
    for (const name of this.list) { this.next(); this[name](); this.flush(); this.rest(); }

    // Finish.
    this.next(); this.finish = this.z - 3;
    this.floor({ w: 13, len: 16 }); this.sign(0, this.finish, 'CLOCK OUT', '#ff3d5a'); this.flush();
    this.end = this.z;

    // Pieces sorted into 8 m slices, so a question only looks at what is close.
    this.slices = new Map();
    for (const p of this.pieces) {
      const reach = p.hz + (p.reach || 0) + 1;
      for (let i = Math.floor((p.z - reach) / 8); i <= Math.floor((p.z + reach) / 8); i++) this.slices.set(i, [...(this.slices.get(i) || []), p]);
    }
    this.update(0);
  }

  /* ---------- Building blocks ---------- */
  next() { this.colors = COLORS[this.paletteAt++ % COLORS.length]; }
  add(m) { m.receiveShadow = true; this.scene.add(m); this.meshes.push(m); return m; }
  flush() { if (this.parts.length) { const m = this.add(new THREE.Mesh(merged(this.parts), paint)); m.castShadow = true; this.parts = []; } }

  tilesOf(w, len, colors = this.colors) { // a floor made of rounded tiles about 2 m wide
    const nx = Math.max(1, Math.round(w / 2)), nz = Math.max(1, Math.round(len / 2)), tx = w / nx, tz = len / nz, g = box(tx, .7, tz, .12), out = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) out.push([g, colors[(i + j) % 2], [-w / 2 + tx * (i + .5), -.35, -len / 2 + tz * (j + .5)], [0, 0, 0], [1, 1, 1], true]);
    return out;
  }
  // A piece of floor. Without `at` it continues the course.
  floor({ x = 0, w, len, at, rise = 0, move, on, belt, reach, colors }) {
    const z0 = at ?? this.z, z = z0 - len / 2, p = { kind: 'floor', x, z, ox: x, oz: z, hx: w / 2, hz: len / 2, top: this.y, rise, th: .7, dy: 0, vx: 0, vz: 0, move, on, belt, reach };
    const parts = this.tilesOf(w, len, colors);
    if (move || on) { p.mesh = this.add(mesh(parts, paint)); p.mesh.position.set(x, this.y, z); }
    else {
      const a = Math.atan2(rise, len);
      for (const [g, c, [px, py, pz], , , s] of parts) this.parts.push([g, c, [x + px, this.y + py + rise * (.5 - pz / len), z + pz], [a, 0, 0], [1, 1, 1 / Math.cos(a)], s]);
    }
    this.pieces.push(p);
    if (at === undefined) { this.z -= len; this.y += rise; }
    return p;
  }
  wall(x, z, w, d, h, parts, move, reach) {
    const p = { kind: 'wall', x, z, ox: x, oz: z, hx: w / 2, hz: d / 2, top: this.y + h, base: this.y, rise: 0, th: h, dy: 0, vx: 0, vz: 0, move, reach };
    if (move) { p.mesh = this.add(mesh(parts, toy)); p.mesh.position.set(x, this.y, z); }
    else for (const [g, c, pos = [0, 0, 0], rot, scale] of parts) this.parts.push([g, c, [x + pos[0], this.y + pos[1], z + pos[2]], rot, scale]);
    this.pieces.push(p);
    return p;
  }
  rest() { // a calm spot where you come back if you fall
    const z = this.z;
    this.next(); this.floor({ w: 9, len: 5, colors: ['#ffffff', '#eaf1ff'] });
    for (const x of [-4.2, 4.2]) this.parts.push([cyl(.09, .09, 2.6, 7), '#ffffff', [x, this.y + 1.3, z - 2.5]], [box(1, .62, .08), '#ffc61a', [x - Math.sign(x) * .55, this.y + 2.2, z - 2.5]], [ball(.16, 8), '#ff4f9a', [x, this.y + 2.65, z - 2.5]]);
    this.flush(); this.stops.push({ z: z - 2.5, y: this.y });
  }
  sign(x, z, text, color) { // an arch with a word on it
    const posts = this.add(mesh([-1, 1].flatMap(s => [[cap(.42, 4.2, 10), color, [s * 6.1, 2.4, 0]], [ball(.62, 12), '#ffc61a', [s * 6.1, 5, 0]]]), toy)); posts.position.set(x, this.y, z);
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 1024; c.height = 192;
    g.fillStyle = color; g.fillRect(0, 0, 1024, 192);
    g.fillStyle = '#ffffff33'; for (let i = -1; i < 12; i++) { g.beginPath(); g.moveTo(i * 100, 192); g.lineTo(i * 100 + 50, 192); g.lineTo(i * 100 + 110, 0); g.lineTo(i * 100 + 60, 0); g.fill(); }
    g.font = '150px "Lilita One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = INK; g.fillStyle = '#ffffff';
    g.strokeText(text, 512, 104); g.fillText(text, 512, 104);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const side = new THREE.MeshLambertMaterial({ color }), face = new THREE.MeshBasicMaterial({ map: tex }), m = this.add(new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.9, .5), [side, side, side, side, face, face]));
    m.position.set(x, this.y + 4.7, z); m.castShadow = true; m.userData.tex = tex; this.tall.push({ z, meshes: [m, posts] });
    for (let i = 0; i < 12; i++) this.parts.push([box(1, .05, 1), i % 2 ? '#ffffff' : INK, [-5.5 + i, this.y + .02, z - .5]], [box(1, .05, 1), i % 2 ? INK : '#ffffff', [-5.5 + i, this.y + .02, z + .5]]);
  }

  /* ---------- Sections ---------- */
  cabinets() { // weave through filing cabinets; the last row slides
    const len = 20, z = this.z;
    this.floor({ w: 12, len });
    for (let row = 0; row < 3; row++) {
      const at = z - 4 - row * 6, gap = (this.rnd() * 5) | 0, gap2 = row < 2 ? (gap + 2 + ((this.rnd() * 2) | 0)) % 5 : -1, speed = .9 + this.rnd() * .5, phase = this.rnd() * TAU;
      for (let i = 0; i < 5; i++) {
        if (i === gap || i === gap2) continue;
        const col = ['#8a4dff', '#2f8bff', '#ff4f9a'][row], parts = [[box(2.1, 2.5, 1.1), col, [0, 1.25, 0]], ...[.5, 1.25, 2].flatMap(y => [[box(1.7, .55, .08), '#ffffff', [0, y, .56]], [box(.5, .1, .1), INK, [0, y, .62]]])];
        const move = row === 2 ? t => [wave(t, speed, phase) * 1.15, 0, 0] : null;
        this.wall(-4.8 + i * 2.4, at, 2.1, 1.1, 2.5, parts, move, 0);
      }
    }
  }
  bars() { // jump over the spinning bars
    const z = this.z, turn = this.rnd() < .5 ? 1 : -1;
    this.floor({ w: 12, len: 22 });
    [6.4, 16].forEach((d, i) => this.bar(0, z - d, 5.5, turn * (i ? -1 : 1) * (1.45 + this.rnd() * .45), this.rnd() * TAU));
  }
  bar(x, z, len, speed, phase) {
    const y = this.y, parts = [];
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) parts.push([cyl(.27, .27, len / 5, 12), i % 2 ? '#ffffff' : '#ff3d5a', [s * (len / 10 + (i * len) / 5), 0, 0], [0, 0, Math.PI / 2]]);
    for (const s of [-1, 1]) parts.push([ball(.34, 12), '#ffc61a', [s * len, 0, 0]]);
    const m = this.add(mesh(parts, toy)); m.position.set(x, y + .5, z);
    this.parts.push([cyl(.62, .8, .34, 20), INK, [x, y + .17, z]], [cyl(.5, .5, .9, 18), '#ffc61a', [x, y + .5, z]], [ball(.5, 14), '#ff4f9a', [x, y + 1, z]]);
    this.hazards.push({
      z, reach: len + 1, update: t => { m.rotation.y = -(phase + speed * t); },
      test: (px, pz, feet, t) => {
        if (feet - y > .66 || feet - y < -1.2) return null;
        const a = phase + speed * t, c = Math.cos(a), s = Math.sin(a), rx = px - x, rz = pz - z, along = rx * c + rz * s, across = -rx * s + rz * c;
        if (Math.abs(along) > len + .2 || Math.abs(across) > .68) return null;
        const v = Math.sign(speed * along) || 1;
        return [-s * v, c * v, 6.4 + Math.abs(speed * along) * .35];
      }
    });
  }
  hammers() { // a narrow bridge under three swinging mallets
    const z = this.z, side = this.rnd() < .5 ? 1 : -1;
    this.floor({ w: 4.2, len: 20 });
    [4.5, 10, 15.5].forEach((d, i) => this.hammer(z - d, 1.5 + this.rnd() * .35, i * 1.9 * side + this.rnd()));
  }
  hammer(z, speed, phase) {
    const y = this.y, L = 5.4, py = y + 6.6, swing = 1.12;
    const m = this.add(mesh([[cyl(.16, .16, L - .6, 10), '#ffffff', [0, -(L - .6) / 2, 0]], [cyl(.95, .95, 2, 20), '#ff3d5a', [0, -L, 0], [0, 0, Math.PI / 2]], [cyl(1.02, 1.02, .34, 20), '#ffc61a', [.72, -L, 0], [0, 0, Math.PI / 2]], [cyl(1.02, 1.02, .34, 20), '#ffc61a', [-.72, -L, 0], [0, 0, Math.PI / 2]]], toy));
    m.position.set(0, py, z);
    const frame = [[cap(.24, 9.4, 8), '#8a4dff', [0, 6.6, 0], [0, 0, Math.PI / 2]]];
    for (const s of [-1, 1]) frame.push([cap(.26, 8.6, 8), '#8a4dff', [s * 4.8, 2.2, 0]], [ball(.42, 10), '#ffc61a', [s * 4.8, 6.6, 0]]);
    const g = this.add(mesh(frame, toy)); g.position.set(0, y, z); this.tall.push({ z, meshes: [m, g] });
    const at = t => swing * wave(t, speed, phase);
    this.hazards.push({
      z, reach: 2, update: t => { m.rotation.z = at(t); },
      test: (px, pz, feet, t) => {
        const a = at(t), hx = Math.sin(a) * L, hy = py - Math.cos(a) * L, dy = clamp(hy, feet, feet + 2) - hy;
        if (Math.abs(px - hx) > 1.45 || Math.hypot(pz - z, dy) > 1.32) return null;
        return [Math.sign(Math.cos(t * speed + phase)) || 1, (pz - z) * .25, 10];
      }
    });
  }
  pads() { // jump from desk to desk; some rows slide
    const z = this.z, rows = 5;
    for (let r = 0; r < rows; r++) {
      const at = z - 1.5 - r * 4.3, slide = r % 2 === 1, speed = .8 + this.rnd() * .5, phase = this.rnd() * TAU, skip = slide ? -1 : (this.rnd() * 3) | 0;
      for (let i = 0; i < 3; i++) {
        if (i === skip) continue;
        this.floor({ x: -4 + i * 4, w: slide ? 2.7 : 3, len: 2.9, at, move: slide ? t => [wave(t, speed, phase) * 1.5, 0, 0] : null, reach: 0, colors: slide ? ['#ffc61a', '#ffc61a'] : undefined });
      }
    }
    this.z = z - 1.5 - rows * 4.3 + .1;
  }
  belts() { // conveyor belts that push you back, with boxes to jump over
    const z = this.z, len = 20;
    [-4, 0, 4].forEach((x, i) => {
      const v = [2.6, 3.6, 2.6][i] + this.rnd() * .5;
      this.floor({ x, w: 4, len, at: z, belt: [0, v], colors: ['#6a5ad6', '#5b4bd6'] });
      const arrows = []; for (let k = 0; k < 5; k++) for (const s of [-1, 1]) arrows.push([box(.9, .05, .3), '#ffd84d', [x + s * .28, 0, k * 4], [0, s * .7, 0]]);
      const m = this.add(mesh(arrows, paint, false)); m.position.y = this.y + .03;
      this.hazards.push({ z: z - len / 2, reach: 0, update: t => { m.position.z = z - len + .6 + ((t * v) % 4) - .4; }, test: () => null });
    });
    for (let r = 0; r < 3; r++) {
      const at = z - 5 - r * 5.6, open = (this.rnd() * 3) | 0;
      [-4, 0, 4].forEach((x, i) => {
        if (i === open && r < 2) return;
        this.wall(x, at, 3.7, .8, .85, [[box(3.7, .85, .8), '#ff9c5c', [0, .42, 0]], [box(3.72, .16, .82), '#ffffff', [0, .42, 0]]]);
      });
    }
    this.z = z - len;
  }
  donuts() { // run up the ramp while giant donuts roll down
    const z = this.z, y = this.y, len = 24, rise = 4;
    this.floor({ w: 12, len, rise });
    const height = pz => y + rise * clamp((z - pz) / len, 0, 1);
    [-4.5, -1.5, 1.5, 4.5].forEach((x, i) => {
      const speed = 5.4 + this.rnd() * 1.8, cycle = len + 9 + this.rnd() * 6, phase = this.rnd() * cycle, icing = ['#ff4f9a', '#8a4dff', '#2ed16b', '#ff7a1a'][i], parts = [[torus(.78, .46, 22), '#e8a552', [0, 0, 0], [0, Math.PI / 2, 0]], [torus(.8, .43, 22), icing, [.1, 0, 0], [0, Math.PI / 2, 0]]];
      for (let k = 0; k < 14; k++) { const a = k * 2.4, r = .62 + (k % 3) * .16; parts.push([cap(.05, .13, 5), ['#ffffff', '#ffd84d', '#5fd0ff'][k % 3], [.5, Math.sin(a) * r, Math.cos(a) * r], [a, 0, 0]]); }
      const m = this.add(mesh(parts, toy)), at = t => (((t * speed + phase) % cycle) + cycle) % cycle;
      this.hazards.push({
        z: z - len / 2, reach: len / 2 + 3, lane: x, at: t => z - len + at(t),
        update: t => { const s = at(t); m.visible = s < len + 1.5; m.position.set(x, height(z - len + s) + 1.2 - Math.max(0, s - len) * 1.2, z - len + s); m.rotation.x = s / 1.2; },
        test: (px, pz, feet, t) => {
          const s = at(t), hz = z - len + s;
          if (s > len + .4 || Math.abs(px - x) > .95 || Math.abs(pz - hz) > 1.45 || feet - height(hz) > 2) return null;
          return [(px - x) * .5, 1, 8.5];
        }
      });
    });
  }
  drawers() { // giant desk drawers shoot out and push you off
    const z = this.z, first = this.rnd() < .5 ? 1 : -1;
    this.floor({ w: 7, len: 21 });
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? first : -first, speed = 1.5 + this.rnd() * .4, phase = i * 1.7 + this.rnd(), at = z - 3.6 - i * 4.7;
      const out = t => { const s = wave(t, speed, phase); return (s > 0 ? Math.min(1, s * 1.9) : 0) * -side * 5.4; };
      this.wall(side * 7, at, 6, 2.6, 2.3, [[box(6, 2.1, 2.6), '#2f8bff', [0, 1.15, 0]], [box(.3, 2.3, 2.8), '#ffc61a', [-side * 2.95, 1.15, 0]], [box(.3, .3, 1.1), '#ffffff', [-side * 3.2, 1.25, 0]]], t => [out(t), 0, 0], 0);
    }
  }
  blinkers() { // floor pieces that come and go
    const z = this.z, rows = 5;
    for (let r = 0; r < rows; r++) for (let i = 0; i < 3; i++) {
      const phase = ((r + i) % 2) * .5 + (r % 3) * .06, on = t => (t * .3 + phase) % 1 < .66;
      const p = this.floor({ x: -3.6 + i * 3.6, w: 3.3, len: 3.6, at: z - .3 - r * 4, on, reach: 0, colors: (r + i) % 2 ? ['#ffc61a', '#ffc61a'] : ['#ff4f9a', '#ff4f9a'] });
      p.left = t => .66 - ((t * .3 + phase) % 1); // below .12 it is about to go
    }
    this.z = z - .3 - rows * 4 + .3;
  }

  /* ---------- Clock ---------- */
  update(t) {
    this.t = t;
    for (const p of this.pieces) {
      if (p.move) {
        const [x, y, z] = p.move(t), [x0, , z0] = p.move(t - 1 / 60);
        p.x = p.ox + x; p.z = p.oz + z; p.dy = y; p.vx = (x - x0) * 60; p.vz = (z - z0) * 60;
        p.mesh.position.set(p.x, (p.base ?? p.top) + y, p.z);
      }
      if (p.on) {
        p.off = !p.on(t); const left = p.left ? p.left(t) : 1;
        p.mesh.visible = !p.off; p.mesh.position.x = p.x + (left < .14 ? Math.sin(t * 60) * .06 : 0); p.mesh.position.y = p.top - (left < .14 ? .1 : 0);
      }
    }
    for (const h of this.hazards) h.update(t);
  }

  /* ---------- Questions about the course ---------- */
  near(z) { return this.slices.get(Math.floor(z / 8)) || []; }
  topAt(p, z) { return p.top + p.dy + (p.rise ? p.rise * clamp((p.z + p.hz - z) / (2 * p.hz), 0, 1) : 0); }
  ground(x, z, y) {
    let best = NONE; this.under = null;
    for (const p of this.near(z)) {
      if (p.off || Math.abs(x - p.x) > p.hx + FOOT || Math.abs(z - p.z) > p.hz + FOOT) continue;
      const t = this.topAt(p, z);
      if (t <= y + .7 && t > best) { best = t; this.under = p; }
    }
    return best;
  }
  carry(x, z, y) {
    if (this.ground(x, z, y) === NONE) return null;
    const p = this.under, b = p.belt || [0, 0];
    return p.move || p.belt ? [p.vx + b[0], p.vz + b[1]] : null;
  }
  // Pushes a point out of walls and the sides of higher floors.
  block(x, z, y, pad) {
    let hit = null;
    for (const p of this.near(z)) {
      if (p.off) continue;
      const top = this.topAt(p, z);
      if (top < y + .5 || top - p.th > y + 1.6) continue;
      const ex = p.hx + pad - Math.abs(x - p.x), ez = p.hz + pad - Math.abs(z - p.z);
      if (ex <= 0 || ez <= 0) continue;
      hit = p;
      if (ex < ez) x = p.x + (Math.sign(x - p.x) || 1) * (p.hx + pad); else z = p.z + (Math.sign(z - p.z) || 1) * (p.hz + pad);
    }
    this.bumped = hit;
    return [x, z];
  }
  wallAt(x, z, y, pad = .5) { return this.near(z).some(p => !p.off && p.kind === 'wall' && this.topAt(p, z) > y + .5 && Math.abs(x - p.x) < p.hx + pad && Math.abs(z - p.z) < p.hz + pad); }
  hazardAt(x, z, feet, t) {
    for (const h of this.hazards) if (Math.abs(z - h.z) < h.reach) { const r = h.test(x, z, feet, t); if (r) return r; }
    return null;
  }
  // Hides the tall signs between you and the camera. z is you, c is the camera.
  clearView(z, c) { const way = c >= z ? 1 : -1, far = Math.abs(c - z) + 4; for (const t of this.tall) { const d = (t.z - z) * way, on = d < 1.6 || d > far; for (const m of t.meshes) m.visible = on; } }
  // Is a wall or a higher floor in the way between two points?
  between(a, b) {
    for (let n = 1; n <= 13; n++) {
      const k = n / 13, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k;
      for (const p of this.near(z)) if (!p.off && !p.on && Math.abs(x - p.x) < p.hx + .35 && Math.abs(z - p.z) < p.hz + .35) { const top = this.topAt(p, z); if (y < top + .15 && (y > top - p.th - .2 || (this.trail && p.kind === 'floor'))) return true; }
    }
    return false;
  }
  stopFor(z) { let n = 0; this.stops.forEach((s, i) => { if (z < s.z + 2.4) n = i; }); return n; }
  killY(z) { return this.stops[this.stopFor(z)].y - 5; }

  dispose() {
    for (const m of this.meshes) { this.scene.remove(m); m.geometry.dispose(); m.userData.tex?.dispose(); }
    this.meshes = [];
  }
}
