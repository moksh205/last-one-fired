// Hero City: 49 blocks on an island. Tall towers in the middle, brick houses and shops around them.
import * as THREE from 'three';
import { City, MID } from './City.js';
import { paints } from './paints.js';
import { traffic, people, rows } from './crowd.js';
import { merged, box, cyl, ball, cap, cone, torus, toy, paint } from '../world/shapes.js';
import { glow } from '../world/scenes.js';
import { S } from '../core/state.js';

// T tower, Q four houses, D two long blocks, L low shops, P park, H headquarters, B bank, C clock tower, G building site.
const MAP = ['LQDQTDL', 'QTQPQTQ', 'DQTQTQB', 'PQQHQPQ', 'QTQQTQD', 'LCDPQGQ', 'LQLQDLL'];
const GAP = 44, cx = i => (i - 3) * GAP, cz = j => MID + (j - 3) * GAP;
const GLASS = ['#7fb2e6', '#8fd0c8', '#9aa7e8', '#6fa0d8', '#a9c6e0'], BRICK = ['#c4694f', '#b5574a', '#d08a5c', '#a85a52', '#cf9a72', '#8f5a5e'], BANDS = ['#e6dfd2', '#d8c7b0', '#c9d3df', '#efe3c8', '#bfc7d6'], SHOP = ['#ff5a7a', '#ffb52e', '#2ec4a6', '#3f8cff', '#9d7bff', '#ff8a3a'];

// Letters and pictures painted on a board.
export function board(city, w, h, draw, x, y, z, turn = 0, lit = true) {
  const c = document.createElement('canvas'), k = 512 / w; c.width = 512; c.height = Math.round(h * k); const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, 512, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = city.keep(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new (lit ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ map: t }))); m.position.set(x, y, z); m.rotation.y = turn; m.userData.tex = t; return m;
}
const words = (bg, fg, lines, font = 'Bangers, Impact, sans-serif') => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff18'; for (let i = -6; i < 14; i++) { g.beginPath(); g.moveTo(i * 60, h); g.lineTo(i * 60 + 30, h); g.lineTo(i * 60 + 30 + h * .5, 0); g.lineTo(i * 60 + h * .5, 0); g.fill(); } lines.forEach(([text, size, y, color]) => { g.font = `${Math.round(size * h)}px ${font}`; g.lineWidth = size * h * .16; g.strokeStyle = '#0006'; g.lineJoin = 'round'; g.strokeText(text, w / 2, y * h, w * .94); g.fillStyle = color || fg; g.fillText(text, w / 2, y * h, w * .94); }); };
const ADS = [words('#ff4f6a', '#fff', [['YOU’RE HIRED!', .34, .36], ['(for now)', .2, .74, '#ffe27a']]), words('#2f6fff', '#fff', [['DEADLINE INC.', .32, .36], ['It was due yesterday', .19, .74, '#bfe0ff']]), words('#ffb52e', '#3a1f5c', [['HOT COFFEE', .36, .36], ['Good morning, city!', .19, .75, '#8a2f1c']]), words('#1fa67a', '#fff', [['PLANTS', .4, .36], ['They listen in meetings', .18, .76, '#d8ffe9']]), words('#6a45d8', '#fff', [['SWIVEL CHAIRS', .32, .36], ['Spin responsibly', .2, .75, '#ffd84d']]), words('#1d2440', '#ffd84d', [['NAP ROOM', .38, .36], ['Now with a door', .2, .75, '#fff']])];

