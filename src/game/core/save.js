// Progress, kept in the browser.
import { setUi } from './store.js';

export const NEED = [0, 120, 300, 550, 900, 1400, 2100, 3000];
export const HATS_BY_LEVEL = [
  ['none', 'No hat', '#eaf1ff'], ['party', 'Party hat', '#ff5fa2'], ['mug', 'Coffee mug', '#ffffff'], ['cone', 'Traffic cone', '#ff7a1a'],
  ['headset', 'Headset', '#1d2433'], ['plant', 'Desk plant', '#3f9b4b'], ['tophat', 'Top hat', '#3a4558'], ['crown', 'Crown', '#ffc928']
];
export const EASY = .65, BRUTAL = 1.2;

export const save = {
  xp: 0, hat: 0, wins: 0, rounds: 0, sound: true, coins: 50, own: ['classic'], outfit: 'classic', guns: [], chutes: 0,
  place: 'auto', kind: 'brawl', dayDone: 0, streak: 0, skill: .88, hard: 1, name: '', seen: [], fired: 0, gfx: 'auto', music: 1, effects: 1, shake: true, aim: 1, power: 'smoke', fps: false, missions: null, city: null
};
try {
  const stored = JSON.parse(localStorage.getItem('lof1') || '{}');
  if (stored && typeof stored === 'object') {
    for (const [key, fallback] of Object.entries(save)) {
      const value = stored[key];
      if (Array.isArray(fallback)) {
        if (Array.isArray(value)) save[key] = value.filter(item => typeof item === 'string');
      } else if (typeof fallback === 'number') {
        if (Number.isFinite(value) && value >= 0) save[key] = key === 'hat' ? Math.floor(value) : value;
      } else if (fallback === null) {
        if (value && typeof value === 'object' && !Array.isArray(value)) save[key] = value;
      } else if (typeof value === typeof fallback) save[key] = value;
    }
  }
} catch { /* A blocked or unreadable save starts with the defaults. */ }

export function store() {
  try { localStorage.setItem('lof1', JSON.stringify(save)); } catch { /* private mode */ }
  setUi({ save: { ...save } });
}
export const levelOf = xp => NEED.reduce((n, x, i) => (xp >= x ? i : n), 0);
export const level = () => levelOf(save.xp);
export const myHat = () => Math.min(save.hat, level());

// The saved XP thresholds also unlock wardrobe items.
export function progress(xp) {
  const l = levelOf(xp), n = NEED[l + 1];
  return { level: l + 1, percent: n ? ((xp - NEED[l]) / (n - NEED[l])) * 100 : 100, text: n ? `${Math.ceil(n - xp)} XP to next level` : 'All level rewards unlocked' };
}
setUi({ save: { ...save } });
