// Playing with friends: making a room, joining one, and what the host and the friends tell each other.
import { Host, Guest, MAX } from './peer.js';
import { checkRelay } from './relay.js';
import { cleanCode, cleanName } from './text.js';
import { pack, unpackKeys, KINDS, STATES } from './snapshot.js';
import { startWatching, picture, stopWatching } from './watch.js';
import { audio, sfx } from '../core/audio.js';
import { G, S, NET, seat } from '../core/state.js';
import { save, store, myHat, HATS_BY_LEVEL } from '../core/save.js';
import { setUi, getUi } from '../core/store.js';
import { world, goFull } from '../core/stage3d.js';
import { clamp, R, pick, ord } from '../core/util.js';
import { note, act, firedNews, doneNews, big } from '../fx.js';
import { WARN, FALLING } from '../world/World.js';
import { isScene } from '../world/scenes.js';
import { PLACES } from '../world/places.js';
import { safeKey, colorOf, newBots } from '../people/looks.js';
import { RULES, KINDS_OF_PLAY, safeKind } from '../modes/index.js';
import { track } from '../missions.js';
import { begin, onStage, standBy, openMenu, backdrop, newLook, results, showBoard, settle, remove } from '../match.js';
import { advance } from '../loop.js';

const WHY = {
  missing: 'No room has that code. Check it, or ask your friend for a new one.', full: 'That room is full. Eight people is the limit.',
  version: 'You and your friend have different versions. Both of you should refresh the page.', blocked: 'I found the room, but could not connect to it. Press Join room again. If it still fails, use the same Wi-Fi as your friend.',
  closed: 'The room closed. Ask your friend for a new code.', 'browser-incompatible': 'This browser can’t play online. Try Chrome, Edge, Firefox or Safari.', slow: 'I can’t reach the room service. Check your internet, then try again.'
};
const PLACE_KEYS = ['auto', ...Object.keys(PLACES)], WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const players = () => [NET.self, ...NET.host.guests].slice(0, MAX);

/* ---------- The "Play with friends" box ---------- */
const busy = (msg, wait = false) => setUi({ join: { ...getUi().join, msg, wait } });
export function openJoin(code = '', msg = '') { setUi({ join: { code, msg, wait: false }, naming: false, sheet: '' }); checkRelay().then(relay => setUi({ relay })); }
export function closeJoin() { sfx.click(); setUi({ join: null }); if (NET.role && !NET.list.length) leaveRoom(); }
function useName(name) {
  const n = cleanName(name); if (!n) { busy('Type your name first.'); return false; }
  save.name = n; store(); audio.start(); audio.set(save.sound); return true;
}

