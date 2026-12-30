// What both open cities share: solid blocks you can stand on, climb and swing from, things that move
// by the clock (so everybody in a room sees the same), and a list of places for the missions.
import * as THREE from 'three';
import { Builder } from './Builder.js';
import { paints } from './paints.js';
import { seeded, clamp } from '../core/util.js';
import { NONE, FOOT } from '../world/World.js';

const CELL = 12, key = (i, j) => i * 512 + j, V = new THREE.Vector3();
export const EDGE = 161, MID = -100; // the map is a square around x 0, z -100

export class City {
  get city() { return true; }
  constructor(scene) {
    this.scene = scene; this.build = new Builder(scene); this.rnd = seeded(this.seed); this.boxes = []; this.cells = new Map(); this.decks = new Map(); this.meshes = []; this.spots = {}; this.roofs = []; this.towers = []; this.finds = []; this.hay = []; this.movers = []; this.guards = []; this.gems = []; this.stops = [{ z: 0, y: 0 }]; this.t = 0;
    this.make(); this.meshes.push(...this.build.finish()); this.after?.(); this.update(0);
  }
  keep(m) { this.scene.add(m); this.meshes.push(m); return m; }
  // A solid block. y: its bottom. o: hook (the cord can grab it), soft (hay), name.
  solid(x, z, w, d, top, y = 0, o = {}) {
    const b = { x, z, hx: w / 2, hz: d / 2, top, y, ...o }; this.boxes.push(b);
    for (let i = Math.floor((x - w / 2 - 1) / CELL); i <= Math.floor((x + w / 2 + 1) / CELL); i++) for (let j = Math.floor((z - d / 2 - 1) / CELL); j <= Math.floor((z + d / 2 + 1) / CELL); j++) { const k = key(i, j), l = this.cells.get(k); l ? l.push(b) : this.cells.set(k, [b]); }
    return b;
  }
  // A thin floor: you land on it from above and pass it from below, like an awning.
  shelf(x, z, w, d, top) { const s = { x, z, hx: w / 2, hz: d / 2, top, thin: true }; for (let i = Math.floor((x - s.hx - 1) / CELL); i <= Math.floor((x + s.hx + 1) / CELL); i++) for (let j = Math.floor((z - s.hz - 1) / CELL); j <= Math.floor((z + s.hz + 1) / CELL); j++) { const k = key(i, j), l = this.decks.get(k); l ? l.push(s) : this.decks.set(k, [s]); } }
  // Everything flat that you can see has to hold you. This finds the awnings, canopies and wide edges
  // that were only drawn, and makes a thin floor of each.
  shelves() {
    let n = 0; for (const [x, z, w, d, top, y] of this.build.tops) {
      if (top < 1 || w > 60 || d > 60) continue; const a = Math.max(1, Math.ceil((w - .5) / .6)), b = Math.max(1, Math.ceil((d - .5) / .6)); let open = false;
      for (let i = 0; i <= a && !open; i++) for (let j = 0; j <= b && !open; j++) { const px = x + (i / a - .5) * (w - .5), pz = z + (j / b - .5) * (d - .5), l = this.near(px, pz).filter(q => Math.abs(px - q.x) <= q.hx && Math.abs(pz - q.z) <= q.hz); open = !l.some(q => (q.top > top + .3 && q.y < top) || Math.abs(q.top - top) <= .7); }
      if (open) { this.shelf(x, z, w, d, top); n++; }
    }
    this.build.tops = []; return n;
  }
  near(x, z) { return this.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []; }

