import { dayNo } from './people/characters.js';

// Each shift opens with a race, cuts the field in a survival game, then settles it in a brawl.
const SCHEDULE = [
  { name: 'Fire Drill', kinds: ['race', 'floor', 'brawl'] },
  { name: 'Duck Audit', kinds: ['hill', 'says', 'duck'] },
  { name: 'Safety Inspection', kinds: ['hill', 'floor', 'brawl'] },
  { name: 'Deadline Dash', kinds: ['race', 'inbox', 'duck'] }
];

export const todayShift = (day = dayNo()) => SCHEDULE[((day % SCHEDULE.length) + SCHEDULE.length) % SCHEDULE.length];
