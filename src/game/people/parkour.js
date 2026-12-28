// The adventure moves: running along walls, pulling yourself up, sliding down ropes and bouncing.
// They need only your buttons, your place and four small numbers (wr, side, last, held), so a
// friend's browser can work them out ahead of the host.
//   wr: seconds of wall run left. side: which side the wall is on, -1 or 1.
//   last: the wall you just left, so you cannot use it twice. held: is the jump button still down?
// Pulls you the last bit towards the wall, so a jump that is nearly right still works.
const pull = (f, w, s) => s * (Math.abs(f.pos.x - w.x) - w.hx > .55 ? 5.5 : 1.6);
export const RUN = 1.25, GRAB = 1.6, CLIMB = 4.8, HANG = 2.25;

export function moves(f, c, inp, dt) {
  const tap = !!inp.jump && !f.held, { x, y, z } = f.pos; f.held = !!inp.jump; f.act = '';
  if (f.ground) { f.wr = 0; f.last = 0; return false; }

  // Ropes: grab one by falling onto it, jump to let go.
  const rope = f.vel.y <= 1 && c.ropeAt(x, y + HANG, z);
  if (rope) {
    if (tap) { f.vel.y = 6.4; return false; }
    f.act = 'rope'; f.last = 0; f.wr = 0; f.vel.set((rope.x - x) * 8, 0, -rope.speed); f.pos.y = rope.at(z) - HANG; f.vel.y = rope.fall; f.base = f.pos.y; return true;
  }
  // Wall runs: touch a wall in the air while moving forward. Jump to push off to the other side.
  if (f.wr > 0) {
    const s = f.side;
    if (tap) { f.vel.y = 8.9; f.vel.x = -s * 6.4; f.kick.x = -s * 8; f.last = s; f.wr = 0; return false; }
    const w = c.runWall(x, y, z, s); if (!w || inp.x * s < -.6 || inp.z > .3) { f.last = s; f.wr = 0; } else {
      f.wr = Math.max(0, f.wr - dt); if (!f.wr) f.last = s;
      f.act = 'wall'; f.vel.set(pull(f, w, s), 2.3 - (RUN - f.wr) * 3.4, -7.7); f.base = f.pos.y; return true;
    }
  } else if (inp.z < -.2 && f.vel.y < 7) for (const s of [-1, 1]) { const w = s !== f.last && inp.x * s > -.35 && c.runWall(x, y, z, s); if (w) { f.wr = RUN; f.side = s; f.act = 'wall'; f.vel.set(pull(f, w, s), 2.3, -7.7); return true; } }

  // Ledges: move into one that you can reach with your hands.
  const l = Math.hypot(inp.x, inp.z);
  if (l > .25 && f.vel.y < CLIMB) { const h = c.ledge(x, z, y, inp.x / l, inp.z / l); if (h > .3 && h <= GRAB) { f.act = 'climb'; f.vel.y = CLIMB; f.base = f.pos.y; return true; } }
  return false;
}
// What a landing does: awnings throw you up, hay is soft, and stone hurts after a long fall.
export function landing(f, under) {
  const v = f.vel.y;
  if (under?.bounce) { f.vel.y = under.bounce; f.last = 0; f.boing = true; return true; }
  if (v < -14) { if (under?.soft) f.soft = true; else if (v < -21) f.slam = true; }
  return false;
}

// Poses. set(point, x, y, z) puts a point of the body in place, P is the whole body.
export function trailPose(f, P, set, time) {
  const s = Math.sin(f.phase * 1.25), c = Math.cos(f.phase * 1.25);
  if (f.act === 'wall') { // the body leans away from the wall, the feet run on it
    for (let i = 0; i < 9; i++) P[i][0] += f.side * (P[i][1] - .5) * .34;
    for (const i of [9, 10, 11, 12]) P[i][0] -= f.side * .2;
    P[9][2] += s * .4; P[10][2] += s * .6; P[10][1] += Math.max(0, c) * .4; P[11][2] -= s * .4; P[12][2] -= s * .6; P[12][1] += Math.max(0, -c) * .4;
    P[6][2] -= s * .5; P[8][2] += s * .5; P[6][1] += .3; P[8][1] += .3; return true;
  }
  if (f.act === 'climb') { set(6, .3, 2.35 + s * .12, .42); set(5, .42, 1.95, .3); set(8, -.3, 2.35 - s * .12, .42); set(7, -.42, 1.95, .3); P[9][1] += .3 + s * .15; P[9][2] += .3; P[10][1] += .3 + s * .15; P[11][1] += .3 - s * .15; P[11][2] += .3; P[12][1] += .3 - s * .15; return true; }
  if (f.act === 'rope') { const w = Math.sin(time * 5) * .06; set(6, .1, 2.5, .02); set(5, .3, 2.1, -.02); set(8, -.1, 2.5, .02); set(7, -.3, 2.1, -.02); for (const [i, k] of [[9, .25], [10, .55], [11, .15], [12, .4]]) { P[i][2] -= k; P[i][0] += w; P[i][1] += k * .15; } return true; }
  return false;
}
