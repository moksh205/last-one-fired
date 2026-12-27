// Shaky Floor: tiles fall soon after somebody steps on them. They grow back, but slower and slower.
import { world } from '../core/stage3d.js';
import { SOLID, WARN, FALLING } from '../world/World.js';
import { G, S, NET } from '../core/state.js';
import { snd, big } from '../fx.js';
import { thinkFloor } from '../bots.js';
import { fired } from '../match.js';

const HOLD = .62;
export const floor = {
  primary: 'jump', jump: true, survive: true, think: thinkFloor, fell: fired,
  tip: ['<b>W A S D</b> move', '<b>Space</b> jump', '<b>J</b> or <b>click</b> dive', 'Never stand still. Jump over the holes.'],
  setup() { world.prepare({ panes: false, blocks: false }); G.late = false; },
  spots: () => [[1, 5], [-9, 5], [9, 5], [-11, -1], [11, -1], [-7, -7], [7, -7], [-1, -5]],
  tick(dt) {
    const few = (NET.live || G.cup) && G.total <= 3; G.t += few ? dt * 1.3 : dt;
    if (G.t > 1.4) for (const f of S.all) {
      if (!f.alive || (f.state === 'up' ? !f.ground : f.centre.y > 1.3)) continue;
      const t = world.tileAt(f.pos.x, f.pos.z); if (t && t.state === SOLID && t.y > -.3) { t.state = WARN; t.t = 0; }
    }
    const back = G.t < 12 ? 4 : G.t < 24 ? 6.5 : G.t < 36 ? 9 : 1e9;
    for (const t of world.tiles) {
      if (t.state === WARN && t.t > HOLD) { world.dropTile(t); t.back = G.t + back; if (few || Math.random() < .3) snd('punch', null, .12); }
      else if (t.state >= FALLING && G.t > t.back) world.growTile(t);
    }
    if (G.t > 36 && !G.late) { G.late = true; for (const t of world.tiles) if (t.state >= FALLING) t.back = 1e9; big('NO MORE TILES!', 'warn'); snd('alarm'); }
  },
  info: () => ({ text: G.t > 36 ? 'No new tiles' : 'Keep moving!' }),
  extra: () => [0, 0, Math.min(65000, G.t * 100)],
  readExtra([, , c]) { G.t = c / 100; }
};