/* ---------- The host ---------- */
const wear = () => Object.assign(NET.self, { outfit: save.outfit, hat: myHat() });
export async function makeRoom(name) {
  if (!useName(name)) return;
  const h = (NET.host = new Host({ join: joined, leave: left, input: heard })); goFull();
  Object.assign(NET, { role: 'host', bots: true, place: 'auto', kind: save.kind, self: { name: save.name, k: 0, wins: 0, id: 0, seat: -1 } }); wear(); busy('Making your room…', true);
  try { NET.code = await h.open(); if (NET.host !== h) return h.close(); keepTicking(); sfx.coin(); setUi({ join: null }); sendLobby(); }
  catch (e) { if (NET.host === h) { NET.host = null; NET.role = ''; busy(WHY[e.type || e.message] || WHY.slow); } }
}
function joined(g) {
  const used = players().filter(q => q !== g), base = g.name; let n = 2;
  while (used.some(q => q.name.toLowerCase() === g.name.toLowerCase())) g.name = `${base.slice(0, 10).trim()} ${n++}`;
  Object.assign(g, { outfit: safeKey(g.outfit), hat: clamp(g.hat | 0, 0, HATS_BY_LEVEL.length - 1), k: [1, 2, 3, 4, 5, 6, 7].find(k => !used.some(q => q.k === k)) || 1, seat: -1, n: 0, at: 0, inp: { x: 0, z: 0 } });
  sfx.pickup(); if (NET.live) note(`${g.name} joined. They play next round.`); sendLobby();
}
function left(g) {
  const f = NET.live && g.seat >= 0 ? S.all[g.seat] : null;
  if (f && f.guest === g) {
    note(`${g.name} left the game`);
    if (G.cup) { G.cup.seats[g.seat] = null; G.cup.out[g.seat] ??= 8; } // and does not come back next round
    remove(f); settle();
  }
  g.seat = -1; sendLobby();
}
function heard(g, b) {
  const i = unpackKeys(b); if (!i || g.seat < 0) return;
  const d = (i.n - g.n) & 65535; if (!d || d > 32768) return; // old news
  g.n = i.n; g.inp = i; g.at = performance.now(); if (i.hit) { g.tapA = true; g.tapAt = g.at; } if (i.dive) g.tapB = true; if (i.emote) g.tapE = i.emote;
}
// A friend's buttons. A quick tap counts even if it came and went between two ticks.
export function friendKeys(f) {
  const g = f.guest, now = performance.now(); if (!g || now - g.at > 1200) return { x: 0, z: 0 };
  const jump = RULES[G.kind].jump, i = { x: g.inp.x, z: g.inp.z, hit: g.inp.hit || g.tapA, dive: g.inp.dive || g.tapB, emote: g.tapE || 0, yaw: g.inp.yaw, pitch: g.inp.pitch }; g.tapE = 0;
  if (jump ? f.ground || now - g.tapAt > 150 : f.atkCd <= 0) g.tapA = false; if (f.diveCd <= 0) g.tapB = false; return i;
}
export function sendLobby() {
  if (NET.role !== 'host') return;
  NET.you = 0; NET.list = players().map(q => ({ n: q.name, w: q.wins, id: q.id, o: q.outfit, h: q.hat, k: q.k }));
  for (const g of NET.host.guests) g.link.say({ t: 'lobby', you: g.id, list: NET.list, place: NET.place, kind: NET.kind, bots: NET.bots, live: NET.live });
  drawRoom();
}
export function announce() { // a stage starts
  wear(); for (const g of NET.host.guests) if (g.seat >= 0) { S.all[g.seat].guest = S.all[g.seat].empty ? null : g; g.inp = { x: 0, z: 0 }; g.tapA = g.tapB = false; g.tapE = 0; g.link.say({ t: 'start', r: NET.round, seat: g.seat, place: world.key, kind: G.kind, seed: G.seed, seats: NET.seats, cup: G.cup && { n: G.cup.n, keep: G.cup.keep } }); }
  sendLobby();
}
export const tellBoard = b => { if (NET.role === 'host') for (const g of NET.host.guests) if (g.seat >= 0) g.link.say({ t: 'board', r: NET.round, b }); };
export function finishRoom(ending) {
  const rows = players().filter(q => q.seat >= 0).map(q => { const f = S.all[q.seat], p = f.place || 8; if (p === 1) q.wins++; return { s: q.seat, n: q.name, p, f: f.kills, c: colorOf(f) }; }).sort((a, b) => a.p - b.p), total = G.cup ? G.cup.seats.filter(Boolean).length : G.total;
  for (const g of NET.host.guests) if (g.seat >= 0) g.link.say({ t: 'end', r: NET.round, rows, total, ending });
  results({ won: S.me.place === 1, place: S.me.place || 8, total, ending, rows }); sendLobby();
}
export function toRoom() { sfx.click(); NET.live = false; for (const q of players()) q.seat = -1; stand(); sendLobby(); }
export function changeRoom(patch) {
  if (NET.role !== 'host') return; sfx.click();
  if (patch.turn) NET.place = PLACE_KEYS[(PLACE_KEYS.indexOf(NET.place) + patch.turn + PLACE_KEYS.length) % PLACE_KEYS.length];
  if (patch.kind) { NET.kind = safeKind(patch.kind); save.kind = NET.kind; store(); } if (patch.bots !== undefined) NET.bots = patch.bots; sendLobby();
}

