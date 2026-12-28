// Keyboard, mouse and thumbs.
import { spotOf } from './stage3d.js';
import { G, S } from './state.js';
import { getUi, setUi } from './store.js';

// Where you are looking in first person.
export const look = { yaw: 0, pitch: 0 };
export function turn(dx, dy) { look.yaw = Math.atan2(Math.sin(look.yaw - dx), Math.cos(look.yaw - dx)); look.pitch = Math.max(-.9, Math.min(.9, look.pitch - dy)); }
let turnedAt = 0, ours = false, lostAt = 0;
const locked = () => !!document.pointerLockElement;
const aiming = () => { const { screen, stop } = getUi(); return !!RULES[G.kind].fpp && screen === 'hud' && !stop && !!S.me?.alive; };
// Gives the mouse back as soon as there is something to click.
export function syncLock() { if (locked() && !aiming()) { ours = true; document.exitPointerLock(); } }

const keys = new Set(), stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, btn = { a: false, b: false };
const tap = {}, TAP = 100; // a very quick press still counts
const HOT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const code = e => e.code || (e.key?.length === 1 ? 'Key' + e.key.toUpperCase() : e.key === ' ' ? 'Space' : e.key);
const typing = e => e.target instanceof HTMLInputElement;
const down = (...c) => c.some(x => keys.has(x));
const act = (...c) => { const now = performance.now(); return c.some(x => keys.has(x) || btn[x] || tap[x] > now); };
const start = name => { tap[name] = performance.now() + TAP; };
// Lets go of everything, for when the buttons vanish or the window loses focus.
export function resetInput() {
  keys.clear(); Object.assign(stick, { id: null, x: 0, y: 0 });
  for (const k in btn) btn[k] = false; for (const k in tap) delete tap[k];
}

// hit is the big button (hit, kick or jump) and dive is the small one.
import { RULES } from '../modes/index.js';
export function input() {
  const { jump, fpp } = RULES[G.kind], x = stick.x + (down('KeyD') || (!fpp && down('ArrowRight')) ? 1 : 0) - (down('KeyA') || (!fpp && down('ArrowLeft')) ? 1 : 0), z = stick.y + (down('KeyS', 'ArrowDown') ? 1 : 0) - (down('KeyW', 'ArrowUp') ? 1 : 0);
  const emote = act('Digit1', 'e1') ? 1 : act('Digit2', 'e2') ? 2 : act('Digit3', 'e3') ? 3 : 0;
  if (fpp) { // forward is where you look, and the arrow keys turn
    const now = performance.now(), dt = Math.min(.05, (now - turnedAt) / 1000); turnedAt = now; turn(((down('ArrowRight') ? 1 : 0) - (down('ArrowLeft') ? 1 : 0)) * 2.6 * dt, 0);
    const s = Math.sin(look.yaw), c = Math.cos(look.yaw);
    return { x: -z * s - x * c, z: -z * c + x * s, hit: act('a', 'mouse', 'KeyJ', 'KeyF', 'Enter'), dive: act('b', 'Space', 'KeyK'), yaw: look.yaw, pitch: look.pitch, emote };
  }
  const keysNow = jump ? { x, z, hit: act('a', 'Space', 'KeyK'), dive: act('b', 'mouse', 'KeyJ', 'KeyF', 'Enter', 'ShiftLeft') } : { x, z, hit: act('a', 'mouse', 'KeyJ', 'KeyF', 'Enter'), dive: act('b', 'right', 'Space', 'KeyK') };
  return { ...keysNow, emote };
}

export function listen({ pause, sound }) {
  addEventListener('keydown', e => {
    if (typing(e)) return;
    if (HOT.includes(e.code) && G.state !== 'menu') e.preventDefault();
    if (e.repeat) return;
    keys.add(code(e)); start(code(e)); if ((e.code === 'Escape' && performance.now() - lostAt > 400) || e.code === 'KeyP') pause(); if (e.code === 'KeyM') sound();
  });
  addEventListener('keyup', e => keys.delete(code(e)));
  addEventListener('blur', resetInput);
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && e.target.tagName === 'CANVAS') { const b = e.button === 2 ? 'right' : 'mouse'; btn[b] = true; start(b); if (aiming() && !locked()) try { e.target.requestPointerLock()?.catch?.(() => {}); } catch { /* not allowed here */ } } });
  addEventListener('mousemove', e => { if (locked()) turn(e.movementX * .0025, e.movementY * .0025); });
  document.addEventListener('pointerlockchange', () => {
    setUi({ locked: locked() }); if (locked()) return;
    resetInput(); if (ours) { ours = false; return; }
    lostAt = performance.now(); setTimeout(() => { if (aiming()) pause(); }, 60); // Esc only lets go of the mouse
  });
  addEventListener('pointerup', e => { if (e.pointerType !== 'touch') btn.mouse = btn.right = false; });
  addEventListener('contextmenu', e => { if (!typing(e)) e.preventDefault(); });
}
export const press = (name, on) => { btn[name] = on; if (on) start(name); };

// The thumb stick. show(x, y, dx, dy) moves the picture of it, show(null) hides it.
export const stickHandlers = show => {
  const move = e => {
    if (e.pointerId !== stick.id) return;
    const [px, py] = spotOf(e); let x = (px - stick.ox) / 46, y = (py - stick.oy) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    stick.x = x; stick.y = y; show(stick.ox, stick.oy, x, y);
  };
  const end = e => { if (stick.id === null || e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; show(null); } };
  return {
    onPointerDown: e => { stick.id = e.pointerId; [stick.ox, stick.oy] = spotOf(e); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* old browser */ } move(e); },
    onPointerMove: move, onPointerUp: end, onPointerCancel: end
  };
};
