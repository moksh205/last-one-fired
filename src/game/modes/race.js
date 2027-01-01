// Rush Hour: run, jump and dive along the course. Fall and you go back to the last flag.
import { scene, world } from '../core/stage3d.js';
import { Course } from '../world/Course.js';
import { G, S, NET, here } from '../core/state.js';
import { R, clamp, ord } from '../core/util.js';
import { snd, boom, big, emit, doneNews, note } from '../fx.js';
import { bump, hold } from '../weapons.js';
import { thinkRace } from '../bots.js';
import { colorOf } from '../people/looks.js';
import { over, keepCount } from '../match.js';

const SPOTS = [[-1.7, 1.6], [1.7, 1.6], [-5, 1.6], [5, 1.6], [-1.7, 5], [1.7, 5], [-5, 5], [5, 5]];
const QUALIFY_TIME = 120, FINISH_WINDOW = 30;
const runners = () => here().filter(f => f.alive);
const order = () => runners().sort((a, b) => (a.done && b.done ? a.place - b.place : b.done - a.done || a.pos.z - b.pos.z));

export const race = {
  race: true, primary: 'jump', jump: true, think: thinkRace,
  tip: ['<b>W A S D</b> move', '<b>Space</b> jump', '<b>J</b> or <b>click</b> dive', 'Dive in the air to reach further.'],
  setup() { world.prepare({ course: new Course(scene, G.seed, G.cup ? 6 : 8) }); G.finished = 0; G.limit = G.cup ? QUALIFY_TIME : 0; },
  spots: () => SPOTS.map(([x, z]) => [x, z, Math.PI]),
  frame() { world.course?.update(G.ct); },
  tick(dt) {
    G.t += dt; const c = world.course;
    for (const f of order()) {
      if (f.done) continue;
      if (f.ground) f.stop = Math.max(f.stop, c.stopFor(f.pos.z));
      if (f.state === 'up') { const h = c.hazardAt(f.pos.x, f.pos.z, f.pos.y, G.ct); if (h) bump(f, ...h); }
      if (f.pos.z < c.finish && f.pos.y > c.stops.at(-1).y - 1.5) {
        finish(f);
        if (G.cup && G.finished >= keepCount()) break;
      }
    }
    if (G.state !== 'play') return;
    const people = runners().filter(f => f.human), first = G.finished > 0;
    if (first && !G.cup && !G.limit) { G.limit = FINISH_WINDOW; if (people.some(f => !f.done)) note('30 seconds left'); }
    if (G.limit) { G.limit -= dt; const n = Math.ceil(G.limit); if (n <= 5 && n > 0 && n !== G.lastTick) { G.lastTick = n; big(String(n), 'warn'); snd('tick'); } }
    if (G.cup) {
      if (G.finished >= keepCount() || G.limit <= 0 || runners().every(f => f.done)) {
        over(this.through(S.me), first ? '' : 'Nobody reached the finish before time ran out.');
      }
    } else if (people.every(f => f.done) || (first && G.limit <= 0) || G.t > 280) over(S.me.done && S.me.place === 1);
  },
  // Everyone still running is placed by how far they got.
  rank() { let n = G.cup ? Math.max(1, G.finished) : G.finished; for (const f of order()) if (!f.done) f.place = Math.min(++n, G.total); },
  through: f => f.done && f.place > 0 && f.place <= keepCount(),
  fell(f) {
    const s = world.course.stops[f.stop] || world.course.stops[0], { stop, kills } = f;
    hold(f, null); f.spawn((R() - .5) * 5, s.z, Math.PI, s.y, 6); Object.assign(f, { stop, kills, shield: 1.4 }); snd('chute', [f], .7, .1);
  },
  info() {
    const c = world.course, list = order(), me = S.me; if (!c) return null;
    return { rank: me.done ? me.place : list.indexOf(me) + 1, total: list.length, qualified: G.cup ? G.finished : null, limit: G.limit > 0 ? Math.ceil(G.limit) : 0, dots: list.map(f => ({ id: S.all.indexOf(f), color: f === me ? '#ffd84d' : colorOf(f), at: clamp((3 - f.pos.z) / (3 - c.finish), 0, 1), me: f === me })).reverse() };
  },
  extra: () => [G.finished, 0, Math.max(0, G.limit) * 100],
  readExtra([a, , c]) { G.finished = a; G.limit = c / 100; },
  view(L, E, me, tall) { const { x, z } = me.centre, y = me.alive ? me.base || 0 : 0; L.set(x * .72, y + 1, z - 5.6); E.set(x * .66, y + 8.6 * tall, z + 9.8 * tall); world.focus(0, y, z - 7); }
};

// Donut Hill: a race that keeps going up, with three ramps of rolling donuts.
export const hill = {
  ...race,
  tip: ['<b>W A S D</b> move', '<b>Space</b> jump', '<b>J</b> or <b>click</b> dive', 'Pick a gap between the donuts and go.'],
  setup() { world.prepare({ course: new Course(scene, G.seed, ['donuts', 'bars', 'donuts', 'hammers', 'donuts']) }); G.finished = 0; G.limit = G.cup ? QUALIFY_TIME : 0; }
};

export function finish(f) {
  f.done = true; f.doneAt = S.time; f.place = ++G.finished; f.cheer = 2; const c = f.centre;
  boom('party', c.x, c.y + 1, c.z); snd('coin', [f], 1, .3); if (f === S.me || f.human) snd('win', [f], 1, .12);
  if (f === S.me) big(ord(f.place).toUpperCase() + '!', 'good');
  doneNews(f); emit('d', S.all.indexOf(f), f.place);
}
export const cheerForMe = place => big(ord(place).toUpperCase() + '!', 'good');
export { NET };
