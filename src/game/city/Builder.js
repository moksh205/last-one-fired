// Puts thousands of blocks together into a few big shapes. A city is cut into squares, so the squares
// behind you do not have to be drawn.
import * as THREE from 'three';
import { merged } from '../world/shapes.js';

const C = new THREE.Color(), FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const CORNERS = FACES.map(([x, y, z]) => { const u = [y, z, x], v = [z, x, y]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + u[0] * a + v[0] * b, y + u[1] * a + v[1] * b, z + u[2] * a + v[2] * b].map(n => n / 2)); });
const SQUARE = 80;

export class Builder {
  constructor(scene, shadow = true) { this.scene = scene; this.piles = new Map(); this.shadow = shadow; this.meshes = []; this.tops = []; }
  pile(paint, x, z, high = false) {
    const key = [paint.uuid, Math.floor(x / SQUARE), Math.floor(z / SQUARE), high].join(); let p = this.piles.get(key);
    if (!p) this.piles.set(key, (p = { paint, pos: [], nor: [], col: [], idx: [], parts: [] })); return p;
  }
  // A block: middle x and z, bottom y, size and color. open: leave out the bottom, which nobody sees.
  block(paint, x, y, z, w, h, d, color, turn = 0) {
    const p = this.pile(paint, x, z), c = Math.cos(turn), s = Math.sin(turn); C.set(color); if (!turn && w >= .8 && d >= .8) this.tops.push([x, z, w, d, y + h, y]); // flat enough to stand on
    CORNERS.forEach((q, f) => {
      if (f === 3 && y < .2) return; const n = FACES[f], at = p.pos.length / 3;
      for (const [a, b, e] of q) { const px = a * w, pz = e * d; p.pos.push(x + px * c + pz * s, y + h / 2 + b * h, z - px * s + pz * c); p.nor.push(n[0] * c + n[2] * s, n[1], n[2] * c - n[0] * s); p.col.push(C.r, C.g, C.b); }
      f % 2 ? p.idx.push(at, at + 1, at + 2, at, at + 2, at + 3) : p.idx.push(at, at + 2, at + 1, at, at + 3, at + 2);
    });
  }
  // Any other shapes, in the same form as everywhere else in the game.
  add(paint, x, z, parts) { this.pile(paint, x, z).parts.push(...parts); }
  finish() {
    const out = m => { m.castShadow = this.shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m); this.meshes.push(m); };
    for (const p of this.piles.values()) {
      if (p.pos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3)); g.setIndex(p.idx); out(new THREE.Mesh(g, p.paint)); }
      if (p.parts.length) out(new THREE.Mesh(merged(p.parts), p.paint));
    }
    this.piles.clear(); return this.meshes;
  }
}
