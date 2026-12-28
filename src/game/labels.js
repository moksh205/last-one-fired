// Names, stress bars, speech bubbles and stamps that follow people around the screen.
import * as THREE from 'three';
import { G, S, NET } from './core/state.js';
import { camera, view } from './core/stage3d.js';
import { dom, getUi } from './core/store.js';
import { clamp } from './core/util.js';
import { RULES } from './modes/index.js';
import { shortName } from './people/looks.js';

const V = new THREE.Vector3();
let over = null, talk = [], tags = [];

export function mountLabels(box) {
  over = box; over.textContent = ''; talk = [];
  tags = S.all.map(() => { const el = document.createElement('div'); el.className = 'tag'; el.innerHTML = '<span><b></b><em></em><i><u></u></i></span>'; el.hidden = true; over.append(el); return el; });
}
function place(el, x, y, z) {
  V.set(x, y, z).project(camera);
  const ok = V.z < 1 && Math.abs(V.x) < 1.15 && Math.abs(V.y) < 1.2;
  el.style.visibility = ok ? 'visible' : 'hidden';
  if (ok) el.style.transform = `translate(${(((V.x + 1) / 2) * view.w).toFixed(1)}px,${(((1 - V.y) / 2) * view.h).toFixed(1)}px)`;
}
function word(cls, text) { const el = document.createElement('div'); el.className = cls; el.innerHTML = '<span></span>'; el.firstChild.textContent = text; over.append(el); return el; }

export function bubble(f, text) {
  if (!over || (f === S.me && S.eyes)) return;
  talk = talk.filter(t => t.f !== f || (t.el.remove(), false));
  if (talk.length > (view.h < 480 ? 2 : 3)) talk.shift().el.remove();
  talk.push({ f, el: word('say', text), t: 1.9 });
}
export function stampAt(text, cls, c) { if (over) talk.push({ at: new THREE.Vector3(c.x, clamp(c.y, 1, 20) + 1, c.z), el: word('stamp ' + cls, text), t: 1.4 }); }
export function clearLabels() { talk.forEach(t => t.el.remove()); talk = []; }

let felt = 0;
const stressColor = n => (n > 75 ? '#ff3d5a' : n > 40 ? '#ffb020' : '#2ed16b');
export function labels(dt) {
  if (!over) return;
  talk = talk.filter(t => {
    t.t -= dt; if (t.t <= 0) { t.el.remove(); return false; }
    if (t.f) { const c = t.f.centre; place(t.el, c.x, c.y + 1.75, c.z); } else place(t.el, t.at.x, t.at.y, t.at.z);
    return true;
  });
  const idle = G.state === 'menu', rule = RULES[G.kind], stress = !idle && rule.stress;
  S.all.forEach((f, i) => {
    const el = tags[i], show = f.alive && !f.empty && !(f === S.me && S.eyes) && (idle || !rule.tag || rule.tag(f)) && G.state !== 'shop' && (!idle || (NET.list.length > 0 && getUi().screen === 'room' && !getUi().modes));
    el.hidden = !show; if (!show) return;
    const c = f.centre; place(el, c.x, c.y + 1.72, c.z);
    const key = [f.name, f.human, f.note, idle, stress, f.team].join('|');
    if (el.key !== key) {
      el.key = key; el.querySelector('b').textContent = shortName(f); el.querySelector('em').textContent = f.note || '';
      el.className = ['tag', f === S.me && 'me', f.human && f !== S.me && 'pal', idle && 'idle', !stress && 'plain', f.team < 2 && !idle && 'team' + f.team].filter(Boolean).join(' ');
    }
    if (stress) { const u = el.querySelector('u'); u.style.width = f.stress + '%'; u.style.background = stressColor(f.stress); }
  });
  const me = S.me;
  if (dom.cross) dom.cross.style.display = S.eyes ? '' : 'none';
  if (S.eyes && me.stress > felt + 1) dom.hurt?.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 450 }); // red edges when you are hit
  felt = me.stress;
  if (dom.stress) { dom.stress.style.width = me.stress + '%'; dom.stress.style.background = stressColor(me.stress); }
  if (dom.stressNumber) dom.stressNumber.textContent = Math.round(me.stress) + '%';
  if (dom.dive) dom.dive.style.setProperty('--cd', clamp(me.diveCd / 1.7, 0, 1));
}
