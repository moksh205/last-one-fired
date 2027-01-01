// Playing with friends: making a room, joining one, and what the host and the friends tell each other.
import { Host, Guest, MAX, lineOf } from './peer.js';
import { noteOf, carryOn } from './handover.js';
import { checkRelay } from './relay.js';
import { cleanCode, cleanName } from './text.js';
import { pack, unpackKeys, KINDS, STATES } from './snapshot.js';
import { startWatching, picture, stopWatching } from './watch.js';
import { audio, sfx } from '../core/audio.js';
import { G, S, NET, seat } from '../core/state.js';
import { save, store, myHat, HATS_BY_LEVEL } from '../core/save.js';
import { setUi, getUi } from '../core/store.js';
import { world } from '../core/stage3d.js';
import { clamp, R, pick, ord } from '../core/util.js';
import { note, act, firedNews, doneNews, big, news, hud } from '../fx.js';
import { WARN, FALLING } from '../world/World.js';
import { isScene } from '../world/scenes.js';
import { PLACES } from '../world/places.js';
import { safeKey, colorOf, newBots } from '../people/looks.js';
import { RULES, KINDS_OF_PLAY, safeKind } from '../modes/index.js';
import { track } from '../missions.js';
import { reseat, begin, onStage, standBy, openMenu, backdrop, newLook, results, showBoard, settle, remove } from '../match.js';
import { advance } from '../loop.js';

const WHY = {
  missing: 'No room has that code. Check it, or ask your friend for a new one.', full: 'That room is full. Eight people is the limit.',
  version: 'You and your friend have different versions. Both of you should refresh the page.', blocked: 'I found the room, but could not connect to it. Press Join room again. If it still fails, use the same Wi-Fi as your friend.',
  closed: 'The room closed. Ask your friend for a new code.', 'browser-incompatible': 'This browser can’t play online. Try Chrome, Edge, Firefox or Safari.', slow: 'I can’t reach the room service. Check your internet, then try again.'
};
const PLACE_KEYS = ['auto', ...Object.keys(PLACES)], WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const players = () => [NET.self, ...NET.host.guests].slice(0, MAX);

/* ---------- The "Play with friends" box ---------- */
const busy = (msg, wait = false) => { const { join } = getUi(); if (join) setUi({ join: { ...join, msg, wait } }); };
export function openJoin(code = '', msg = '') {
  setUi({ join: { code, msg, wait: false }, naming: false, sheet: '' });
  if (getUi().online) checkRelay().then(relay => setUi({ relay }));
}
export function closeJoin() { sfx.click(); setUi({ join: null }); if (NET.role && !NET.list.length) leaveRoom(); }
function useName(name) {
  const n = cleanName(name); if (!n) { busy('Type your name first.'); return false; }
  save.name = n; store(); audio.start(); audio.set(save.sound); return true;
}

