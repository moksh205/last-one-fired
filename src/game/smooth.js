// The game moves 60 times a second, but many screens draw faster. Just before drawing, this puts
// everything part of the way between its last two places, and puts the real values back afterwards.
import { G, S } from './core/state.js';
import { world } from './core/stage3d.js';
import { angDiff } from './core/util.js';

const things = () => {
  const list = [world.car.position];
  for (const s of S.shots) list.push(s.m.position);
  for (const p of world.props) list.push(p.mesh.position);
  if (G.ball) list.push(G.ball.pos, G.ball.mesh.position);
  return list;
};
const before = new WeakMap(), moved = [];
let people = [], clock = false;

// Call before every tick.
export function remember() {
  for (const f of S.all) { f.pp.set(f.p); f.ppos.copy(f.pos); f.pyaw = f.yaw; }
  for (const v of things()) { const b = before.get(v); b ? b.copy(v) : before.set(v, v.clone()); }
}
// a: how far we are from the last tick to the next one, 0 to 1.
export function blend(a) {
  people = S.all.filter(f => f.ppos.distanceToSquared(f.pos) < 4); // not the ones that just respawned
  for (const f of people) {
    f.cp.set(f.p); f.cpos.copy(f.pos); f.pos.lerpVectors(f.ppos, f.cpos, a); f.cyaw = f.yaw; f.yaw = f.pyaw + angDiff(f.cyaw, f.pyaw) * a;
    for (let i = 0; i < f.p.length; i++) f.p[i] = f.pp[i] + (f.cp[i] - f.pp[i]) * a;
  }
  for (const v of things()) { const b = before.get(v); if (b && b.distanceToSquared(v) < 4) { moved.push([v, v.clone()]); v.lerpVectors(b, v.clone(), a); } }
  clock = !!world.course && G.state !== 'menu' && G.state !== 'shop';
  if (clock) world.course.update(G.ct - (1 - a) / 60); // moving platforms and hammers
}
export function restore() {
  for (const f of people) { f.p.set(f.cp); f.pos.copy(f.cpos); f.yaw = f.cyaw; }
  for (const [v, real] of moved) v.copy(real);
  if (clock) world.course?.update(G.ct);
  people = []; moved.length = 0; clock = false;
}
