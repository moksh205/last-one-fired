// Drag your character to see it from every side. Works on the Characters screen and the main screen.
import { G } from './state.js';
import { spotOf } from './stage3d.js';
import { clamp } from './util.js';

export const spin = { yaw: 0, speed: 0, tilt: 0, held: false, idle: 0 };
const TURN = Math.PI * 2, showing = () => G.state === 'shop' || G.state === 'menu';
let id = null, at = [0, 0], when = 0;

export function listenSpin(box) {
  box.addEventListener('pointerdown', e => { if (!showing() || id !== null) return; id = e.pointerId; at = spotOf(e); when = performance.now(); spin.held = true; spin.speed = 0; try { box.setPointerCapture(id); } catch { /* old browser */ } });
  box.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return; const p = spotOf(e), now = performance.now(), d = (p[0] - at[0]) * .0115; spin.idle = 0;
    spin.yaw += d; spin.tilt = clamp(spin.tilt + (p[1] - at[1]) * .005, -.3, 1); spin.speed = spin.speed * .6 + (d / Math.max(.008, (now - when) / 1000)) * .4; at = p; when = now;
  });
  const end = e => { if (e.pointerId !== id) return; id = null; spin.held = false; if (performance.now() - when > 90) spin.speed = 0; spin.speed = clamp(spin.speed, -9, 9); };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
}
// The buttons turn an eighth at a time.
export function nudge(way) { spin.idle = 0; spin.speed = way * 3.5; }
export function faceFront() { Object.assign(spin, { yaw: 0, speed: 0, tilt: 0, idle: 0 }); }
export function turnSpin(dt) {
  if (spin.held) return; spin.idle += dt; spin.yaw += spin.speed * dt; spin.speed *= Math.exp(-dt * 3.2);
  if (G.state === 'menu' && spin.idle > 5) { const home = Math.round(spin.yaw / TURN) * TURN, k = 1 - Math.exp(-dt * 3); spin.yaw += (home - spin.yaw) * k; spin.tilt -= spin.tilt * k; } // the main screen turns you back to the front
}