/* ---------- The host ---------- */
const ears = { join: joined, leave: left, input: heard, woke, ask: (g, m) => { const f = NET.live && S.all[g.seat]; if (f && f.guest === g) RULES[G.kind].ask?.(f, m); } };
const wear = () => Object.assign(NET.self, { outfit: save.outfit, hat: myHat() });
export async function makeRoom(name) {
  if (NET.role || !getUi().join || !useName(name)) return;
  const h = (NET.host = new Host(ears));
  Object.assign(NET, { role: 'host', bots: true, split: false, place: PLACE_KEYS.includes(save.place) ? save.place : 'auto', kind: save.kind, self: { name: save.name, k: 0, wins: 0, id: 0, seat: -1 } }); wear(); busy('Making your room…', true);
  try { const code = await h.open(); if (NET.host !== h) return h.close(); NET.code = code; keepTicking(); sfx.coin(); setUi({ join: null }); sendLobby(); }
  catch (e) { if (NET.host === h) { NET.host = null; NET.role = ''; busy(WHY[e.type || e.message] || WHY.slow); } }
}
// was: the same person a moment ago, if they are only back on a new line.
function joined(g, was = null) {
  const old = was || coming.get(g.peer); coming.delete(g.peer);
  if (old) return back(g, old);
  const used = [...players().filter(q => q !== g), ...coming.values()], base = g.name; let n = 2;
  while (used.some(q => q.name.toLowerCase() === g.name.toLowerCase())) g.name = `${base.slice(0, 10).trim()} ${n++}`;
  Object.assign(g, { outfit: safeKey(g.outfit), hat: clamp(g.hat | 0, 0, HATS_BY_LEVEL.length - 1), k: [1, 2, 3, 4, 5, 6, 7].find(k => !used.some(q => q.k === k)) || 1, seat: -1, n: 0, at: 0, inp: { x: 0, z: 0 } });
  sfx.pickup(); if (NET.live && (RULES[G.kind].open || RULES[G.kind].drive) && comeIn(g)) return; if (NET.live) note(`${g.name} joined. They play next round.`); sendLobby();
}
// Open cities have no rounds, so a friend walks in right away, next to you.
function comeIn(g) {
  if (RULES[G.kind].drive) return takeSeat(g);
  const i = S.all.findIndex(f => f !== S.me && !f.guest && (f.empty || (f.crook && !f.alive))); if (i < 0) return false;
  const s = { o: g.outfit, h: g.hat, n: g.name, k: g.k }, f = reseat(i, s), p = S.me.pos, at = p.y > 3 && S.me.ground ? { x: p.x, z: p.z, y: p.y } : { ...world.course.streetBy(p.x, p.z), y: 0 };
  f.spawn(at.x + .8, at.z + .8, 0, at.y, 3); f.shield = 2; g.seat = i; f.guest = g; for (const q of NET.host.guests) if (q !== g && q.seat >= 0) q.link.say({ t: 'seat', r: NET.round, i, s });
  sendLobby(); // the first thing a new friend has to hear
  g.link.say({ t: 'start', r: NET.round, seat: i, place: world.key, kind: G.kind, seed: G.seed, seats: NET.seats, cup: null, open: RULES[G.kind].note() }); note(`${g.name} is here!`); return true;
}
// In Shift Wars a new friend takes over a computer player.
function takeSeat(g) {
  const i = RULES[G.kind].free(); if (i < 0 || G.state !== 'play') return false; const s = { o: g.outfit, h: g.hat, n: g.name, k: g.k, g: S.all[i].team }, f = reseat(i, s); g.seat = i; f.guest = g; for (const q of NET.host.guests) if (q !== g && q.seat >= 0) q.link.say({ t: 'seat', r: NET.round, i, s });
  sendLobby(); g.link.say({ t: 'start', r: NET.round, seat: i, place: world.key, kind: G.kind, seed: G.seed, seats: NET.seats, cup: null, open: RULES[G.kind].note() }); note(`${g.name} is here!`); return true;
}
function left(g) {
  const f = NET.live && g.seat >= 0 ? S.all[g.seat] : null;
  if (f && f.guest === g) {
    note(`${g.name} left the game`); dropSeat(g.seat); settle();
  } else if (G.cup && NET.live && g.seat >= 0) dropSeat(g.seat);
  g.seat = -1; sendLobby();
}
function dropSeat(s) { if (RULES[G.kind].drive && NET.live && NET.bots) { const q = { b: s, o: '', g: S.all[s].team }; reseat(s, q); for (const g of NET.host.guests) if (g.seat >= 0 && g.seat !== s) g.link.say({ t: 'seat', r: NET.round, i: s, s: q }); return; } // a computer player goes on for them
  if (G.cup) { G.cup.seats[s] = null; G.cup.out[s] ??= 8; } if (!S.all[s].empty) remove(S.all[s]); if (RULES[G.kind].open && NET.live) { const q = { b: s, c: 1 }; reseat(s, q); for (const g of NET.host.guests) if (g.seat >= 0 && g.seat !== s) g.link.say({ t: 'seat', r: NET.round, i: s, s: q }); } } // and they do not come back next round
