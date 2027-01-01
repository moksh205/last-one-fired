// Keyboard, mouse and thumbs.
import { spotOf } from './stage3d.js';
import { G, S } from './state.js';
import { getUi, setUi } from './store.js';
import { save } from './save.js';
import { orbit, turnView, fromView, straight } from './orbit.js';

// Where you are looking in first person.
export const look = { yaw: 0, pitch: 0 };
export function turn(dx, dy) { const k = save.aim || 1; dx *= k; dy *= k; look.yaw = Math.atan2(Math.sin(look.yaw - dx), Math.cos(look.yaw - dx)); look.pitch = Math.max(-.9, Math.min(.9, look.pitch - dy)); }
let turnedAt = 0, ours = false, lostAt = 0, grab = null; // grab: the mouse is turning the camera
const locked = () => document.pointerLockElement?.matches('#canvas canvas') === true;
const playing = () => { const { screen, stop, map } = getUi(); return screen === 'hud' && !stop && !map; };
const aiming = () => { const { screen, stop } = getUi(); return !!RULES[G.kind].fpp && screen === 'hud' && !stop && (RULES[G.kind].drive ? !getUi().shop : !!S.me?.alive); };
// Gives the mouse back as soon as there is something to click.
export function syncLock() { if (locked() && !aiming()) { ours = true; document.exitPointerLock(); } }

const keys = new Set(), stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, btn = { a: false, b: false };
const tap = {}, TAP = 100; // a very quick press still counts
const HOT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const code = e => e.code || (e.key === ' ' ? 'Space' : e.key?.length === 1 ? 'Key' + e.key.toUpperCase() : e.key);
const typing = e => e.target instanceof Element && !!e.target.closest('input, textarea, select, [contenteditable="true"]');
const down = (...c) => c.some(x => keys.has(x));
const act = (...c) => { const now = performance.now(); return c.some(x => keys.has(x) || btn[x] || tap[x] > now); };
const start = name => { tap[name] = performance.now() + TAP; };
// Lets go of everything, for when the buttons vanish or the window loses focus.
export function resetInput() {
  keys.clear(); grab = null;
  if (stick.id !== null) stick.clear?.();
  Object.assign(stick, { id: null, x: 0, y: 0, clear: null });
  for (const k in btn) btn[k] = false; for (const k in tap) delete tap[k];
  if (getUi().board2) setUi({ board2: false });
}

// hit is the big button (hit, kick or jump) and dive is the small one.
import { RULES } from '../modes/index.js';
// Q and E turn the camera for as long as you hold them.
export function turnKeys(dt) { const d = (down('KeyE') ? 1 : 0) - (down('KeyQ') ? 1 : 0); if (d) turnView(d * 2.5 * dt); }
export function input() {
  if (!playing()) return { x: 0, z: 0, yaw: look.yaw, pitch: look.pitch, emote: 0 };
  const { jump, fpp } = RULES[G.kind], x = stick.x + (down('KeyD') || (!fpp && down('ArrowRight')) ? 1 : 0) - (down('KeyA') || (!fpp && down('ArrowLeft')) ? 1 : 0), z = stick.y + (down('KeyS', 'ArrowDown') ? 1 : 0) - (down('KeyW', 'ArrowUp') ? 1 : 0);
  const emote = act('Digit1', 'e1') ? 1 : act('Digit2', 'e2') ? 2 : act('Digit3', 'e3') ? 3 : 0;
  if (fpp) { // forward is where you look, and the arrow keys turn
    const now = performance.now(), dt = Math.min(.05, (now - turnedAt) / 1000); turnedAt = now; turn(((down('ArrowRight') ? 1 : 0) - (down('ArrowLeft') ? 1 : 0)) * 2.6 * dt, 0);
    const s = Math.sin(look.yaw), c = Math.cos(look.yaw);
    if (RULES[G.kind].drive) { const shop = getUi().shop; return { x: -z * s - x * c, z: -z * c + x * s, hit: !shop && act('a', 'mouse', 'KeyJ', 'Enter'), dive: act('b', 'Space'), yaw: look.yaw, pitch: look.pitch, emote: 0, use: act('use', 'KeyF'), power: act('pow', 'KeyQ'), reload: act('load', 'KeyR'), zoom: down('KeyK') || !!btn.right || !!btn.zoom, walk: down('ShiftLeft', 'ShiftRight') }; }
    return { x: -z * s - x * c, z: -z * c + x * s, hit: act('a', 'mouse', 'KeyJ', 'KeyF', 'Enter'), dive: act('b', 'Space', 'KeyK'), yaw: look.yaw, pitch: look.pitch, emote };
  }
  const [wx, wz] = fromView(x, z), keysNow = jump ? { x: wx, z: wz, hit: act('a', 'Space', 'KeyK'), dive: act('b', 'mouse', 'KeyJ', 'KeyF', 'Enter', 'ShiftLeft') } : { x: wx, z: wz, hit: act('a', 'mouse', 'KeyJ', 'KeyF', 'Enter'), dive: act('b', 'right', 'Space', 'KeyK') };
  return { ...keysNow, emote };
}

