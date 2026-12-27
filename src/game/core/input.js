// Keyboard, mouse and thumbs.
import { spotOf } from './stage3d.js';
import { G } from './state.js';

const keys = new Set(), stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, btn = { a: false, b: false };
const HOT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const code = e => e.code || (e.key?.length === 1 ? 'Key' + e.key.toUpperCase() : e.key === ' ' ? 'Space' : e.key);
const typing = e => e.target instanceof HTMLInputElement;
const down = (...c) => c.some(x => keys.has(x));

// hit is the big button (hit, kick or jump) and dive is the small one.
import { RULES } from '../modes/index.js';
export function input() {
  const jump = RULES[G.kind].jump, x = stick.x + (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0), z = stick.y + (down('KeyS', 'ArrowDown') ? 1 : 0) - (down('KeyW', 'ArrowUp') ? 1 : 0);
  return jump ? { x, z, hit: btn.a || down('Space', 'KeyK'), dive: btn.b || btn.mouse || down('KeyJ', 'KeyF', 'Enter', 'ShiftLeft') } : { x, z, hit: btn.a || btn.mouse || down('KeyJ', 'KeyF', 'Enter'), dive: btn.b || btn.right || down('Space', 'KeyK') };
}

export function listen({ pause, sound }) {
  addEventListener('keydown', e => {
    if (typing(e)) return;
    if (HOT.includes(e.code) && G.state !== 'menu') e.preventDefault();
    if (e.repeat) return;
    keys.add(code(e)); if (e.code === 'Escape' || e.code === 'KeyP') pause(); if (e.code === 'KeyM') sound();
  });
  addEventListener('keyup', e => keys.delete(code(e)));
  addEventListener('blur', () => keys.clear());
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && e.target.tagName === 'CANVAS') btn[e.button === 2 ? 'right' : 'mouse'] = true; });
  addEventListener('pointerup', e => { if (e.pointerType !== 'touch') btn.mouse = btn.right = false; });
  addEventListener('contextmenu', e => { if (!typing(e)) e.preventDefault(); });
}
export const press = (name, on) => { btn[name] = on; };

// The thumb stick. show(x, y, dx, dy) moves the picture of it, show(null) hides it.
export const stickHandlers = show => {
  const move = e => {
    if (e.pointerId !== stick.id) return;
    const [px, py] = spotOf(e); let x = (px - stick.ox) / 46, y = (py - stick.oy) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    stick.x = x; stick.y = y; show(stick.ox, stick.oy, x, y);
  };
  const end = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; show(null); } };
  return {
    onPointerDown: e => { stick.id = e.pointerId; [stick.ox, stick.oy] = spotOf(e); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* old browser */ } move(e); },
    onPointerMove: move, onPointerUp: end, onPointerCancel: end
  };
};
