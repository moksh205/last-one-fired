// The 3D stage: scene, camera, renderer and screen size.
import * as THREE from 'three';
import { World } from '../world/World.js';
import { Bits } from '../world/Bits.js';
import { setUi } from './store.js';

export const touch = matchMedia('(pointer:coarse)').matches;
export const low = touch || (navigator.hardwareConcurrency || 8) <= 4;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(42, 1, .5, 260);
export const world = new World(scene, low);
export const bits = new Bits(scene, low ? 260 : 420);

export let renderer = null;
export const view = { w: innerWidth, h: innerHeight, side: false };
let ratio = Math.min(devicePixelRatio || 1, low ? 1.5 : 2);

export function mount(box) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: !low, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-label', '3D game view');
    addEventListener('resize', size);
  }
  box.append(renderer.domElement);
  size();
}

// Phones always play sideways. If the phone is held upright, the whole game is drawn turned by 90 degrees.
export function size() {
  const side = touch && innerHeight > innerWidth, [w, h] = side ? [innerHeight, innerWidth] : [innerWidth, innerHeight], r = w / h;
  Object.assign(view, { w, h, side });
  setUi({ view: { w, h, side, tall: r < 1.05, short: r > 1.3 && h < 620, tiny: h < 345 } });
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  camera.aspect = r; camera.updateProjectionMatrix();
}
// Where a finger is, in the game's own directions.
export const spotOf = e => (view.side ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]);

// Phones that struggle get a smaller picture first, then no shadows.
let slow = 0;
export function watchSpeed(dt) {
  slow = dt > .03 ? slow + 1 : Math.max(0, slow - .5);
  if (slow < 70) return;
  slow = 0;
  if (ratio > 1) { ratio = Math.max(1, ratio - .5); size(); }
  else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
}

// Full screen and sideways, where the phone allows it. The screen also stays on.
let awake = null;
export async function goFull() {
  if (!touch) return;
  const d = document.documentElement;
  try {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) await (d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen?.());
    await screen.orientation?.lock?.('landscape');
  } catch { /* not allowed here */ }
  try { if (!awake || awake.released) awake = await navigator.wakeLock?.request('screen'); } catch { /* not allowed here */ }
}
export const canFull = !!document.documentElement.requestFullscreen;
export function toggleFull() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
