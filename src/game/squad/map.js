// The Depot, the map of Shift Wars. Every letter below is 2 x 2 meters:
//   # wall   . floor   D a doorway with a beam above it
// Site A is in the west, site B in the east. The Day Shift starts in the north, the Night Shift in
// the south. MID (z = -100) is the middle of the map, like in the open cities.
import * as THREE from 'three';
import { City, MID } from '../city/City.js';
import { paints } from '../city/paints.js';
import { board } from '../city/HeroCity.js';
import { box, cyl, ball, cap, torus, toy } from '../world/shapes.js';
import { rows } from '../city/crowd.js';
import { squadWalk } from './walk.js';

const PLAN = [
  '################################',
  '#.........##........##........##',
  '#.........DD........DD........##',
  '#.........DD........DD........##',
  '#.........##........##........##',
  '#.........####DDDD####........##',
  '#.........####....####........##',
  '#.........####....####........##',
  '#.........###......DDD........##',
  '#.........###......DDD........##',
  '#.........###......###........##',
  '#DDD####DD###......#######DDDD##',
  '#...####......D....#######....##',
  '#...####......D....#######....##',
  '#...#########......#######....##',
  '#...#########......DDDDD##....##',
  '#...#########......DDDDD##....##',
  '#...######DDD......#######....##',
  '#.......D.DDD......####.......##',
  '#.......D.###......####.......##',
  '#....#....####DD#######.......##',
  '#....#....####DD#######.......##',
  '######....DD........DDD.......##',
  '######....DD........DDD.......##',
  '##########..........############',
  '##########..........############',
  '##########..........############',
  '################################'
].map(r => r.padEnd(32, '#').slice(0, 32));
const W = 32, H = PLAN.length, TALL = 5, X = c => (c - W / 2) * 2, Z = r => MID + (r - H / 2) * 2; // the corner of a letter
const at = (c, r) => PLAN[r]?.[c] ?? '#', open = (c, r) => at(c, r) !== '#';
// What a place is called, and its colors.
const zone = (c, r) => (r > 19 && c > 9 && c < 21 ? 'night' : c < 11 && r < 12 ? 'A' : c > 20 && r < 12 ? 'B' : r < 6 ? 'day' : c < 10 ? 'west' : c > 20 ? 'east' : 'mid');
export const TINT = { // wall, line, floor, and the panel along the floor
  A: ['#efd6b4', '#ff8a2a', '#d9bd94', '#c9763a'], B: ['#cfc9f0', '#7657ff', '#b9b3dc', '#6a58c4'], mid: ['#cfe3d2', '#1fb591', '#b3cbb8', '#3c9279'], day: ['#c9def2', '#2f8bff', '#aec6dd', '#3f78b8'], night: ['#ecc9d6', '#d8467a', '#d3aebd', '#b04f78'], west: ['#e9d3b8', '#ff8a2a', '#cdb492', '#a8673c'], east: ['#d3cdec', '#7657ff', '#b5afd2', '#5f51a6']
};
export const SITES = { A: { x: X(5), z: Z(5.5), w: 8, d: 8 }, B: { x: X(26), z: Z(5.5), w: 8, d: 8 } };
export const inSite = (x, z) => Object.keys(SITES).find(k => Math.abs(x - SITES[k].x) < SITES[k].w / 2 && Math.abs(z - SITES[k].z) < SITES[k].d / 2) || '';
// Things to hide behind: middle, size, height and what it looks like.
const COVER = [
  ['copier', 4.4, 2.2, 3, 1.4, 1.5], ['crates', 7.9, 6.9, 2, 2, 2.5], ['crate', 6.9, 8.4, 1.4, 1.4, 1.35], ['desk', 2.6, 8.9, 3, 1.5, 1.25], ['cabinet', 9.5, 4.6, 1, 2.4, 2.5], ['crate', 1.6, 3.4, 1.3, 1.3, 1.35], ['crate', 5, 5.4, 1.5, 1.5, 1.35],
  ['cabinet', 24.4, 1.6, 2.4, 1, 2.5], ['crates', 23.4, 6.6, 2, 2, 2.5], ['desk', 27.2, 8.7, 3, 1.5, 1.25], ['vending', 29.4, 6.4, 1.1, 2.6, 2.5], ['crate', 26, 5.6, 1.6, 1.6, 1.35], ['crate', 24.6, 9.6, 1.4, 1.4, 1.35], ['copier', 27.9, 2.3, 1.4, 3, 1.5],
  ['kiosk', 16, 12.4, 3.4, 3.4, 3], ['crate', 14.2, 9.2, 1.4, 1.4, 1.35], ['crate', 17.9, 16.3, 1.4, 1.4, 1.35], ['desk', 14.3, 15.4, 1.5, 3, 1.25], ['cabinet', 18.4, 10.4, 1, 2, 2.5],
  ['crate', 1.7, 15.6, 1.5, 1.5, 1.35], ['crates', 3.3, 13.4, 1.4, 1.6, 2.5], ['copier', 27.2, 16.6, 1.4, 2.6, 1.5], ['crates', 29.2, 13.6, 1.5, 2, 2.5], ['crate', 28.8, 20.4, 1.5, 1.5, 1.35], ['vending', 24.6, 19, 2.6, 1.1, 2.5],
  ['crate', 2.2, 20.6, 1.5, 1.5, 1.35], ['desk', 7.6, 20.4, 1.5, 2.6, 1.25], ['crates', 11.2, 25.2, 2, 2, 2.5], ['desk', 18, 25.6, 3, 1.4, 1.25], ['desk', 16, 1.7, 3, 1.4, 1.25], ['cabinet', 12.5, 4.5, 1, 2, 2.5]
];
export const SPAWN = [[[13, 2.6], [14.6, 3.4], [17.4, 3.4], [19, 2.6]], [[12.6, 23.4], [14.4, 24], [16.8, 24], [18.6, 23.4]]].map(l => l.map(([c, r]) => [X(c), Z(r)]));
const GATES = [[[14, 5.5, 4, 1]], [[10.5, 22, 1, 2], [20.5, 22, 1, 2], [14, 21.5, 2, 1]]].flat(); // closed while everybody buys
// Places to stand guard, each with something to look at: [column, row, look at column, row]
export const HOLD = {
  A: [[8.9, 5.4, 9.2, 13], [2.4, 7.9, 2.5, 13], [6.4, 1.6, 9, 12], [8.6, 8.4, 2.5, 12], [1.6, 1.6, 2.5, 14]], B: [[23.4, 4.8, 20, 9], [28.8, 8.4, 28, 13], [25.6, 1.5, 28, 13], [22.6, 8.2, 28.5, 13], [28.8, 2.2, 21, 9]],
  mid: [[14.4, 7.6, 15.6, 18], [17.6, 7.4, 16, 18], [13.6, 13.6, 16, 19.5]], long: [[2.5, 12.6, 2.5, 20], [28, 12.8, 28, 20]]
};
export const spot = ([c, r]) => ({ x: X(c), z: Z(r) });

