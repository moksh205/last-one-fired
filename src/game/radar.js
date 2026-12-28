// The mini map, the big map and the pin that shows the way. The picture of the city is painted once
// from its solid blocks: the higher a house, the lighter its roof.
import * as THREE from 'three';
import { G, S, human } from './core/state.js';
import { camera, view } from './core/stage3d.js';
import { dom, getUi } from './core/store.js';
import { orbit } from './core/orbit.js';
import { clamp } from './core/util.js';
import { cityNow, bookNow, myCity, chosen } from './modes/open.js';
import { RULES } from './modes/index.js';
import { drawIcon, COLORS } from './city/icons.js';
import { MID } from './city/City.js';
import { colorOf } from './people/looks.js';

const SPAN = 330, PX = 4, SEE = 82; // metres across, pixels for a metre, how much one tower shows
let picture = null, of = null, wait = 0, pinIcon = '';
const at = (x, z, k) => [(x + SPAN / 2) * k, (z - MID + SPAN / 2) * k];

function paint(city) {
  const c = document.createElement('canvas'), n = SPAN * PX, g = c.getContext('2d'), hero = city.kind === 'hero'; c.width = c.height = n; g.fillStyle = hero ? '#3f9fd0' : '#e2b676'; g.fillRect(0, 0, n, n);
  const box = (x, z, w, d, color) => { g.fillStyle = color; g.fillRect((x - w / 2 + SPAN / 2) * PX, (z - d / 2 - MID + SPAN / 2) * PX, w * PX, d * PX); }; box(0, MID, city.size * 2 - (hero ? 0 : 27), city.size * 2 - (hero ? 0 : 27), hero ? '#c9cfe0' : '#d6a868');
  if (hero) { for (let i = -4; i < 4; i++) { const q = 22 + i * 44; box(q, MID, 10, 318, '#5a6284'); box(0, MID + q, 318, 10, '#5a6284'); } for (const p of city.parks || []) box(p.x, p.z, 29, 29, '#74c97c'); }
  for (const b of [...city.boxes].sort((a, b) => a.top - b.top)) { if (b.thin && b.top < 4 || b.top < .6) continue; const k = clamp(b.top / (hero ? 80 : 26), 0, 1), l = Math.round((hero ? 46 : 74) + k * (hero ? 44 : 20)); box(b.x + .5, b.z + .8, b.hx * 2, b.hz * 2, '#1a1f3a30'); box(b.x, b.z, b.hx * 2, b.hz * 2, b.soft ? '#ffdf6b' : hero ? `hsl(${222 - k * 20} ${34 + k * 30}% ${l}%)` : `hsl(${36 - k * 8} ${62 + k * 20}% ${l}%)`); }
  if (!hero) for (const p of [...(city.spots.ponds || [])]) { g.fillStyle = '#3fc4cf'; g.beginPath(); g.arc(...at(p.x, p.z, PX), 7.4 * PX, 0, 7); g.fill(); }
  return c;
}
const seen = (x, z) => { const c = cityNow(), m = myCity(); return m.towers.some(i => c.towers[i] && Math.hypot(c.towers[i].x - x, c.towers[i].z - z) < SEE); };
// Draws the city into a square of the given size. fog: the parts you have not opened yet are dark.
function base(g, k) { const c = cityNow(); if (of !== c) { of = c; picture = paint(c); } g.drawImage(picture, 0, 0, SPAN * k, SPAN * k); }
let veil = null; function fog(g, k) {
  const c = cityNow(), m = myCity(), n = 256, q = n / SPAN; veil ||= document.createElement('canvas'); veil.width = veil.height = n; const v = veil.getContext('2d'); v.fillStyle = c.kind === 'hero' ? '#16204acc' : '#4a1f12c0'; v.fillRect(0, 0, n, n); v.globalCompositeOperation = 'destination-out';
  for (const [x, z, r] of [...m.towers.map(i => c.towers[i]).filter(Boolean).map(t => [t.x, t.z, SEE]), [S.me.pos.x, S.me.pos.z, 40]]) { const [a, b] = at(x, z, q), f = v.createRadialGradient(a, b, r * q * .72, a, b, r * q); f.addColorStop(0, '#000'); f.addColorStop(1, '#0000'); v.fillStyle = f; v.beginPath(); v.arc(a, b, r * q, 0, 7); v.fill(); } g.drawImage(veil, 0, 0, SPAN * k, SPAN * k);
}
function arrow(g, x, y, r, a, color) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .72, r * .8); g.lineTo(0, r * .4); g.lineTo(-r * .72, r * .8); g.closePath(); g.lineWidth = r * .36; g.lineJoin = 'round'; g.strokeStyle = '#1d1740'; g.stroke(); g.fillStyle = color; g.fill(); g.restore(); }
const open = b => !b.need || myCity().done.length >= b.need || myCity().done.includes(b.id);

