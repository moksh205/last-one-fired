// Little pictures of what you can buy, drawn once with the real shapes. And the mini map.
import * as THREE from 'three';
import { renderer, world } from '../core/stage3d.js';
import { S, G } from '../core/state.js';
import { GEO } from '../weapons.js';
import { SHAPES } from './guns.js';
import { paint } from '../world/shapes.js';
import { SITES, TINT } from './map.js';
import { MID } from '../city/City.js';
import { smoky, foes, EYE, COLORS } from '../modes/squad.js';
import { look } from '../core/input.js';
import { angDiff } from '../core/util.js';

const W = 256, H = 112, done = new Map(); let set = null;
const GAMMA = Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * (i / 255) ** (1 / 2.2));
export function gunPicture(kind) {
  if (done.has(kind)) return done.get(kind); if (!renderer) return '';
  try {
    if (!set) { const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#ffffff', '#b9c4ff', 2.6)); const sun = new THREE.DirectionalLight('#fff6e0', 2.2); sun.position.set(-3, 5, 4); scene.add(sun); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 20); cam.position.set(-4, .9, .4); set = { scene, cam, target: new THREE.WebGLRenderTarget(W, H, { samples: 4 }) }; }
    const m = new THREE.Mesh(SHAPES[kind] || GEO.stapler, paint), b = new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position), c = b.getCenter(new THREE.Vector3()), w = Math.max((b.max.z - b.min.z) * .56, (b.max.y - b.min.y) * 1.36); set.scene.add(m); Object.assign(set.cam, { left: -w, right: w, top: (w * H) / W, bottom: (-w * H) / W }); set.cam.updateProjectionMatrix(); set.cam.position.set(-4, c.y + .8, c.z + .9); set.cam.lookAt(c);
    const old = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(set.target); renderer.clear(); renderer.render(set.scene, set.cam); const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(set.target, 0, 0, W, H, px); renderer.setRenderTarget(old); renderer.setClearAlpha(alpha); set.scene.remove(m);
    const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H; const img = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((H - 1 - y) * W + x) * 4, q = (y * W + x) * 4; for (let k = 0; k < 3; k++) img.data[q + k] = GAMMA[px[a + k]]; img.data[q + 3] = px[a + 3]; } g.putImageData(img, 0, 0); done.set(kind, cv.toDataURL());
  } catch { done.set(kind, ''); } return done.get(kind);
}

/* ---------- The mini map ---------- */
let paper = null, spotted = new Map(), at = 0;
const PX = 5, SX = 66, SZ = 58; // meters shown
const X = x => (x + SX / 2) * PX, Z = z => (z - MID + SZ / 2) * PX;
function draw(c) { // the walls, once
  const p = document.createElement('canvas'), g = p.getContext('2d'); p.width = SX * PX; p.height = SZ * PX; g.fillStyle = '#0c1130e0'; g.fillRect(0, 0, p.width, p.height); for (let j = 0; j < c.M; j++) for (let i = 0; i < c.N; i++) { const x = i - c.N / 2 + .5, z = MID - c.M / 2 + j + .5; if (!c.wallAt(x, z, 0, 0)) { g.fillStyle = '#5a679c'; g.fillRect(X(x - .5) - .3, Z(z - .5) - .3, PX + .6, PX + .6); } else if (!c.wallAt(x, z, 2.7, 0)) { g.fillStyle = '#39436f'; g.fillRect(X(x - .5), Z(z - .5), PX, PX); } }
  for (const [k, s] of Object.entries(SITES)) { g.fillStyle = TINT[k][1] + '66'; g.fillRect(X(s.x - s.w / 2), Z(s.z - s.d / 2), s.w * PX, s.d * PX); g.fillStyle = '#fff'; g.font = '700 30px "Chakra Petch", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k, X(s.x), Z(s.z) + 2); } p.of = c; return p;
}
export function squadMap(cv) {
  const c = world.course, q = G.sq; if (!c?.free || !q) return; if (paper?.of !== c) paper = draw(c); const g = cv.getContext('2d'), me = S.me, now = performance.now(), T = me.team; if (cv.width !== paper.width) { cv.width = paper.width; cv.height = paper.height; } g.clearRect(0, 0, cv.width, cv.height); g.drawImage(paper, 0, 0);
  if (now - at > 180) { at = now; const pals = S.all.filter(f => !f.empty && !f.dead && f.team === T); for (const e of foes(me)) for (const f of pals) { const p = f.pos, o = e.pos, yaw = f === me ? look.yaw : f.yaw; if (Math.abs(angDiff(Math.atan2(o.x - p.x, o.z - p.z), yaw)) < .95 && !smoky(p.x, p.z, o.x, o.z) && c.clear(p.x, p.y + EYE, p.z, o.x, o.y + 1.5, o.z)) { spotted.set(e, { x: o.x, z: o.z, t: now }); break; } } }
  for (const s of q.smokes) if (s && G.ct > s.t && G.ct < s.end) { g.fillStyle = '#dfe6ffb0'; g.beginPath(); g.arc(X(s.x), Z(s.z), 3.4 * PX, 0, 7); g.fill(); } for (const w of q.walls) { g.fillStyle = '#c8ff3d'; g.fillRect(X(w.x - (w.a ? .2 : 1.7)), Z(w.z - (w.a ? 1.7 : .2)), (w.a ? .4 : 3.4) * PX, (w.a ? 3.4 : .4) * PX); }
  for (const f of S.all) { if (f.empty || f.team !== T || f.dead) continue; const mine = f === me, yaw = mine ? look.yaw : f.yaw, x = X(f.pos.x), z = Z(f.pos.z); g.save(); g.translate(x, z); g.rotate(Math.PI - yaw); if (mine) { const v = g.createLinearGradient(0, 0, 0, -90); v.addColorStop(0, '#c8ff3d70'); v.addColorStop(1, '#c8ff3d00'); g.fillStyle = v; g.beginPath(); g.moveTo(0, 0); g.lineTo(-62, -90); g.lineTo(62, -90); g.fill(); } g.fillStyle = mine ? '#c8ff3d' : COLORS[0]; g.strokeStyle = '#0c1130'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -14); g.lineTo(9.5, 9); g.lineTo(0, 4.5); g.lineTo(-9.5, 9); g.closePath(); g.fill(); g.stroke(); g.restore(); if (q.bomb.s === 'held' && q.bomb.by === S.all.indexOf(f)) dot(g, x + 13, z - 11, '#ffc51f', 6); }
  for (const [e, s] of spotted) { if (now - s.t > 1600 || e.dead) { spotted.delete(e); continue; } g.globalAlpha = 1 - (now - s.t) / 1800; dot(g, X(s.x), Z(s.z), COLORS[1], 9); g.globalAlpha = 1; }
  const b = q.bomb; if ((b.s === 'down' && T === q.att) || b.s === 'set') { const k = b.s === 'set' && Math.sin(now * .012) > 0; dot(g, X(b.x), Z(b.z), k ? '#ff4a5e' : '#ffc51f', 11); }
}
function dot(g, x, z, c, r) { g.fillStyle = c; g.strokeStyle = '#0c1130'; g.lineWidth = 3; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); g.stroke(); }
