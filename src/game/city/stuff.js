// The things of the missions that you see in the city: light beams, rings, cups, the cat, the van,
// and the lost letters. Every browser draws them from the same small facts (G.q).
import * as THREE from 'three';
import { merged, box, cyl, ball, cap, cone, torus, toy } from '../world/shapes.js';
import { glow } from '../world/scenes.js';
import { drawIcon, COLORS } from './icons.js';
import { G, S } from '../core/state.js';

const SHAPES = {
  cup: () => [[cyl(.42, .32, .85, 16), '#ffffff', [0, 0, 0]], [cyl(.44, .44, .14, 16), '#6b3f1d', [0, .46, 0]], [cyl(.4, .36, .34, 16), '#b9784a', [0, 0, 0]], [torus(.2, .06, 12), '#ffffff', [.46, .02, 0]]],
  balloon: () => [[ball(.8, 16), '#ff4f9a', [0, .4, 0], [0, 0, 0], [1, 1.2, 1]], [cone(.16, .24, 8), '#ff4f9a', [0, -.62, 0]], [cyl(.02, .02, 1.6, 4), '#ffffff', [0, -1.4, 0]], [ball(.16, 8), '#ffd3e6', [.3, .8, .5]]],
  bread: () => [[cap(.3, .9, 12), '#d9963a', [0, 0, 0], [0, 0, 1.57], [1, 1, .85]], ...[-.35, 0, .35].map(x => [box(.09, .1, .5), '#fbe0a8', [x, .27, 0], [0, .5, 0]])],
  lamp: () => [[cyl(.18, .4, .3, 12), '#e0a92f', [0, -.4, 0]], [ball(.36, 12), '#ffb52e', [0, .05, 0], [0, 0, 0], [1, 1.3, 1]], [cyl(.24, .3, .12, 12), '#e0a92f', [0, .5, 0]], [torus(.2, .04, 12), '#e0a92f', [0, .72, 0]]],
  letter: () => [[box(1, .68, .1), '#ffffff'], [box(.72, .05, .12), '#cfd6ea', [-.17, .1, 0], [0, 0, -.55]], [box(.72, .05, .12), '#cfd6ea', [.17, .1, 0], [0, 0, .55]], [ball(.12, 10), '#ff3d5a', [0, -.04, .07], [0, 0, 0], [1, 1, .4]]],
  coin: () => [[cyl(.46, .46, .12, 22), '#ffc51f', [0, 0, 0], [1.57, 0, 0]], [torus(.4, .06, 22), '#fff0a8', [0, 0, 0]], [box(.2, .2, .16), '#fff0a8', [0, 0, 0], [0, 0, .785]]],
  cat: () => [[cap(.3, .5, 12), '#ff9f43', [0, .35, 0], [1.4, 0, 0]], [ball(.33, 14), '#ff9f43', [0, .72, .42]], ...[-1, 1].flatMap(s => [[cone(.13, .24, 4), '#ff9f43', [s * .19, 1.02, .4]], [ball(.06, 8), '#1d1830', [s * .13, .76, .72]], [cap(.08, .2, 7), '#ff9f43', [s * .16, .08, .3]], [cap(.08, .2, 7), '#ff9f43', [s * .16, .08, -.3]]]), [ball(.05, 6), '#ff5a7a', [0, .68, .76]], [cap(.07, .7, 7), '#ff9f43', [0, .8, -.52], [-.5, 0, 0]], [box(.1, .32, .5), '#e8803a', [0, .62, -.05]]],
  scroll: () => [[cyl(.2, .2, 1, 12), '#fbe6bd', [0, 0, 0], [0, 0, 1.57]], [torus(.21, .05, 12), '#c8344a', [0, 0, 0], [0, 1.57, 0]], ...[-1, 1].map(s => [ball(.24, 10), '#e0a92f', [s * .56, 0, 0]])],
  van: () => [[box(2.5, 2.1, 5.2, .3), '#3a3f63', [0, 1.55, 0]], [box(2.54, .4, 5.24), '#ffc51f', [0, 1.2, 0]], [box(2.2, .8, .2), '#8fc4ff', [0, 1.95, 2.56]], [box(1.6, .7, .3), '#ffffff', [0, 2.72, -.6]], ...[-1, 1].flatMap(a => [-1, 1].map(b => [cyl(.5, .5, .34, 14), '#1d1a28', [a * 1.15, .5, b * 1.6], [0, 0, 1.57]])), ...[-1, 1].map(s => [box(.46, .3, .1), '#fff3b8', [s * .8, .95, 2.62]])],
  cart: () => [[box(2.4, .3, 4.4), '#8a5a36', [0, 1.2, -.4]], ...[-1, 1].flatMap(s => [[box(.2, .8, 4.4), '#6b4526', [s * 1.15, 1.7, -.4]], [cyl(.8, .8, .2, 16), '#5b3a22', [s * 1.35, .8, -1.2], [0, 0, 1.57]], [cyl(.8, .8, .2, 16), '#5b3a22', [s * 1.35, .8, .8], [0, 0, 1.57]]]), ...Array.from({ length: 11 }, (_, i) => [ball(.42, 9), '#ffc51f', [-.8 + (i % 4) * .52, 1.75 + (i % 3) * .18, -2 + ((i / 4) | 0) * 1.1]]), [box(1.9, .22, 3), '#a62a3c', [0, 2.5, -.6]], ...[-.55, .55].flatMap(x => [[cap(.4, .9, 10), '#9a8f8a', [x, 1.1, 3.1], [1.57, 0, 0]], [ball(.3, 10), '#9a8f8a', [x, 1.8, 3.9], [0, 0, 0], [.8, 1, 1.3]], [cone(.08, .4, 5), '#9a8f8a', [x - .12, 2.2, 3.8]], [cone(.08, .4, 5), '#9a8f8a', [x + .12, 2.2, 3.8]], ...[-1, 1].map(e => [cyl(.09, .09, .8, 6), '#7d736f', [x, .4, 3.1 + e * .4]])])]
};
const shapes = {}, shapeOf = k => (shapes[k] ||= merged(SHAPES[k]()));
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);

