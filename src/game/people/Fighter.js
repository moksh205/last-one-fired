// A floppy person: 13 points joined by sticks. While standing, the points are pulled
// towards an animated pose. When knocked down the pull lets go and the body flops.
import * as THREE from 'three';
import { HX, HZ, NONE } from '../world/World.js';
import { box, cyl, ball, cap, cone, torus, merged, detailed, skinToy } from '../world/shapes.js';
import { tier } from '../core/device.js';
import { angDiff } from '../core/util.js';
import { HAIR, HATS } from './hats.js';
import { moves, landing, trailPose } from './parkour.js';
import { cityWalk, cityPose } from './hero.js';
import { GUNS } from '../squad/guns.js';

const HEAD = 0, SL = 1, SR = 2, PL = 3, PR = 4, EL = 5, WL = 6, ER = 7, WR = 8, KL = 9, FL = 10, KR = 11, FR = 12, N = 13;
const REST = [[0, 2.02, .04], [.3, 1.5, 0], [-.3, 1.5, 0], [.17, .86, 0], [-.17, .86, 0], [.52, 1.2, -.05], [.58, .9, .18], [-.52, 1.2, -.05], [-.58, .9, .18], [.2, .47, .06], [.2, .09, 0], [-.2, .47, .06], [-.2, .09, 0]];
const RAD = [.36, .2, .2, .2, .2, .1, .12, .1, .12, .1, .1, .1, .1];
const STICKS = [[SL, SR], [PL, PR], [SL, PL], [SR, PR], [SL, PR], [SR, PL], [HEAD, SL], [HEAD, SR], [HEAD, PL], [HEAD, PR], [SL, EL], [EL, WL], [SR, ER], [ER, WR], [PL, KL], [KL, FL], [PR, KR], [KR, FR]]
  .map(([a, b]) => [a, b, Math.hypot(REST[a][0] - REST[b][0], REST[a][1] - REST[b][1], REST[a][2] - REST[b][2])]);
const PAD = .42, JUMP = 9.6, GRAVITY = 24;

const v = () => new THREE.Vector3();
const A = v(), B = v(), D = v(), s_ = v(), u_ = v(), f_ = v(), m4 = new THREE.Matrix4();

// The eyes are their own shape, so they can blink. EYE is their height on the head.
const EYE = .05;
function eyeParts(L) {
  const z = L.eyeZ || 0;
  return [1, -1].flatMap(s => [
    [ball(.12, 14), '#ffffff', [s * .145, 0, .325 + z], [0, s * .3, 0], [1, 1.32, .7]], [ball(.08, 12), '#6a4330', [s * .134, -.012, .385 + z], [0, s * .3, 0], [1, 1.3, .55]],
    [ball(.052, 10), '#140f26', [s * .132, -.012, .416 + z], [0, s * .3, 0], [1, 1.3, .5]], [ball(.027, 8), '#ffffff', [s * .132 + .028, .045, .44 + z]], [ball(.013, 6), '#ffffff', [s * .132 - .025, -.055, .44 + z]],
  ]);
}
function headParts(L) {
  const z = L.eyeZ || 0, mz = L.mouthZ ? L.mouthZ - .355 : 0, parts = [];
  if (!L.bare) parts.push([ball(.41, 24), L.skin], ...HAIR[L.style](L.hair));
  if (!L.bare && L.style !== 'none') for (const s of [1, -1]) parts.push([ball(.1, 10), L.skin, [s * .405, -.03, -.01], [0, 0, 0], [.55, 1.05, .8]], [ball(.05, 8), '#d98a78', [s * .452, -.03, 0], [0, 0, 0], [.3, 1, .7]]);
  if (L.face !== false) {
    parts.push([ball(.075, 9), '#8a2f48', [0, -.17, .355 + mz], [0, 0, 0], [1.25, .75, .5]], [ball(.05, 8), '#ff8fa8', [0, -.195, .372 + mz], [0, 0, 0], [1.1, .5, .5]]);
    for (const s of [1, -1]) {
      parts.push([ball(.06, 8), '#ff9f9f', [s * .27, -.1, .28 + mz * 1.2], [0, 0, 0], [1, .6, .4]]);
      if (L.brows !== false) parts.push([cap(.027, .11), L.hair, [s * .16, .25, .368 + mz], [0, s * .2, s * 1.57]]);
    }
  }
  return [...parts, ...(L.head ? L.head() : []), ...(L.noHat ? [] : HATS[L.hat || 'none']())];
}

