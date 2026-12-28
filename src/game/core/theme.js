// The look of the whole game. Picking an adventure mode changes the colors, letters, sky, clothes,
// words and music everywhere, and picking an office mode changes them back.
import { audio } from './audio.js';
import { setUi } from './store.js';
import { TITLES } from './save.js';
import { LINES } from '../fx.js';

export const THEMES = {
  squad: {
    logo: ['Shift', 'Wars'], sub: 'Last One Fired', place: 'Map: The Depot', bar: '#141a3a', fonts: ['700 40px "Chakra Petch"'],
    count: 'Gear up!', pause: 'Time out', back: 'Back to the fight', leave: 'Leave the match', out: 'on the floor', play: 'Clock in', won: 'Your team wins!', gems: ['point', 'points'],
    titles: ['Rookie', 'Temp', 'Guard', 'Shift Leader', 'Point Runner', 'Clock Breaker', 'Night Captain', 'Legend of the Depot'],
    lines: { hit: ['Ow!', 'Cover me!', 'I need a break!', 'Who is shooting?!'], got: ['Clocked out!', 'Shift over!', 'Next!'] }
  },
  hero: {
    logo: ['Hero', 'City'], sub: 'Last One Fired', place: 'Open world. A big city in the sun', bar: '#1f7fe0', fonts: ['40px Bangers'],
    count: 'City time!', pause: 'Hero break', back: 'Back to the city', leave: 'Leave the city', out: 'heroes', play: 'Fly out', won: 'You saved the day!', gems: ['robber', 'robbers'],
    find: 'Lost letter', guide: 'Dana, Dispatch', hello: 'Good morning, hero! This city needs you. Walk into a light to start a mission, and climb the masts to open the map.', again: 'Welcome back, hero! The city missed you.',
    titles: ['Sidekick', 'Helper', 'Street Hero', 'Roof Hero', 'Cape Captain', 'City Star', 'Super Worker', 'Legend of the City'],
    lines: { hit: ['My cape!', 'Not the mask!', 'Ow, my hero back!', 'I have a meeting!', 'That tickles! No. Ouch.'], got: ['Justice is served!', 'Clocked out!', 'Return to sender!', 'Hero hour!'] }
  },
  gold: { // the same colors and letters as the palace
    base: 'palace', logo: ['Golden', 'City'], sub: 'Last One Fired', place: 'Open world. A desert city of roofs', bar: '#127f9c', fonts: ['40px Rakkas', '700 16px "El Messiri"'],
    count: 'Up to the roofs!', pause: 'Tea break', back: 'Back to the roofs', leave: 'Leave the city', out: 'on the roofs', play: 'Enter', won: 'The city is free!', gems: ['bandit', 'bandits'],
    find: 'Old coin', guide: 'Old Yusuf', hello: 'Welcome to the Golden City! Walk into a light to start a mission. Climb the tall towers to open the map, and use the hay to come down.', again: 'You are back! The roofs are still warm.',
    titles: ['Street Kid', 'Water Carrier', 'Roof Cat', 'Tower Climber', 'Falcon', 'Shadow of the Market', 'Friend of the City', 'Legend of the Roofs'],
    lines: { hit: ['My turban!', 'I had a map!', 'Ow, my sandals!', 'Sand. Everywhere.'], got: ['For the city!', 'Too slow!', 'Sand in your eyes!'] }
  },
  palace: {
    logo: ['Sand', 'Palace'], sub: 'Last One Fired', place: 'A desert at sunset', bar: '#127f9c', fonts: ['40px Rakkas', '700 16px "El Messiri"'],
    count: 'Run!', pause: 'Water break', back: 'Keep running', leave: 'Leave the palace', out: 'still running', play: 'Enter',
    won: 'You escaped the palace!', wonText: 'The gate closed right behind you.', gems: ['ruby', 'rubies'], keep: 'Hourglasses',
    titles: ['Street Kid', 'Water Carrier', 'Lamp Lighter', 'Acrobat', 'Treasure Hunter', 'Palace Guard', 'Grand Vizier', 'Ruler of the Sands'],
    lines: { hit: ['My turban!', 'Who built this?!', 'Ow, my sandals!', 'I had a map!', 'Sand. Everywhere.', 'That was sharp!'], got: ['Out of my way!', 'Sand in your eyes!', 'Too slow!'] }
  },
  night: {
    logo: ['Night', 'Rooftops'], sub: 'Last One Fired', place: 'An old town at night', bar: '#0a1030', fonts: ['700 40px "Grenze Gotisch"', '600 16px Grenze'],
    count: 'Go quietly!', pause: 'Hide for a moment', back: 'Back to the roofs', leave: 'Slip away', out: 'on the roofs', play: 'Sneak in',
    won: 'You reached the hideout!', wonText: 'Nobody saw a thing.', gems: ['coin purse', 'coin purses'], keep: 'Smoke bombs',
    titles: ['Pickpocket', 'Lookout', 'Roof Runner', 'Lock Picker', 'Shadow', 'Night Fox', 'Guild Captain', 'Legend of the Roofs'],
    lines: { hit: ['Shhh! Ow!', 'My hood!', 'That was loud!', 'I meant to do that!', 'Not the lantern!'], got: ['You saw nothing!', 'Shadow move!', 'Shhh!'] }
  }
};
export const theme = { now: '', key: '' }; // now: the look, key: the world. '' is the office
export const words = () => THEMES[theme.key] || null;

let office = null;
export function setTheme(key) {
  const next = Object.hasOwn(THEMES, key) ? key : ''; if (next === theme.key) return false;
  theme.key = next; theme.now = THEMES[next]?.base || next; const T = words(), OFFICE = (office ||= { titles: [...TITLES], hit: LINES.hit, got: LINES.got });
  TITLES.splice(0, 8, ...(T?.titles || OFFICE.titles)); LINES.hit = T?.lines.hit || OFFICE.hit; LINES.got = T?.lines.got || OFFICE.got; // everything reads these lists
  document.documentElement.dataset.theme = theme.now || 'office';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', T?.bar || '#1f9bff');
  if (T) for (const f of T.fonts) document.fonts?.load(f); // the gates on the course are painted with them
  audio.mood(theme.now); setUi({ theme: next, wipe: Math.random() });
  return true;
}
