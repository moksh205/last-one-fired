// Walking in Shift Wars: quick to stop, quiet when you walk, slower with heavy things. It only needs
// your buttons, so a friend's browser can work it out ahead of the host.
import { NONE } from '../world/World.js';
import { angDiff } from '../core/util.js';
import { GUNS } from './guns.js';
import { pace } from '../people/gait.js';

const PAD = .42;
export function squadWalk(f, dt, world, inp) {
  const c = world.course, p = f.pos, v = f.vel, l = Math.hypot(inp.x, inp.z), q = l > 1 ? 1 / l : 1, speed = 6.3 * (GUNS[f.item]?.move || 1) * (f.pace ?? 1) * (inp.walk ? .5 : 1) * (f.slow > 0 ? .72 : 1), e = 1 - Math.exp(-dt * (f.ground ? 14 : 4)), tap = !!inp.jump && !f.held; f.held = !!inp.jump; f.act = '';
  v.x += (inp.x * q * speed - v.x) * e; v.z += (inp.z * q * speed - v.z) * e; f.kick.multiplyScalar(Math.exp(-dt * 7));
  let x = p.x + (v.x + f.kick.x) * dt, z = p.z + (v.z + f.kick.z) * dt; f.moved = Math.hypot(v.x + f.kick.x, v.z + f.kick.z); [x, z] = c.block(x, z, p.y, PAD); f.went = Math.hypot(x - p.x, z - p.z) / dt; p.x = x; p.z = z;
  f.want = tap ? .13 : Math.max(0, (f.want || 0) - dt); if (f.want > 0 && (f.ground || (tap && f.air < .1 && v.y <= 0)) && f.pace !== 0) { v.y = 8.6; f.ground = false; f.hop = true; f.want = 0; f.air = 1; }
  const floor = c.ground(x, z, p.y); if (f.ground && floor !== NONE && p.y - floor < .4) { p.y = floor; v.y = 0; } else { v.y -= 24 * dt; p.y += v.y * dt; f.ground = false; if (v.y <= 0 && p.y <= floor) { p.y = floor; v.y = 0; f.ground = true; } }
  f.air = f.ground ? 0 : (f.air || 0) + dt; if (f.ground) f.base = p.y; if (l > .15 && inp.yaw === undefined && (f.atk || 0) <= .2) f.yaw += angDiff(Math.atan2(inp.x, inp.z), f.yaw) * (1 - Math.exp(-dt * 14)); f.phase += dt * pace(f.moved);
}
