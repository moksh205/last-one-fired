// Office Football: two teams and one giant ball. Three goals win.
import * as THREE from 'three';
import { scene, world } from '../core/stage3d.js';
import { HX, HZ } from '../world/World.js';
import { mesh, toy, ball as sphere, cap, box } from '../world/shapes.js';
import { G, S, here } from '../core/state.js';
import { pick } from '../core/util.js';
import { snd, boom, big, shake, say, note, LINES } from '../fx.js';
import { hold } from '../weapons.js';
import { thinkBall } from '../bots.js';
import { over } from '../match.js';

export const TEAMS = [['Blue', '#2f8bff'], ['Orange', '#ff7a1a']];
const RADIUS = 1.15, MOUTH = 4, GOALS = 3, FULL = 90;
const SPOTS = [[[-4, 0], [-8, 4], [-8, -4], [-11.5, 0]], [[4, 0], [8, -4], [8, 4], [11.5, 0]]];

class Ball {
  constructor() {
    const parts = [[sphere(RADIUS, 26), '#ffffff']], g = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, g), cols = ['#ff4f9a', '#2f8bff', '#ffc61a', '#2ed16b'];
    [[0, 1, g], [0, -1, g], [0, 1, -g], [0, -1, -g], [1, g, 0], [-1, g, 0], [1, -g, 0], [-1, -g, 0], [g, 0, 1], [-g, 0, 1], [g, 0, -1], [-g, 0, -1]].forEach((v, i) => parts.push([sphere(.36, 12), cols[i % 4], v.map(n => (n / l) * (RADIUS - .28))]));
    this.mesh = mesh(parts, toy); scene.add(this.mesh);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.last = null; this.reset();
  }
  reset() { this.pos.set(0, 7, 0); this.vel.set(0, 0, 0); this.live = true; this.mesh.visible = true; this.draw(0); }
  // A punch near the ball sends it flying.
  kick(f, sx, sz) {
    const dx = this.pos.x - f.pos.x, dz = this.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1; if (d > 2.7 || this.pos.y > 3 || !this.live) return false;
    const x = (dx / d) * .6 + sx * .4, z = (dz / d) * .6 + sz * .4, l = Math.hypot(x, z) || 1, p = 16;
    this.vel.set((x / l) * p, Math.max(this.vel.y, 3), (z / l) * p); this.last = f; snd('squeak', [f], .5, .3); return true;
  }
  step(dt) {
    if (!this.live) return;
    const p = this.pos, v = this.vel, f = Math.exp(-dt * (p.y < RADIUS + .05 ? .42 : .06)); v.x *= f; v.z *= f; v.y -= 20 * dt; const top = Math.hypot(v.x, v.z); if (top > 19) { v.x *= 19 / top; v.z *= 19 / top; }
    p.addScaledVector(v, dt);
    if (p.y < RADIUS && Math.abs(p.x) < HX + 3) { p.y = RADIUS; if (v.y < -2.5) snd('punch', null, Math.min(.4, -v.y * .04)); v.y = v.y < -1.6 ? -v.y * .55 : 0; }
    if (Math.abs(p.z) > HZ - RADIUS) { p.z = Math.sign(p.z) * (HZ - RADIUS); v.z *= -.8; }
    const open = Math.abs(p.z) < MOUTH - RADIUS * .35 && p.y < 3;
    if (Math.abs(p.x) > HX - RADIUS) { if (!open && Math.abs(p.x) < HX) { p.x = Math.sign(p.x) * (HX - RADIUS); v.x *= -.8; } else if (Math.abs(p.x) > HX + .5) scored(p.x > 0 ? 0 : 1); else p.z = Math.max(-MOUTH + RADIUS, Math.min(MOUTH - RADIUS, p.z)); }
    for (const e of S.all) {
      if (!e.alive) continue;
      const c = e.centre, dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, d = Math.hypot(dx, dy * .7, dz) || .01, reach = RADIUS + .48; if (d > reach) continue;
      const h = Math.hypot(dx, dz) || .01, nx = dx / h, nz = dz / h, down = e.state === 'down', ex = down ? (e.p[9] - e.o[9]) * 60 : e.vel.x + e.kick.x, ez = down ? (e.p[11] - e.o[11]) * 60 : e.vel.z + e.kick.z, into = ex * nx + ez * nz - (v.x * nx + v.z * nz);
      if (into > 0) { const k = into * (down ? 1.35 : 1.18); v.x += nx * k; v.z += nz * k; if (down) v.y = Math.max(v.y, 2.6); this.last = e; }
      const gap = reach - d; p.x += nx * gap * .7; p.z += nz * gap * .7; if (!down) { e.pos.x -= nx * gap * .3; e.pos.z -= nz * gap * .3; }
    }
    this.draw(dt);
  }
  draw(dt) {
    const v = this.vel, s = Math.hypot(v.x, v.z); this.mesh.position.copy(this.pos);
    if (s > .05 && dt) this.mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(v.z / s, 0, -v.x / s), (s * dt) / RADIUS));
  }
  dispose() { scene.remove(this.mesh); this.mesh.geometry.dispose(); }
}

