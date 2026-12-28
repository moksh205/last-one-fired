// The two adventure modes. Both are races along a course full of traps, alone or with friends.
//   Sand Palace: fall, and an hourglass turns back time to where you last stood.
//   Night Rooftops: guards look for you. A smoke bomb saves you, without one you are caught.
import { scene, world, bits } from '../core/stage3d.js';
import { Palace, Rooftops } from '../world/Trail.js';
import { G, S, NET, here, seat, tough } from '../core/state.js';
import { R, clamp, pick } from '../core/util.js';
import { snd, boom, big, emit, note, stamp, say, buzz } from '../fx.js';
import { bump } from '../weapons.js';
import { setUi } from '../core/store.js';
import { save, store } from '../core/save.js';
import { colorOf } from '../people/looks.js';
import { over } from '../match.js';
import { finish, race } from './race.js';

// Shown the first time you reach each kind of obstacle.
const HINTS = {
  chasm: 'Too wide to jump! Jump at the wall and keep running.', facade: 'Too wide to jump! Jump at the wall and keep running.', zigzag: 'Run on the wall, then press Jump to fly to the other one.', climb: 'Jump at the block and push forward to climb it.', pillars: 'Jump when the next pillar is high.', spikes: 'Wait for the spikes, or jump over them.', blades: 'Go when the blade has swung past.', crushers: 'Run through when the walls open.', sands: 'The sand pulls you sideways. Run against it.', boulders: 'Run between the rolling stones.',
  roofs: 'Jump from roof to roof.', patrol: 'Stay out of the light. Nobody sees you in the hay.', beams: 'Careful. Wait for the sign to swing past.', zipline: 'Climb up, then jump onto the rope.', awnings: 'Bounce on the awnings to reach the next roof.', tower: 'Climb the tower, then jump. The hay will catch you!'
};
const KIT = 3, runners = () => here().filter(f => f.alive);
const order = () => runners().sort((a, b) => (a.done && b.done ? a.place - b.place : b.done - a.done || a.pos.z - b.pos.z));
// Everything a person carries through one run.
const ready = f => { if (f.run !== G.run) Object.assign(f, { run: G.run, ammo: KIT, got: new Set(), seen: 0, smoke: 0, trace: [], back: null, slam: false, soft: false, boing: false }); };
function moveBody(f, x, y, z) { const d = [x - f.pos.x, y - f.pos.y, z - f.pos.z]; for (let i = 0; i < 39; i++) { f.p[i] += d[i % 3]; f.o[i] += d[i % 3]; } f.pos.set(x, y, z); }

/* ---------- Falling, and turning back time ---------- */
function toFlag(f) {
  const s = world.course.stops[f.stop] || world.course.stops[0], { stop, kills, ammo } = f;
  f.spawn((R() - .5) * 5, s.z, Math.PI, s.y, 5); Object.assign(f, { stop, kills, ammo, shield: 1.4, seen: 0, trace: [] }); snd(G.kind === 'night' ? 'smoke' : 'chute', [f], .7, .1);
}
function rewind(f) {
  const t = f.trace; let i = t.length - 1; while (i >= 0 && !t[i].ok) i--; for (let n = 0; n < 5 && i > 0 && t[i - 1].ok; n++) i--;
  if (i < 0) return toFlag(f);
  f.back = { path: [[f.centre.x, f.centre.y - 1.1, f.centre.z], ...t.slice(i).reverse().map(q => [q.x, q.y, q.z])], t: 0 }; f.back.T = clamp(.3 + f.back.path.length * .028, .5, 1.15); f.trace = t.slice(0, i);
  f.ammo--; Object.assign(f, { state: 'up', grip: 1, wr: 0, act: '', emote: 0 }); f.vel.set(0, 0, 0); f.kick.set(0, 0, 0); snd('sand', [f], 1, .15); flash(f); emit('w', seat(f));
}
// The golden ripple over your own screen.
export function flash(f) { if (f !== S.me) return; setUi({ rewind: Math.random() }); buzz(60); }
function goBack(f, dt) {
  const b = f.back, n = b.path.length - 1; b.t = Math.min(1, b.t + dt / b.T); const at = (b.t * b.t * (3 - 2 * b.t)) * n, i = Math.min(n - 1, Math.floor(at)), k = n ? at - i : 0, p = b.path[Math.max(0, i)], q = b.path[Math.min(n, i + 1)];
  moveBody(f, p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k); f.vel.set(0, 0, 0); f.kick.set(0, 0, 0); f.state = 'up'; f.grip = 1; f.base = f.pos.y; f.yaw = Math.PI;
  bits.burst(f.pos.x, f.pos.y + .4 + R() * 1.6, f.pos.z, 2, ['#ffe7a8', '#f2b632', '#fff6dc'], { speed: 1.6, up: 1.4, size: .16, life: .7, grav: -2 });
  if (b.t >= 1) { f.back = null; f.shield = 1.3; f.brain = { t: .2 }; f.last = 0; }
}

