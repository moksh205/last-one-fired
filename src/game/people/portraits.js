// Little pictures of the characters for the shop, drawn once each with the real 3D models.
import * as THREE from 'three';
import { useEffect, useState } from 'react';
import { renderer } from '../core/stage3d.js';
import { Fighter } from './Fighter.js';
import { lookOf } from './looks.js';
import { dressUp } from './costumes.js';
import { theme } from '../core/theme.js';

const SIZE = 192, done = new Map(), queue = [], waiting = new Set();
let scene, camera, target, busy = false;
const GAMMA = Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * (i / 255) ** (1 / 2.2));

function draw(id) { // id: the world, then the character
  const key = id.split(':')[1];
  if (!scene) {
    scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#ffffff', '#cfdcff', 2.3));
    const sun = new THREE.DirectionalLight('#fff6e0', 2.4); sun.position.set(-3, 5, 6); scene.add(sun);
    camera = new THREE.PerspectiveCamera(30, 1, .1, 20); camera.position.set(.5, 1.95, 5); camera.lookAt(0, 1.52, 0);
    target = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4 });
  }
  const f = new Fighter(scene, dressUp(lookOf(key, 0))); f.spawn(0, 0, .22); f.awake = true; f.draw();
  const old = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera);
  const px = new Uint8Array(SIZE * SIZE * 4); renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, px); renderer.setRenderTarget(old); renderer.setClearAlpha(alpha);
  f.dispose(); scene.remove(f.chute);
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = SIZE; const img = g.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const a = ((SIZE - 1 - y) * SIZE + x) * 4, b = (y * SIZE + x) * 4; for (let k = 0; k < 3; k++) img.data[b + k] = GAMMA[px[a + k]]; img.data[b + 3] = px[a + 3]; }
  g.putImageData(img, 0, 0); return c.toDataURL();
}
function work() {
  const key = queue.shift(); if (!key) { busy = false; return; }
  try { done.set(key, draw(key)); } catch { done.set(key, ''); }
  waiting.forEach(fn => fn()); requestAnimationFrame(work);
}
export function usePortrait(name) {
  const key = `${theme.now}:${name}`;
  const [, again] = useState(0);
  useEffect(() => {
    if (done.has(key)) return;
    const fn = () => again(n => n + 1); waiting.add(fn); if (!queue.includes(key)) queue.push(key); if (!busy) { busy = true; requestAnimationFrame(work); }
    return () => waiting.delete(fn);
  }, [key]);
  return done.get(key);
}
