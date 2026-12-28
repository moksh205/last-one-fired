// One round from start to finish: seats, countdown, falling, winning, Full Shift, results.
import * as THREE from 'three';
import { audio, sfx } from './core/audio.js';
import { G, S, NET, human, seat, living, here } from './core/state.js';
import { save, store, level, myHat, progress, TITLES, HATS_BY_LEVEL, EASY, BRUTAL } from './core/save.js';
import { setUi, getUi } from './core/store.js';
import { world, bits, scene, goFull, touch } from './core/stage3d.js';
import { PLACES } from './world/places.js';
import { merged, paint, cyl } from './world/shapes.js';
import { R, pick, clamp, ord, shuffle } from './core/util.js';
import { emit, snd, boom, big, beat, say, stamp, hud, roster, firedNews, LINES } from './fx.js';
import { clearLabels } from './labels.js';
import { attack, land, dive, emote, collide, things, hold, clearThings, hudWeapon } from './weapons.js';
import { newBots, dress, colorOf, shortName } from './people/looks.js';
import { DAILY, dayNo } from './people/characters.js';
import { RULES, MODES } from './modes/index.js';
import { track, collect } from './missions.js';
import { input, look } from './core/input.js';
import { straight } from './core/orbit.js';
import * as room from './net/room.js';
import { setTheme, theme, words } from './core/theme.js';
import { isScene } from './world/scenes.js';
import { spin, turnSpin } from './core/spin.js';

const podium = new THREE.Mesh(merged([[cyl(1.5, 1.5, .02, 44), '#ffffff', [0, .015, 0]], [cyl(1.3, 1.3, .02, 44), '#ffc61a', [0, .028, 0]], [cyl(1.02, 1.02, .02, 44), '#ff4f9a', [0, .041, 0]]]), paint);
podium.position.set(0, 0, 2); podium.receiveShadow = true; scene.add(podium);
// Where people stand in a room, you in the middle.
const ROW = [[0, 2], [-2.1, 2], [2.1, 2], [-1.05, -.6], [1.05, -.6], [-3.3, -.6], [3.3, -.6], [0, -3]];

/* ---------- Setting the scene ---------- */
const anyPlace = () => pick(Object.keys(PLACES).filter(k => k !== world.key));
export const wishPlace = () => (NET.role ? NET.place : save.place);
const placeFor = (wish, kind) => RULES[kind].theme || (Object.hasOwn(PLACES, wish) ? wish : anyPlace());
const known = key => Object.hasOwn(PLACES, key) || isScene(key);
// Changes the whole look if the mode on the main screen or in the room belongs to another world.
export function newLook() { if (setTheme(RULES[wishKind()]?.theme) && (G.state === 'menu' || G.state === 'shop')) standBy(G.state); }