export class HeroCity extends City {
  get kind() { return 'hero'; }
  get seed() { return 2024; } get size() { return 160; }
  make() {
    this.trees = []; this.lampSpots = []; this.tanks = []; this.airs = []; this.ads = 0; this.benches = []; this.loops = [];
    const land = this.keep(new THREE.Mesh(new THREE.BoxGeometry(320, 8, 320), paints.streets)); land.position.set(0, -4, MID); land.receiveShadow = true;
    const sea = this.keep(new THREE.Mesh(new THREE.PlaneGeometry(2200, 2200).rotateX(-Math.PI / 2), paints.water)); sea.position.set(0, -2.6, MID);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { this.at = [i, j]; this[MAP[j][i]](cx(i), cz(j)); this.loops.push([cx(i), cz(j), 15.7, 15.7]); for (const [a, b] of [[-1, -1], [1, 1]]) this.lampSpots.push([cx(i) + a * 16.4, 0, cz(j) + b * 16.4, 1, a > 0 ? 0 : Math.PI]); if ((i + j) % 2) for (const s of [-1, 1]) this.trees.push([cx(i) + s * 16.2, 0, cz(j) - s * 5, .62 + this.rnd() * .2, this.rnd() * 6]); }
    this.shore();
  }
  after() {
    this.shelves();
    rows(this, [[cyl(.1, .15, 6.6, 8), '#3d4668', [0, 3.3, 0]], [cap(.09, 1.7, 6), '#3d4668', [.8, 6.55, 0], [0, 0, 1.57]], [box(.9, .16, .4), '#3d4668', [1.6, 6.5, 0]], [box(.7, .08, .3), '#fff3c4', [1.6, 6.4, 0]], [cyl(.24, .28, .5, 8), '#3d4668', [0, .25, 0]]], this.lampSpots);
    rows(this, [[cyl(.22, .34, 3, 8), '#8a5a3a', [0, 1.5, 0]], [ball(1.7, 10), '#3fae5a', [0, 4, 0]], [ball(1.25, 10), '#57c46c', [.9, 4.7, .4]], [ball(1.2, 10), '#349c50', [-.9, 4.5, -.4]], [ball(1, 9), '#6ad27c', [.1, 5.5, .1]]], this.trees);
    rows(this, [[cyl(1.5, 1.5, 2.4, 12), '#a5713d', [0, 2.6, 0]], [cone(1.75, 1.1, 12), '#5a4a5e', [0, 4.3, 0]], [cyl(1.54, 1.54, .14, 12), '#6b4526', [0, 2, 0]], [cyl(1.54, 1.54, .14, 12), '#6b4526', [0, 3.2, 0]], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [cyl(.09, .09, 1.5, 5), '#4b4360', [a, .75, b]])], this.tanks);
    rows(this, [[box(1.8, 1.2, 1.8), '#c3cad8', [0, .6, 0]], [cyl(.65, .65, .1, 14), '#4a5270', [0, 1.24, 0]], [cap(.05, 1, 4), '#e8ecf4', [0, 1.32, 0], [0, 0, 1.57]], [box(1.84, .16, 1.84), '#8f98ad', [0, .1, 0]]], this.airs);
    rows(this, [[box(2.2, .12, .6), '#b9824a', [0, .5, 0]], [box(2.2, .5, .1), '#b9824a', [0, .9, -.3], [.15, 0, 0]], [box(.12, .5, .5), '#4a5270', [.9, .25, 0]], [box(.12, .5, .5), '#4a5270', [-.9, .25, 0]]], this.benches);
    this.drive = traffic(this); this.walk = people(this, 'hero', this.loops); this.sky();
  }
  live(t) { this.drive?.(t); this.walk?.(t, S.seen?.pos || S.me?.pos || { x: 0, y: 0, z: 0 }); if (this.blimp) { const a = t * .035; this.blimp.position.set(Math.cos(a) * 78, 92 + Math.sin(t * .4) * 1.4, MID + Math.sin(a) * 78); this.blimp.rotation.y = -a + Math.PI; } this.puffs?.forEach((m, i) => { m.position.x = ((m.userData.x + t * m.userData.v + 420) % 840) - 420; }); this.crane && (this.crane.rotation.y = 0); }

  /* ---------- One building ---------- */
  // o: tiers (how it gets thinner), shop, plain (nothing on the roof).
  house(x, z, w, d, h, style, color, o = {}) {
    const B = this.build, P = paints[style], trim = o.trim || (style === 'brick' ? '#efe0c8' : '#f4f6fb'), tiers = o.tiers || [[1, 1]]; let y = 0;
    tiers.forEach(([k, part], n) => {
      const W = w * k, D = d * k, top = Math.round((n === tiers.length - 1 ? h : y + h * part) * 2) / 2, H = top - y; B.block(P, x, y, z, W, H, D, color); this.solid(x, z, W, D, top, y, { hook: true, name: o.name });
      for (const s of [-1, 1]) { B.block(paints.wall, x + s * (W / 2 - .12), top, z, .42, .5, D + .18, trim); B.block(paints.wall, x, top, z + s * (D / 2 - .12), W + .18, .5, .42, trim); } // the edge of the roof
      if (style === 'brick') B.block(paints.wall, x, top - .9, z, W + .5, .35, D + .5, trim); y = top;
    });
    if (o.shop !== false) { const c = SHOP[(this.rnd() * 6) | 0]; B.block(paints.wall, x, 0, z, w + .16, 3.3, d + .16, '#39405e'); B.block(paints.wall, x, 3.3, z, w + .5, .42, d + .5, trim); for (const s of [-1, 1]) { B.block(paints.wall, x, 2.5, z + s * (d / 2 + .7), w * .8, .16, 1.3, c); B.block(paints.wall, x, 2.2, z + s * (d / 2 + 1.33), w * .8, .4, .08, '#ffffff'); for (const e of [-1, 1]) B.block(paints.glass, x + e * w * .24, .5, z + s * (d / 2 + .1), w * .34, 1.7, .1, '#9fd0ff'); B.block(paints.wall, x, 0, z + s * (d / 2 + .1), 1.3, 2.4, .12, c); } }
    const k = tiers.at(-1)[0], W = w * k, D = d * k, r = { x, z, top: y, hx: W / 2, hz: D / 2 }; this.roofs.push(r);
    if (!o.plain) {
      if (this.rnd() < .5 && W > 8) { const tx = x + W * .24, tz = z - D * .22; this.tanks.push([tx, y, tz]); this.solid(tx, tz, 2.8, 2.8, y + 3.8, y); } if (this.rnd() < .8) { const ax = x - W * .24, az = z + D * .2; this.airs.push([ax, y, az, 1, this.rnd()]); this.solid(ax, az, 1.8, 1.8, y + 1.2, y); }
      if (this.rnd() < .4) { const hx = x - W * .2, hz = z - D * .24; B.block(paints.wall, hx, y, hz, 2.6, 2.5, 2.6, trim); B.block(paints.wall, hx, y, hz + 1.32, 1, 2, .08, '#4a5270'); this.solid(hx, hz, 2.6, 2.6, y + 2.5, y); }
    }
    return r;
  }
  sign(r, w = 9, side = 1) { // a big board on a roof
    const h = w * .42, y = r.top, z = r.z + side * (r.hz - .8); for (const s of [-1, 1]) this.build.block(paints.wall, r.x + s * w * .36, y, z, .3, 2, .3, '#4a5270'); this.build.block(paints.wall, r.x, y + 1.8, z, w + .5, h + .5, .3, '#2b3150'); this.solid(r.x, z, w, .5, y + 2 + h, y, { thin: true });
    for (const s of [-1, 1]) board(this, w, h, ADS[this.ads % 6], r.x, y + 2.05 + h / 2, z + s * .17, s > 0 ? 0 : Math.PI); this.ads++;
  }
  mast(r, name) { // climb up here to switch the map on
    const x = r.x, z = r.z, y = r.top; this.build.add(paint, x, z, [[cyl(.12, .45, 9, 6), '#e8433f', [x, y + 4.5, z]], ...[1.5, 3.5, 5.5, 7.5].map((q, i) => [cyl(.5 - i * .1, .5 - i * .1, .5, 6), '#ffffff', [x, y + q, z]]), [ball(1.3, 12), '#f4f6fb', [x + .9, y + 5.4, z + .6], [0, 0, 0], [1, 1, .45]], [cyl(1.7, 1.9, .35, 14), '#ffc51f', [x, y + .17, z]]]); this.build.add(glow, x, z, [[ball(.34, 8), '#ff5a4a', [x, y + 9.2, z]]]);
    this.solid(x, z, .9, .9, y + 9, y, { thin: true }); this.towers.push({ x, z, y, name });
  }
  tall(i, j) { const d = Math.hypot(i - 3, j - 3) / 4.3; return Math.max(0, 1 - d); }

  /* ---------- Kinds of blocks ---------- */
  Q(x, z) { const [i, j] = this.at, k = this.tall(i, j); let n = 0; for (const a of [-1, 1]) for (const b of [-1, 1]) { const w = 11 + this.rnd() * 3, d = 11 + this.rnd() * 3, h = i === 3 && j === 4 && a < 0 && b > 0 ? 25 : 14 + k * 20 + this.rnd() * (8 + k * 16), brick = this.rnd() < .62; const r = this.house(x + a * (14.4 - w / 2), z + b * (14.4 - d / 2), w, d, h, brick ? 'brick' : this.rnd() < .5 ? 'bands' : 'glass', (brick ? BRICK : BANDS)[(this.rnd() * 5) | 0], i === 3 && j === 4 && a < 0 && b > 0 ? { plain: true } : {}); if (i === 3 && j === 4 && a < 0 && b > 0) this.spots.start = r; if (n++ === (i + j) % 4 && this.rnd() < .5) this.sign(r); } }
  D(x, z) { const [i, j] = this.at, k = this.tall(i, j), turn = this.rnd() < .5; for (const s of [-1, 1]) { const h = 16 + k * 16 + this.rnd() * 12, a = turn ? [x + s * 8.4, z, 12, 28.6] : [x, z + s * 8.4, 28.6, 12]; const r = this.house(...a, h, this.rnd() < .5 ? 'bands' : 'brick', (this.rnd() < .5 ? BANDS : BRICK)[(this.rnd() * 5) | 0]); if (s > 0) this.sign(r, 10); } }
  L(x, z) { for (const a of [-1, 1]) for (const b of [-1, 1]) this.house(x + a * 7.6, z + b * 7.6, 13, 13, 9.5 + this.rnd() * 6, this.rnd() < .7 ? 'brick' : 'bands', (this.rnd() < .7 ? BRICK : BANDS)[(this.rnd() * 5) | 0]); }
  T(x, z) { const [i, j] = this.at, h = 50 + this.tall(i, j) * 26 + this.rnd() * 6, r = this.house(x, z, 25, 25, h, 'glass', GLASS[(this.rnd() * 5) | 0], { tiers: this.rnd() < .5 ? [[1, .66], [.74, .24], [.5, .1]] : [[1, .8], [.66, .2]], plain: true }); this.plaza(x, z); const name = { '1,1': 'Harbor Mast', '5,1': 'North Mast', '1,4': 'West Mast', '4,4': 'Midtown Mast' }[[i, j].join()]; if (name) this.mast(r, name); else this.build.add(paint, x, z, [[cyl(.1, .3, 12, 6), '#dfe5f2', [x, r.top + 6, z]]]); }
  plaza(x, z) { for (const [a, b] of [[-1, 1], [1, -1]]) { this.benches.push([x + a * 13.6, 0, z + b * 13.6, 1, a > 0 ? 0 : 1.57]); } }
  P(x, z) {
    const lawn = this.keep(new THREE.Mesh(new THREE.BoxGeometry(29, .24, 29), new THREE.MeshLambertMaterial({ color: '#63c26a' }))); lawn.position.set(x, .06, z); lawn.receiveShadow = true;
    const B = this.build, c = '#ead9b0'; B.block(paints.wall, x, .1, z, 29, .12, 2.6, c); B.block(paints.wall, x, .1, z, 2.6, .12, 29, c); for (let n = 0; n < 11; n++) { const a = n * .571 + .3, r = 9.6 + (n % 3) * 1.9; if (Math.abs(Math.sin(a) * r) < 2.4 || Math.abs(Math.cos(a) * r) < 2.4) continue; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; this.trees.push([px, 0, pz, .8 + this.rnd() * .45, n]); this.solid(px, pz, .7, .7, 3, 0, { thin: true }); }
    if (this.at[0] === 3 && this.at[1] === 5) { // the statue of the worker of the month
      B.block(paints.wall, x, 0, z, 5, 1, 5, '#d8d2e2'); B.block(paints.wall, x, 1, z, 3.2, 2.2, 3.2, '#c3bcd4'); this.solid(x, z, 5, 5, 1); this.solid(x, z, 3.2, 3.2, 3.2); B.add(toy, x, z, [[cap(.75, 1.3, 12), '#e0a92f', [x, 5.4, z]], [ball(.85, 14), '#e0a92f', [x, 7.5, z]], [cap(.26, 1.5, 8), '#e0a92f', [x + 1.1, 7, z], [0, 0, -.6]], [cap(.26, 1.3, 8), '#e0a92f', [x - 1, 5.4, z], [0, 0, -.3]], [cap(.34, 1.1, 8), '#e0a92f', [x + .4, 3.9, z]], [cap(.34, 1.1, 8), '#e0a92f', [x - .4, 3.9, z]], [box(1.1, .8, .25), '#c98a1c', [x + 1.9, 8.4, z]]]); this.solid(x, z, 1.6, 1.6, 8, 3.2, { hook: true }); this.spots.statue = { x, z: z + 5 };
    } else { B.add(toy, x, z, [[cyl(4.2, 4.4, .6, 24), '#d8d2e2', [x, .3, z]], [cyl(3.7, 3.7, .1, 24), '#58c4ea', [x, .58, z]], [cyl(.4, .6, 2.4, 10), '#d8d2e2', [x, 1.2, z]], [cyl(1.4, .5, .4, 14), '#d8d2e2', [x, 2.4, z]], [ball(.5, 10), '#a9e4fa', [x, 2.9, z], [0, 0, 0], [1, 1.5, 1]]]); this.solid(x, z, 7.4, 7.4, .6); this.solid(x, z, 1, 1, 3); }
    for (const [a, b, r] of [[2.2, 9, -1.57], [-2.2, -9, 1.57], [9, -2.2, 0], [-9, 2.2, 3.14]]) this.benches.push([x + a, .1, z + b, 1, r]); this.lampSpots.push([x + 2, 0, z + 5, .8, 0], [x - 2, 0, z - 5, .8, 3.14]); (this.parks ||= []).push({ x, z });
  }
  H(x, z) { // the headquarters, with a landing place on top
    const r = this.house(x, z, 27, 27, 98, 'glass', '#6f8ff0', { tiers: [[1, .62], [.8, .26], [.62, .12]], plain: true, name: 'hq' }), y = r.top; this.spots.hq = { x, z, y };
    this.build.add(toy, x, z, [[cyl(7, 7, .3, 32), '#4a5270', [x, y + .15, z]], [cyl(6.4, 6.4, .34, 32), '#ffc51f', [x, y + .15, z]], [cyl(5.9, 5.9, .38, 32), '#4a5270', [x, y + .15, z]]]); for (const s of [-1, 1]) this.build.block(paints.wall, x + s * 1.5, y + .32, z, .7, .06, 4.6, '#ffffff'); this.build.block(paints.wall, x, y + .32, z, 2.6, .06, .7, '#ffffff'); this.solid(x, z, 12, 12, y + .34, y); const e = r.hx - .15; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { this.build.block(paints.wall, x + a * e, y, z + b * e, a ? .3 : e * 2 + .3, 1.35, b ? .3 : e * 2 + .3, '#e9eefc'); this.solid(x + a * e, z + b * e, a ? .3 : e * 2 + .3, b ? .3 : e * 2 + .3, y + 1.35, y, { thin: true }); }
    const name = words('#2b3a8f', '#fff', [['LAST ONE FIRED', .5, .36], ['HEADQUARTERS', .26, .78, '#ffd84d']]); for (const [a, b, t] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) board(this, 18, 5.4, name, x + a * 13.7, 52, z + b * 13.7, t); this.towers.push({ x: x + 5, z: z + 5, y, name: 'Headquarters' }); this.build.add(paint, x, z, [[cyl(.08, .2, 5, 6), '#e8433f', [x + 6.8, y + 2.5, z + 6.8]]]);
  }
  B(x, z) { // the bank
    const B = this.build, c = '#efe6d2'; B.block(paints.wall, x, 0, z - 2, 27, 1.2, 23, '#d8cdb6'); this.solid(x, z - 2, 27, 23, 1.2); B.block(paints.brick, x, 1.2, z - 3.5, 23, 12, 17, '#e2d5bb'); this.solid(x, z - 3.5, 23, 17, 13.2, 0, { hook: true, name: 'bank' }); B.block(paints.wall, x, 11.2, z + 6.4, 25, 2, 4, c); this.solid(x, z + 6.4, 25, 4, 13.2, 11.2, { hook: true }); B.block(paints.wall, x, 13.2, z - 2, 25.6, .7, 21.6, c); this.solid(x, z - 2, 25.6, 21.6, 13.9, 13.2);
    for (let i = 0; i < 6; i++) { B.add(paint, x, z, [[cyl(.75, .85, 10, 14), c, [x - 10 + i * 4, 6.2, z + 7.2]]]); this.solid(x - 10 + i * 4, z + 7.2, 1.3, 1.3, 11.2, 1.2); } B.add(toy, x, z, [[ball(5, 20), '#2e9c86', [x, 13.6, z - 3.5], [0, 0, 0], [1, .85, 1]], [cyl(5.3, 5.3, .8, 24), c, [x, 14.2, z - 3.5]], [cyl(.1, .1, 2.4, 6), '#e0a92f', [x, 18.6, z - 3.5]]]); this.solid(x, z - 3.5, 7, 7, 17, 13.9, { hook: true });
    for (let i = 0; i < 3; i++) B.block(paints.wall, x, 0, z + 9.8 + i * .6, 22, 1 - i * .3, .7, '#d8cdb6'); this.solid(x, z + 10, 22, 1.2, .65); board(this, 13, 1.7, words('#efe6d2', '#8a5a1c', [['CITY  BANK', .8, .54]]), x, 12.2, z + 8.45, 0, false); this.roofs.push({ x: x + 9, z, top: 13.9, hx: 3, hz: 8 }); this.spots.bank = { x, z: z + 15.6 }; this.house(x, z + 0, .01, .01, .5, 'bands', c, { shop: false, plain: true }); this.roofs.pop();
  }
  C(x, z) { // the clock tower
    const B = this.build; B.block(paints.brick, x, 0, z, 11, 44, 11, '#b8574a'); this.solid(x, z, 11, 11, 44, 0, { hook: true, name: 'clock' }); for (const y of [12, 26, 43]) B.block(paints.wall, x, y, z, 12.2, 1, 12.2, '#efe0c8'); this.solid(x, z, 12.2, 12.2, 44, 43, { hook: true }); B.block(paints.wall, x, 0, z, 13, 2, 13, '#d8cdb6'); this.solid(x, z, 13, 13, 2);
    for (const [a, b] of [[4.6, 4.6], [-4.6, 4.6], [4.6, -4.6], [-4.6, -4.6]]) { B.block(paints.wall, x + a, 44, z + b, 1.2, 6, 1.2, '#efe0c8'); this.solid(x + a, z + b, 1.2, 1.2, 50, 44); } B.add(toy, x, z, [[cone(9, 9, 4), '#2e6f8a', [x, 54.5, z], [0, .785, 0]], [ball(.6, 8), '#e0a92f', [x, 59.2, z]], [ball(1.5, 14), '#e0a92f', [x, 47.6, z], [0, 0, 0], [1, 1.15, 1]]]);
    const face = (g, w) => { g.fillStyle = '#fff8e2'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.lineWidth = 26; g.strokeStyle = '#8a5a1c'; g.stroke(); g.strokeStyle = '#2a2438'; for (let i = 0; i < 12; i++) { g.lineWidth = i % 3 ? 10 : 20; g.beginPath(); g.moveTo(256 + Math.sin(i * .5236) * 190, 256 - Math.cos(i * .5236) * 190); g.lineTo(256 + Math.sin(i * .5236) * 222, 256 - Math.cos(i * .5236) * 222); g.stroke(); } g.lineCap = 'round'; g.lineWidth = 22; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 - 100, 256 - 60); g.stroke(); g.lineWidth = 14; g.beginPath(); g.moveTo(256, 256); g.lineTo(256, 256 - 170); g.stroke(); };
    for (const [a, b, t] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) board(this, 7, 7, face, x + a * 5.62, 34, z + b * 5.62, t).material.transparent = true;
    this.spots.clock = { x: x + 3, z: z + 3, y: 44 }; this.roofs.push({ x, z, top: 44, hx: 5, hz: 5 }); this.plaza(x, z); for (const [a, b] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) this.trees.push([x + a, 0, z + b, .9, a]);
  }
  G(x, z) { // the building site, with a crane
    const B = this.build, steel = '#d9742f'; for (const y of [0, 7, 14, 21, 28]) { if (y) { B.block(paints.wall, x + 3, y - .5, z + 2, 20, .5, 20, '#b9bccb'); this.solid(x + 3, z + 2, 20, 20, y, y - .5, { hook: true }); } if (y < 28) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { B.block(paints.wall, x + 3 + a * 9, y, z + 2 + b * 9, .7, 7, .7, steel); this.solid(x + 3 + a * 9, z + 2 + b * 9, .7, .7, y + 6.5, y, { hook: true, thin: true }); } }
    B.block(paints.wall, x + 3, 0, z + 13.1, 3.4, 28.2, 2.2, '#ffc51f'); for (let y = 2; y < 28; y += 2.6) B.block(paints.wall, x + 3, y, z + 14.22, 3, .5, .08, '#4a5270'); this.solid(x + 3, z + 13.1, 3.4, 2.2, 28.2, 0, { hook: true, name: 'lift' }); // the yellow shaft is the way up
    const mx = x - 11, mz = z - 9; for (let y = 0; y < 48; y += 3) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) B.block(paints.wall, mx + a * .8, y, mz + b * .8, .22, 3, .22, '#ffc51f'); for (let y = 0; y <= 48; y += 3) { B.block(paints.wall, mx, y, mz, 1.9, .16, 1.9, '#ffc51f'); } this.solid(mx, mz, 2, 2, 48, 0, { hook: true, name: 'crane' });
    B.block(paints.wall, mx + 13, 48, mz, 34, .3, 1.6, '#ffc51f'); for (const s of [-.7, .7]) { B.block(paints.wall, mx + 13, 49.2, mz + s, 34, .16, .16, '#ffc51f'); for (let i = 0; i < 12; i++) B.block(paints.wall, mx - 3 + i * 3, 48.3, mz + s, .14, .95, .14, '#ffc51f'); } this.solid(mx + 13, mz, 34, 1.6, 48.3, 47.6, { hook: true }); B.block(paints.wall, mx - 3.4, 45.4, mz, 3, 2.6, 2, '#8a8fa6'); B.block(paints.wall, mx, 48.3, mz, 2, 3, 2, '#ffc51f'); this.solid(mx, mz, 2, 2, 51.3, 48); B.block(paints.wall, mx + 27, 34, mz, .08, 14, .08, '#2a2438'); B.block(paints.wall, mx + 27, 32.6, mz, 4, 1.4, 1.4, steel); this.solid(mx + 27, mz, 4, 1.4, 34, 32.6, { hook: true });
    this.towers.push({ x: mx, z: mz, y: 51.3, name: 'Crane Top' }); this.roofs.push({ x: x + 3, z: z + 2, top: 28, hx: 9, hz: 9 }); this.spots.site = { x: x + 3, z: z + 2, y: 28 }; for (let i = 0; i < 9; i++) B.block(paints.wall, x - 14 + i * 3.5, 0, z + 14.2, 3.3, 1.5, .12, i % 2 ? '#ffc51f' : '#ffffff');
  }
  shore() { // a railing, a pier with a ferris wheel, and far away another city
    const B = this.build, far = []; for (let i = 0; i < 80; i++) for (const s of [-1, 1]) { const q = -158 + i * 4; B.block(paints.wall, q, .9, MID + s * 159.4, 4, .12, .12, '#f4f6fb'); B.block(paints.wall, q, 0, MID + s * 159.4, .14, 1, .14, '#f4f6fb'); B.block(paints.wall, s * 159.4, .9, MID + q, .12, .12, 4, '#f4f6fb'); B.block(paints.wall, s * 159.4, 0, MID + q, .14, 1, .14, '#f4f6fb'); }
    for (let i = 0; i < 90; i++) { const a = i * .0698 + this.rnd() * .05, r = 420 + this.rnd() * 130, h = 20 + this.rnd() * 90; far.push([new THREE.BoxGeometry(1, 1, 1), ['#9fc3e6', '#8fb4dc', '#b5d2ee'][i % 3], [Math.cos(a) * r, h / 2 - 4, MID + Math.sin(a) * r], [0, a, 0], [24 + this.rnd() * 20, h, 26]]); }
    this.keep(new THREE.Mesh(merged(far), new THREE.MeshBasicMaterial({ vertexColors: true })));
  }
  sky() {
    this.blimp = this.keep(new THREE.Mesh(merged([[ball(5, 20), '#ff5a6a', [0, 0, 0], [0, 0, 0], [1, 1, 2.6]], [ball(5.03, 20), '#ffffff', [0, 0, 0], [0, 0, 0], [1, .24, 2.6]], [box(2.4, 1.6, 5), '#39405e', [0, -5.6, 0]], [box(.4, 5, 4), '#ffc51f', [0, 2.6, -11.6]], [box(8, .4, 4), '#ffc51f', [0, 0, -11.6]]]), toy)); const b = board(this, 13, 2.6, words('#ffffff', '#2b3a8f', [['HAVE A NICE COMMUTE!', .62, .54]]), 5.35, .3, 0, Math.PI / 2, false), b2 = board(this, 13, 2.6, words('#ffffff', '#2b3a8f', [['BACK TO WORK!', .66, .54]]), -5.35, .3, 0, -Math.PI / 2, false); this.blimp.add(b, b2);
    const cloud = merged([[ball(9, 10), '#ffffff'], [ball(7, 9), '#ffffff', [9, -1, 1]], [ball(6.4, 9), '#ffffff', [-9, -1.4, 0]], [ball(5, 8), '#ffffff', [16, -2.6, 0]], [ball(4.6, 8), '#ffffff', [-15.6, -2.8, 1]]]), white = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .92, fog: false }); this.puffs = Array.from({ length: 11 }, (_, i) => { const m = this.keep(new THREE.Mesh(cloud, white)); m.position.set(0, 128 + (i * 37) % 60, MID - 260 + (i * 97) % 520); m.scale.set(1 + (i % 3) * .4, .5, 1); m.userData = { x: i * 76, v: 1.6 + (i % 4) * .5 }; return m; });
  }
}