const clampMove = n => Math.max(-220, Math.min(220, n)); // some browsers jump
export function lockMouse() { if (locked()) return; try { document.querySelector('#canvas canvas')?.requestPointerLock()?.catch?.(() => {}); } catch { /* not allowed here */ } }
export function listen({ pause, sound, watch, map, buyKey, numberKey, slowBy }) {
  addEventListener('keydown', e => {
    if (e.defaultPrevented || typing(e) || e.altKey || e.ctrlKey || e.metaKey) return;
    const key = code(e), ui = getUi(), active = playing(), rule = RULES[G.kind];
    const button = e.target instanceof Element && e.target.closest('button');
    if (button && (key === 'Space' || key === 'Enter')) return;
    if (key === 'Tab' && active && rule.open && !button) { e.preventDefault(); if (!e.repeat) map(); return; }
    if (active && rule.drive && !ui.shop && key === 'Tab' && !button) { e.preventDefault(); setUi({ board2: true }); return; }
    if (active && !ui.shop && HOT.includes(key)) e.preventDefault();
    if (e.repeat) return;
    if ((key === 'Escape' && performance.now() - lostAt > 400) || key === 'KeyP') return pause();
    if (key === 'KeyM' && !ui.modes && !ui.sheet && !ui.join && !ui.naming && !ui.stop) sound();
    if (!active) return;
    if (rule.drive && key === 'KeyB') return buyKey();
    if (rule.drive && /^Digit[1-6]$/.test(key) && numberKey(key)) return;
    const side = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[key];
    if (side && watch(side)) return;
    keys.add(key); start(key);
    if (key === 'KeyR' && !rule.drive) straight();
  });
  addEventListener('keyup', e => { keys.delete(code(e)); if (e.code === 'Tab' && getUi().board2) setUi({ board2: false }); });
  // In Shift Wars both mouse buttons work at the same time.
  addEventListener('mousedown', e => { if (!RULES[G.kind].drive || !aiming() || (!locked() && e.target.tagName !== 'CANVAS')) return; const b = e.button === 2 ? 'right' : 'mouse'; btn[b] = true; if (b === 'mouse') start(b); });
  addEventListener('mouseup', e => { if (RULES[G.kind].drive) btn[e.button === 2 ? 'right' : 'mouse'] = false; });
  addEventListener('blur', resetInput);
  addEventListener('pointerdown', e => { if (playing() && e.pointerType !== 'touch' && e.target.matches?.('#canvas canvas') && (e.button === 0 || e.button === 2)) { if (!RULES[G.kind].fpp || getUi().watch) { if (e.button === 2 || getUi().watch) { grab = [e.clientX, e.clientY, 0]; return; } } const b = e.button === 2 ? 'right' : 'mouse'; if (!RULES[G.kind].drive) { btn[b] = true; start(b); } if (aiming() && !locked()) lockMouse(); } });
  addEventListener('mousemove', e => {
    if (locked()) { const k = .0025 * (RULES[G.kind].drive ? slowBy() : 1); return turn(clampMove(e.movementX) * k, clampMove(e.movementY) * k); } if (!grab) return;
    const dx = e.clientX - grab[0], dy = e.clientY - grab[1]; grab[2] += Math.abs(dx) + Math.abs(dy); grab[0] = e.clientX; grab[1] = e.clientY; if (grab[2] > 5) turnView(dx * .0075, dy * .005);
  });
  document.addEventListener('pointerlockchange', () => {
    setUi({ locked: locked() }); if (locked()) return;
    resetInput(); if (ours) { ours = false; return; }
    lostAt = performance.now(); setTimeout(() => { if (aiming()) pause(); }, 60); // Esc only lets go of the mouse
  });
  addEventListener('pointerup', e => { if (e.pointerType === 'touch') return; if (!RULES[G.kind].drive) btn.mouse = btn.right = false; if (grab) { if (grab[2] <= 5 && !getUi().watch) start('right'); grab = null; } }); // a right click without dragging still dives
  addEventListener('contextmenu', e => { if (playing() && e.target.matches?.('#canvas canvas')) e.preventDefault(); });
}
export const press = (name, on) => { btn[name] = on; if (on) start(name); };

// The thumb stick. show(x, y, dx, dy) moves the picture of it, show(null) hides it.
export const stickHandlers = show => {
  const move = e => {
    if (e.pointerId !== stick.id) return;
    const [px, py] = spotOf(e); let x = (px - stick.ox) / 46, y = (py - stick.oy) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    stick.x = x; stick.y = y; show(stick.ox, stick.oy, x, y);
  };
  const end = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; stick.clear = null; show(null); } };
  return {
    onPointerDown: e => { if (stick.id !== null) return; stick.id = e.pointerId; stick.clear = () => show(null); [stick.ox, stick.oy] = spotOf(e); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* old browser */ } move(e); },
    onPointerMove: move, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end
  };
};