export class Stuff {
  constructor(scene, city, book, finds, found) {
    Object.assign(this, { scene, city, book, finds, all: [] }); const add = m => { m.visible = false; scene.add(m); this.all.push(m); return m; };
    const g = new THREE.CylinderGeometry(1.5, 1.9, 60, 22, 1, true).translate(0, 30, 0), n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([1, 1, 1, g.attributes.position.getY(i) > 30 ? 0 : .62], i * 4); g.setAttribute('color', new THREE.BufferAttribute(a, 4));
    const beam = color => add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })));
    const sign = name => { const c = document.createElement('canvas'); c.width = c.height = 128; drawIcon(c.getContext('2d'), name, 64, 64, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false, transparent: true }))); s.scale.setScalar(2.6); s.userData.tex = t; return s; };
    this.marks = book.map(b => ({ b, beam: beam(COLORS[b.icon]), sign: sign(b.icon) })); this.goal = beam(COLORS.goal); this.crime = { beam: beam(COLORS.crime), sign: sign('crime') };
    const hoop = (c, t = .3) => add(new THREE.Mesh(new THREE.TorusGeometry(3.4, t, 10, 40), new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true, opacity: .95 }))); this.rings = [hoop('#ffc51f', .36), hoop('#ffffff'), hoop('#ffffff', .2)]; this.wave = add(new THREE.Mesh(new THREE.RingGeometry(.86, 1, 44).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5a4a', transparent: true, depthWrite: false, side: THREE.DoubleSide })));
    this.items = Array.from({ length: 10 }, () => add(new THREE.Mesh(shapeOf('cup'), toy))); this.bag = add(new THREE.Mesh(shapeOf('cat'), toy)); this.van = add(new THREE.Mesh(shapeOf(city.kind === 'hero' ? 'van' : 'cart'), toy)); this.van.castShadow = true;
    this.lost = add(new THREE.InstancedMesh(shapeOf(city.kind === 'hero' ? 'letter' : 'coin'), toy, finds.length)); this.lost.visible = true; this.lost.frustumCulled = false; this.found = found;
  }
  dispose() { for (const m of this.all) { this.scene.remove(m); m.userData.tex?.dispose(); if (m.isInstancedMesh) m.dispose(); else m.material !== toy && m.material.dispose(); } this.all = []; }
  // open: may this mission be started now?
  update(t, open, vanAt) {
    const q = G.q, step = q?.step, eye = (S.seen || S.me).pos, free = !q, turn = t * 1.6;
    for (const { b, beam, sign } of this.marks) { const d = Math.hypot(b.at.x - eye.x, b.at.z - eye.z), on = free && open(b) && d < 330; beam.visible = sign.visible = on; if (!on) continue; const done = this.done.has(b.id); beam.position.set(b.at.x, b.at.y, b.at.z); const close = Math.min(1, d / 14); beam.material.opacity = (done ? .16 : .5 + Math.sin(t * 3) * .1) * (.3 + .7 * close); sign.position.set(b.at.x, b.at.y + 4.2 + Math.sin(t * 2) * .2, b.at.z); sign.scale.setScalar(Math.max(1.5, Math.min(9, d * .055))); sign.material.opacity = (done ? .5 : 1) * Math.min(1, .15 + d / 9); }
    const c = G.crime, near = free && c; this.crime.beam.visible = this.crime.sign.visible = !!near; if (near) { this.crime.beam.position.set(c.x, c.y || 0, c.z); this.crime.beam.material.opacity = .5 + Math.sin(t * 7) * .2; this.crime.sign.position.set(c.x, (c.y || 0) + 4 + Math.abs(Math.sin(t * 5)) * .5, c.z); this.crime.sign.scale.setScalar(Math.max(2.6, Math.min(9, Math.hypot(c.x - eye.x, c.z - eye.z) * .05))); }
    // The goal of the step
    const at = step && (step.t === 'go' || step.t === 'leap' || step.t === 'fight' || step.t === 'boss' ? step.at : step.t === 'carry' ? (q.holder >= 0 ? step.to : q.lie || step.to) : null); this.goal.visible = !!at && !(step.t === 'fight' && q.live) && !(step.t === 'boss' && q.live); if (this.goal.visible) { this.goal.position.set(at.x, at.y || 0, at.z); this.goal.material.opacity = (.5 + Math.sin(t * 4) * .12) * (.3 + .7 * Math.min(1, Math.hypot(at.x - eye.x, at.z - eye.z) / 14)); }
    this.rings.forEach((m, i) => { const p = step?.t === 'rings' && step.pts[q.n + i], p2 = p && (step.pts[q.n + i - 1] || [eye.x, p[1], eye.z]); m.visible = !!p; if (!p) return; m.position.set(...p); m.rotation.y = Math.atan2(p[0] - p2[0], p[2] - p2[2]); const s = (i ? 1 : 1 + Math.sin(t * 5) * .05) * (this.city.kind === 'hero' ? 1 : .62); m.scale.setScalar(s); m.material.opacity = [.95, .5, .22][i]; });
    this.items.forEach((m, i) => { const p = step?.t === 'collect' && !q.got?.includes(i) && step.pts[i]; m.visible = !!p; if (!p) return; const g = shapeOf(step.item); if (m.geometry !== g) m.geometry = g; m.position.set(p.x, p.y + .5 + Math.sin(t * 2.4 + i) * .25, p.z); m.rotation.y = turn + i; m.scale.setScalar(1.5); });
    // What somebody carries, or what waits to be picked up
    const item = step?.item && (step.t === 'carry' || step.t === 'go') ? step.item : null; this.bag.visible = !!item; if (item) { const g = shapeOf(item); if (this.bag.geometry !== g) this.bag.geometry = g; const f = S.all[q.holder]; if (step.t === 'carry' && f && !f.hidden) { const h = f.centre; this.bag.position.set(h.x, h.y + 1.35, h.z); this.bag.rotation.y = f.yaw; this.bag.scale.setScalar(.95); } else { const p = step.t === 'go' ? step.at : q.lie || step.to; this.bag.position.set(p.x, (p.y || 0) + .5 + Math.sin(t * 3) * .12, p.z); this.bag.rotation.y = turn; this.bag.scale.setScalar(1.4); } }
    const v = q?.van && vanAt(); this.van.visible = !!v; if (v) { this.van.position.set(v.x, Math.abs(Math.sin(t * 14)) * (v.go ? .05 : 0), v.z); this.van.rotation.y = v.a; }
    const w = q?.wave; this.wave.visible = !!w && G.ct - w.t < .7 && G.ct >= w.t; if (this.wave.visible) { const k = (G.ct - w.t) / .7; this.wave.position.set(w.x, w.y + .15, w.z); this.wave.scale.setScalar(.5 + k * 9); this.wave.material.opacity = 1 - k; }
    this.finds.forEach((p, i) => { const off = this.found.has(i) || Math.abs(p.x - eye.x) + Math.abs(p.z - eye.z) > 190; Q.setFromAxisAngle(Y, turn + i); this.lost.setMatrixAt(i, M.compose(P.set(p.x, p.y + Math.sin(t * 2 + i) * .15, p.z), Q, Z.setScalar(off ? 0 : 1.25))); }); this.lost.instanceMatrix.needsUpdate = true;
  }
}