  /* ---------- Questions ---------- */
  land(x, z) { return Math.abs(x) < this.size && Math.abs(z - MID) < this.size; }
  ground(x, z, y) {
    let best = this.land(x, z) ? 0 : NONE; this.under = null;
    for (const b of this.near(x, z)) if (b.top <= y + .7 && b.top > best && Math.abs(x - b.x) <= b.hx + FOOT && Math.abs(z - b.z) <= b.hz + FOOT) { best = b.top; this.under = b; }
    for (const b of this.decks.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) if (b.top <= y + .2 && b.top > best && Math.abs(x - b.x) <= b.hx + FOOT && Math.abs(z - b.z) <= b.hz + FOOT) { best = b.top; this.under = b; }
    for (const m of this.movers) if (m.on && m.top <= y + .7 && m.top > best && Math.abs(x - m.x) <= m.hx + FOOT && Math.abs(z - m.z) <= m.hz + FOOT) { best = m.top; this.under = m; }
    return best;
  }
  carry(x, z, y) { if (!this.movers.length || this.ground(x, z, y) === NONE) return null; const m = this.under; return m?.vx !== undefined ? [m.vx, m.vz] : null; }
  // Pushes a point out of the walls. bumped is the last wall it touched, face the way that wall looks.
  block(x, z, y, pad) {
    this.bumped = null;
    for (let n = 0; n < 2; n++) for (const b of this.near(x, z)) {
      if (b.top < y + .5 || b.y > y + 1.7) continue; const ex = b.hx + pad - Math.abs(x - b.x), ez = b.hz + pad - Math.abs(z - b.z); if (ex <= 0 || ez <= 0) continue;
      this.bumped = b; if (ex < ez) { const s = Math.sign(x - b.x) || 1; x = b.x + s * (b.hx + pad); this.face = [s, 0]; } else { const s = Math.sign(z - b.z) || 1; z = b.z + s * (b.hz + pad); this.face = [0, s]; }
    }
    for (const b of this.movers) { if (!b.on || b.top < y + .5) continue; const ex = b.hx + pad - Math.abs(x - b.x), ez = b.hz + pad - Math.abs(z - b.z); if (ex <= 0 || ez <= 0) continue; if (ex < ez) x = b.x + (Math.sign(x - b.x) || 1) * (b.hx + pad); else z = b.z + (Math.sign(z - b.z) || 1) * (b.hz + pad); }
    const e = this.size - 1; return [clamp(x, -e, e), clamp(z, MID - e, MID + e)]; // nobody falls off the map
  }
  // The wall next to you, and which way it looks.
  wallBy(x, z, y, reach = .62) {
    let best = null, d = reach;
    for (const b of this.near(x, z)) {
      if (b.top < y + .4 || b.y > y + 1.4 || (b.top - Math.max(0, b.y) < 1.2 && b.y < 2)) continue; const ex = Math.abs(x - b.x) - b.hx, ez = Math.abs(z - b.z) - b.hz;
      if (ex > ez ? ez < 0 && ex < d : ex < 0 && ez < d) { d = Math.max(ex, ez); best = { b, nx: ex > ez ? Math.sign(x - b.x) : 0, nz: ex > ez ? 0 : Math.sign(z - b.z) }; }
    }
    return best;
  }
  // The best place for the cord: on a building, high up, and ahead of where you are going.
  hook(p, dx, dz, speed) {
    const ahead = 12 + Math.min(10, speed * .4), tx = p.x + dx * ahead, tz = p.z + dz * ahead, ty = p.y + 15, seen = new Set(); let best = null, score = 1e9;
    for (let i = Math.floor((tx - 22) / CELL); i <= Math.floor((tx + 22) / CELL); i++) for (let j = Math.floor((tz - 22) / CELL); j <= Math.floor((tz + 22) / CELL); j++) for (const b of this.cells.get(key(i, j)) || []) {
      if (!b.hook || b.top < p.y + 5.5 || seen.has(b)) continue; seen.add(b);
      let x = clamp(tx, b.x - b.hx, b.x + b.hx), z = clamp(tz, b.z - b.hz, b.z + b.hz); const y = Math.min(b.top - .3, ty);
      if (x === tx && z === tz) { const ex = b.hx - Math.abs(tx - b.x), ez = b.hz - Math.abs(tz - b.z); if (ex < ez) x = b.x + Math.sign(p.x - b.x) * b.hx; else z = b.z + Math.sign(p.z - b.z) * b.hz; } // straight ahead: the side that faces you
      const d = Math.hypot(x - p.x, y - p.y, z - p.z), along = (x - p.x) * dx + (z - p.z) * dz; if (d < 6 || d > 36 || along < .5) continue;
      const s = Math.hypot(x - tx, z - tz) + Math.abs(y - ty) * .8 + (b.x - b.hx < p.x && p.x < b.x + b.hx && dx * dx < .1 ? 6 : 0); if (s < score) { score = s; best = { x, y, z }; }
    }
    return best;
  }
  // How far the camera can stand back before a wall is in the way: 0 to 1.
  clip(a, b) {
    const d = V.copy(b).sub(a), n = Math.ceil(d.length() / .55);
    for (let i = 1; i <= n; i++) { const k = i / n, x = a.x + d.x * k, y = a.y + d.y * k, z = a.z + d.z * k; if (y < .25) return Math.max(.1, (i - 1) / n); for (const q of this.near(x, z)) if (!q.thin && y < q.top + .25 && y > q.y - .2 && Math.abs(x - q.x) < q.hx + .3 && Math.abs(z - q.z) < q.hz + .3) return Math.max(.1, (i - 1.2) / n); }
    return 1;
  }
  between(a, b) { return this.clip(a, b) < 1; }
  hidden() { return false; }
  killY() { return -5; } stopFor() { return 0; } hazardAt() { return null; } clearView() {} wallAt(x, z, y, pad = .3) { return this.near(x, z).some(b => b.top > y + .5 && b.y < y + 1 && Math.abs(x - b.x) < b.hx + pad && Math.abs(z - b.z) < b.hz + pad); }
  hayAt(x, z, y) { return this.hay.some(h => Math.hypot(x - h.x, z - h.z) < h.r && y < h.y + 2.6 && y > h.y - 1); }
  // A free spot on the street near a place.
  streetBy(x, z) { for (let r = 0; r < 40; r += 2) for (let a = 0; a < 8; a++) { const px = x + Math.cos(a * .785) * r, pz = z + Math.sin(a * .785) * r; if (this.land(px, pz) && !this.wallAt(px, pz, 0, 1)) return { x: px, z: pz }; } return { x, z }; }

  // A free place on a roof: no dome, tank or chimney in the way.
  free(r, a = 0, b = 0) { for (const [i, j] of [[a, b], [0, 0], [.6, .6], [-.6, .6], [.6, -.6], [-.6, -.6], [.65, 0], [-.65, 0], [0, .65], [0, -.65]]) { const x = r.x + r.hx * i, z = r.z + r.hz * j; if (Math.abs(this.ground(x, z, 999) - r.top) < .1 && !this.wallAt(x, z, r.top, .9)) return { x, z }; } return { x: r.x, z: r.z }; }

  update(t) { this.t = t; paints.tick(t); } // cars and people move in live(), once for every picture
  dispose() { for (const m of this.meshes) { this.scene.remove(m); m.geometry?.dispose(); if (m.isInstancedMesh) m.dispose(); m.userData.tex?.dispose(); } this.meshes = []; }
}