// Somebody you know is on the line again: they get their name, their wins and their seat back.
function back(g, old) {
  Object.assign(g, { name: old.name, k: old.k, wins: old.wins, seat: NET.live ? old.seat : -1, outfit: safeKey(g.outfit), hat: clamp(g.hat | 0, 0, HATS_BY_LEVEL.length - 1), n: 0, at: 0, inp: { x: 0, z: 0 } });
  const f = S.all[g.seat]; if (f && !f.empty) f.guest = g; sendLobby();
  if (g.seat >= 0) g.link.say({ t: 'resume', r: NET.round, gone: S.all.map((q, i) => (q.empty ? i : -1)).filter(i => i >= 0), seats: RULES[G.kind].open || RULES[G.kind].drive ? NET.seats : null, open: RULES[G.kind].note?.() });
  if (G.hold > 0 && ![...coming.values()].some(q => q.seat >= 0)) G.hold = Math.min(G.hold, .7);
}
function heard(g, b) {
  const i = unpackKeys(b); if (!i || g.seat < 0) return;
  const d = (i.n - g.n) & 65535; if (!d || d > 32768) return; // old news
  g.n = i.n; g.inp = i; g.at = performance.now(); if (i.seen !== undefined) g.late = Math.min(.4, (((g.at | 0) - i.seen) & 65535) / 1000); // how old the picture was that they shot at
  if (i.hit) { g.tapA = true; g.tapAt = g.at; } if (i.dive) g.tapB = true; if (i.emote) g.tapE = i.emote;
}
// A friend's buttons. A quick tap counts even if it came and went between two ticks.
export function friendKeys(f) {
  const g = f.guest, now = performance.now(); if (!g || now - g.at > 1200) return { x: 0, z: 0 };
  if (RULES[G.kind].drive) { const i = { ...g.inp, hit: g.inp.hit || g.tapA, dive: g.inp.dive || g.tapB, late: g.late || 0, emote: 0 }; g.tapA = g.tapB = false; return i; }
  const jump = RULES[G.kind].jump, i = { x: g.inp.x, z: g.inp.z, hit: g.inp.hit || g.tapA, dive: g.inp.dive || g.tapB, emote: g.tapE || 0, yaw: g.inp.yaw, pitch: g.inp.pitch }; g.tapE = 0;
  if (jump ? f.ground || now - g.tapAt > 150 : f.atkCd <= 0) g.tapA = false; if (f.diveCd <= 0) g.tapB = false; return i;
}
export function sendLobby() {
  if (NET.role !== 'host') return;
  NET.you = 0; NET.list = players().map(q => ({ n: q.name, w: q.wins, id: q.id, o: q.outfit, h: q.hat, k: q.k, p: q.peer || '', s: q.seat ?? -1 })); // p and s: how to find them, and their seat, if you ever become the host
  for (const g of NET.host.guests) g.link.say({ t: 'lobby', you: g.id, list: NET.list, place: NET.place, kind: NET.kind, bots: NET.bots, split: NET.split, live: NET.live });
  drawRoom();
}
export function announce() { // a stage starts
  wear(); for (const g of NET.host.guests) if (g.seat >= 0) { S.all[g.seat].guest = S.all[g.seat].empty ? null : g; g.inp = { x: 0, z: 0 }; g.tapA = g.tapB = false; g.tapE = 0; g.link.say({ t: 'start', r: NET.round, seat: g.seat, place: world.key, kind: G.kind, seed: G.seed, seats: NET.seats, cup: G.cup, open: RULES[G.kind].note?.() }); }
  sendLobby(); noted = 0;
}
export const tellBoard = b => { if (NET.role === 'host') for (const g of NET.host.guests) if (g.seat >= 0) g.link.say({ t: 'board', r: NET.round, b, out: G.cup.out }); };
export function finishRoom(ending) {
  const rows = players().filter(q => q.seat >= 0).map(q => { const f = S.all[q.seat], p = f.place || 8; if (p === 1) q.wins++; return { s: q.seat, n: q.name, p, f: f.kills, c: colorOf(f) }; }).sort((a, b) => a.p - b.p), total = G.cup ? G.cup.seats.filter(Boolean).length : G.total;
  for (const g of NET.host.guests) if (g.seat >= 0) g.link.say({ t: 'end', r: NET.round, rows, total, ending });
  results({ won: S.me.place === 1, place: S.me.place || 8, total, ending, rows }); sendLobby();
}
export function toRoom() { sfx.click(); NET.live = false; for (const q of players()) q.seat = -1; stand(); sendLobby(); }
export function changeRoom(patch) {
  if (NET.role !== 'host') return; sfx.click();
  if (patch.turn) NET.place = PLACE_KEYS[(PLACE_KEYS.indexOf(NET.place) + patch.turn + PLACE_KEYS.length) % PLACE_KEYS.length];
  if (patch.kind) { NET.kind = safeKind(patch.kind); save.kind = NET.kind; store(); } if (patch.bots !== undefined) NET.bots = patch.bots; if (patch.split !== undefined) NET.split = patch.split; sendLobby();
}

