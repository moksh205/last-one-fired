// Staple Shootout: first person. Everyone has a stapler, and full stress gets you fired.
import { world } from '../core/stage3d.js';
import { G, S } from '../core/state.js';
import { R, angDiff } from '../core/util.js';
import { snd, big } from '../fx.js';
import { addItem, hold, hudWeapon, INFO } from '../weapons.js';
import { thinkBrawl } from '../bots.js';
import { fired } from '../match.js';

const SPOTS = [[1.2, 7.4], [-10.5, 6.8], [10.5, 6.8], [-11, -1.2], [11, -1.4], [-10.5, -7], [10.5, -7], [-1.2, -7.6]];
const OVERTIME = 90; // after this many seconds stress climbs by itself, so every round ends

export const shoot = {
  primary: 'shoot', fpp: true, loose: true, stress: true, survive: true, fell: fired,
  tip: ['<b>W A S D</b> move, <b>mouse</b> aim', '<b>Click</b> shoot, <b>Space</b> jump', 'Full stress gets you fired. Coffee calms you down.'],
  setup() { world.prepare(); Object.assign(G, { spawnT: 4, late: false }); if (!world.remote) for (let i = 0; i < 3; i++) addItem('coffee'); },
  spots: () => SPOTS.map(p => [...p]),
  // Bots keep looking at their target, also while they step back from it.
  think(f, dt) {
    const out = thinkBrawl(f, dt), e = f.brain.target; out.dive = false;
    if (e?.alive && f.state === 'up') { out.yaw = f.yaw + angDiff(Math.atan2(e.pos.x - f.pos.x, e.pos.z - f.pos.z), f.yaw) * (1 - Math.exp(-dt * 8)); out.pitch = 0; }
    return out;
  },
  tick(dt) {
    G.t += dt; G.spawnT -= dt;
    if (G.spawnT <= 0) { G.spawnT = 4; if (S.items.length < 4) addItem('coffee'); }
    if (G.t > OVERTIME && !G.late) { G.late = true; big('OVERTIME!', 'warn'); snd('alarm'); }
    for (const f of S.all) {
      if (!f.alive) continue;
      if (G.late) f.stress = Math.min(100, f.stress + dt * (6 + R() * 2));
      if (f.stress >= 100) { fired(f); if (G.settled) return; }
    }
  },
  // Runs after everybody has spawned too, so this is where staplers are handed out and refilled.
  frame() {
    if (world.remote) return;
    for (const f of S.all) {
      if (!f.alive || f.empty) continue;
      if (f.item !== 'stapler') hold(f, 'stapler');
      else if (f.ammo <= 0 && f.atkCd <= 0) { f.ammo = INFO.stapler[1]; if (f === S.me) hudWeapon(); }
    }
  },
  info: () => ({ text: G.late ? 'Overtime!' : 'Staple them all' })
};
