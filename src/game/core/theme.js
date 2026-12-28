// The look of the whole game. Picking an adventure mode changes the colors, letters, sky, clothes,
// words and music everywhere, and picking an office mode changes them back.
import { audio } from './audio.js';
import { setUi } from './store.js';
import { TITLES } from './save.js';
import { LINES } from '../fx.js';

export const THEMES = {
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
export const theme = { now: '' }; // '' is the office
export const words = () => THEMES[theme.now] || null;

let office = null;
export function setTheme(key) {
  const next = Object.hasOwn(THEMES, key) ? key : ''; if (next === theme.now) return false;
  theme.now = next; const T = words(), OFFICE = (office ||= { titles: [...TITLES], hit: LINES.hit, got: LINES.got });
  TITLES.splice(0, 8, ...(T?.titles || OFFICE.titles)); LINES.hit = T?.lines.hit || OFFICE.hit; LINES.got = T?.lines.got || OFFICE.got; // everything reads these lists
  document.documentElement.dataset.theme = next || 'office';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', T?.bar || '#1f9bff');
  if (T) for (const f of T.fonts) document.fonts?.load(f); // the gates on the course are painted with them
  audio.mood(next); setUi({ theme: next, wipe: Math.random() });
  return true;
}