let told = 0, noted = 0;
export function tellFriends() { // 30 pictures a second to every friend in the round
  const now = performance.now(); if (NET.role !== 'host' || now - told < 31) return; told = now;
  if (NET.ev.length) { for (const g of NET.host.guests) if (g.seat >= 0) g.link.say({ t: 'ev', r: NET.round, e: NET.ev }); NET.ev = []; }
  if (!NET.host.guests.length) return;
  if (now - noted > 1000) { noted = now; const m = { t: 'note', ...noteOf() }; for (const g of NET.host.guests) if (g.seat >= 0) g.link.say(m); } // in case you leave
  const c = world.car, pos = m => ({ x: m.position.x, y: m.position.y, z: m.position.z, rx: m.rotation.x, ry: m.rotation.y, rz: m.rotation.z });
  NET.host.data(pack({
    round: NET.round, t: now, ct: G.ct, state: Math.max(0, STATES.indexOf(G.state)), ex: RULES[G.kind].extra?.() || [0, 0, 0], grid: !world.course, ball: G.ball,
    f: S.all.map(f => (f.hidden ? { s: 3, fl: 0 } : {
      s: f.state === 'up' ? 0 : f.state === 'down' ? 1 : 2, fl: (f.shield > 0 ? 1 : 0) | (f.spray > 0 ? 2 : 0) | (f.atk > 0 ? 4 : 0) | (f.done ? 8 : 0) | (f.guest && f.state === 'up' && !f.back ? 16 : 0) | (f.rope && f.state === 'up' ? 32 : 0),
      stress: Math.ceil(f.stress), item: f.item ? KINDS.indexOf(f.item) + 1 : 0, ammo: f.ammo, kills: f.kills, cd: Math.round((f.diveCd / 1.7) * 100), n: f.guest?.n || 0, yaw: f.yaw, p: f.p, pos: f.pos, vel: f.vel, kick: f.kick, trail: f
    })),
    tiles: world.tiles.map(t => (t.state === FALLING && t.t <= 0 ? WARN : t.state)), panes: world.panes.map(p => p.ok),
    brawl: !RULES[G.kind].loose ? null : { // things lying around and flying
      gust: G.gust > 0 ? 1 + WAYS.findIndex(w => w[0] === G.wind[0] && w[1] === G.wind[1]) : 0, lane: G.laneT > 0 ? (G.lane < 0 ? 1 : 2) : 0, car: { on: c.visible, x: c.position.x, y: c.position.y, z: c.position.z, dir: G.dir },
      props: world.props.map((p, i) => ({ ...pos(p.mesh), i, y: p.gone ? -50 : p.pos.y, moved: p.gone || p.pos.y !== 0 || Math.hypot(p.pos.x - p.hx, p.pos.z - p.hz) > .02 })).filter(p => p.moved).slice(0, 16),
      items: S.items.slice(0, 16).map(i => ({ id: i.id, k: KINDS.indexOf(i.kind), x: i.x, z: i.z })), shots: S.shots.slice(-40).map(s => ({ ...pos(s.m), id: s.id, k: KINDS.indexOf(s.kind) })), stinks: S.stinks.slice(-12)
    }
  }));
}
// Browsers stop drawing in a hidden tab. A small clock keeps the round going for everyone else.
let ticker = null, tickAt = 0;
function keepTicking() {
  if (ticker) return;
  try {
    ticker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'])));
    ticker.onmessage = () => { const now = performance.now(), dt = Math.min(.1, (now - tickAt) / 1000); tickAt = now; if (document.hidden && NET.live && NET.role === 'host') advance(dt); };
  } catch { /* no workers */ }
}

