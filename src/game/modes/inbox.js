// Inbox Panic. Carry one file at a time into the active inbox before the deadline.
import { scene, world } from '../core/stage3d.js';
import { G, S, here, seat, tough } from '../core/state.js';
import { box, cone, cyl, mesh, torus, toy } from '../world/shapes.js';
import { big, boom, emit, snd, stamp } from '../fx.js';
import { over } from '../match.js';
import { R, angDiff } from '../core/util.js';

const DEADLINE = 56, RUSH = 38, RESTOCK = 2.5;
const TEAL = '#29ddc0', INK = '#29245b', GOLD = '#ffc61a', PAPER = '#edfaff';
const PRINTERS = [[-9, 0], [9, 0], [0, -6.5], [0, 6.5]];
const PRIORITY = [0, 0];
const INBOXES = [[-8.5, -5.8], [8.5, -5.8], [8.5, 5.8], [-8.5, 5.8]];
const SPAWNS = [[0, 3.3], [0, -3.3], [-5, 2.2], [5, -2.2], [-5, -2.2], [5, 2.2], [-3.2, 0], [3.2, 0]];
const distance = (f, [x, z]) => Math.hypot(x - f.pos.x, z - f.pos.z);
const interval = t => t < RUSH ? Math.floor(t / 13) : 3 + Math.floor((t - RUSH) / 6);
const desk = t => (G.seed % 4 + interval(t) * ((G.seed & 1) ? 1 : 3)) % 4;
const priorityReady = () => G.t >= RUSH && G.t >= G.inbox.nextPriority && !here().some(f => f.ammo === 2);
const stocked = index => G.t >= G.inbox.restock[index];
let props = [], beacon, priority, carriers = [], stacks = [];

function prop(parts, at = [0, 0]) {
  const object = mesh(parts, toy);
  scene.add(object);
  object.position.set(at[0], 0, at[1]);
  props.push(object);
  return object;
}

const fileParts = color => [
  [box(.91, .12, .71), color],
  [box(.61, .11, .47), PAPER, [0, .035, -.04]],
  [box(.35, .13, .08), color, [-.23, .02, .3]]
];

function buildStations() {
  for (const position of PRINTERS) {
    prop([
      [cyl(1.16, 1.25, .16, 28), '#508c9a', [0, .06, 0]],
      [box(1.24, .48, .88), '#6866a5', [0, .36, 0]],
      [box(1.28, .22, .91), '#c6d1fc', [0, .63, 0]],
      [box(.84, .12, .06), INK, [0, .47, .46]]
    ], position);
    const file = prop(fileParts(TEAL), position);
    file.position.y = .8;
    stacks.push(file);
  }
  for (const position of INBOXES) prop([
    [cyl(1.45, 1.56, .15, 32), '#8980d4', [0, .07, 0]],
    [box(1.57, .42, 1.07), INK, [0, .31, 0]],
    [box(1.7, .12, 1.17), '#b2a7f7', [0, .56, 0]],
    [box(1.12, .14, .42), '#5a558c', [0, .6, 0]]
  ], position);
  beacon = prop([
    [torus(1.46, .105, 8, 40), TEAL, [0, .21, 0], [-Math.PI / 2, 0, 0]],
    [cone(.67, .84, 4), TEAL, [0, 2.12, 0], [0, 0, Math.PI]],
    [box(.48, .55, .48), PAPER, [0, 2.75, 0]]
  ]);
  priority = prop([
    [cyl(.72, .82, .16, 28), GOLD, [0, .12, 0]],
    ...fileParts(GOLD).map(([shape, color, offset = [0, 0, 0]]) => [shape, color, [offset[0], offset[1] + .45, offset[2]]])
  ]);
  for (let i = 0; i < 8; i++) carriers.push([prop(fileParts(TEAL)), prop(fileParts(GOLD))]);
}

function draw() {
  if (!beacon) return;
  const [x, z] = INBOXES[desk(G.t)];
  beacon.position.set(x, Math.sin(G.ct * 6) * .07, z);
  priority.visible = priorityReady();
  priority.rotation.y = G.ct * 1.5;
  stacks.forEach((stack, i) => { stack.visible = stocked(i); });
  S.all.forEach((f, i) => {
    const pair = carriers[i];
    pair.forEach((model, n) => { model.visible = !f.empty && !f.hidden && f.ammo === n + 1; });
    const model = pair[f.ammo - 1];
    if (!model || !model.visible) return;
    model.position.copy(f.centre);
    model.position.y += 1.24;
    model.rotation.set(.1, f.yaw, .07 * Math.sin(G.ct * 7 + i));
  });
}

function think(f, dt) {
  if (f.state !== 'up') return { x: 0, z: 0 };
  const brain = f.brain;
  brain.t -= dt;
  if (brain.t <= 0 || brain.printer === undefined) {
    brain.t = .3 + R() * .4;
    const choices = PRINTERS.map((at, i) => ({ at, cost: distance(f, at) + (stocked(i) ? 0 : 5) }));
    if (priorityReady()) choices.push({ at: PRIORITY, cost: distance(f, PRIORITY) * .75 });
    brain.printer = choices.reduce((best, next) => next.cost < best.cost ? next : best).at;
  }
  const [x, z] = f.ammo ? INBOXES[desk(G.t)] : brain.printer;
  const dx = x - f.pos.x, dz = z - f.pos.z, d = Math.hypot(dx, dz) || 1;
  const pace = (.72 + Math.min(1, tough()) * .2) * Math.min(1, d);
  const hit = !f.ammo && f.atkCd <= 0 && R() < dt * 2 && S.all.some(other => other !== f && other.ammo && other.state === 'up' &&
    distance(f, [other.pos.x, other.pos.z]) < 1.45 && Math.abs(angDiff(Math.atan2(other.pos.x - f.pos.x, other.pos.z - f.pos.z), f.yaw)) < .7);
  return { x: dx / d * pace, z: dz / d * pace, hit };
}

