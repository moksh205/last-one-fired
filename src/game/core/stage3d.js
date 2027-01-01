// The 3D stage: scene, camera, renderer and screen size.
import * as THREE from 'three';
import { World } from '../world/World.js';
import { Bits } from '../world/Bits.js';
import { getUi, setUi } from './store.js';
import { touch, low, tier } from './device.js';

export { touch, low };
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(42, 1, .5, 260);
export const world = new World(scene, low);
export const bits = new Bits(scene, [120, 260, 420][tier]);

export let renderer = null;
export const view = { w: innerWidth, h: innerHeight, side: false };
let ratio = Math.min(devicePixelRatio || 1, [1, 1.5, 2][tier]);

export function mount(box) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: tier > 0, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = tier > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-label', '3D game view');
    addEventListener('resize', size);
  }
  box.append(renderer.domElement);
  size();
}

// Only active rounds and their between-round boards use the sideways view.
export function size() {
  if (!renderer) return;
  const play = ['hud', 'board'].includes(getUi().screen);
  const side = touch && play && innerHeight > innerWidth, [w, h] = side ? [innerHeight, innerWidth] : [innerWidth, innerHeight], r = w / h;
  Object.assign(view, { w, h, side });
  setUi({ view: { w, h, side, tall: r < 1.05, short: r > 1.3 && h < 620, tiny: h < 345 } });
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  camera.aspect = r; camera.updateProjectionMatrix();
}
// Where a finger is, in the game's own directions.
export const spotOf = e => (view.side ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]);

// Keeps the movement smooth. A device that cannot draw 50 pictures a second gets a slightly smaller
// picture, step by step, and only then no shadows. If a step does not help (some phones never draw
// faster to save battery), the picture goes back and stays sharp.
let times = [], rest = 2, before = 0, tries = 0, sharp = 0, settled = false;
export function watchSpeed(dt) {
  if (settled || document.hidden || (rest -= dt) > 0) return; times.push(dt); if (times.length < 50) return;
  const m = [...times].sort((a, b) => a - b)[25]; times = [];
  if (before && m > before * .93 && ++tries >= 2) { ratio = sharp; size(); settled = m < .04; before = 0; tries = 0; if (settled) return; }
  else if (before && m <= before * .93) tries = 0;
  if (m < .0205) { before = 0; return; }
  if (!before) sharp = ratio; before = m; rest = .6;
  if (ratio > 1) { ratio = Math.max(1, ratio - .25); size(); }
  else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; before = 0; scene.traverse(o => { if (o.material) for (const q of [].concat(o.material)) q.needsUpdate = true; }); }
  else if (ratio > .7) { ratio -= .15; size(); } else settled = true;
}

// Keep a phone awake during a match, then release the lock on menus and results.
export function keepAwake() {
  if (!touch || !navigator.wakeLock) return;
  let awake, active = true, waiting = false;
  async function wake() {
    if (!active || waiting || document.hidden || (awake && !awake.released)) return;
    waiting = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (active && !document.hidden) awake = lock;
      else await lock.release();
    } catch { /* The browser may decline the lock. */ }
    finally { waiting = false; }
  }
  document.addEventListener('visibilitychange', wake);
  wake();
  return () => {
    active = false;
    document.removeEventListener('visibilitychange', wake);
    awake?.release().catch(() => {});
  };
}
export const canFull = !!document.documentElement.requestFullscreen;
export function toggleFull() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