/* ---------- The friend ---------- */
export async function joinRoom(name, text) {
  if (NET.role || !getUi().join) return;
  const code = cleanCode(text); if (!useName(name)) return; if (code.length < 5) return busy('The code has 5 letters or numbers.');
  const g = (NET.guest = new Guest(guestEars()));
  Object.assign(NET, { role: 'guest', code, list: [], n: 0 }); busy('Finding the room…', true);
  try { await g.join(lineOf(code), hello()); if (NET.guest === g) { sfx.coin(); setUi({ join: null }); } }
  catch (e) { g.close(); if (NET.guest === g) { NET.guest = null; NET.role = ''; NET.list = []; busy(WHY[e.message] || WHY.slow); } }
}
const object = q => q && typeof q === 'object';
const hello = () => ({ name: save.name, outfit: save.outfit, hat: myHat() }), guestEars = () => ({ text: hears, data: picture, lost: moveOn, desk: ears });
function hears(m) {
  if (m.t === 'bye') { if (object(m.note)) NET.note = m.note; NET.guest?.hangUp(); return moveOn('bye'); }
  if (m.t === 'note') { NET.note = m; return; }
  if (m.t === 'lobby' && Array.isArray(m.list)) {
    Object.assign(NET, { you: m.you, list: m.list.filter(object).slice(0, MAX), place: PLACE_KEYS.includes(m.place) ? m.place : 'auto', kind: safeKind(m.kind), bots: !!m.bots, split: !!m.split, busy: !!m.live });
    if (NET.live && (!m.live || !(myRow()?.s >= 0))) { NET.live = false; stopWatching(); stand(); } drawRoom();
  } else if (m.t === 'start' && (Object.hasOwn(PLACES, m.place) || isScene(m.place)) && Object.hasOwn(RULES, m.kind) && Array.isArray(m.seats) && m.seats.length === 8 && Number.isInteger(m.seat) && m.seat >= 0 && m.seat < 8 && (m.seats[m.seat] || m.cup)) {
    Object.assign(NET, { live: true, round: m.r, note: null }); startWatching(); // NET.n goes on counting: the host remembers it, and would drop every button with a lower number if (NET.guest) NET.guest.limit = 7000;
    const cup = object(m.cup) && Array.isArray(m.cup.keep) && Array.isArray(m.cup.kinds) && Array.isArray(m.cup.seats) ? { n: clamp(m.cup.n | 0, 1, 3), kinds: m.cup.kinds.map(k => (Object.hasOwn(RULES, k) ? k : 'brawl')), keep: m.cup.keep.map(k => k | 0), out: outOf(m.cup.out), seats: m.cup.seats.slice(0, 8).map(s => (object(s) ? s : null)) } : null;
    begin({ kind: m.kind, place: m.place, seed: m.seed >>> 0, seats: m.seats.map(s => (object(s) ? s : null)), mine: m.seat, cup, remote: true }); RULES[m.kind].take?.(object(m.open) ? m.open : null); onStage();
  } else if (!NET.live || m.r !== NET.round) return;
  else if (m.t === 'resume') { startWatching(); NET.n = 0; if (Array.isArray(m.gone)) for (const i of m.gone) if (S.all[i] && S.all[i] !== S.me && !S.all[i].empty) remove(S.all[i]); if (Array.isArray(m.seats) && RULES[G.kind].drive) m.seats.slice(0, 8).forEach((s, i) => { if (object(s) && S.all[i] !== S.me && (s.b === undefined) !== S.all[i].human) reseat(i, s); }); if (Array.isArray(m.seats) && RULES[G.kind].open) m.seats.slice(0, 8).forEach((s, i) => { if (object(s) && S.all[i] !== S.me && !!s.c !== !!S.all[i].crook) reseat(i, s); }); RULES[G.kind].take?.(object(m.open) ? m.open : null); }
  else if (m.t === 'seat') { if (object(m.s) && S.all[m.i] && S.all[m.i] !== S.me) reseat(m.i | 0, m.s); }
  else if (m.t === 'ev' && Array.isArray(m.e)) { for (const e of m.e.slice(0, 200)) if (Array.isArray(e)) act(e, heardNews); }
  else if (m.t === 'board' && object(m.b) && Array.isArray(m.b.rows)) { if (G.cup) G.cup.out = outOf(m.out); showBoard({ n: clamp(m.b.n | 0, 1, 2), next: safeKind(m.b.next), nextRound: clamp(m.b.nextRound | 0, 2, 3), rows: rowsOf(m.b.rows) }); }
  else if (m.t === 'end' && Array.isArray(m.rows)) {
    const rows = rowsOf(m.rows), mine = rows.find(q => q.s === seat(S.me)); if (!mine) return;
    S.me.kills = mine.f; results({ won: mine.p === 1, place: mine.p, total: clamp(m.total | 0, 1, 8), ending: String(m.ending || '').slice(0, 60), rows });
  }
}
const outOf = o => (object(o) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [clamp(k | 0, 0, 7), clamp(v | 0, 1, 8)])) : {});
const rowsOf = l => l.filter(object).slice(0, MAX).map(q => ({ s: q.s | 0, n: String(q.n || '').slice(0, 20), p: clamp(q.p | 0, 1, 8), f: clamp(q.f | 0, 0, 250), c: String(q.c), in: !!q.in }));
function heardNews(t, a, b, c) {
  const { all, me } = S;
  if (t === 'q') { if (object(a)) RULES[G.kind].hear?.(a); return; }
  if (t === 'x') { if (all[a] && all[a] !== me) remove(all[a]); return; }
  if (t === 'f' && all[b]) { all[b].place = clamp(c | 0, 1, 8); firedNews(all[a] || null, all[b]); if (all[a] === me) { save.fired = (save.fired || 0) + 1; track('fire'); } }
  else if (t === 'd' && all[a]) { all[a].place = clamp(b | 0, 1, 8); all[a].doneAt = S.time; if (all[a] === me) big(ord(me.place).toUpperCase() + '!', 'good'); doneNews(all[a]); }
}

