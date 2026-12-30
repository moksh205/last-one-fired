// When the host leaves, the round does not stop. The host sends a small note about the round to
// everybody once a second. The friend who takes over builds the round again from that note and the
// last picture, and their browser runs it from there.
import { G, S, NET, here, living } from '../core/state.js';
import { scene, world } from '../core/stage3d.js';
import { R, clamp } from '../core/util.js';
import { FALLING, WARN, NONE } from '../world/World.js';
import { RULES } from '../modes/index.js';
import { stopWatching, lastPictures } from './watch.js';

const NUMBERS = ['t', 'ring', 'hz', 'spawnT', 'spare', 'pauseT', 'limit', 'finished', 'wait', 'lastTick'], FLAGS = ['warned', 'late', 'last', 'settled', 'frozen'], RUNNING = ['t'], WAITING = ['hz', 'spawnT', 'pauseT', 'wait'];
// What the pictures do not show: clocks, places, and who is already out of a Full Shift.
export function noteOf() {
  const g = {}; for (const k of NUMBERS) if (Number.isFinite(G[k])) g[k] = +G[k].toFixed(2); for (const k of FLAGS) g[k] = !!G[k];
  return { r: NET.round, ct: +G.ct.toFixed(2), g, p: S.all.map(f => f.place | 0), out: G.cup?.out || null, open: RULES[G.kind].note?.() };
}

export function carryOn(note) {
  const { last, before, own } = lastPictures(), rule = RULES[G.kind], me = S.me, course = world.course, n = note && note.r === NET.round && note.g && typeof note.g === 'object' ? note : null;
  world.remote = false; G.paused = false; G.stop = 0;
  if (last) G.ct = last.ct; course?.update(G.ct);

  // The clocks, moved on by the moment that has passed since the note.
  const late = n ? clamp(G.ct - (+n.ct || 0), 0, 3) : 0;
  if (n) {
    for (const k of NUMBERS) if (Number.isFinite(n.g[k])) G[k] = n.g[k] + (RUNNING.includes(k) ? late : WAITING.includes(k) && n.g[k] > 0 ? -Math.min(late, n.g[k] - .05) : 0); for (const k of FLAGS) G[k] = !!n.g[k];
    if (G.cup && n.out && typeof n.out === 'object') G.cup.out = Object.fromEntries(Object.entries(n.out).map(([k, v]) => [k | 0, clamp(v | 0, 1, 8)]));
  } else G.t = Math.max(0, G.ct - 3);
  if (last) rule.readExtra?.(last.ex);
  if (G.state === 'count') { G.clock = clamp(2.9 - G.ct, .1, 2.9); G.lastBeep = Math.ceil(G.clock / .8); }
  if (G.state === 'over' || G.state === 'board') G.wait = clamp(G.wait || 1, .3, 4.6);

  // The people. How fast they were going comes from the last two pictures.
  const per = last && before && last.t > before.t ? 1000 / (last.t - before.t) : 0;
  S.all.forEach((f, i) => {
    const c = last?.f[i], b = before?.f[i], v = new Float32Array(39); if (c?.p && b?.p && per) for (let j = 0; j < 39; j++) v[j] = clamp((c.p[j] - b.p[j]) * per, -16, 16);
    for (let j = 0; j < 39; j++) f.o[j] = f.p[j] - v[j] / 60;
    Object.assign(f, { guest: null, grip: f.state === 'down' ? 0 : 1, downT: .4, atk: 0, atkCd: .3, pend: 0, slow: 0, dive: 0, lastHit: null, lastHitT: 9, stuck: 0, hop: false, emote: 0, mood: null, act: '', back: null, brain: { t: R() * .4 }, wr: 0, side: 0, last: 0, held: false, bumpT: 0, carT: 0, bowl: 0 });
    if (f.empty) return;
    if (n && !f.place) f.place = clamp(n.p?.[i] | 0, 0, 8); if (f.done) f.doneAt = S.time - 9;
    if (f.state === 'up') {
      if (f === me && own) f.pos.copy(own); else if (c?.own) f.pos.set(...c.own.pos);
      if (c?.own) { f.vel.set(...c.own.vel); f.kick.set(c.own.kick[0], 0, c.own.kick[1]); Object.assign(f, c.own.trail); } else { f.vel.set((v[9] + v[12]) / 2, 0, (v[11] + v[14]) / 2); f.kick.set(0, 0, 0); }
      const g = world.ground(f.pos.x, f.pos.z, f.pos.y + .3); f.ground = g !== NONE && f.pos.y < g + .12; if (f.ground) { f.pos.y = f.base = g; f.vel.y = 0; }
    }
    if (course) f.stop = course.stopFor(f.pos.z); f.rope = c?.rope || null;
    if (rule.trail) Object.assign(f, { run: G.run, trace: [], tracing: 0, smoke: 0, seen: f.stress / 99, got: new Set(course.gems.map((q, k) => k).filter(k => course.gems[k].z > f.pos.z + .5 || (f === me && course.gems[k].got))) }); // what lies behind you is taken
    f.pp.set(f.p); f.ppos.copy(f.pos); f.pyaw = f.yaw;
  });
  const out = here().filter(f => !f.alive && !f.place); out.forEach((f, i) => { f.place = clamp(living().length + 1 + i, 1, 8); });
  G.won = G.state === 'over' && me.place === 1;

  // The things.
  for (const s of [...S.shots]) scene.remove(s.m); S.shots = [];
  for (const s of S.stinks) Object.assign(s, { t: 2, by: null });
  NET.id = S.items.reduce((m, i) => Math.max(m, i.id), NET.id) + 1; NET.ev = [];
  for (const p of world.props) { p.vel.set(0, 0, 0); p.spin.set(0, 0, 0); p.gone = p.gone || p.pos.y < -40; p.loose = !p.gone && p.pos.y !== 0; }
  for (const t of world.tiles) { t.trap = world.key === 'boss' && t.state === WARN && t.ring > G.ring ? 1 : 0; t.back = t.state >= FALLING && !(G.t > 36) ? G.t + 1 + R() * 5 : 1e9; t.due = t.state === WARN && !t.trap && (G.kind === 'says' || (G.kind !== 'floor' && t.ring < G.ring)) ? .1 + R() * .4 : 0; }
  const q = last?.brawl; if (q) { G.gust = q.gust ? 1.2 : 0; G.laneT = q.lane ? .9 : 0; G.lane = q.lane ? (q.lane === 1 ? -1 : 1) : q.car.on ? Math.round(q.car.z) : null; world.lane.visible = false; }
  if (G.ball) { const b = before?.ball, a = last?.ball; G.ball.last = null; G.ball.vel.set(0, 0, 0); if (a?.live && b?.live && per) G.ball.vel.set(clamp((a.x - b.x) * per, -19, 19), clamp((a.y - b.y) * per, -12, 12), clamp((a.z - b.z) * per, -19, 19)); if (!G.ball.live && !(G.pauseT > 0)) G.pauseT = 1; }
  if (rule.open) { rule.take(n?.open); rule.carry(); } else if (rule.drive) { if (!G.sq) rule.take(n?.open); rule.carry(); }
  stopWatching();
}