/* ---------- Guards ---------- */
function watchOut(f, dt) {
  const c = world.course, { x, y, z } = f.pos; f.smoke = Math.max(0, f.smoke - dt);
  const w = f.smoke > 0 || f.shield > 0 || f.state !== 'up' ? 0 : c.watched(x, z, y, G.ct), was = f.seen;
  f.seen = clamp(f.seen + (w ? w * (f.human ? 1.9 : 1.3) : -.9) * dt, 0, 1); f.stress = Math.min(99, f.seen * 99); // friends read it from the stress number
  if (f.seen > .35 && was <= .35) { snd('spot', [f], .8, 0); if (!f.human && R() < .5) say(f, 'Uh-oh.'); }
  if (f.seen < 1) return;
  f.seen = 0; f.stress = 0; const m = f.centre;
  if (f.ammo > 0) { f.ammo--; f.smoke = 2.6; snd('smoke', [f], 1, .3); boom('smoke', m.x, m.y - .3, m.z); say(f, pick(['Smoke!', 'You saw nothing!', 'Poof!'])); }
  else { stamp(f, 'Caught!', 'red'); snd('spot', [f], 1, .3); boom('smoke', m.x, m.y - .3, m.z); toFlag(f); }
}

const trail = {
  race: true, trail: true, primary: 'jump', jump: true,
  spots: race.spots, rank: race.rank, through: race.through, extra: race.extra, readExtra: race.readExtra,
  setup() { world.prepare({ course: this.build() }); Object.assign(G, { finished: 0, limit: 0, run: R(), told: -1 }); },
  frame(dt) { world.course?.update(G.ct); for (const f of S.all) if (!f.empty) { ready(f); if (f.back) goBack(f, dt); } },
  tick(dt) {
    G.t += dt; const c = world.course;
    for (const f of runners()) {
      if (f.done || f.back) continue;
      const { x, y, z } = f.pos;
      if (f.ground) { const s = c.stopFor(z); if (s > f.stop) { f.stop = s; if (f.ammo < KIT) { f.ammo++; snd('gem', [f], .7, 0); } } }
      if (f.state === 'up') {
        const h = c.hazardAt(x, z, y, G.ct); if (h) bump(f, ...h);
        if ((f.tracing = (f.tracing || 0) - dt) <= 0) { f.tracing = .05; const under = f.ground && c.ground(x, z, y) > -99 ? c.under : null; f.trace.push({ x, y, z, ok: !!under && !under.move && !under.on && !under.bounce && !h }); if (f.trace.length > 70) f.trace.shift(); }
      }
      if (f.boing) { f.boing = false; snd('squeak', [f], .7, .12); }
      if (f.slam || f.soft) { const soft = f.soft || c.hidden(x, z, y); f.slam = f.soft = false; if (soft) { snd('hay', [f], 1, .3); boom('hay', x, y + .6, z); if (f.human) stamp(f, 'Perfect leap!', 'gold'); f.cheer = 0; } else { snd('slam', [f], 1, .25); boom('dust', x, y + .3, z); f.shield = 0; bump(f, 0, -1, 3); } }
      const m = f.centre; c.gems.forEach((g, i) => { if (Math.abs(g.z - m.z) < 1.4 && !f.got.has(i) && Math.hypot(g.x - m.x, g.y - m.y - .1, g.z - m.z) < 1.3) { f.got.add(i); f.kills = Math.min(250, f.kills + 1); snd('gem', [f], .8, 0); } });
      if (c.guards.length) watchOut(f, dt);
      if (z < c.finish && y > c.stops.at(-1).y - 1.5) { f.stress = 0; finish(f); }
    }
    if (G.state !== 'play') return;
    const people = runners().filter(f => f.human), first = G.finished > 0;
    if (first && !G.limit) { G.limit = 45; if (people.some(f => !f.done)) note('45 seconds left'); }
    if (G.limit) { G.limit -= dt; const n = Math.ceil(G.limit); if (n <= 5 && n > 0 && n !== G.lastTick) { G.lastTick = n; big(String(n), 'warn'); snd('tick'); } }
    if (people.every(f => f.done) || (first && G.limit <= 0) || G.t > 420) over(S.me.done && S.me.place === 1);
  },
  // Runs in your own browser too, for what only you see: the gems you took and the guards that see you.
  local(dt) {
    const c = world.course, me = S.me; if (!c?.trail || me.empty) return; const m = me.centre, near = G.state === 'play' && me.alive && !me.done;
    if (near) for (const g of c.gems) if (!g.got && Math.abs(g.z - m.z) < 1.7 && Math.hypot(g.x - m.x, g.y - m.y - .1, g.z - m.z) < (world.remote ? 1.65 : 1.3)) { g.got = true; bits.burst(g.x, g.y, g.z, 8, ['#ffffff', '#ffd84d', '#ff8fa3'], { speed: 3, up: 3, size: .13, life: .5 }); }
    const n = c.stopFor(me.pos.z), hint = near && me.ground && G.told !== n && c.list[n]; // the hint for this section
    if (hint) { G.told = n; if (HINTS[hint] && !save.seen.includes('see:' + hint)) { save.seen = [...save.seen, 'see:' + hint]; store(); setUi({ where: { text: HINTS[hint], id: R() } }); } }
    for (const g of c.guards) g.alarm = near && me.state === 'up' && !c.hidden(me.pos.x, me.pos.z, me.pos.y) && g.sees(me.pos.x, me.pos.z, me.pos.y, G.ct) ? .15 : Math.max(0, g.alarm - dt);
  },
  info() {
    const c = world.course, list = order(), mine = S.me, me = S.seen || mine; if (!c) return null; // the bag and the eye belong to whoever you watch
    return {
      rank: mine.done ? mine.place : list.indexOf(mine) + 1, total: list.length, limit: G.limit > 0 ? Math.ceil(G.limit) : 0, gems: me.kills, kit: me.ammo | 0,
      eye: c.guards.length && !me.done ? (c.hidden(me.pos.x, me.pos.z, me.pos.y) ? 'safe' : me.stress > 45 ? 'hot' : me.stress > 4 ? 'on' : '') : '', seen: Math.round(me.stress / 5) * 5,
      dots: list.map(f => ({ id: S.all.indexOf(f), color: f === mine ? '#ffd84d' : colorOf(f), at: clamp((3 - f.pos.z) / (3 - c.finish), 0, 1), me: f === mine })).reverse()
    };
  },
  view(L, E, me, tall) {
    const c = me.centre, x = c.x, z = c.z, p = me.alive ? me.pos.y : 0, base = me.base || 0, y = Math.max(Math.min(base, p), p - 2.4), course = world.course, leap = course.leapAt !== undefined && z < course.leapAt && z > course.leapAt - 12 && p > course.landing.y + 1.5;
    if (leap) { L.set(x * .8, p - 7, z - 5); E.set(x * .7 + 2.2, p + 8.5 * tall, z + 5.4 * tall); } // look down during the big leap
    else { L.set(x * .74, y + 1.3, z - 5.4); E.set(x * .68, y + 7 * tall, z + 9.3 * tall); }
    world.focus(0, y, z - 7);
  }
};
export const palace = {
  ...trail, theme: 'palace', think: (f, dt) => thinkTrail(f, dt), build: () => new Palace(scene, G.seed, pickOrder(['spikes', 'blades', 'crushers', 'sands', 'boulders', 'pillars', 'climb', 'zigzag'], G.seed, 'chasm', 6)),
  tip: ['Jump at a <b>wall</b> to run along it', '<b>Space</b> on the wall pushes you off', 'Reach a ledge and you climb it', 'An <b>hourglass</b> turns back time when you fall'],
  fell(f) { ready(f); if (f.ammo > 0 && f.trace.length) rewind(f); else toFlag(f); }
};
export const night = {
  ...trail, theme: 'night', think: (f, dt) => thinkTrail(f, dt), build: () => { const mid = pickOrder(['facade', 'zipline', 'beams', 'awnings', 'zigzag'], G.seed, '', 3); return new Rooftops(scene, G.seed, ['roofs', 'patrol', mid[0], mid[1], 'patrol', mid[2], 'tower']); },
  tip: ['Stay out of the <b>lantern light</b>', 'Nobody sees you in the <b>hay</b>', 'Fall onto a <b>rope</b> to slide down it', 'Leap off the tower into the hay'],
  fell(f) { ready(f); toFlag(f); }
};
// Mixes the sections. The same seed gives the same order in every browser.
function pickOrder(all, seed, first, n) { const l = [...all]; let s = seed + 11; for (let i = l.length - 1; i > 0; i--) { s = (s * 16807 + 7) % 2147483647; const j = s % (i + 1); [l[i], l[j]] = [l[j], l[i]]; } return [...(first ? [first] : []), ...l.slice(0, n)]; }