/* ---------- When the host leaves ---------- */
// The room goes to the next person. Everybody has the same list, so everybody knows who that is:
// the people in the round first, in the order they joined.
const coming = new Map(); // who we wait for after a move, by their line
let going = 0;
const myRow = () => NET.list.find(q => q.id === NET.you), nextOnes = () => { const l = NET.list.filter(q => q.id !== 0); return [...l.filter(q => q.s >= 0), ...l.filter(q => !(q.s >= 0))]; };
const goodbye = () => { NET.host?.close(NET.live ? { note: noteOf() } : {}); NET.guest?.close(); };

async function moveOn(how) {
  const g = NET.guest, me = myRow(), id = ++going, stale = () => id !== going || NET.guest !== g, host = cleanName(NET.list.find(q => q.id === 0)?.n) || 'The host';
  if (!g || !me) return leaveRoom('You lost the connection to the room. You can join again with the same code.');
  const next = nextOnes(), order = how === 'away' ? [...next.filter(q => q !== me), me] : next;
  if (how === 'away' || how === 'weak') { // maybe the host is still there, and only the line broke
    news(how === 'away' ? 'Coming back to the room…' : 'Lost the connection. Trying again…', true);
    try { await g.join(lineOf(NET.code), hello(), 7000); if (!stale()) news('You are back in the room.'); return; } catch { if (stale()) return; }
  }
  for (const q of order) {
    if (q === me) return takeOver(host);
    const name = cleanName(q.n) || 'a friend'; news(`${host} left. Moving the game to ${name}…`, true);
    try { await g.join(String(q.p), hello(), 7000); if (!stale()) news(`${host} left. ${name} is the host now.`); return; } catch { if (stale()) return; }
  }
}
function takeOver(host) {
  const g = NET.guest, me = myRow(), live = NET.live, before = NET.list.find(q => q.id === 0), h = g.desk;
  coming.clear(); for (const q of NET.list) if (q.id !== 0 && q !== me && q.p) coming.set(String(q.p), { name: cleanName(q.n) || 'Guest', k: clamp(q.k | 0, 0, 7), wins: q.w | 0, seat: live && Number.isInteger(q.s) ? clamp(q.s, -1, 7) : -1 });
  Object.assign(NET, { role: 'host', host: h, guest: null, busy: false, ev: [], self: { name: cleanName(me.n) || save.name, k: clamp(me.k | 0, 0, 7), wins: me.w | 0, id: 0, seat: live ? seat(S.me) : -1 } }); wear();
  if (live) {
    carryOn(NET.note); if (before?.s >= 0 && S.all[before.s] && S.all[before.s] !== S.me) dropSeat(before.s);
    const playing = [...coming.values()].some(q => q.seat >= 0); hud({ spec: '' });
    if (['count', 'play', 'over', 'board'].includes(G.state)) G.hold = playing ? 7 : 1.5; // time stands still until everybody is back
    const { end } = getUi(); if (end) setUi({ end: { ...end, role: 'host' } });
  }
  NET.note = null; h.adopt(g.give(), NET.code); keepTicking(); clearTimeout(takeOver.t); takeOver.t = setTimeout(() => { if (!(G.hold > 0)) coming.clear(); }, 15000);
  news(`${host} left. You are the host now.`); sendLobby();
}
// The wait is over. Whoever is not back yet has left.
export function goOn() {
  G.hold = 0; for (const q of coming.values()) if (q.seat >= 0) { note(`${q.name} left the game`); dropSeat(q.seat); } coming.clear();
  for (const f of S.all) if (f.alive && !f.empty) { f.shield = Math.max(f.shield, 1.5); f.lastHitT = 9; }
  if (G.state === 'play') big('GO!', 'good'); sendLobby(); settle();
}
// The host's phone slept, or lost the internet, and the others may have gone on without them. Then you come back as a guest.
let looking = false;
async function woke(tries = 1) {
  const h = NET.host, row = nextOnes().slice(0, 3), code = NET.code; if (looking || !h || NET.role !== 'host' || !row.length) return; looking = true;
  const moved = () => NET.host !== h;
  for (let n = 0; n < tries && !moved(); n++) {
    if (n) await new Promise(ok => setTimeout(ok, 4000));
    for (const q of row) {
      if (moved()) break; const ear = guestEars(), g = new Guest(ear);
      ear.enter = () => { if (moved()) return g.close(); h.close(); Object.assign(NET, { host: null, guest: g, role: 'guest', live: false, code, n: 0, staged: '', ev: [] }); G.hold = 0; world.remote = false; stopWatching(); setUi({ stop: false, end: null, board: null }); };
      try { await g.join(String(q.p), hello(), 5000); if (NET.guest === g) news('You were away, so the game went on without you.'); looking = false; return; } catch { g.close(); }
    }
  }
  looking = false;
}