let goals = [];
function buildGoals() {
  goals = [-1, 1].map(s => {
    const col = TEAMS[s < 0 ? 0 : 1][1], parts = [];
    for (const z of [-MOUTH - .1, MOUTH + .1]) parts.push([cap(.2, 2.7, 10), '#ffffff', [s * HX, 1.4, z]], [cap(.12, 2.5, 8), col, [s * (HX + 1.2), .15, z], [0, 0, Math.PI / 2]], [cap(.12, 2.6, 8), col, [s * (HX + 1.25), 1.5, z], [0, 0, s * .85]]);
    parts.push([cap(.2, MOUTH * 2 + .2, 10), '#ffffff', [s * HX, 2.85, 0], [Math.PI / 2, 0, 0]], [box(2.6, .3, MOUTH * 2 + .6), col, [s * (HX + 1.3), -.2, 0]]);
    for (let i = -5; i <= 5; i++) parts.push([cap(.025, 2.9, 4), '#ffffff', [s * (HX + 1.25), 1.45, i * .55], [0, 0, s * .8]]);
    for (let i = 0; i < 5; i++) parts.push([cap(.025, MOUTH * 2, 4), '#ffffff', [s * (HX + .35 + i * .48), 2.4 - i * .5, 0], [Math.PI / 2, 0, 0]]);
    const m = mesh(parts, toy); scene.add(m); return m;
  });
  const line = new THREE.Mesh(new THREE.RingGeometry(3.1, 3.4, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false })), half = new THREE.Mesh(new THREE.PlaneGeometry(.3, HZ * 2 - .6).rotateX(-Math.PI / 2), line.material);
  line.position.y = half.position.y = .02; scene.add(line, half); goals.push(line, half);
}
function kickoff() {
  G.ball.reset(); const n = [0, 0];
  for (const f of here()) { const [x, z] = SPOTS[f.team][n[f.team]++ % 4], { kills } = f; hold(f, null); f.spawn(x, z, f.team ? -Math.PI / 2 : Math.PI / 2); f.kills = kills; f.shield = .6; }
}
function scored(team) {
  const b = G.ball, p = b.pos, f = b.last; b.live = false; b.mesh.visible = false; if (G.state !== 'play') return; G.score[team]++; // (not after full time)
  G.pauseT = 2.2;
  boom('party', p.x, 1.6, p.z); boom('party', p.x * .9, 2.4, p.z); big('GOAL!', 'good'); snd('win'); shake(.6);
  note(`${TEAMS[team][0]} scores! ${G.score[0]} : ${G.score[1]}`); if (f?.alive && f.team === team) { f.kills++; say(f, pick(LINES.goal)); }
  for (const q of here()) if (q.team === team) q.cheer = 2;
}

export const ball = {
  primary: 'hit', kick: true, think: thinkBall,
  tip: ['<b>W A S D</b> move', '<b>Click</b> or <b>J</b> kick', '<b>Space</b> dive', 'Run into the ball to push it.'],
  setup() {
    world.prepare({ blocks: false, hard: true, goals: true, tint: t => (Math.abs(t.x) > 11 && Math.abs(t.z) < 4 ? (t.x < 0 ? '#8fc4ff' : '#ffc08a') : ((t.i >> 1) + (t.x > 0 ? 1 : 0)) % 2 ? '#5fdc83' : '#4bcf72') });
    buildGoals(); G.score = [0, 0]; G.pauseT = 0; G.last = false; G.ball = new Ball();
    here().forEach((f, i) => { f.team = i % 2; });
  },
  clean() { goals.forEach(m => { scene.remove(m); m.geometry.dispose(); }); goals = []; G.ball?.dispose(); G.ball = null; },
  spots: () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const [x, z] = SPOTS[i % 2][i >> 1]; return [x, z, i % 2 ? -Math.PI / 2 : Math.PI / 2]; }),
  tick(dt) {
    if (G.pauseT > 0) { G.pauseT -= dt; if (G.pauseT > 0) return; const [a, b] = G.score; if (Math.max(a, b) >= GOALS || (G.last && a !== b)) return end(); kickoff(); return; }
    if (emptyTeam() !== undefined) return over(S.me.team !== emptyTeam(), 'The other team left.');
    G.t += dt; G.ball.step(dt);
    if (G.t > FULL && !G.last) { if (G.score[0] !== G.score[1]) return end(); G.last = true; big('NEXT GOAL WINS!', 'warn'); snd('alarm'); }
    if (G.t > FULL + 45) end();
  },
  fell(f) { const { kills, team } = f; f.spawn(team ? 9 : -9, 0, team ? -Math.PI / 2 : Math.PI / 2, 0, 8); Object.assign(f, { kills, shield: 1 }); },
  rank() { const [a, b] = G.score, gone = emptyTeam(), best = gone !== undefined ? 1 - gone : a === b ? -1 : a > b ? 0 : 1; for (const f of here()) f.place = best < 0 ? 2 : f.team === best ? 1 : 4; },
  info: () => ({ score: G.score, left: Math.max(0, Math.ceil(FULL - G.t)), last: G.last, team: S.me.team }),
  extra: () => [G.score[0], G.score[1], Math.min(65000, G.t * 100)],
  readExtra([a, b, c]) { G.score = [a, b]; G.t = c / 100; G.last = G.t > FULL; },
  view(L, E, me, tall) { const c = me.centre, b = G.ball?.pos || c, x = c.x * .62 + b.x * .38, z = c.z * .6 + b.z * .3; L.set(x * .82, .4, z * .7); E.set(x * .76, 17.5 * tall, z * .7 + 13.4 * tall); }
};
const emptyTeam = () => [0, 1].find(t => !here().some(f => f.team === t)); // everyone on it left the room
function end() { const t = S.me.team, [a, b] = G.score; over(t !== undefined && G.score[t] > G.score[1 - t], a === b ? 'It’s a draw.' : `${TEAMS[a > b ? 0 : 1][0]} team wins ${Math.max(a, b)} to ${Math.min(a, b)}.`); }