function clean(state) {
  RULES[G.kind].clean?.();
  Object.assign(G, { state, t: 0, ct: 0, clock: 2.9, wait: 0, won: false, frozen: false, hold: 0, begged: false, saved: false, settled: false, stop: 0, lastBeep: 9, lastTick: 0, ending: '', ball: null, says: null, gust: 0, lane: null, laneT: 0, ring: 0, limit: 0, finished: 0, score: null });
  G.stat = { by: {}, used: new Set(), coffee: 0 };
  clearThings(); clearLabels(); NET.ev = []; audio.tempo(1);
}
// The main screen, the shop and the room: people just stand there.
export function standBy(state) {
  G.cup = null; clean(state); world.remote = false; G.kind = 'brawl'; setTheme(RULES[wishKind()]?.theme);
  const wish = theme.now || wishPlace(); world.setPlace(known(wish) ? wish : isScene(world.key) ? anyPlace() : world.key); world.prepare({ blocks: false });
  const list = state === 'menu' && NET.list.length ? [...NET.list].sort((a, b) => (b.id === NET.you) - (a.id === NET.you)) : null, bots = newBots(2);
  S.me = S.all[0];
  S.all.forEach((f, i) => {
    const s = list ? list[i] : i === 0 ? { o: save.outfit, h: myHat(), k: 0 } : state === 'menu' && i < 3 ? bots[i - 1] : null, [x, z] = list ? ROW[i] : [[0, 2], [-4.4, -2.6], [4.4, -2.6]][i] || [0, 0];
    f.team = undefined; dress(f, s || null, i === 0); f.spawn(x, z, -x * .06); hold(f, null);
    f.note = list && s ? (s.w ? `${s.w | 0} win${s.w === 1 ? '' : 's'}` : s.id ? '' : 'Host') : ''; if (f.empty) gone(f);
  });
  podium.visible = !theme.now;
}
const gone = f => { f.state = 'out'; f.outT = 99; f.hide(); };
// Somebody left the room: their person leaves the round with them.
export function remove(f) {
  hold(f, null); f.guest = null; f.human = false; f.empty = true; gone(f); roster();
  if (S.all.indexOf(f) >= 0) emit('x', seat(f));
}
export function backdrop(key) { if (G.state === 'menu' && !theme.now && Object.hasOwn(PLACES, key) && world.key !== key) { world.setPlace(key); world.prepare({ blocks: false }); } }

// Starts one stage. The same code runs for the host and for friends, with the same seed and seats.
export function begin({ kind, place, seed, seats, mine = 0, cup = null, remote = false }) {
  clean('count'); Object.assign(G, { kind, seed, cup }); world.remote = remote; NET.seats = seats; setTheme(RULES[kind].theme);
  world.setPlace(theme.now || (Object.hasOwn(PLACES, place) ? place : 'office')); podium.visible = false;
  S.me = S.all[mine];
  S.all.forEach((f, i) => { f.team = undefined; f.note = ''; dress(f, seats[i] || null, i === mine); if (f.empty && i === mine) f.name = 'You'; f.spawn(0, 0, 0); hold(f, null); if (f.empty) gone(f); });
  G.total = here().length;
  const rule = RULES[kind], spots = (rule.setup(), rule.spots()); let n = 0;
  for (const f of here()) { const [x, z, yaw, y = 0] = spots[n++]; f.spawn(x, z, yaw ?? Math.atan2(-x, -z), y); }
  rule.frame?.(0);
  hud({ kind, primary: rule.primary, kick: !!rule.kick, stress: rule.stress === true, fpp: !!rule.fpp, spec: '', online: !!NET.role, stage: cup ? cup.n : 0 }); setUi({ feed: [], info: null, end: null, ask: null, board: null }); roster(); hudWeapon();
  look.yaw = S.me.yaw; look.pitch = 0; straight();
}

