// Last One Fired: weapons on the floor, dangers in every place, and a floor that falls away.
import { world } from '../core/stage3d.js';
import { SOLID, WARN, HX } from '../world/World.js';
import { G, S, NET, living, tough } from '../core/state.js';
import { save } from '../core/save.js';
import { R, pick } from '../core/util.js';
import { snd, big, shake, say, gustBits, LINES } from '../fx.js';
import { addItem, hurt, hold } from '../weapons.js';
import { thinkBrawl } from '../bots.js';
import { GUNS } from '../people/characters.js';
import { fired } from '../match.js';

const DROPS = [[21, 26], [42, 46], [60, 64], [76, 80]];
const FINAL_DROPS = [[9, 13], [20, 24], [31, 35], [42, 46]];
const SPOTS = [[1.2, 7.4], [-10.5, 6.8], [10.5, 6.8], [-11, -1.2], [11, -1.4], [-10.5, -7], [10.5, -7], [-1.2, -7.6]];

export const brawl = {
  primary: 'hit', stress: true, survive: true, loose: true, think: thinkBrawl, fell: fired,
  tip: ['<b>W A S D</b> move', '<b>Click</b> or <b>J</b> hit', '<b>Space</b> dive tackle', 'Every third punch knocks people down.'],
  setup() { world.prepare(); Object.assign(G, { hz: 9, spawnT: 0, spare: 0, warned: false }); if (!world.remote) for (const k of ['stapler', 'keyboard', 'chair', 'lunch', 'coffee', 'mop']) addItem(k); },
  spots() {
    const s = SPOTS.map(p => [...p]); if (world.key === 'boss') s[7] = [0, 1];
    return NET.live ? [0, 7, 3, 4, 1, 6, 2, 5].map(i => s[i]) : s;
  },
  tick(dt) {
    G.t += here3() ? dt * 1.35 : dt; // the floor goes faster for a few people
    G.spawnT -= dt; hazard(dt);
    if (G.spawnT <= 0) { G.spawnT = 2.6; if (S.items.length < 7) addItem(pick(['stapler', 'keyboard', 'keyboard', 'chair', 'chair', 'lunch', 'coffee', 'coffee', 'mop', 'mop', ...(NET.live || G.cup ? Object.keys(GUNS) : [...save.guns, ...save.guns])])); }
    const final = G.cup?.n === 3, d = (final ? FINAL_DROPS : DROPS)[G.ring];
    if (d) {
      if (!G.warned && G.t > d[0]) { G.warned = true; world.warnRing(G.ring); snd('alarm'); big(['BUDGET CUTS!', 'DOWNSIZING!', 'MORE CUTS!', 'FINAL CUTS!'][G.ring], 'warn'); const f = pick(living().filter(q => q !== S.me)); if (f) say(f, pick(LINES.edge)); }
      if (G.t > d[1]) { world.dropRing(G.ring); G.ring++; G.warned = false; snd('rumble'); shake(.7); }
    } else if (G.t > (final ? 52 : 88) && (G.spare -= dt) <= 0) {
      G.spare = 1.7; world.tiles.filter(t => t.state === WARN && t.t > 1.2).forEach(t => world.dropTile(t));
      const s = world.tiles.filter(t => t.state === SOLID).sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z));
      if (s.length > 1) { const t = s[(R() * Math.min(4, s.length)) | 0]; t.state = WARN; t.t = 0; }
    }
  }
};
// Duck Fight: the same roof, but the only thing to pick up is the giant duck you start with.
export const duck = {
  ...brawl,
  tip: ['<b>W A S D</b> move', '<b>Click</b> or <b>J</b> swing your duck', '<b>Space</b> dive tackle', 'Lose your duck and a new one turns up.'],
  setup() { world.prepare(); Object.assign(G, { hz: 9, spawnT: 1e9, spare: 0, warned: false }); },
  frame() {
    if (world.remote) return;
    for (const f of S.all) if (f.alive && !f.empty && f.state === 'up' && f.item !== 'duck') hold(f, 'duck');
  }
};
const here3 = () => (NET.live || G.cup) && G.total <= 3;

// Each place has its own danger: wind, a runaway car or trapdoors.
function hazard(dt) {
  const { all, time } = S; G.hz -= dt * (.85 + tough() * .35);
  if (world.key === 'roof') {
    if (G.gust > 0) {
      G.gust -= dt; const [wx, wz] = G.wind;
      for (const f of all) if (f.alive) { if (f.state === 'up') { f.kick.x += wx * dt * 17; f.kick.z += wz * dt * 17; } else for (let i = 0; i < 13; i++) { f.o[i * 3] -= wx * dt * .09; f.o[i * 3 + 2] -= wz * dt * .09; } }
      gustBits();
    } else if (G.hz <= 0) { G.hz = 11 + R() * 4; G.gust = 2.6; G.wind = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); big('WINDY!', 'blow'); snd('wind'); }
  } else if (world.key === 'park') {
    const c = world.car;
    if (G.laneT > 0) {
      G.laneT -= dt; world.lane.visible = Math.sin(time * 18) > -.3;
      if (G.laneT <= 0) { world.lane.visible = false; c.visible = true; c.position.set(-44 * G.dir, 0, G.lane); c.rotation.set(0, (G.dir * Math.PI) / 2, 0); snd('vroom'); }
    } else if (c.visible) {
      c.position.x += G.dir * 25 * dt; const { x, z } = c.position, out = Math.abs(x) - HX; c.position.y = out > 0 ? Math.max(-3, 1.6 - out * .12) : Math.abs(Math.sin(time * 22)) * .07;
      if (Math.abs(out) < 1.2) { const g = world.paneAt(x, z, 'x'); if (g) world.breakPane(g); }
      for (const f of all) if (f.alive && !(f.carT > time)) { const q = f.centre; if (Math.abs(q.x - x) < 2.2 && Math.abs(q.z - z) < 1.35 && q.y < 2.5) { f.carT = time + 1; hurt(null, f, G.dir, (q.z - z) * .5, { stress: 22, power: 10.5, down: true, kind: 'car' }); if (R() < .6) say(f, pick(LINES.car)); } }
      for (const p of world.props) if (!p.gone && !(p.wait > time) && Math.abs(p.pos.x - x) < 2.2 && Math.abs(p.pos.z - z) < 1.3) { p.wait = time + 1; world.hitProp(p, G.dir, R() - .5, 14); }
      if (x * G.dir > 50) { c.visible = false; G.lane = null; }
    } else if (G.hz <= 0) { G.hz = 9 + R() * 4; G.lane = pick([-1, 1]); G.dir = pick([-1, 1]); G.laneT = 1.6; world.lane.position.set(0, .04, G.lane); snd('horn'); big('HONK!', 'warn'); }
  } else if (world.key === 'boss') {
    for (const t of world.tiles) if (t.trap > 0 && (t.trap -= dt) <= 0) world.dropTile(t);
    if (G.hz <= 0) {
      G.hz = 6.5 + R() * 3; const s = world.tiles.filter(t => t.state === SOLID && t.ring > G.ring && !world.deskAt(t.x, t.z, 1));
      if (s.length > 14) for (let i = 0; i < 4; i++) { const t = pick(s); t.state = WARN; t.t = 0; t.trap = 1.5; }
      snd('alarm'); big('TRAPDOOR!', 'warn');
    }
  }
}