/* ---------- Bots ---------- */
// They follow the steps that each section left behind, and wait where a step says so.
function thinkTrail(f, dt) {
  const c = world.course, b = f.brain, out = { x: 0, z: 0 }; if (f.state !== 'up' || !c?.way || f.back) return out;
  const { x, y, z } = f.pos, t = G.ct, skill = Math.min(1.1, tough()), way = c.way;
  b.pace ??= .85 + skill * .09 + R() * .06; b.off ??= (R() - .5) * 1.8;
  if (b.i === undefined) { b.i = way.findIndex(s => s.z < z - .15); if (b.i < 0) b.i = way.length - 1; }
  let s = way[b.i]; const next = () => { b.i = Math.min(way.length - 1, b.i + 1); b.wait = 0; b.rash = R() < .1 * (1.4 - skill); s = way[b.i]; };
  if (f.ground && b.wall && b.landed) b.wall = 0; b.landed = !f.ground;
  const go = () => { const goal = s.x + (s.act || s.bouncy || s.tight ? 0 : b.off); out.x = clamp((goal - x) * 1.7, -1, 1); out.z = clamp((s.z - z) * 1.6, -1, 1); if (z - s.z > .8) out.z = -1; };
  for (let n = 0; n < 4; n++) { // take every step you have already reached
    const near = z <= s.z + .32, beside = Math.abs(x - s.x);
    if (s.act === 'wait') {
      if (z - s.z > .45 || beside > .7) break; b.wait = (b.wait || 0) + dt;
      if ((s.ok(t) && (!s.sneak || b.wait > .15)) || b.rash || b.wait > 7) { next(); if (way[b.i - 1].hop) { out.jump = f.ground; break; } } else { out.x = clamp((s.x - x) * 2, -1, 1); out.z = clamp((s.z - z) * 2, -1, 1); return out; }
    } else if (s.act === 'push') { if (f.wr > 0 && near) { b.wall = s.side; next(); out.jump = !f.held; out.x = b.wall; out.z = -1; return out; } if (f.wr > 0 || !f.ground) { out.x = (b.wall || 0) * .5; out.z = -1; return out; } if (f.ground && z < s.z - 1) { next(); continue; } break; }
    else if (s.act) {
      if (!f.ground || !near || (beside > .75 && !s.hopTo)) break;
      if (s.act === 'wall') b.wall = s.side; next(); out.jump = true; break;
    } else if (near && (beside < 1.6 || z < s.z - .6)) { if (b.i === way.length - 1) { out.z = -1; return out; } next(); } else break;
  }
  go();
  if (!f.ground) {
    out.z = z > s.z + .2 ? -1 : out.z; if (b.wall) { out.x = b.wall * (f.wr > 0 ? .4 : .8); out.z = -1; }
    if (c.landing && z < c.leapAt && y > c.landing.y + 3) { const left = Math.sqrt(Math.max(0, 2 * (y - c.landing.y) / 24)), goal = c.landing.z; out.x = clamp((c.landing.x - x) * 1.5, -1, 1); out.z = clamp((goal - z) / Math.max(.2, left) / 6.4 * 1.05, -1, .6); return out; }
  } else if (Math.abs(x - s.x) > 1.3 && z - s.z < 1.2) out.z *= .35; // line up first
  const l = Math.hypot(out.x, out.z); if (l > 1) { out.x /= l; out.z /= l; } if (f.ground) { out.x *= b.pace; out.z *= b.pace; }
  // Stuck behind something? Jump, and after a while start again at the flag.
  if (z > (b.bestZ ?? 99) - .05 && !b.wait) b.stuck = (b.stuck || 0) + dt; else { b.stuck = 0; b.bestZ = Math.min(b.bestZ ?? 99, z); }
  if (b.stuck > 1.5 && f.ground && R() < dt * 3) out.jump = true; if (b.stuck > 6) { b.stuck = 0; if (!f.human) toFlag(f); else b.i = undefined; }
  return out;
}
export { NET };