export class Depot extends City {
  get kind() { return 'squad'; } get seed() { return 77; } get size() { return 60; }
  feet(f, dt, world, inp) { return squadWalk(f, dt, world, inp); } // how people walk here
  make() {
    const B = this.build, used = PLAN.map(r => [...r].map(() => false)), near = (c, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (open(c + i, r + j)) return true; return false; };
    this.jars = []; this.trees = [];
    // Walls: the longest pieces that fit, so there are few of them.
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      if (used[r][c] || open(c, r) || !near(c, r)) continue; const k = zone(c, r), fits = (a, b) => a < W && b < H && !used[b][a] && !open(a, b) && near(a, b) && zone(a, b) === k; let w = 1, d = 1;
      while (fits(c + w, r)) w++; if (w < 2) while (fits(c, r + d)) d++; else { const row = () => { for (let i = 0; i < w; i++) if (!fits(c + i, r + d)) return false; return true; }; while (row()) d++; }
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) used[r + j][c + i] = true;
      const x = X(c + w / 2), z = Z(r + d / 2), [wall, line, , low] = TINT[k]; B.block(paints.panel, x, 0, z, w * 2, TALL, d * 2, wall); B.block(paints.panel, x, 0, z, w * 2 + .07, 1.12, d * 2 + .07, low); B.block(paints.wall, x, 1.12, z, w * 2 + .1, .07, d * 2 + .1, '#f6f1e6'); B.block(paints.wall, x, TALL, z, w * 2 + .16, .3, d * 2 + .16, line); B.block(paints.wall, x, 2.95, z, w * 2 + .05, .2, d * 2 + .05, line); this.solid(x, z, w * 2, d * 2, TALL + .3);
    }
    // Floors, and beams over the doorways.
    for (let r = 0; r < H; r++) for (let c = 0; c < W;) { if (!open(c, r)) { c++; continue; } const k = zone(c, r); let w = 1; while (open(c + w, r) && zone(c + w, r) === k) w++; B.block(paints.tiles, X(c + w / 2), -.2, Z(r + .5), w * 2, .2, 2, TINT[k][2]); c += w; }
    const seen = new Set(); for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { if (at(c, r) !== 'D' || seen.has(c + ',' + r)) continue; let w = 1, d = 1; while (at(c + w, r) === 'D') w++; while (at(c, r + d) === 'D') d++; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) seen.add(c + i + ',' + (r + j)); const x = X(c + w / 2), z = Z(r + d / 2), [wall, line] = TINT[zone(c, r)]; B.block(paints.panel, x, 3.3, z, w * 2, 1.7, d * 2, wall); B.block(paints.wall, x, 3.12, z, w * 2 + .02, .2, d * 2 + .02, line); B.block(paints.wall, x, TALL, z, w * 2 + .16, .3, d * 2 + .16, line); this.solid(x, z, w * 2, d * 2, TALL + .3, 3.12); }
    for (const [k, s] of Object.entries(SITES)) {
      const line = TINT[k][1]; for (const [a, b, w, d] of [[0, s.d / 2, s.w, .16], [0, -s.d / 2, s.w, .16], [s.w / 2, 0, .16, s.d], [-s.w / 2, 0, .16, s.d]]) B.block(paints.wall, s.x + a, .005, s.z + b, w, .012, d, line);
      const m = board(this, 5.4, 5.4, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = line; g.lineWidth = 26; g.beginPath(); g.arc(w / 2, h / 2, w * .43, 0, 7); g.stroke(); g.fillStyle = line; g.font = `700 ${w * .62}px "Chakra Petch", Impact, sans-serif`; g.fillText(k, w / 2, h * .54); }, s.x, .02, s.z); m.rotation.set(-Math.PI / 2, 0, 0); Object.assign(m.material, { transparent: true, opacity: .5, depthWrite: false });
    }
    for (const c of COVER) this.cover(...c);
    this.signs(); this.outside(); this.finishRows();
    this.gates = GATES.map(([c, r, w, d]) => { const g = { x: X(c + w / 2), z: Z(r + d / 2), hx: Math.max(w, .3), hz: Math.max(d, .3), top: 5, on: false, gate: true }; if (w === 1) g.hx = .2; if (d === 1) g.hz = .2; const m = this.keep(new THREE.Mesh(new THREE.BoxGeometry(g.hx * 2, 3.1, g.hz * 2), new THREE.MeshBasicMaterial({ color: '#c8ff3d', transparent: true, opacity: .32, depthWrite: false }))); m.position.set(g.x, 1.56, g.z); m.visible = false; g.mesh = m; return g; });
    this.shields = [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({ x: 0, z: 0, hx: 1, hz: 1, top: 2.7, on: false })); this.movers = [...this.gates, ...this.shields];
  }
  shut(on) { for (const g of this.gates) g.on = g.mesh.visible = on; }
  cover(kind, c, r, w, d, h) {
    const B = this.build, x = X(c), z = Z(r), k = zone(c | 0, r | 0), line = TINT[k][1]; this.solid(x, z, w, d, h);
    if (kind === 'crate' || kind === 'crates') { const n = kind === 'crates' ? 2 : 1, s = h / n; for (let i = 0; i < n; i++) { const q = i ? .92 : 1; B.block(paints.wall, x, i * s, z, w * q, s - .02, d * q, i ? '#d9a866' : '#cf9a58'); B.block(paints.wall, x, i * s + s * .42, z, w * q + .02, .16, d * q + .02, '#f6ead2'); B.block(paints.wall, x, i * s + s - .03, z, w * q + .05, .05, d * q + .05, '#b5803f'); } }
    else if (kind === 'desk') { B.block(paints.wall, x, h - .14, z, w, .14, d, '#c98d57'); B.block(paints.wall, x, 0, z, w * .94, h - .14, d * .9, '#f4f1ec'); B.block(paints.wall, x, h * .45, z, w * .95, .06, d * .92, line); B.add(toy, x, z, [[box(.7, .46, .07), '#2a3350', [x - .3, h + .32, z]], [box(.6, .36, .02), '#7fd4ff', [x - .3, h + .32, z + .045]], [box(.12, .2, .1), '#2a3350', [x - .3, h + .06, z]], [cyl(.09, .07, .18, 10), '#ffffff', [x + .45, h + .09, z + .1]]]); }
    else if (kind === 'copier') { B.block(paints.wall, x, 0, z, w, h * .72, d, '#dfe5ee'); B.block(paints.wall, x, h * .72, z, w * 1.02, .1, d * 1.02, '#39435f'); B.block(paints.wall, x, h * .72 + .1, z, w * .98, h * .28 - .1, d * .96, '#f7f9fc'); B.block(paints.wall, x, h * .3, z, w * 1.01, .1, d * 1.01, line); B.add(toy, x, z, [[ball(.07, 8), '#3dff8a', [x + w * .3, h * .85, z + d / 2]]]); }
    else if (kind === 'cabinet') { B.block(paints.wall, x, 0, z, w, h, d, '#8fa3bd'); for (let i = 0; i < 4; i++) { B.block(paints.wall, x, .12 + i * (h / 4), z, w + .05, h / 4 - .1, d + .05, i % 2 ? '#a9bbd1' : '#9db1c9'); B.block(paints.wall, x, .12 + i * (h / 4) + h / 8, z, w + .12, .07, Math.min(.5, d * .3), '#46536e'); } }
    else if (kind === 'vending') { B.block(paints.wall, x, 0, z, w, h, d, line); const wide = w > d, f = (a, y, q, e, col) => (wide ? B.block(paints.wall, x + a, y, z, q, e, d + .06, col) : B.block(paints.wall, x, y, z + a, w + .06, e, q, col)); f(-.3, .8, 1.5, 1.4, '#17324f'); for (let i = 0; i < 9; i++) f(-.85 + (i % 3) * .52, .95 + ((i / 3) | 0) * .42, .26, .3, ['#ffd84d', '#ff5a6a', '#6fe39a', '#ffffff'][i % 4]); f(.85, 1.1, .3, .7, '#f4f6fb'); }
    else { B.block(paints.wall, x, 0, z, w, 1.1, d, '#2f3a5c'); B.block(paints.wall, x, 1.1, z, w + .3, .12, d + .3, '#f4f1ec'); B.block(paints.wall, x, 1.22, z, w * .55, h - 1.22, d * .55, '#f4f1ec'); B.block(paints.wall, x, h, z, w + .5, .24, d + .5, '#1fb591'); B.add(toy, x, z, [[cyl(.5, .36, .9, 14), '#ffffff', [x, h + .7, z]], [torus(.26, .08, 14), '#ffffff', [x + .56, h + .72, z]], [cyl(.44, .44, .06, 14), '#6b3f1d', [x, h + 1.13, z]]]); }
  }
  signs() { // which way to A and B, and jokes on the walls
    const sign = (text, color, c, r, turn, w = 3.4, h = 1.1, y = 4) => board(this, w, h, (g, W2, H2) => { g.fillStyle = color; g.fillRect(0, 0, W2, H2); g.fillStyle = '#ffffff'; g.font = `700 ${H2 * .62}px "Chakra Petch", Impact, sans-serif`; g.fillText(text, W2 / 2, H2 * .54, W2 * .92); }, X(c), y, Z(r), turn), S = 0, N = Math.PI, E = Math.PI / 2, O = -Math.PI / 2, a = TINT.A[1], b = TINT.B[1], m = TINT.mid[1], q = .013;
    sign('A', a, 5, 1 + q, S, 2.2, 2.2, 3.4); sign('B', b, 26, 1 + q, S, 2.2, 2.2, 3.4); sign('← A', a, 11.3, 1 + q, S); sign('B →', b, 18.7, 1 + q, S); sign('← A', a, 11.6, 27 - q, N); sign('MID', m, 15, 22 + q, S, 2.4, .9, 4.2); sign('B →', b, 19 - q, 10.6, O, 2.6, 1, 4); sign('← A', a, 13 + q, 15.4, E, 2.6, 1, 4); sign('PLEASE DO NOT RUN', '#2f3a5c', 13 + q, 9, E, 4.4, .7, 2.2); sign('MEETING IN PROGRESS', '#2f3a5c', 30 - q, 4, O, 4.4, .7, 2.2); sign('NIGHT SHIFT', TINT.night[1], 15, 27 - q, N, 6, 1.2, 3.9); sign('DAY SHIFT', TINT.day[1], 16, 1 + q, S, 5, 1.1, 2.1);
  }
  outside() { // towers around the depot, so there is something to see above the walls
    const B = this.build, far = this.rnd; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + far() * .1, r = 62 + far() * 34, h = 24 + far() * 46, w = 12 + far() * 9; B.block([paints.glass, paints.bands, paints.brick][i % 3], Math.cos(a) * r * 1.1, -.3, MID + Math.sin(a) * r, w, h, w * (.8 + far() * .4), ['#7fb2e6', '#f0d9c4', '#d98a6a', '#8fd0c8', '#b9b3ea'][i % 5]); }
    B.block(paints.wall, 0, -.6, MID, 260, .38, 260, '#b9c3cf');
    for (const [c, r] of [[1.4, 10.4], [9.4, 1.5], [22.5, 1.5], [29.4, 10.4], [13.5, 17.4], [18.5, 8.4], [12.4, 1.5], [19.5, 4.4], [10.6, 26.5], [19.4, 26.5], [5.4, 18.6], [29.4, 18.5], [1.5, 12.6]]) this.trees.push([X(c), 0, Z(r), 1, c]);
  }
  finishRows() { rows(this, [[cyl(.34, .26, .6, 10), '#ff7a4a', [0, .3, 0]], [cyl(.3, .3, .05, 10), '#5b3a22', [0, .6, 0]], ...[0, 1, 2, 3, 4, 5].map(i => [cap(.09, .9, 5), i % 2 ? '#2f9e52' : '#46bd68', [Math.sin(i * 1.05) * .22, 1.1, Math.cos(i * 1.05) * .22], [Math.cos(i * 1.05) * .45, 0, -Math.sin(i * 1.05) * .45], [1, 1, .45]]), [cap(.09, .8, 5), '#57cc78', [0, 1.35, 0]]], this.trees); for (const [x, , z] of this.trees) this.solid(x, z, .5, .5, 1.2, 0, { thin: true }); }
  live() {}
  between() { return false; }

  /* ---------- Lines of sight ---------- */
  // How far a straight line gets before a wall stops it. thin lines (staples) and looks use the same test.
  ray(ox, oy, oz, dx, dy, dz, max = 90) {
    let best = max; const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); this.hitBox = null;
    const test = b => { let a = (b.x - b.hx - ox) * ix, c = (b.x + b.hx - ox) * ix, lo = Math.min(a, c), hi = Math.max(a, c); a = (b.z - b.hz - oz) * iz; c = (b.z + b.hz - oz) * iz; lo = Math.max(lo, Math.min(a, c)); hi = Math.min(hi, Math.max(a, c)); if (hi < 0 || lo > hi || lo > best) return; a = ((b.y || 0) - oy) * iy; c = (b.top - oy) * iy; lo = Math.max(lo, Math.min(a, c)); hi = Math.min(hi, Math.max(a, c)); if (hi < 0 || lo > hi || lo > best) return; best = Math.max(0, lo); this.hitBox = b; };
    for (const b of this.boxes) test(b); for (const m of this.movers) if (m.on) test(m); if (dy < 0) { const t = -oy * iy; if (t < best) { best = t; this.hitBox = null; } } return best;
  }
  clear(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || .01; return this.ray(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - .05; }

  /* ---------- Ways for the computer players: a grid of 1 m, walked backwards from the goal ---------- */
  after() {
    this.N = W * 2; this.M = H * 2; this.free = new Uint8Array(this.N * this.M); for (let j = 0; j < this.M; j++) for (let i = 0; i < this.N; i++) this.free[j * this.N + i] = open(i >> 1, j >> 1) && !this.wallAt(i - W + .5, MID - H + j + .5, 0, .46) ? 1 : 0;
    this.flows = new Map(); this.shut(false);
  }
  cell(x, z) { const i = Math.max(0, Math.min(this.N - 1, Math.floor(x + W))), j = Math.max(0, Math.min(this.M - 1, Math.floor(z - MID + H))); return j * this.N + i; }
  nearFree(k) { if (this.free[k]) return k; const N = this.N; for (let r = 1; r < 5; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const q = k + a * N + b; if (this.free[q]) return q; } return k; }
  flow(x, z) {
    const goal = this.nearFree(this.cell(x, z)); let f = this.flows.get(goal); if (f) return f; const N = this.N, far = (f = new Uint16Array(N * this.M).fill(65535)); let list = [goal]; far[goal] = 0;
    while (list.length) { const next = []; for (const k of list) for (const [d, c] of [[1, 5], [-1, 5], [N, 5], [-N, 5], [N + 1, 7], [N - 1, 7], [-N + 1, 7], [-N - 1, 7]]) { const q = k + d; if (!this.free[q] || (c === 7 && (!this.free[k + (d > 0 ? N : -N)] || !this.free[k + (((d + N * 3) % N) === 1 ? 1 : -1)]))) continue; const v = far[k] + c; if (v < far[q]) { far[q] = v; next.push(q); } } list = next; }
    if (this.flows.size > 60) this.flows.delete(this.flows.keys().next().value); this.flows.set(goal, f); return f;
  }
  wayTo(x, z, gx, gz) { return this.flow(gx, gz)[this.nearFree(this.cell(x, z))] / 5; } // meters to walk
  // Which way to go from here. It looks a few steps ahead, so nobody walks along the squares.
  step(x, z, gx, gz) {
    const f = this.flow(gx, gz), N = this.N; let k = this.nearFree(this.cell(x, z)), out = null; if (f[k] === 65535) return null; if (f[k] < 6) return { x: gx - x, z: gz - z };
    for (let n = 0; n < 7; n++) { let best = k; for (const d of [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1]) if (f[k + d] < f[best] && this.free[k + d]) best = k + d; if (best === k) break; k = best; const px = (k % N) - W + .5, pz = Math.floor(k / N) + MID - H + .5; if (n && !this.walkable(x, z, px, pz)) break; out = { x: px - x, z: pz - z }; } return out;
  }
  walkable(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .45); for (let i = 1; i < n; i++) { const t = i / n; if (!this.free[this.cell(ax + (bx - ax) * t, az + (bz - az) * t)]) return false; } return true; }
}
