// Boss Says: a color is called, and every other tile drops.
import { world } from '../core/stage3d.js';
import { FALLING, SOLID } from '../world/World.js';
import { G } from '../core/state.js';
import { seeded, shuffle } from '../core/util.js';
import { snd, big, shake } from '../fx.js';
import { thinkSays } from '../bots.js';
import { fired } from '../match.js';

export const COLORS = [['PINK', '#ff5fa8'], ['BLUE', '#3f9bff'], ['YELLOW', '#ffd22e'], ['GREEN', '#3fd476'], ['PURPLE', '#9a66ff']];
const PHASES = ['show', 'call', 'drop'], cellOf = t => (t.j >> 1) * 7 + (t.i >> 1);

// 35 squares of 2 x 2 tiles. The called color gets fewer squares every time.
function pattern(round) {
  const rnd = seeded(G.seed * 131 + round * 7919), color = (rnd() * 5) | 0, safe = Math.max(1, Math.round((G.cup ? 7 : 10) - round * 1.15)), cells = Array(35).fill(0);
  shuffle([...cells.keys()], rnd).forEach((c, i) => { cells[c] = i < safe ? color : (color + 1 + ((rnd() * 4) | 0)) % 5; });
  return { round, color, cells };
}
const showTime = round => Math.max(1.1, 2.6 - round * .2), callTime = round => Math.max(1.45, (G.cup ? 3.6 : 4.3) - round * .33);

export const says = {
  primary: 'jump', jump: true, survive: true, think: thinkSays, fell: fired,
  tip: ['<b>W A S D</b> move', '<b>Space</b> jump', '<b>J</b> or <b>click</b> dive', 'Run to the color the boss calls.'],
  setup() {
    G.says = { ...pattern(0), phase: 'show', left: showTime(0), full: showTime(0) };
    world.prepare({ panes: false, blocks: false, tint: (t, blink) => {
      const s = G.says, c = s.cells[cellOf(t)], wrong = s.phase === 'call' && c !== s.color && s.left < .9;
      return wrong && blink ? '#ffffff' : COLORS[c][1];
    } });
  },
  spots: () => [[0, 3], [-6, 3], [6, 3], [-3, -3], [3, -3], [-9, -3], [9, -3], [0, -7]],
  tick(dt) {
    G.t += dt; const s = G.says; s.left -= dt; if (s.left > 0) return;
    if (s.phase === 'show') { s.phase = 'call'; s.left = s.full = callTime(s.round); big(COLORS[s.color][0] + '!'); snd('go'); }
    else if (s.phase === 'call') { s.phase = 'drop'; s.left = s.full = 2; for (const t of world.tiles) if (s.cells[cellOf(t)] !== s.color) world.dropTile(t, Math.random() * .12); snd('rumble'); shake(.45); }
    else { G.says = { ...pattern(s.round + 1), phase: 'show', left: showTime(s.round + 1), full: showTime(s.round + 1) }; for (const t of world.tiles) if (t.state !== SOLID) world.growTile(t); snd('pickup', null, .7); }
  },
  info() { const s = G.says; return { call: s.phase === 'show' ? { text: 'Get ready…', color: '#ffffff' } : { text: `Stand on ${COLORS[s.color][0]}`, color: COLORS[s.color][1] }, left: s.phase === 'drop' ? 0 : Math.max(0, s.left / s.full), round: s.round + 1 }; },
  extra: () => [PHASES.indexOf(G.says.phase), G.says.round, Math.max(0, G.says.left) * 100],
  readExtra([a, b, c]) {
    if (G.says.round !== b) Object.assign(G.says, pattern(b));
    const phase = PHASES[a] || 'show'; if (G.says.phase !== phase) { G.says.phase = phase; G.says.full = c / 100; } G.says.left = c / 100;
  },
  view(L, E, me, tall) { const c = me.centre, y = me.alive ? 0 : 0; L.set(c.x * .5, y, c.z * .4 - .4); E.set(c.x * .45, y + 18.5 * tall, c.z * .4 + 14.5 * tall); }
};
export const isDropping = t => t.state >= FALLING;
