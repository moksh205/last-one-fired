// The heartbeat: moves the game 60 times a second and draws it.
import { G, S, NET } from './core/state.js';
import { renderer, scene, camera, watchSpeed } from './core/stage3d.js';
import { tick, showInfo } from './match.js';
import { watch } from './net/watch.js';
import { tellFriends } from './net/room.js';
import { moveCamera, markPeople } from './camera.js';
import { drawPeople } from './weapons.js';
import { labels } from './labels.js';

let last = 0, acc = 0;
export function advance(dt) {
  let g = dt; if (G.stop > 0) { G.stop -= dt; g = dt * .08; } // a tiny pause on big hits
  acc += g; let n = 0; while (acc >= 1 / 60 && n++ < 6) { tick(1 / 60); acc -= 1 / 60; } if (n >= 6) acc = 0;
  if (NET.live) tellFriends();
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!G.paused) {
    watchSpeed(dt); if (NET.live && NET.role === 'guest') watch(dt, now); else advance(dt);
    showInfo(dt); moveCamera(dt); drawPeople(); markPeople(); labels(dt);
  }
  renderer.render(scene, camera);
}
export function startLoop() { last = performance.now(); requestAnimationFrame(frame); }
export { S };