function deliver(f, target) {
  const points = f.ammo, index = seat(f);
  f.ammo = 0;
  f.kills += points;
  G.inbox.delivered[index] = G.t;
  emit('q', { seat: index, at: G.t });
  stamp(f, points === 2 ? '+2 PRIORITY' : '+1 FILED', 'gold');
  boom('paper', target[0], .8, target[1]);
  snd('coin', [f], 1, .12);
}

function rank() {
  const order = [...here()].sort((a, b) => b.kills - a.kills ||
    (G.inbox.delivered[seat(a)] || 0) - (G.inbox.delivered[seat(b)] || 0) || seat(a) - seat(b));
  order.forEach((f, i) => { f.place = f.kills ? i + 1 : Math.min(order.length, Math.max(2, i + 1)); });
  return order[0]?.kills ? order[0] : null;
}

export const inbox = {
  primary: 'hit', think,
  briefing: 'Grab a file and run to the glowing inbox. Printers take time to restock.',
  tip: ['Grab a file at a <b>stocked printer</b>', 'Run over the <b>glowing inbox</b> to deliver', '<b>Click</b> or <b>J</b> hit · <b>Space</b> dive', 'Gold priority files are worth <b>2 points</b>'],
  setup() {
    world.prepare({ blocks: false, hard: true, tint: t => (t.i + t.j) % 2 ? '#84a4d0' : '#93b2db' });
    G.inbox = { nextPriority: 0, delivered: Array(8).fill(0), restock: PRINTERS.map(() => 0) };
    buildStations();
  },
  clean() {
    for (const model of props) {
      scene.remove(model);
      model.geometry.dispose();
    }
    props = []; carriers = []; stacks = []; beacon = priority = null;
    G.inbox = null;
  },
  spots: () => SPAWNS.map(([x, z]) => [x, z]),
  local: draw,
  tick(dt) {
    const previous = G.t;
    G.t = Math.min(DEADLINE, previous + dt);
    if (G.t >= DEADLINE) {
      const leader = rank();
      return over(leader === S.me, leader ? `Deadline closed. Top score: ${leader.kills}.` : 'Nobody filed before the deadline.');
    }
    if (previous < RUSH && G.t >= RUSH) {
      big('PRIORITY FILES!', 'warn');
      snd('alarm');
    } else if (desk(previous) !== desk(G.t)) {
      big('INBOX MOVED!');
      snd('go');
    }
    const target = INBOXES[desk(G.t)];
    for (const f of here()) {
      if (f.ammo && f.state !== 'up') {
        f.ammo = 0;
        snd('keys', [f], .5, .1);
      }
      if (f.state !== 'up' || f.pos.y > .85) continue;
      if (f.ammo) {
        if (distance(f, target) < 1.48) deliver(f, target);
        continue;
      }
      if (f.lastHit && f.lastHitT < .5) continue;
      if (priorityReady() && distance(f, PRIORITY) < 1.12) {
        f.ammo = 2;
        G.inbox.nextPriority = G.t + 4;
      } else {
        const source = PRINTERS.findIndex((at, i) => stocked(i) && distance(f, at) < 1.24);
        if (source !== -1) {
          f.ammo = 1;
          G.inbox.restock[source] = G.t + RESTOCK;
        }
      }
      if (f.ammo) snd('pickup', [f], .8, .06);
    }
  },
  fell(f) { const [x, z] = SPAWNS[seat(f)], score = f.kills; f.spawn(x, z, 0); f.kills = score; f.shield = 1; },
  rank,
  through: f => f.kills > 0 && f.place <= G.cup.keep[G.cup.n - 1],
  info() {
    const score = S.me.kills, best = Math.max(0, ...here().map(f => f.kills)), left = Math.ceil(DEADLINE - G.t);
    const next = G.t < RUSH ? Math.min(RUSH, (interval(G.t) + 1) * 13) : RUSH + (interval(G.t) - 2) * 6;
    return { score, best, left, file: S.me.ammo, rush: G.t >= RUSH, priority: priorityReady(), moves: Math.ceil(Math.min(DEADLINE, next) - G.t) };
  },
  extra() {
    const restock = G.inbox.restock.reduce((packed, at, i) => packed | (Math.ceil(Math.max(0, at - G.t)) << (i * 2)), 0);
    return [Math.ceil(Math.max(0, G.inbox.nextPriority - G.t) * 20), restock, Math.round(G.t * 100)];
  },
  readExtra([wait, restock, time]) {
    G.t = time / 100;
    G.inbox.nextPriority = G.t + wait / 20;
    G.inbox.restock = PRINTERS.map((_, i) => G.t + ((restock >> (i * 2)) & 3));
  },
  hear(message) {
    if (Number.isInteger(message.seat) && message.seat >= 0 && message.seat < 8 && Number.isFinite(message.at)) {
      G.inbox.delivered[message.seat] = message.at;
    }
  },
  view(L, E, me, tall) {
    const { x, z } = me.centre;
    L.set(x * .2, .15, z * .15);
    E.set(x * .18, 22 * tall, 17 * tall + z * .14);
  }
};