/* ---------- Starting a round ---------- */
export const wishKind = () => (NET.role ? NET.kind : save.kind);
export function startRound() {
  audio.start(); audio.set(save.sound); sfx.click(); goFull();
  const people = NET.role ? room.players() : null, seats = Array(8).fill(null), bots = newBots(8);
  if (people) { NET.round = (NET.round % 250) + 1; people.forEach((q, i) => { q.seat = i; seats[i] = { o: q.outfit, h: q.hat, n: q.name, k: q.k }; }); } else seats[0] = { o: save.outfit, h: myHat(), k: 0 };
  if (!people || NET.bots) seats.forEach((s, i) => { if (!s) seats[i] = bots[i]; });
  const total = seats.filter(Boolean).length, wish = wishKind(); RULES[wish]?.teams?.(seats);
  if (RULES[wish]?.open) return stage(wish, seats.map((s, i) => (s && s.b === undefined ? s : { b: i, c: 1 })), null); // empty seats are kept for robbers
  if (wish !== 'cup') return stage(wish, seats, null);
  // Full Shift: a race, then a survival round, then the final fight.
  const keep = total <= 2 ? [2, 2] : [Math.max(2, Math.ceil(total * .62)), 0]; if (!keep[1]) keep[1] = Math.max(2, Math.ceil(keep[0] * .6));
  stage('race', seats, { n: 1, kinds: ['race', pick(['says', 'floor']), 'brawl'], keep, out: {}, seats });
}
function stage(kind, seats, cup) {
  if (NET.role) NET.live = true;
  begin({ kind, place: placeFor(wishPlace(), kind), seed: (R() * 65000) | 0, seats, cup, mine: NET.role ? Math.max(0, NET.self.seat) : 0 }); // a host who took over keeps their own seat
  if (NET.role) room.announce();
  onStage();
}
export function onStage() {
  G.paused = false; const rule = RULES[G.kind], cup = G.cup;
  setUi({ screen: 'hud', stop: false, where: { text: rule.open ? MODES[G.kind].name : cup ? `Round ${cup.n} of 3. ${MODES[G.kind].name}` : `${MODES[G.kind].name}. ${G.kind === 'brawl' ? world.place.danger : MODES[G.kind].text}`, id: Math.random() } });
  if (!save.seen.includes(G.kind)) { save.seen = [...save.seen, G.kind]; store(); setUi({ tip: G.kind }); clearTimeout(onStage.t); onStage.t = setTimeout(() => setUi({ tip: '' }), 9000); } else setUi({ tip: '' });
  if (touch && !rule.fpp && !save.seen.includes('see:turn')) { save.seen = [...save.seen, 'see:turn']; store(); setTimeout(() => { if (G.state === 'play') setUi({ where: { text: 'Drag on the right side to look around.', id: Math.random() } }); }, 7000); }
  return rule;
}
// Somebody comes into an open city in the middle, or leaves it: their seat changes hands.
export function reseat(i, s) {
  const f = S.all[i]; NET.seats[i] = s; if (RULES[G.kind].drive) { RULES[G.kind].reseat(f, s); roster(); return f; } dress(f, s, false); Object.assign(f, { team: f.crook ? 9 : 8, weak: f.crook ? 3.7 : 1.5, pace: 1, ko: 0, role: '', boss: false }); if (f.crook) gone(f); roster(); return f;
}
export function openMenu() { G.paused = false; standBy('menu'); setUi({ screen: 'menu', stop: false, end: null, ask: null, board: null }); }

/* ---------- Falling ---------- */
export const keepCount = () => (G.cup && G.cup.n < 3 ? G.cup.keep[G.cup.n - 1] : 1);
export function fired(f) {
  if (!f.alive) return;
  if (f === S.me && !NET.role && !G.cup && G.kind === 'brawl' && G.state === 'play' && save.chutes > 0 && !G.saved) { G.saved = true; save.chutes--; store(); stamp(f, 'GOLDEN PARACHUTE!', 'gold'); sfx.coin(); dropBack(f); return; }
  f.place = living().length; const by = f.lastHitT < 6 && f.lastHit !== f ? f.lastHit : null, c = f.centre;
  hold(f, null); f.leave(); f.burnt = false; snd('fired', [f], 1, .4); snd('chute', null, .6); boom('paper', c.x, 1, c.z);
  if (by) { by.kills++; if (by === S.me) { save.fired = (save.fired || 0) + 1; track('fire'); } if (by === S.me) G.stat.by[f.lastKind] = (G.stat.by[f.lastKind] || 0) + 1; }
  stamp(f, 'FIRED!', 'red', c.setY(1)); if (R() < .6) setTimeout(() => say(f, pick(LINES.fired)), 350);
  firedNews(by, f); emit('f', by ? seat(by) : -1, seat(f), f.place); settle();
}
// Drops someone back in from the sky, keeping their score.
function dropBack(f) { const s = world.randomSpot(Math.min(4, G.ring)), { kills, stress, place } = f; f.spawn(s.x, s.z, 0, 0, 10); Object.assign(f, { kills, place, stress: stress / 2, shield: 2.8 }); hold(f, null); }

