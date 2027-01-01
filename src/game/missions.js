// Two missions a day and a bigger one each week, on top of the daily challenge.
// on: what counts. 'round' is any finished round, 'fire' is a co-worker you knocked off.
import { save, store } from './core/save.js';
import { dayNo } from './people/characters.js';

const DAILY = [
  { text: 'Play 3 rounds', goal: 3, on: 'round' },
  { text: 'Knock out 4 rivals', goal: 4, on: 'fire' },
  { text: 'Finish in the top 3 twice', goal: 2, on: 'round', ok: r => r.place <= 3 },
  { text: 'Win 2 rounds', goal: 2, on: 'round', ok: r => r.won },
  { text: 'Play 2 games of Office Football', goal: 2, on: 'round', ok: r => r.kind === 'ball' },
  { text: 'Play 2 races of Rush Hour', goal: 2, on: 'round', ok: r => r.kind === 'race' },
  { text: 'Play a Full Shift', goal: 1, on: 'round', ok: r => r.kind === 'cup' }
];
const WEEKLY = [
  { text: 'Play 20 rounds', goal: 20, on: 'round' },
  { text: 'Win 8 rounds', goal: 8, on: 'round', ok: r => r.won },
  { text: 'Knock out 25 rivals', goal: 25, on: 'fire' }
];
const PAY = { day: 30, week: 150 };
const weekNo = () => Math.floor((dayNo() + 3) / 7); // weeks start on Monday

// This day's and week's missions with how far you are. Reads only.
export function missions() {
  const day = dayNo(), week = weekNo(), m = save.missions || {}, n = DAILY.length, a = day % n, b = (a + 1 + (day % (n - 1))) % n;
  const row = (q, slot, reward, fresh) => {
    const count = fresh ? Number(m[slot]) : 0;
    const have = Number.isFinite(count) ? Math.max(0, Math.min(q.goal, Math.floor(count))) : 0;
    return { ...q, slot, reward, have };
  };
  return [row(DAILY[a], 'first', PAY.day, m.day === day), row(DAILY[b], 'second', PAY.day, m.day === day), row(WEEKLY[week % WEEKLY.length], 'weekly', PAY.week, m.week === week)];
}
let earned = 0;
export function track(on, r = {}) {
  const list = missions(), m = { day: dayNo(), week: weekNo() };
  for (const q of list) {
    m[q.slot] = q.have;
    if (q.on !== on || q.have >= q.goal || (q.ok && !q.ok(r))) continue;
    if (++m[q.slot] === q.goal) { save.coins += q.reward; earned += q.reward; }
  }
  save.missions = m; store();
}
// Coins from missions since the last results screen.
export function collect() { const n = earned; earned = 0; return n; }