/* ---------- The room screen ---------- */
// Everyone in the room stands on the main screen, you in the middle.
function stand() { if (NET.guest) NET.guest.limit = 20000; standBy('menu'); NET.staged = JSON.stringify([NET.you, NET.list]); setUi({ screen: 'room', stop: false, end: null, board: null }); }
function drawRoom() {
  if (!NET.role || !NET.list.length) return;
  if (!NET.live && (NET.staged !== JSON.stringify([NET.you, NET.list]) || getUi().screen !== 'room')) stand();
  if (!NET.live) { newLook(); backdrop(NET.place); }
  setUi({ room: { role: NET.role, code: NET.code, list: NET.list.map(q => ({ ...q, n: cleanName(q.n) || 'Guest' })), you: NET.you, place: NET.place, kind: NET.kind, bots: NET.bots, split: !!NET.split, busy: !!NET.busy } });
}
export function leaveRoom(msg = '') {
  going++; coming.clear(); news(''); goodbye(); NET.live = false; Object.assign(NET, { note: null, host: null, guest: null, role: '', list: [], ev: [], staged: '', busy: false });
  ticker?.terminate(); ticker = null; world.remote = false; stopWatching(); setUi({ modes: false }); openMenu(); if (msg) openJoin(NET.code, msg);
}
const linkable = /^https?:$/.test(location.protocol) && (() => { try { return top === self; } catch { return false; } })();
export const canLink = linkable;
export async function invite() { // returns the word to show on the button
  sfx.click(); const text = linkable ? `${location.origin}${location.pathname}#room=${NET.code}` : NET.code;
  if (matchMedia('(pointer:coarse)').matches && navigator.share && linkable) { try { await navigator.share({ title: 'Last One Fired', text: `Play with me! Room code: ${NET.code}`, url: text }); return ''; } catch (e) { if (e.name === 'AbortError') return ''; } }
  try { await navigator.clipboard.writeText(text); return 'Copied!'; } catch { return 'Send the code'; }
}
export function fromLink() { const code = cleanCode((location.hash.match(/room=([a-z0-9]{5})/i) || [])[1]); if (code.length === 5 && !NET.role) openJoin(code, save.name ? 'You’re invited! Press Join room.' : 'You’re invited! Type your name, then press Join room.'); }
addEventListener('hashchange', fromLink);
addEventListener('pagehide', goodbye);
export { KINDS_OF_PLAY, PLACE_KEYS, R, pick };
