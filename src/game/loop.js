// The heartbeat: moves the game 60 times a second and draws it.
import { G, S, NET } from './core/state.js';
import { renderer, scene, camera, watchSpeed } from './core/stage3d.js';
import { tick, showInfo } from './match.js';
import { watch } from './net/watch.js';
import { tellFriends, goOn } from './net/room.js';
import { moveCamera, markPeople } from './camera.js';
import { spectate } from './spectate.js';
import { drawCords } from './people/cord.js';
import { drawCapes } from './people/cape.js';
import { drawMaps } from './radar.js';
import { drawPeople } from './weapons.js';
import { save } from './core/save.js';
import { setUi } from './core/store.js';
import { clamp } from './core/util.js';
import { labels } from './labels.js';
import { remember, blend, restore } from './smooth.js';
import { syncLock } from './core/input.js';

let last = 0, acc = 0, frames = 0, since = 0;
function countFrames(now) {
  frames++; if (now - since < 500) return;
  if (save.fps) setUi({ fps: Math.round((frames * 1000) / (now - since)) }); frames = 0; since = now;
}
export function advance(dt) {
  if (G.hold > 0) { G.hold -= dt; if (G.hold <= 0) goOn(); if (NET.live) tellFriends(); return; } // a new host waits for everybody
  let g = dt; if (G.stop > 0) { G.stop -= dt; g = dt * .08; } // a tiny pause on big hits
  acc += g; let n = 0; while (acc >= 1 / 60 && n++ < 6) { remember(); tick(1 / 60); acc -= 1 / 60; } if (n >= 6) acc = 0;
  if (NET.live) tellFriends();
}
function frame(now) {
  requestAnimationFrame(frame); const dt = clamp((now - last) / 1000, 0, .1); last = now; countFrames(now); syncLock();
  if (!G.paused) {
    const guest = NET.live && NET.role === 'guest'; // a friend's browser already blends the host's pictures
    watchSpeed(dt); if (guest) watch(dt, now); else advance(dt);
    showInfo(dt); if (!guest) blend(clamp(acc * 60, 0, 1)); spectate(dt); moveCamera(dt); drawPeople(); drawCords(dt); drawCapes(dt); markPeople(); labels(dt); drawMaps(dt);
  }
  renderer.render(scene, camera); restore();
}
export function startLoop() { last = performance.now(); requestAnimationFrame(frame); }
export { S };