export function over(won, ending = '') {
  if (G.state !== 'play') return;
  G.state = 'over'; G.won = won; G.wait = won ? 2.1 : 1.8; G.ending = ending; if (won && !NET.role) sfx.win(); else if (living().some(human)) snd('win', null, .6);
}
// Is only one person (or enough people, in Full Shift) left standing?
export function settle() {
  if (G.state !== 'play' || !RULES[G.kind].survive) return;
  const live = living(), people = live.filter(human), keep = keepCount();
  if (live.length <= keep) { G.settled = true; for (const f of live) { if (keep === 1) f.place = 1; f.cheer = 2; } if (live[0]) say(live[0], keep === 1 ? 'I keep my job!' : 'Still employed!'); over(live.includes(S.me)); }
  else if (!people.length) over(false); else if (live.length === 2) beat(1.35);
}

/* ---------- The end of a stage ---------- */
function stageDone() {
  const rule = RULES[G.kind], cup = G.cup; G.frozen = true; rule.rank?.();
  if (!NET.role && !cup && G.kind === 'brawl' && !G.won && !G.begged && living().length) { G.state = 'done'; const p = ord(S.me.place); return setUi({ screen: 'ask', ask: { place: `You finished ${p} of 8`, line: pick(['Your boss is still in the elevator. Run!', 'Cry a little. It might work.', 'Say you forgot your lunch upstairs.', 'Tell them your plant needs you.']) } }); }
  if (!cup || cup.n === 3) return finish();
  const stays = f => (rule.through ? rule.through(f) : f.alive); for (const f of here()) if (!stays(f)) cup.out[seat(f)] = f.place;
  const left = here().filter(stays); if (!left.some(human) || (!NET.role && !stays(S.me))) return finish();
  const next = cup.kinds[cup.n], rows = here().map(f => ({ s: seat(f), n: f === S.me && NET.role ? NET.self.name : shortName(f), c: colorOf(f), p: f.place || 1, in: stays(f) })).sort((a, b) => b.in - a.in || a.p - b.p);
  G.state = 'board'; G.wait = 4.6; showBoard({ n: cup.n, next, rows }); room.tellBoard({ n: cup.n, next, rows });
}
export function showBoard(b) {
  const mine = b.rows.find(q => q.s === seat(S.me)); G.state = 'board';
  setUi({ screen: 'board', stop: false, board: { ...b, me: seat(S.me), title: !mine ? `Round ${b.n} is over` : mine.in ? 'You made it!' : 'You’re fired', good: !mine || mine.in } }); if (mine?.in) sfx.win();
}
function nextStage() {
  const cup = { ...G.cup, n: G.cup.n + 1 }, seats = cup.seats.map((s, i) => (i in cup.out ? null : s)); stage(cup.kinds[cup.n - 1], seats, cup);
}
function finish() {
  G.state = 'done'; const cup = G.cup, me = seat(S.me); if (cup) for (const f of S.all) if (seat(f) in cup.out) f.place = cup.out[seat(f)];
  if (NET.role) return room.finishRoom(G.ending); results({ won: S.me.place === 1, place: S.me.place || 8, total: cup ? cup.seats.filter(Boolean).length : G.total, ending: G.ending, me });
}

