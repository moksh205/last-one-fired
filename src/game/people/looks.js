// Who is who: names and looks for you, your friends and the bots.
import { CHARACTERS } from './characters.js';
import { HATS_BY_LEVEL, save, myHat } from '../core/save.js';
import { clamp, pick, R, shuffle } from '../core/util.js';
import { cleanName } from '../net/text.js';
import { dressUp, roleLook } from './costumes.js';
import { theme } from '../core/theme.js';
import { S } from '../core/state.js';

const SKIN = ['#f6c9a0', '#8d5a3b', '#e9b083', '#c98a5e', '#ffd9b8', '#6f4530'];
export const BOTS = [['Gary, Sales', 0, '#3d7fe0', '#5b3a22', 'bald'], ['Brenda, HR', 1, '#e0559a', '#1d1a1a', 'bun'], ['Todd, Marketing', 4, '#8a5be0', '#d98a35', 'quiff'], ['Priya, Finance', 3, '#f08a24', '#1d1a1a', 'long'], ['Kevin, IT', 0, '#4aa84a', '#3b2616', 'curly'], ['Linda, Legal', 4, '#d9423f', '#e8c56a', 'long'], ['Marcus, Security', 5, '#56657d', '#1d1a1a', 'short'], ['Doris, Reception', 2, '#33b3c4', '#cfd3d8', 'bun'], ['Steve', 1, '#c7a43a', '#1d1a1a', 'short'], ['Also Steve', 0, '#c7a43a', '#5b3a22', 'short']]
  .map(([name, s, shirt, hair, style], i) => ({ name, skin: SKIN[s], shirt, hair, style, tie: i % 2 ? '#1d2433' : '#ffd84d', pants: i % 3 ? '#2b3444' : '#6b5a48', id: 'b' + i }));

// Friends who pick the same person still get their own shirt, skin and hair.
const SHIRTS = ['#fdfcf8', '#4aa3ff', '#59d98e', '#ff8a3a', '#b77bff', '#ff5fa2', '#ffd84d', '#33b3c4'], HAIRS = ['quiff', 'curly', 'long', 'short', 'bun', 'quiff', 'curly', 'short'], HAIR_COLORS = ['#7a3f1d', '#1d1a1a', '#e8c56a', '#3b2616', '#d98a35', '#1d1a1a', '#cfd3d8', '#5b3a22'];
export function lookOf(key = save.outfit, hat = myHat(), k = 0) {
  const o = Object.hasOwn(CHARACTERS, key) ? key : 'classic', { name, rarity, price, ...style } = CHARACTERS[o];
  return { skin: SKIN[(2 + k) % 6], hair: HAIR_COLORS[k], style: HAIRS[k], ...style, ...(o === 'classic' ? { shirt: SHIRTS[k] } : {}), name: 'You', id: `${o}${hat}/${k}`, hat: HATS_BY_LEVEL[hat][0] };
}
export const safeKey = key => (Object.hasOwn(CHARACTERS, key) ? key : 'classic');

// Seats: a person is { o: character, h: hat, n: name, k: colour }, a bot is { b: number, o: character or '' }, an empty chair is null.
export function newBots(count) {
  const keys = shuffle(Object.keys(CHARACTERS).filter(k => k !== 'classic'));
  return shuffle(BOTS.map((l, i) => i)).slice(0, count).map((b, i) => ({ b, o: R() < .72 ? keys[i] : '' }));
}
export function dress(f, s, mine, tint) {
  f.empty = !s; f.human = !!s && s.b === undefined; f.guest = null; f.crook = false;
  if (!s) return;
  f.crook = !!s.c; f.role = ''; const bot = f.human ? null : BOTS[clamp(s.b | 0, 0, BOTS.length - 1)]; if (f.crook) return cast(f, 'crook');
  const look = dressUp(f.human ? lookOf(s.o, clamp(s.h | 0, 0, HATS_BY_LEVEL.length - 1), clamp(s.k | 0, 0, 7)) : s.o ? { ...lookOf(s.o, 0, (s.b | 0) % 8), id: 'c' + s.o + s.b } : bot, tint);
  if (f.look.id !== look.id) f.restyle(look);
  f.name = mine ? cleanName(s.n || save.name) || 'You' : f.human ? cleanName(s.n) || 'Guest' : bot.name;
}
export const colorOf = f => { const c = f.look.tag || f.look.shirt; return c === '#fdfcf8' ? '#ffffff' : c; };
// Bots are called things like "Gary, Sales". People keep their whole name.
export const shortName = f => (f.human ? f.name : f.name.split(',')[0]);
export const anyBot = () => pick(BOTS);

// The people of the missions: robbers, a thief, a merchant and the two bosses.
export function cast(f, role) {
  const world = theme.key === 'gold' ? 'gold' : 'hero', id = `${world}-${role}-${role === 'crook' ? S_INDEX(f) % 3 : 0}`; if (f.look.id !== id) { const look = roleLook(world, role, S_INDEX(f) % 3); f.restyle({ ...look, id }); if (f.state === 'out') f.hide(); } f.role = role; f.name = NAMES[world][role] || 'Robber'; f.crook = true;
}
const NAMES = { hero: { crook: 'Robber', thief: 'Bag Thief', boss: 'Dr. Deadline' }, gold: { crook: 'Bandit', thief: 'Runner', merchant: 'Merchant', boss: 'Tax Collector' } };
const S_INDEX = f => Math.max(0, S.all.indexOf(f));
