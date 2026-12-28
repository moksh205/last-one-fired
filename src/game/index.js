// The door between React and the game. Components only call what is exported here.
import { audio, sfx } from './core/audio.js';
import { G, S, NET } from './core/state.js';
import { save, store, level, myHat, HATS_BY_LEVEL } from './core/save.js';
import { setUi, getUi } from './core/store.js';
import * as stage from './core/stage3d.js';
import { listen } from './core/input.js';
import { Fighter } from './people/Fighter.js';
import { lookOf, BOTS } from './people/looks.js';
import { CHARACTERS, GUNS, CHUTE, FREE } from './people/characters.js';
import { mountLabels } from './labels.js';
import { hold } from './weapons.js';
import * as match from './match.js';
import * as room from './net/room.js';
import { startLoop, advance } from './loop.js';
import { jumpTo, moveCamera } from './camera.js';
import { PLACES } from './world/places.js';
import { safeKind, RULES } from './modes/index.js';
import { cleanName } from './net/text.js';
import { watchState } from './net/watch.js';
import { bits } from './core/stage3d.js';
import { setTheme } from './core/theme.js';
import { listenSpin, nudge, faceFront } from './core/spin.js';
import { dressUp } from './people/costumes.js';

let started = false;
export function boot(canvasBox, labelBox) {
  stage.mount(canvasBox);
  if (!started) S.all = [lookOf(), ...BOTS.slice(0, 7)].map(l => new Fighter(stage.scene, l));
  mountLabels(labelBox); if (started) return; started = true;
  S.me = S.all[0]; for (const k of FREE) if (!save.own.includes(k)) save.own.push(k); save.kind = safeKind(save.kind); store();
  audio.mix(save.music, save.effects); setTheme(RULES[save.kind]?.theme); match.openMenu(); moveCamera(9);
  listen({ pause, sound: toggleSound }); listenSpin(canvasBox);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.state === 'play' && !G.paused && !NET.role) pause(); else audio.pause(true); } else if (!G.paused) audio.pause(false); });
  startLoop(); room.fromLink();
  if (/dev/.test(location.hash)) window.__lof = { G, S, NET, save, match, room, stage, world: stage.world, advance, getUi, setUi, RULES, watchState, Fighter, lookOf, CHARACTERS };
}

/* ---------- Menu ---------- */
export const play = () => match.startRound();
export function toggleSound() { save.sound = !save.sound; audio.set(save.sound); store(); }
export function openModes() { sfx.click(); setUi({ modes: true }); }
export function closeModes() { sfx.click(); setUi({ modes: false }); }
export function pickMode(kind) { if (NET.role) room.changeRoom({ kind }); else { sfx.click(); save.kind = safeKind(kind); store(); match.newLook(); } setUi({ modes: false }); }
const SPOTS = ['auto', ...Object.keys(PLACES)];
export function turnPlace(d) { if (NET.role) return room.changeRoom({ turn: d }); sfx.click(); save.place = SPOTS[(SPOTS.indexOf(save.place) + d + SPOTS.length) % SPOTS.length]; store(); match.backdrop(save.place); }
export const placeInfo = key => (Object.hasOwn(PLACES, key) ? { name: PLACES[key].name, text: PLACES[key].danger } : { name: 'Surprise me', text: 'A random place each round' });

export function openSheet(sheet) { sfx.click(); setUi({ sheet }); }
export function closeSheet() { sfx.click(); setUi({ sheet: '' }); }
export function setGraphics(gfx) { if (gfx === save.gfx) return; save.gfx = gfx; store(); location.reload(); } // shapes are built once, at the start
export function setLevel(key, value) { save[key] = value; store(); audio.mix(save.music, save.effects); audio.start(); audio.set(save.sound); sfx.coin(); }
export function toggleShake() { sfx.click(); save.shake = !save.shake; store(); }
export function toggleFps() { sfx.click(); save.fps = !save.fps; store(); }
export function openName() { sfx.click(); setUi({ naming: true }); }
export function closeName() { sfx.click(); setUi({ naming: false }); }
export function saveName(name) { save.name = cleanName(name); store(); closeName(); }

/* ---------- During and after a round ---------- */
export function pause() {
  const { screen, stop } = getUi(); if (screen !== 'hud' && !stop) return;
  if (!NET.role) { G.paused = !stop; audio.pause(!stop); } sfx.click(); setUi({ stop: !stop });
}
export function quit() { sfx.click(); G.paused = false; audio.pause(false); if (NET.role) room.leaveRoom(); else match.openMenu(); }
export function goHome() { if (NET.role === 'host') room.toRoom(); else quit(); }
export const { beg, acceptIt } = match;
export const { openJoin, closeJoin, makeRoom, joinRoom, leaveRoom, changeRoom, invite, canLink } = room;
export const click = () => sfx.click();
export const { toggleFull, canFull } = stage;

/* ---------- Characters, hats and weapons ---------- */
export function openShop() { audio.start(); audio.set(save.sound); sfx.click(); faceFront(); match.standBy('shop'); jumpTo(-2, 5, 14); setUi({ screen: 'shop' }); }
export { nudge };
export function closeShop() { sfx.click(); faceFront(); match.openMenu(); }
export function tryOn(tab, key) {
  sfx.click(); hold(S.me, null);
  if (tab === 'people') { if (save.own.includes(key)) { save.outfit = key; store(); } S.me.restyle(dressUp(lookOf(key))); }
  else if (tab === 'hats') { if (key <= level()) { save.hat = key; store(); } S.me.restyle(dressUp(lookOf(save.outfit, key))); }
  else if (GUNS[key]) hold(S.me, key);
}
export function resetLook() { hold(S.me, null); S.me.restyle(dressUp(lookOf())); }
export function buy(tab, key) {
  const item = tab === 'people' ? CHARACTERS[key] : GUNS[key] || CHUTE; if (!item || save.coins < item.price) return sfx.no();
  save.coins -= item.price; if (tab === 'people') { save.own.push(key); save.outfit = key; } else if (key === 'chute') save.chutes++; else save.guns.push(key);
  store(); sfx.coin(); const c = S.me.centre; bits.burst(c.x, 2.4, c.z, 34, ['#ffd84d', '#ff5fa2', '#4aa3ff', '#59d98e'], { speed: 4, up: 7, size: .16, life: 1.6, grav: 9 });
}
export { CHARACTERS, GUNS, CHUTE, HATS_BY_LEVEL, myHat, level };