const PTS = [0, 100, 65, 50, 40, 30, 22, 16, 10], PAY = [0, 40, 25, 18, 14, 10, 8, 6, 5];
export const daily = () => DAILY[dayNo() % DAILY.length], didDaily = () => save.dayDone === dayNo();
// rows: everybody in the room, after an online round.
export function results({ won, place, total, ending = '', rows = null }) {
  const cup = G.cup, quest = !!RULES[G.kind].trail, T = words(), team = (G.kind === 'ball' || MODES[G.kind]?.team) && !cup, duel = !!MODES[G.kind]?.team, kills = S.me.kills | 0, size = rows ? Math.max(.3, total / 8) : 1, worth = cup ? 1.8 : quest ? 1.2 : duel ? 2.6 : ['brawl', 'shoot', 'duck'].includes(G.kind) ? 1 : .85, before = save.xp, oldLevel = level();
  const pts = Math.round((PTS[place] || 10) * size * worth), extra = duel ? 6 : team ? 20 : quest ? 2 : 12, gain = pts + kills * extra; let coins = Math.round((PAY[place] || 5) * size * worth) + kills * (quest ? 1 : duel ? 2 : 5);
  save.xp += gain; save.rounds++; if (won) save.wins++;
  if (!rows) save.skill = clamp(save.skill + (won ? .06 : place > 5 ? -.04 : place < 4 && !team ? .015 : 0), EASY, BRUTAL);
  const did = !rows && !didDaily() && daily().ok({ ...G.stat, kills, place, kind: cup ? 'cup' : G.kind, cup: cup?.n || 0 });
  if (did) { coins += 50; save.streak = save.dayDone === dayNo() - 1 ? save.streak + 1 : 1; save.dayDone = dayNo(); setTimeout(sfx.coin, 500); }
  save.coins += coins; track('round', { kind: cup ? 'cup' : G.kind, won, place }); const extraCoins = collect(), now = progress(save.xp), up = now.level > oldLevel, best = rows?.find(q => q.p === 1);
  if (up) { save.hat = now.level; sfx.win(); }
  store();
  const again = { brawl: 'You keep your job!', race: 'First to clock out!', says: 'The boss likes you!', floor: 'Last one standing!', ball: 'Your team wins!', squad: 'Your team wins!', shoot: 'Sharpest stapler!', duck: 'Top duck!', hill: 'King of the hill!', palace: T?.won, night: T?.won };
  setUi({ screen: 'end', stop: false, end: {
    won, title: won ? (cup ? 'Employee of the day!' : again[G.kind]) : team ? (ending.startsWith('It') ? 'A draw' : 'Your team lost') : rows ? (best ? `${best.n} wins!` : 'The bots win') : RULES[G.kind].race && !cup ? `${ord(place)} place` : 'You’re fired',
    text: ending || (won ? (quest && T.wonText) || 'Everyone else is updating their résumé.' : `You finished ${ord(place)} of ${total}.`), rows, me: seat(S.me), kind: cup ? 'cup' : G.kind,
    lines: [[team ? (won ? 'Win' : 'Game played') : `${ord(place)} place`, `+${pts}`], ...(kills || ['brawl', 'shoot', 'duck'].includes(G.kind) || team || quest ? [[quest ? `${kills} ${T.gems[kills === 1 ? 0 : 1]}` : team && !duel ? `${kills} goal${kills === 1 ? '' : 's'}` : `${kills} co-worker${kills === 1 ? '' : 's'} fired`, `+${kills * extra}`]] : [])], coins, daily: did, missions: extraCoins,
    job: TITLES[now.level], from: up ? 0 : progress(before).percent, to: now.percent, next: now.text, promo: up ? `Promoted to ${TITLES[now.level]}! New hat: ${HATS_BY_LEVEL[now.level][1]}.` : '', role: NET.role
  } });
}
export function beg() { sfx.click(); G.begged = true; G.frozen = false; dropBack(S.me); S.me.stress = S.me.place = 0; G.state = 'play'; setUi({ screen: 'hud', ask: null }); roster(); say(S.me, 'I can explain!'); settle(); }
export function acceptIt() { sfx.click(); finish(); }

