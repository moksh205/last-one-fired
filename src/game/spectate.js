// Watching the others: once you are out, or have finished, the camera follows somebody else.
import { G, S, human } from './core/state.js';
import { world } from './core/stage3d.js';
import { setUi, getUi } from './core/store.js';
import { sfx } from './core/audio.js';
import { ord } from './core/util.js';
import { RULES } from './modes/index.js';
import { shortName, colorOf } from './people/looks.js';

let who = null, since = 0, gone = 0, shown = '';
const others = () => S.all.filter(f => f !== S.me && f.alive && !f.empty && !f.done && !f.dead && (!RULES[G.kind].watch || RULES[G.kind].watch(f))).sort((a, b) => human(b) - human(a)); // friends first
// Somebody new to watch: a friend if there is one, in a race the one who is furthest.
function best(list) { const pals = list.filter(human), l = pals.length ? pals : list; return (world.course ? [...l].sort((a, b) => a.pos.z - b.pos.z) : l)[0] || null; }
function follow(f, wide = false) {
  if (f !== S.seen && f && world.course && Math.abs((S.seen || S.me).pos.z - f.pos.z) > 16) S.cut = true; // too far to fly there
  who = f; S.seen = wide ? null : f; S.wide = wide; gone = 0;
}

export function spectate(dt) {
  const me = S.me, on = ['play', 'over'].includes(G.state) || (me.empty && G.state === 'count');
  if (['board', 'done'].includes(G.state) && since > 0) return tell(null);
  since = on && (me.empty || !me.alive || me.done) ? since + dt : 0;
  if (!since || since < (me.empty ? 0 : me.done ? 2.4 : 1.7)) { if (S.seen || S.wide) follow(null); return tell(null); } // first your own big moment
  const list = others(), lost = !list.includes(who);
  if (lost && !S.wide) { gone += dt; if ((!who || gone > 1.5) && list.length) follow(best(list)); }
  tell({ name: S.wide || !S.seen ? 'everyone' : shortName(S.seen), color: S.seen ? colorOf(S.seen) : '#ffffff', pal: human(S.seen), line: me.empty || !me.place ? 'You are out' : `You finished ${ord(me.place)}`, more: list.length + (world.course ? 0 : 1) > 1 });
}
const tell = w => { const key = JSON.stringify(w); if (key !== shown) { shown = key; setUi({ watch: w }); } };

// The arrows go through everybody who still plays, and then to a view of the whole floor.
export function watchNext(step) {
  if (!getUi().watch || getUi().stop) return false;
  const list = [...others(), ...(world.course ? [] : [null])]; if (!list.length) return true;
  const at = S.wide ? list.length - 1 : list.indexOf(who), f = list[((at < 0 ? (step > 0 ? -1 : 0) : at) + step + list.length) % list.length]; sfx.click(); follow(f, !f); return true;
}