export class Fighter {
  constructor(scene, look) {
    this.scene = scene; this.look = look; this.name = look.name;
    this.p = new Float32Array(N * 3); this.o = new Float32Array(N * 3);
    this.pp = new Float32Array(N * 3); this.cp = new Float32Array(N * 3); this.ppos = v(); this.cpos = v(); // for smooth drawing
    this.pos = v(); this.vel = v(); this.kick = v();
    this.build();
    this.chute = new THREE.Mesh(merged([[new THREE.SphereGeometry(1.5, 14, 6, 0, 6.283, 0, 1.45), '#ff4f9a', [0, 2.6, 0], [0, 0, 0], [1, .7, 1]], [box(.03, 2.4, .03), '#ffffff', [.7, 1.5, 0], [0, 0, -.55]], [box(.03, 2.4, .03), '#ffffff', [-.7, 1.5, 0], [0, 0, .55]]]), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.chute.visible = false; scene.add(this.chute);
  }
  // The scales give big heads, round tummies and stubby limbs.
  build() { detailed([.8, 1.25, 1.6][tier], () => this.shape()); }
  shape() {
    const L = this.look, { skin, shirt, pants = '#2b3444', tie = '#e5383b', arms = shirt, hands = skin, shoes = '#ffffff' } = L;
    const part = (parts, x = 1, y = 1, z = x) => { const m = new THREE.Mesh(merged(parts), skinToy); m.scale.set(x, y, z); m.castShadow = true; this.scene.add(m); return m; };
    const suit = L.plain ? [] : [[cap(.065, .42), tie, [0, .05, .27], [0, 0, 0], [1.05, 1, .5]], [box(.17, .12, .08), tie, [0, .33, .24]], [torus(.2, .055, 18), '#ffffff', [0, .46, .01], [1.57, 0, 0]], [cyl(.318, .325, .09, 20), '#241d3a', [0, -.34, 0], [0, 0, 0], [1.1, 1, .81]]];
    if (L.bow) suit.push([ball(.06, 9), L.bow, [0, .33, .29]], ...[1, -1].map(s => [cone(.1, .18, 7), L.bow, [s * .11, .33, .27], [0, 0, s * 1.57], [1, 1, .6]]));
    const darker = c => '#' + new THREE.Color(c).multiplyScalar(.72).getHexString(), cuff = darker(arms), sole = darker(shoes);
    // Each limb is as long as its bone, so elbows and knees join without gaps.
    const upper = () => part([[cap(.15, .375), arms]]), lower = () => part([[cap(.14, .38), arms], [cyl(.162, .162, .08, 14), cuff, [0, .045, 0]], [ball(.19, 12), hands, [0, .22, 0]], [ball(.082, 10), hands, [0, .2, .16], [0, 0, 0], [.9, 1.25, 1]]]);
    const thigh = () => part([[cap(.175, .39), pants]]), shin = () => part([[cap(.158, .28), pants, [0, -.05, 0]], [ball(.18, 12), shoes, [0, .16, .08], [0, 0, 0], [1.05, .74, 1.38]], [ball(.18, 12), sole, [0, .262, .085], [0, 0, 0], [1.09, .24, 1.43]]]);
    this.parts = {
      head: part(headParts(L), 1.24),
      torso: part([[cap(.33, .46), shirt, [0, 0, 0], [0, 0, 0], [1.08, 1, .78]], ...suit, [ball(.325, 12), pants, [0, -.42, 0], [0, 0, 0], [1.04, .72, .76]], ...(L.body ? L.body() : [])], 1.24, 1.03, 1.22),
      ua1: upper(), ua2: upper(), fa1: lower(), fa2: lower(), th1: thigh(), th2: thigh(), sh1: shin(), sh2: shin()
    };
    if (L.eyes !== false) { this.parts.eyes = part(eyeParts(L), 1.24); this.parts.eyes.castShadow = false; }
  }
  dispose() { for (const m of Object.values(this.parts)) { this.scene.remove(m); m.geometry.dispose(); } }
  restyle(look) { this.dispose(); this.look = look; this.name = look.name; this.build(); if (this.hidden) this.hide(); }

  spawn(x, z, yaw, y = 0, drop = 0) {
    Object.assign(this, {
      state: 'up', yaw, stress: 0, phase: Math.random() * 6, grip: 1, downT: 0, dive: 0, diveCd: 0, atk: 0, atkCd: 0, atkKind: '', swing: 1, item: null, ammo: 0, shield: 0, lastHit: null, lastHitT: 0,
      outT: 0, kills: 0, place: 0, slow: 0, ground: drop === 0, base: y, stuck: 0, cheer: 0, emote: 0, emoteT: 0, emoteReady: 0, done: false, stop: 0, hop: false, pend: 0, pitch: 0, wr: 0, side: 0, last: 0, held: false, act: '', back: null, rope: null, soft: false, slam: false, boing: false, ko: 0, brain: { t: Math.random() * .4 }
    });
    this.pos.set(x, y + drop, z); this.vel.set(0, 0, 0); this.kick.set(0, 0, 0); this.chute.visible = false;
    this.unhide();
    for (let i = 0; i < N; i++) { this.local(REST[i], A); this.p.set([A.x, A.y, A.z], i * 3); this.o.set([A.x, A.y, A.z], i * 3); }
    this.pp.set(this.p); this.ppos.copy(this.pos); this.pyaw = this.yaw; this.mood = null;
  }
  local(r, out) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return out.set(this.pos.x + r[0] * c + r[2] * s, this.pos.y + r[1], this.pos.z - r[0] * s + r[2] * c); }
  point(i, out) { return out.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); }
  get alive() { return this.state !== 'out'; }
  get centre() { return this.state === 'up' ? D.set(this.pos.x, this.pos.y + 1.1, this.pos.z).clone() : this.point(PL, D).add(this.point(PR, A)).multiplyScalar(.5).clone(); }

  // Throws the whole body. Harder hits, or more stress, mean a longer flight.
  knock(dx, dz, power, upward = 1) {
    this.state = 'down'; this.grip = 0; this.downT = .75 + power * .028; this.dive = 0;
    const h = 1 / 60, spin = (Math.random() - .5) * power * .5;
    for (let i = 0; i < N; i++) {
      const k = i * 3, top = i === HEAD ? 1.25 : i > 8 ? .7 : 1;
      this.o[k] = this.p[k] - (dx * power * top + spin * dz * (i & 1)) * h;
      this.o[k + 1] = this.p[k + 1] - (3 + power * .42) * upward * (i > 8 ? 1.25 : 1) * h;
      this.o[k + 2] = this.p[k + 2] - (dz * power * top - spin * dx * (i & 1)) * h;
    }
  }
  // Lost your footing: let go and fall.
  tumble(dt) {
    this.state = 'down'; this.grip = 0; this.downT = 9;
    for (let i = 0; i < N; i++) { const k = i * 3; this.o[k] = this.p[k] - this.vel.x * dt; this.o[k + 1] = this.p[k + 1] - this.vel.y * dt; this.o[k + 2] = this.p[k + 2] - this.vel.z * dt; }
  }

  step(dt, world, input, time) {
    const p = this.p, o = this.o;
    for (const k of ['atkCd', 'diveCd', 'shield', 'slow', 'dive']) this[k] = Math.max(0, this[k] - dt);
    if (this.atk > 0) this.atk = Math.max(0, this.atk - dt / .28);
    this.lastHitT += dt;
    if (this.emote) { // moving, hitting or falling ends it
      this.emoteT -= dt;
      if (this.emoteT <= 0 || this.state !== 'up' || this.atk > 0 || Math.hypot(input.x, input.z) > .25) this.emote = 0;
    }
    if (this.state === 'up') this.walk(dt, world, input);
    else if (this.state === 'down') {
      this.downT -= dt;
      const c = this.centre, floor = world.ground(c.x, c.z, c.y + .2);
      this.pos.set(c.x, floor === NONE ? c.y - .86 : Math.max(floor, c.y - .86), c.z);
      if (this.downT <= 0 && floor !== NONE && c.y - floor > -.2 && c.y - floor < 2.2) this.rise(world, c, floor);
      if (c.y < world.killY(c.z)) return 'fell';
    } else { // Floating away under a parachute.
      this.outT += dt; this.pos.y -= dt * 3.4; this.pos.x += Math.sin(time * 1.3 + this.phase) * dt; this.grip = .12;
    }

    this.grip = this.state === 'down' ? 0 : Math.min(1, this.grip + dt * (this.grip < .25 ? .55 : 2.6));
    const down = this.state === 'down', pose = down ? null : this.ease(dt, this.pose(time)), g = down ? 22 : 5, hold = this.grip * this.grip;
    for (let i = 0; i < N; i++) {
      const k = i * 3, vx = (p[k] - o[k]) * .988, vy = (p[k + 1] - o[k + 1]) * .988, vz = (p[k + 2] - o[k + 2]) * .988;
      o[k] = p[k]; o[k + 1] = p[k + 1]; o[k + 2] = p[k + 2];
      p[k] += vx; p[k + 1] += vy - g * dt * dt; p[k + 2] += vz;
      if (pose) {
        this.local(pose[i], A); const w = (i === HEAD ? .3 : i < 5 ? .46 : i < 9 ? .34 : .5) * hold;
        p[k] += (A.x - p[k]) * w; p[k + 1] += (A.y - p[k + 1]) * w; p[k + 2] += (A.z - p[k + 2]) * w;
      }
    }
    for (let it = 0; it < 5; it++) for (const [a, b, len] of STICKS) {
      const i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, k = ((d - len) / d) * .5;
      p[i] += dx * k; p[i + 1] += dy * k; p[i + 2] += dz * k; p[j] -= dx * k; p[j + 1] -= dy * k; p[j + 2] -= dz * k;
    }
    if (this.state !== 'out') this.touch(world, down);
    if (down) { this.mood = null; if (world.course) this.slide(world); else this.windows(world); }
    return null;
  }

  // Glides into a new pose (jumping, picking up, cheering) instead of snapping. Hits stay instant.
  ease(dt, P) {
    const mood = `${this.state}|${this.ground}|${this.item}|${this.cheer}|${this.emote}|${this.act}`, E = (this.eased ||= P.map(r => [...r]));
    if (this.mood == null) this.blend = 1; else if (this.mood !== mood) this.blend = 0;
    this.mood = mood; this.blend = Math.min(1, this.blend + dt * 5);
    const k = this.atk > 0 ? 1 : Math.max(this.blend * this.blend, 1 - Math.exp(-dt * 20));
    for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) E[i][a] += (P[i][a] - E[i][a]) * k;
    return E;
  }

  // Back on your feet.
  rise(world, c, floor) {
    this.state = 'up'; this.grip = .02;
    const d = world.deskAt(c.x, c.z);
    this.pos.y = this.base = d && c.y > d.top ? d.top : floor; this.vel.set(0, 0, 0); this.kick.set(0, 0, 0); this.ground = true;
    this.point(SL, A).sub(this.point(SR, B));
    if (Math.hypot(A.x, A.z) > .1) this.yaw = Math.atan2(-A.z, A.x);
    if (this.shield < .5) this.shield = .5;
  }

  // Keeps every point above the floor, and flopping bodies out of furniture.
  touch(world, down) {
    const p = this.p, o = this.o;
    for (let i = 0; i < N; i++) {
      const k = i * 3, r = RAD[i]; let h = world.ground(p[k], p[k + 2], p[k + 1]);
      const d = down && world.deskAt(p[k], p[k + 2]);
      if (d) {
        if (o[k + 1] > d.top - .2) h = d.top;
        else {
          const ex = d.hx - Math.abs(p[k] - d.x), ez = d.hz - Math.abs(p[k + 2] - d.z);
          if (ex < ez) p[k] += Math.sign(p[k] - d.x) * ex; else p[k + 2] += Math.sign(p[k + 2] - d.z) * ez;
        }
      }
      if (p[k + 1] < h + r) {
        p[k + 1] = h + r; const fr = down ? .13 : .3;
        o[k] += (p[k] - o[k]) * fr; o[k + 2] += (p[k + 2] - o[k + 2]) * fr; o[k + 1] = Math.max(o[k + 1], p[k + 1] - .02);
      }
    }
  }
  // Flopping bodies bounce off the walls of the race course.
  slide(world) {
    const c = this.centre, [x, z] = world.course.block(c.x, c.z, c.y - .7, .5), dx = x - c.x, dz = z - c.z;
    if (!dx && !dz) return;
    for (let i = 0; i < N; i++) { const k = i * 3; this.p[k] += dx; this.p[k + 2] += dz; if (dx) this.o[k] = this.p[k] + (this.p[k] - dx - this.o[k]) * .3; if (dz) this.o[k + 2] = this.p[k + 2] + (this.p[k + 2] - dz - this.o[k + 2]) * .3; }
  }
  // Glass stops slow bodies and smashes when a fast one hits it.
  windows(world) {
    const c = this.centre;
    for (const ax of ['x', 'z']) {
      const lim = ax === 'x' ? HX : HZ, off = ax === 'x' ? 0 : 2;
      if (Math.abs(c[ax]) < lim - .35 || Math.abs(c[ax]) > lim + .8 || (c.y > 2.1 && !world.hard)) continue;
      const pane = world.paneAt(c.x, c.z, ax); if (!pane) continue;
      const k = PL * 3 + off, sp = (this.p[k] - this.o[k]) * 60 * Math.sign(c[ax]);
      if (sp > (world.place.weak || 9.5) && !world.hard) { world.breakPane(pane); for (let i = 0; i < N; i++) this.o[i * 3 + off] += (this.p[i * 3 + off] - this.o[i * 3 + off]) * .45; }
      else if (sp > 0) for (let i = 0; i < N; i++) { const q = i * 3 + off; this.o[q] = this.p[q] + (this.p[q] - this.o[q]) * .4; }
    }
  }

  walk(dt, world, inp) {
    if (world.course?.city) return world.course.walk ? world.course.walk(this, dt, world, inp) : cityWalk(this, dt, world, inp);
    const speed = (this.item === 'chair' ? 5.4 : 6.4) * (this.slow > 0 ? .6 : 1), l = Math.hypot(inp.x, inp.z), q = l > 1 ? 1 / l : 1, ease = 1 - Math.exp(-dt * (this.ground ? 13 : 7));
    this.vel.x += (inp.x * q * speed - this.vel.x) * ease; this.vel.z += (inp.z * q * speed - this.vel.z) * ease;
    this.kick.multiplyScalar(Math.exp(-dt * 6));
    const trail = world.course?.trail ? world.course : null, held = !!trail && moves(this, trail, inp, dt); // held: a wall, ledge or rope carries you
    let x = this.pos.x + (this.vel.x + this.kick.x) * dt, z = this.pos.z + (this.vel.z + this.kick.z) * dt;
    this.moved = Math.hypot(this.vel.x + this.kick.x, this.vel.z + this.kick.z);
    const ride = this.ground && world.carry(this);
    if (ride) { x += ride[0] * dt; z += ride[1] * dt; }
    [x, z] = this.block(world, x, z);
    this.went = Math.hypot(x - this.pos.x, z - this.pos.z) / dt; this.pos.x = x; this.pos.z = z;
    const desk = world.deskAt(x, z), floor = desk && this.pos.y > desk.top - .2 ? desk.top : world.ground(x, z, this.pos.y);
    if (inp.jump && this.ground && this.grip > .4) { this.vel.y = JUMP; this.ground = false; this.hop = true; }
    if (this.ground && floor !== NONE && this.pos.y - floor < .3) { this.pos.y = floor; this.vel.y = 0; } // sticks to slopes
    else if (this.pos.y > floor + .01 || this.vel.y > 0) {
      if (!held) this.vel.y -= GRAVITY * dt;
      this.pos.y += this.vel.y * dt;
      if (this.vel.y <= 0 && this.pos.y <= floor + (trail ? .02 : 0)) { this.pos.y = floor; if (!trail || !landing(this, trail.under)) this.vel.y = 0; }
    } else { this.pos.y = floor; this.vel.y = 0; }
    this.ground = this.pos.y <= floor + .02 && this.vel.y <= 0;
    if (this.ground) this.base = this.pos.y;
    else if (floor === NONE && !held && this.pos.y < this.base - (trail ? 2.4 : .8)) this.tumble(dt);
    if (l > .15 && this.atk <= .2 && inp.yaw === undefined) this.yaw += angDiff(this.act === 'wall' || this.act === 'rope' ? Math.PI : Math.atan2(inp.x, inp.z), this.yaw) * (1 - Math.exp(-dt * 14));
    this.phase += dt * (3 + Math.min(8, this.moved) * 2.1);
  }
  // Walls and desks stop your feet.
  block(world, x, z) {
    if (world.course) return world.course.block(x, z, this.pos.y, PAD);
    if (Math.abs(x) > HX - PAD && Math.abs(x) < HX + .4 && world.paneAt(x, z, 'x')) x = Math.sign(x) * (HX - PAD);
    if (Math.abs(z) > HZ - PAD && Math.abs(z) < HZ + .4 && world.paneAt(x, z, 'z')) z = Math.sign(z) * (HZ - PAD);
    for (const d of world.desks) if (!d.fell && this.pos.y < d.top - .15) {
      const ex = d.hx + PAD - Math.abs(x - d.x), ez = d.hz + PAD - Math.abs(z - d.z);
      if (ex > 0 && ez > 0) { if (ex < ez) x += Math.sign(x - d.x || 1) * ex; else z += Math.sign(z - d.z || 1) * ez; }
    }
    return [x, z];
  }

  pose(time) {
    const m = this.state === 'out' ? 0 : Math.min(1, (this.moved || 0) / 5), s = Math.sin(this.phase), c = Math.cos(this.phase), P = (this._p ||= REST.map(r => [...r]));
    for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) P[i][a] = REST[i][a];
    const air = this.state === 'up' && !this.ground, bob = air ? 0 : s * s * .1 * m + Math.sin(time * 3 + this.phase) * .012, lean = m * .22;
    const set = (i, x, y, z) => { P[i][0] = x; P[i][1] = y + bob; P[i][2] = z; };
    for (const i of [HEAD, SL, SR, PL, PR, EL, WL, ER, WR]) { P[i][1] += bob; P[i][2] += lean * (REST[i][1] - .5); }
    if (this.state === 'out') { set(WL, .45, 2.5, .1); set(WR, -.45, 2.5, .1); set(EL, .5, 1.95, 0); set(ER, -.5, 1.95, 0); P[FL][2] = Math.sin(time * 5) * .4; P[FR][2] = -Math.sin(time * 5) * .4; return P; }
    if (air && this.act && (cityPose(this, P, set, time) || trailPose(this, P, set, time))) return P;
    if (air) { // arms up, one knee up
      set(WL, .78, 1.95, .12); set(EL, .6, 1.72, 0); set(WR, -.78, 1.95, .12); set(ER, -.6, 1.72, 0);
      P[KL][1] = .78; P[KL][2] = .38; P[FL][1] = .42; P[FL][2] = .2; P[KR][2] = -.02; P[FR][1] = .2; P[FR][2] = -.34;
      return P;
    }
    P[HEAD][0] += s * .06 * m;
    P[KL][2] += s * .34 * m + .06 * m; P[KL][1] += Math.max(0, c) * .16 * m; P[FL][2] += s * .55 * m; P[FL][1] += Math.max(0, c) * .4 * m;
    P[KR][2] -= s * .34 * m - .06 * m; P[KR][1] += Math.max(0, -c) * .16 * m; P[FR][2] -= s * .55 * m; P[FR][1] += Math.max(0, -c) * .4 * m;
    P[WL][2] -= s * .5 * m - .15 * m; P[WL][1] += .28 * m; P[EL][2] -= s * .25 * m; P[WR][2] += s * .5 * m + .15 * m; P[WR][1] += .28 * m; P[ER][2] += s * .25 * m;
    if (this.emote === 3) { // laugh: hands on tummy, head back and shaking
      const h = Math.abs(Math.sin(time * 14));
      set(WL, .2, 1.22 + h * .04, .46); set(WR, -.2, 1.22 + h * .04, .46); set(EL, .55, 1.3, .12); set(ER, -.55, 1.3, .12);
      P[HEAD][2] -= .16; P[HEAD][1] += h * .08; P[SL][1] += h * .05; P[SR][1] += h * .05;
    } else if (this.emote === 1 || (!this.emote && this.cheer === 1 && !this.item)) { set(WR, -.62 - Math.sin(time * 9) * .16, 2.3, .12); set(ER, -.62, 1.78, .06); } // wave
    else if (this.emote === 2 || (!this.emote && this.cheer === 2)) { // dance
      const w = Math.sin(time * 9);
      set(WL, .5 + w * .12, 2.35 + w * .14, .1); set(WR, -.5 + w * .12, 2.35 - w * .14, .1); set(EL, .58, 1.85, 0); set(ER, -.58, 1.85, 0);
      P[HEAD][0] += w * .08; P[PL][1] += Math.abs(w) * .05; P[PR][1] += Math.abs(w) * .05;
    } else if (this.item === 'chair') { set(WL, .42, 2.45, .1); set(WR, -.42, 2.45, .1); set(EL, .56, 1.95, 0); set(ER, -.56, 1.95, 0); }
    else if (this.item in GUNS && this.item !== 'stapler') { const a = (this.pitch || 0) * .7; set(WR, -.2, 1.36 + a * .3, .42); set(ER, -.42, 1.2, .08); set(WL, .06, 1.42 + a * .6, .86); set(EL, .38, 1.24, .44); }
    else if (this.item === 'stapler' || this.item === 'extinguisher') { set(WR, -.22, 1.45, .72); set(ER, -.36, 1.42, .34); }
    else if (this.item === 'keyboard' || this.item === 'duck' || this.item === 'mop') { set(WR, -.62, 1.5, .3); set(ER, -.6, 1.3, 0); }
    else if (this.item === 'lunch' || this.item === 'cactus') { set(WR, -.2, 1.35, .5); set(WL, .2, 1.35, .5); }
    if (this.atk > 0) {
      const t = 1 - this.atk;
      if (this.atkKind === 'swing') { const a = 1.9 - Math.min(1, t * 1.7) * 3.6; set(WR, Math.sin(-a) * .85, 1.45, Math.cos(a) * .85); set(ER, Math.sin(-a) * .5, 1.45, Math.cos(a) * .4); }
      else if (this.atkKind === 'throw') { const y = t < .4 ? 2.5 : 1.7, z = t < .4 ? -.3 : .75; set(WL, .3, y, z); set(WR, -.3, y, z); }
      else if (this.atkKind === 'punch') { const left = this.swing > 0, z = t < .55 ? .95 : .4; set(left ? WL : WR, left ? .08 : -.08, 1.5, z); set(left ? EL : ER, left ? .25 : -.25, 1.45, z * .5); P[HEAD][2] += .1; }
    }
    return P;
  }

  draw() {
    const q = this.parts, sl = this.point(SL, v()), sr = this.point(SR, v()), pl = this.point(PL, v()), pr = this.point(PR, v());
    const sm = sl.clone().add(sr).multiplyScalar(.5), pm = pl.clone().add(pr).multiplyScalar(.5);
    s_.copy(sl).sub(sr).normalize(); u_.copy(sm).sub(pm).normalize(); f_.crossVectors(s_, u_).normalize(); s_.crossVectors(u_, f_);
    m4.makeBasis(s_, u_, f_); q.torso.quaternion.setFromRotationMatrix(m4); q.torso.position.copy(sm).add(pm).multiplyScalar(.5).addScaledVector(u_, .04);
    const fwd = f_.clone(), head = this.point(HEAD, v());
    u_.copy(head).sub(sm).normalize(); s_.crossVectors(u_, fwd).normalize(); f_.crossVectors(s_, u_); m4.makeBasis(s_, u_, f_); q.head.quaternion.setFromRotationMatrix(m4); q.head.position.copy(head);
    const limb = (m, a, b) => {
      m.position.copy(a).add(b).multiplyScalar(.5); u_.copy(b).sub(a).normalize(); f_.copy(fwd).addScaledVector(u_, -fwd.dot(u_));
      if (f_.lengthSq() < .01) f_.set(0, 1, 0).addScaledVector(u_, -u_.y);
      f_.normalize(); s_.crossVectors(u_, f_); m4.makeBasis(s_, u_, f_); m.quaternion.setFromRotationMatrix(m4);
    };
    limb(q.ua1, sl, this.point(EL, A)); limb(q.fa1, this.point(EL, A), this.point(WL, B)); limb(q.ua2, sr, this.point(ER, A)); limb(q.fa2, this.point(ER, A), this.point(WR, B));
    limb(q.th1, pl, this.point(KL, A)); limb(q.sh1, this.point(KL, A), this.point(FL, B)); limb(q.th2, pr, this.point(KR, A)); limb(q.sh2, this.point(KR, A), this.point(FR, B));
    if (q.eyes) { // follow the head, and shut for a moment every few seconds
      const shut = !this.awake && (performance.now() / 1000 + (this.phase || 0) * 7) % 3.6 < .11;
      q.eyes.quaternion.copy(q.head.quaternion); q.eyes.position.set(0, EYE * 1.24, 0).applyQuaternion(q.head.quaternion).add(q.head.position); q.eyes.scale.y = 1.24 * (shut ? .1 : 1);
    }
    if (this.chute.visible) this.chute.position.copy(sm);
  }
  hand(out) { return this.point(WR, out); }
  hands(out) { return this.point(WR, out).add(this.point(WL, A)).multiplyScalar(.5); }
  hide() { this.hidden = true; for (const m of Object.values(this.parts)) m.visible = false; this.chute.visible = false; }
  unhide() { this.hidden = false; for (const m of Object.values(this.parts)) m.visible = true; }
  leave() { const c = this.centre; this.state = 'out'; this.outT = 0; this.pos.set(c.x, c.y - 1, c.z); this.grip = .1; this.chute.visible = true; for (let i = 0; i < N * 3; i++) this.o[i] += (this.p[i] - this.o[i]) * .85; }
}