/* ---------- One tick, 60 a second ---------- */
const NO_KEYS = { x: 0, z: 0 };
export function tick(dt) {
  S.time += dt; const { all, time } = S;
  if (G.state === 'shop' || G.state === 'menu') {
    turnSpin(dt); all.forEach((f, i) => {
      if (f.empty) return;
      f.yaw = (G.state === 'shop' ? .35 + Math.sin(time * .9) * .06 : -f.pos.x * .06 + Math.sin(time * .8 + i * 1.7) * .22) + (f === S.me ? spin.yaw : 0);
      f.cheer = G.state === 'menu' && !(f === S.me && spin.idle < 2) && (time * .32 + i * .41) % 2 < .75 ? 1 : 0; f.step(dt, world, NO_KEYS, time);
    });
    world.update(dt, time); bits.update(dt, world); return;
  }
  const rule = RULES[G.kind]; G.ct += dt;
  if (G.state === 'count') {
    G.clock -= dt; const n = Math.ceil(G.clock / .8);
    if (n !== G.lastBeep && n < 4) { G.lastBeep = n; if (n > 0) { big(String(n)); snd('tick'); } else { big(words()?.count || 'CLOCK IN!'); snd('go'); G.state = 'play'; settle(); } }
  }
  if (G.state === 'play' || (G.state === 'over' && !G.won && !G.frozen && !G.settled && rule.survive)) rule.tick(dt); else if (G.state === 'over' && G.ball) G.ball.step(dt);
  if ((G.state === 'over' || G.state === 'board') && G.wait > 0) { G.wait -= dt; if (G.wait <= 0) { if (G.state === 'over') stageDone(); else return nextStage(); } }

  const mine = input();
  for (const f of all) {
    let inp = NO_KEYS;
    if (f.back) inp = NO_KEYS; // time is running backwards
    else if (f.done) inp = time < f.doneAt + .9 ? { x: 0, z: -.7 } : NO_KEYS;
    else if (G.state !== 'count' && !G.frozen && !f.empty) {
      if (!f.human || G.auto) inp = G.won ? NO_KEYS : rule.think(f, dt);
      else if (G.state === 'play' || G.won) inp = f === S.me ? mine : room.friendKeys(f);
      if (inp.emote) emote(f, inp.emote);
      if (inp.yaw !== undefined && f.state === 'up') { f.yaw = inp.yaw; f.pitch = inp.pitch; }
      if (rule.drive) inp = rule.drive(f, inp, dt); else if (rule.fpp && f.human && !G.auto) inp = { x: inp.x, z: inp.z, hit: inp.hit, jump: inp.dive, yaw: inp.yaw }; // no diving in first person
      if (rule.open && f.human) inp = rule.keys(f, inp); else if (rule.jump && (f.human && !G.auto)) inp = { x: inp.x, z: inp.z, jump: inp.hit, dive: inp.dive };
    }
    if (inp.dive && !rule.drive) dive(f); if (inp.hit && !rule.drive && (!rule.jump || rule.open)) attack(f);
    if (f.pend > 0) { f.pend -= dt; if (f.pend <= 0 && f.state === 'up') land(f); }
    const r = f.step(dt, world, inp, time);
    if (f.hop) { f.hop = false; snd('jump', [f], .8, .12); }
    if (r === 'fell') { if (G.state === 'count' || G.state === 'board' || G.state === 'done' || (G.state === 'over' && G.settled)) dropBack(f); else rule.fell(f); } // winners who slip just drop back in
    if (f.state === 'out' && f.outT > 7) f.hide();
    if (f.stress > 0 && f.lastHitT > 2.5 && f.alive && !rule.drive) f.stress = Math.max(0, f.stress - dt * 3.2);
    if (f.stress < 90) f.burnt = false; f.spray = Math.max(0, (f.spray || 0) - dt);
  }
  collide(); things(dt); rule.frame?.(dt); rule.local?.(dt); world.update(dt, time); bits.update(dt, world);
}

/* ---------- Small numbers on the screen ---------- */
let shown = '', wait = 0;
export function showInfo(dt) {
  wait -= dt; if (wait > 0) return; wait = .1;
  const info = ['play', 'over', 'count'].includes(G.state) ? RULES[G.kind].info?.() || null : null, key = JSON.stringify(info);
  if (key !== shown) { shown = key; setUi({ info }); }
}
export { getUi, shuffle, touch };