let told = 0;
export function tellFriends() { // 30 pictures a second to every friend in the round
  const now = performance.now(); if (NET.role !== 'host' || now - told < 31) return; told = now;
  if (NET.ev.length) { for (const g of NET.host.guests) if (g.seat >= 0) g.link.say({ t: 'ev', r: NET.round, e: NET.ev }); NET.ev = []; }
  if (!NET.host.guests.length) return;
  const c = world.car, pos = m => ({ x: m.position.x, y: m.position.y, z: m.position.z, rx: m.rotation.x, ry: m.rotation.y, rz: m.rotation.z });
  NET.host.data(pack({
    round: NET.round, t: now, ct: G.ct, state: Math.max(0, STATES.indexOf(G.state)), ex: RULES[G.kind].extra?.() || [0, 0, 0], grid: !world.course, ball: G.ball,
    f: S.all.map(f => (f.hidden ? { s: 3, fl: 0 } : {
      s: f.state === 'up' ? 0 : f.state === 'down' ? 1 : 2, fl: (f.shield > 0 ? 1 : 0) | (f.spray > 0 ? 2 : 0) | (f.atk > 0 ? 4 : 0) | (f.done ? 8 : 0) | (f.guest && f.state === 'up' && !f.back ? 16 : 0),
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
  const code = cleanCode(text); if (!useName(name)) return; if (code.length < 5) return busy('The code has 5 letters or numbers.');
  const g = (NET.guest = new Guest({ text: hears, data: picture, lost: () => leaveRoom('You lost the connection to the room. You can join again with the same code.') }));
  Object.assign(NET, { role: 'guest', code, list: [], n: 0 }); goFull(); busy('Finding the room…', true);
  try { await g.join(code, { name: save.name, outfit: save.outfit, hat: myHat() }); if (NET.guest === g) { sfx.coin(); setUi({ join: null }); } }
  catch (e) { if (NET.guest === g) { NET.guest = null; NET.role = ''; NET.list = []; busy(WHY[e.message] || WHY.slow); } }
}
const object = q => q && typeof q === 'object';
function hears(m) {
  if (m.t === 'bye') return leaveRoom('The host closed the room.');
  if (m.t === 'lobby' && Array.isArray(m.list)) {
    Object.assign(NET, { you: m.you, list: m.list.filter(object).slice(0, MAX), place: PLACE_KEYS.includes(m.place) ? m.place : 'auto', kind: safeKind(m.kind), bots: !!m.bots, busy: !!m.live });
    if (!m.live && NET.live) { NET.live = false; stopWatching(); stand(); } drawRoom();
  } else if (m.t === 'start' && (Object.hasOwn(PLACES, m.place) || isScene(m.place)) && Object.hasOwn(RULES, m.kind) && Array.isArray(m.seats) && m.seats.length === 8 && Number.isInteger(m.seat) && m.seat >= 0 && m.seat < 8 && (m.seats[m.seat] || m.cup)) {
    Object.assign(NET, { live: true, round: m.r }); startWatching();
    const cup = object(m.cup) && Array.isArray(m.cup.keep) ? { n: clamp(m.cup.n | 0, 1, 3), keep: m.cup.keep.map(k => k | 0), out: {}, seats: m.seats } : null;
    begin({ kind: m.kind, place: m.place, seed: m.seed >>> 0, seats: m.seats.map(s => (object(s) ? s : null)), mine: m.seat, cup, remote: true }); onStage();
  } else if (!NET.live || m.r !== NET.round) return;
  else if (m.t === 'ev' && Array.isArray(m.e)) { for (const e of m.e.slice(0, 200)) if (Array.isArray(e)) act(e, heardNews); }
  else if (m.t === 'board' && object(m.b) && Array.isArray(m.b.rows)) showBoard({ n: clamp(m.b.n | 0, 1, 2), next: safeKind(m.b.next), rows: rowsOf(m.b.rows) });
  else if (m.t === 'end' && Array.isArray(m.rows)) {
    const rows = rowsOf(m.rows), mine = rows.find(q => q.s === seat(S.me)); if (!mine) return;
    S.me.kills = mine.f; results({ won: mine.p === 1, place: mine.p, total: clamp(m.total | 0, 1, 8), ending: String(m.ending || '').slice(0, 60), rows });
  }
}
const rowsOf = l => l.filter(object).slice(0, MAX).map(q => ({ s: q.s | 0, n: String(q.n || '').slice(0, 20), p: clamp(q.p | 0, 1, 8), f: clamp(q.f | 0, 0, 250), c: String(q.c), in: !!q.in }));
function heardNews(t, a, b, c) {
  const { all, me } = S;
  if (t === 'x') { if (all[a] && all[a] !== me) remove(all[a]); return; }
  if (t === 'f' && all[b]) { all[b].place = clamp(c | 0, 1, 8); firedNews(all[a] || null, all[b]); if (all[a] === me) { save.fired = (save.fired || 0) + 1; track('fire'); } }
  else if (t === 'd' && all[a]) { all[a].place = clamp(b | 0, 1, 8); if (all[a] === me) big(ord(me.place).toUpperCase() + '!', 'good'); doneNews(all[a]); }
}

/* ---------- The room screen ---------- */
// Everyone in the room stands on the main screen, you in the middle.
function stand() { standBy('menu'); NET.staged = JSON.stringify([NET.you, NET.list]); setUi({ screen: 'room', stop: false, end: null, board: null }); }
function drawRoom() {
  if (!NET.role || !NET.list.length) return;
  if (!NET.live && (NET.staged !== JSON.stringify([NET.you, NET.list]) || getUi().screen !== 'room')) stand();
  if (!NET.live) { newLook(); backdrop(NET.place); }
  setUi({ room: { role: NET.role, code: NET.code, list: NET.list.map(q => ({ ...q, n: cleanName(q.n) || 'Guest' })), you: NET.you, place: NET.place, kind: NET.kind, bots: NET.bots, busy: !!NET.busy } });
}
export function leaveRoom(msg = '') {
  NET.live = false; NET.host?.close(); NET.guest?.close(); Object.assign(NET, { host: null, guest: null, role: '', list: [], ev: [], staged: '', busy: false });
  ticker?.terminate(); ticker = null; world.remote = false; stopWatching(); openMenu(); if (msg) openJoin(NET.code, msg);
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
addEventListener('pagehide', () => { NET.host?.close(); NET.guest?.close(); });
export { KINDS_OF_PLAY, PLACE_KEYS, R, pick };