function radar(c) {
  const n = c.width, g = c.getContext('2d'), k = n / 150, me = (S.seen || S.me).pos, half = n / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.save(); g.beginPath(); g.arc(half, half, half - 2, 0, 7); g.clip(); g.fillStyle = cityNow().kind === 'hero' ? '#3f9fd0' : '#e2b676'; g.fillRect(0, 0, n, n);
  g.save(); g.translate(half, half); g.rotate(orbit.yaw); g.translate(...at(me.x, me.z, k).map(v => -v)); base(g, k); fog(g, k); g.restore();
  const s = Math.sin(orbit.yaw), q = Math.cos(orbit.yaw), spot = (x, z, edge) => { const dx = (x - me.x) * k, dz = (z - me.z) * k; let a = dx * q - dz * s, b = dx * s + dz * q; const l = Math.hypot(a, b), max = half - n * .09; if (l > max) { if (!edge) return null; a *= max / l; b *= max / l; } return [half + a, half + b]; }, r = n * .068;
  cityNow().towers.forEach((t, i) => { const p = spot(t.x, t.z); if (p) drawIcon(g, 'tower', ...p, r, { color: myCity().towers.includes(i) ? '#1fa67a' : '#5b6796' }); });
  if (!G.q) for (const b of bookNow()) { if (!open(b)) continue; const main = b === chosen(), p = spot(b.at.x, b.at.z, main); if (p && (main || seen(b.at.x, b.at.z) || Math.hypot(b.at.x - me.x, b.at.z - me.z) < 45)) drawIcon(g, b.icon, ...p, main ? r * 1.25 : r, { done: myCity().done.includes(b.id) }); }
  for (const f of S.all) if (f !== S.me && !f.empty && f.alive && !f.hidden) { const p = spot(f.pos.x, f.pos.z, human(f)); if (!p) continue; g.beginPath(); g.arc(...p, r * (human(f) ? .72 : .5), 0, 7); g.fillStyle = human(f) ? colorOf(f) : '#ff2e3d'; g.fill(); g.lineWidth = r * .24; g.strokeStyle = '#fff'; g.stroke(); }
  const t = RULES[G.kind].goal(); if (t) { const p = spot(t.x, t.z, true); drawIcon(g, t.kind, ...p, r * 1.3); }
  arrow(g, half, half, r * 1.05, orbit.yaw - S.me.yaw + Math.PI, '#ffd84d'); g.restore();
}
// The whole city, for the map screen.
export function bigMap(c) {
  if (!cityNow()) return; const n = c.width, g = c.getContext('2d'), k = n / SPAN, r = n * .021; g.clearRect(0, 0, n, n); base(g, k); fog(g, k);
  cityNow().towers.forEach((t, i) => drawIcon(g, 'tower', ...at(t.x, t.z, k), r, { color: myCity().towers.includes(i) ? '#1fa67a' : '#5b6796' }));
  for (const b of bookNow()) if (open(b) && (b === chosen() || seen(b.at.x, b.at.z))) drawIcon(g, b.icon, ...at(b.at.x, b.at.z, k), b === chosen() ? r * 1.35 : r, { done: myCity().done.includes(b.id) });
  const t = RULES[G.kind].goal(); if (t && (G.q || G.crime)) drawIcon(g, t.kind, ...at(t.x, t.z, k), r * 1.4); for (const f of S.all) if (f !== S.me && human(f) && !f.empty && !f.hidden) { g.beginPath(); g.arc(...at(f.pos.x, f.pos.z, k), r * .7, 0, 7); g.fillStyle = colorOf(f); g.fill(); g.lineWidth = r * .25; g.strokeStyle = '#fff'; g.stroke(); }
  arrow(g, ...at(S.me.pos.x, S.me.pos.z, k), r * 1.1, Math.PI - S.me.yaw, '#ffd84d');
}
export const mapSpot = (x, z) => at(x, z, 100 / SPAN); // in percent, for the buttons on the map

const V = new THREE.Vector3();
function pin(el) {
  const t = G.state === 'play' && !getUi().map && RULES[G.kind].goal(); el.style.display = t ? '' : 'none'; if (!t) return; const p = (S.seen || S.me).pos, d = Math.hypot(t.x - p.x, t.y - p.y - 1, t.z - p.z); if (d < 5) { el.style.display = 'none'; return; }
  V.set(t.x, t.y + 1.5, t.z).project(camera); let x = V.x, y = V.y; const back = V.z > 1; if (back) { x = -x; y = -y; } const mx = 1 - 110 / view.w, top = .52, low = -.42, out = back || Math.abs(x) > mx || y > top || y < low;
  if (out) { if (back) y = Math.min(y, low); const k = Math.min(mx / Math.max(.01, Math.abs(x)), (y > 0 ? top : -low) / Math.max(.01, Math.abs(y))); if (back || k < 1) { x *= k; y *= k; } } el.classList.toggle('out', out);
  el.style.transform = `translate(${(((x + 1) / 2) * view.w).toFixed(1)}px,${(((1 - y) / 2) * view.h).toFixed(1)}px)`; const a = Math.atan2(x * view.w, y * view.h); el.style.setProperty('--a', a.toFixed(2) + 'rad'); const c = el.querySelector('canvas'), text = `${Math.round(d)} m`; if (pinIcon !== t.kind || !c.dataset.on) { pinIcon = t.kind; c.dataset.on = 1; const g = c.getContext('2d'); g.clearRect(0, 0, 80, 80); drawIcon(g, t.kind, 40, 40, 36); } const b = el.querySelector('b'); if (b.textContent !== text) b.textContent = text;
}
export function drawMaps(dt) {
  if (!cityNow() || !RULES[G.kind].open) return; if (dom.pin) pin(dom.pin); wait -= dt; if (wait > 0) return; wait = .05; if (dom.radar && dom.radar.isConnected) radar(dom.radar);
}
export { COLORS };
