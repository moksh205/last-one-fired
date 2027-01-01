// The modes you can pick, and the rules behind each one.
//   jump: the big button jumps instead of hitting. stress: hits build up stress.
//   survive: the last one standing wins.
//   fpp: seen through your own eyes, with mouse or thumb aiming.
//   drive: a mode that handles all buttons itself, see squad.js.
//   race: first to the end wins. theme: changes the look of the whole game, see core/theme.js.
import { brawl, duck } from './brawl.js';
import { race, hill } from './race.js';
import { says } from './says.js';
import { floor } from './floor.js';
import { ball } from './football.js';
import { shoot } from './shoot.js';
import { palace, night } from './trail.js';
import { hero, gold } from './open.js';
import { squad } from './squad.js';
import { inbox } from './inbox.js';

export const RULES = { brawl, race, says, floor, ball, shoot, duck, hill, palace, night, hero, gold, squad, inbox };
export const MODES = {
  squad: { name: 'Shift Wars', text: 'First person, 4 against 4. Buy gear, set the clock, win rounds.', color: 'pur', icon: 'squad', team: true },
  hero: { name: 'Hero City', text: 'Open world. Swing between towers, stop crimes, do missions.', color: 'red', icon: 'hero', open: true },
  gold: { name: 'Golden City', text: 'Open world. Climb towers, leap into hay, sneak past guards.', color: 'yel', icon: 'gold', open: true },
  palace: { name: 'Sand Palace', text: 'Run on walls, dodge blades, turn back time.', color: 'orange', icon: 'dome', quest: true },
  night: { name: 'Night Rooftops', text: 'Sneak past guards and leap off the tower.', color: 'purple', icon: 'moon', quest: true },
  brawl: { name: 'Rooftop Rumble', text: 'Knock rivals off the roof. Last one standing wins.', color: 'red', icon: 'fist' },
  inbox: { name: 'Inbox Panic', text: 'Grab files and race to a moving inbox. Most points before the deadline wins.', color: 'teal', icon: 'inbox' },
  race: { name: 'Rush Hour', text: 'Race over the obstacles and clock out first.', color: 'blue', icon: 'flag' },
  says: { name: 'Boss Says', text: 'Stand on the right color before the floor drops.', color: 'pink', icon: 'speaker' },
  floor: { name: 'Shaky Floor', text: 'Tiles fall after you step on them. Keep moving.', color: 'orange', icon: 'tiles' },
  ball: { name: 'Office Football', text: 'Two teams, one giant ball. Three goals win.', color: 'green', icon: 'ball' },
  shoot: { name: 'Staple Shootout', text: 'First person. Staple everyone out of a job.', color: 'yel', icon: 'aim' },
  duck: { name: 'Duck Fight', text: 'Everyone gets a giant duck. Bonk them off.', color: 'orange', icon: 'duck' },
  hill: { name: 'Donut Hill', text: 'Race uphill while giant donuts roll at you.', color: 'pink', icon: 'donut' },
  cup: { name: 'Full Shift', text: 'Qualify across a rotating lineup and win the final.', color: 'purple', icon: 'cup' }
};
export const KINDS_OF_PLAY = Object.keys(MODES);
export const safeKind = k => (Object.hasOwn(MODES, k) ? k : 'brawl');
