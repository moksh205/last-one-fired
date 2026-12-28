// Everything on the screen while you play.
import { useEffect, useRef, useState } from 'react';
import { bind, useUi } from '../game/core/store.js';
import { press, stickHandlers, resetInput, turn } from '../game/core/input.js';
import { spotOf } from '../game/core/stage3d.js';
import { touch } from '../game/core/device.js';
import { RULES } from '../game/modes/index.js';
import { TEAMS } from '../game/modes/football.js';
import { ord } from '../game/core/util.js';
import { pause } from '../game/index.js';
import { THEMES } from '../game/core/theme.js';
import { Dive, Fist, Jump, Boot, Aim as Aim2, Hourglass, Smoke, Gem, Purse, Eye } from './Icons.jsx';

const clock = n => `${(n / 60) | 0}:${String(n % 60).padStart(2, '0')}`;

// The card in the top left corner.
function Count() {
  const { kind, left, faces, stage } = useUi(s => s.hud), info = useUi(s => s.info);
  if (kind === 'ball') return null;
  return (
    <div className="topl card">
      {RULES[kind].race ? <p><span className="d">{info?.rank ? ord(info.rank) : '–'}</span>of {info?.total || faces.length}</p> : <p><span className="d">{left}</span>still employed</p>}
      <div id="faces">{faces.map((f, i) => <i key={i} className={f.out ? 'x' : f.done ? 'ok' : ''} style={{ background: f.color }} />)}</div>
      {stage > 0 && <small>Round {stage} of 3</small>}
    </div>
  );
}
// The card in the top middle: what matters most in each mode.
function Middle() {
  const { kind, weapon, ammo, stress } = useUi(s => s.hud), info = useUi(s => s.info);
  if (stress) return <div className="botm card"><div><span className="d">{weapon}</span><span>{ammo}</span></div><div className="st"><span>Stress</span><span ref={bind('stressNumber')}>0%</span></div><span className="bar"><i ref={bind('stress')} /></span></div>;
  if (!info) return null;
  if (RULES[kind].race) return <div className="goal card track">{info.dots?.map(d => <i key={d.id} className={d.me ? 'me' : ''} style={{ left: d.at * 100 + '%', background: d.color }} />)}<b className="flag" />{info.limit > 0 && <span className="limit">{info.limit}s left</span>}</div>;
  if (kind === 'says') return <div className="goal card call"><span className="d"><i style={{ background: info.call.color }} />{info.call.text}</span><span className="bar"><i style={{ width: info.left * 100 + '%', background: info.call.color }} /></span></div>;
  if (kind === 'ball') return <div className="goal score">{[0, 1].map(t => <b key={t} className="d" style={{ background: TEAMS[t][1], order: t * 2 }}>{info.score[t]}{info.team === t && <small>You</small>}</b>)}<span className="card d" style={{ order: 1 }}>{info.last ? 'Last goal' : clock(info.left)}</span></div>;
  return <div className="goal card small"><span className="d">{info.text}</span></div>;
}
// Adventures: what you have left, what you collected, and the eye that opens when a guard notices you.
const EYES = { on: 'Someone is looking…', hot: 'Get out of the light!', safe: 'Hidden' };
function Quest() {
  const info = useUi(s => s.info), palace = useUi(s => s.theme) === 'palace', T = THEMES[palace ? 'palace' : 'night']; if (!info || info.gems === undefined) return null;
  const Kit = palace ? Hourglass : Smoke, Loot = palace ? Gem : Purse;
  return <>
    <div className="bag topl card"><span aria-label={`${T.keep}: ${info.kit}`}>{[0, 1, 2].map(i => <i key={i} className={i < info.kit ? '' : 'used'}><Kit /></i>)}</span><span aria-label={T.gems[1]}><Loot /><b className="d">{info.gems}</b></span></div>
    <div id="eye" className={info.eye} role="status">{info.eye && <><Eye safe={info.eye === 'safe'} /><small>{EYES[info.eye]}</small></>}</div>
  </>;
}
function Feed() {
  const feed = useUi(s => s.feed);
  return <div id="feed" role="log">{feed.map(n => <div key={n.id}>{n.parts.map((p, i) => <span key={i} className={p.cls || ''}>{p.t}</span>)}</div>)}</div>;
}
// Dragging turns your head, also while the thumb rests on the shoot button.
const spots = new Map();
const drag = {
  down: e => { spots.set(e.pointerId, spotOf(e)); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* old browser */ } },
  move: e => { const was = spots.get(e.pointerId); if (!was) return; const now = spotOf(e); spots.set(e.pointerId, now); turn((now[0] - was[0]) * .007, (now[1] - was[1]) * .005); },
  up: e => spots.delete(e.pointerId)
};
function Aim() {
  const locked = useUi(s => s.locked);
  return <>
    <div id="hurt" ref={bind('hurt')} />
    <div id="cross" ref={bind('cross')}><i /></div>
    {!locked && !touch && <p id="aimhint">Click to aim with the mouse</p>}
  </>;
}
function Thumbs() {
  const { primary, kick, fpp } = useUi(s => s.hud), knob = useRef(null), dot = useRef(null), pad = useRef(null);
  const handlers = useRef(null);
  useEffect(() => resetInput, []);
  handlers.current ||= stickHandlers((x, y, dx, dy) => {
    const on = x !== null; knob.current.hidden = !on; pad.current.classList.toggle('moving', on); if (!on) return;
    knob.current.style.left = x + 'px'; knob.current.style.top = y + 'px'; dot.current.style.transform = `translate(${dx * 66}%,${dy * 66}%)`;
  });
  const hold = name => { const off = e => { press(name, false); e.currentTarget.classList.remove('on'); }; return { onPointerDown: e => { e.preventDefault(); press(name, true); e.currentTarget.classList.add('on'); }, onPointerUp: off, onPointerCancel: off, onPointerLeave: off }; };
  const shot = hold('a'), aimShot = fpp && { onPointerDown: e => { shot.onPointerDown(e); drag.down(e); }, onPointerMove: drag.move, onPointerUp: e => { shot.onPointerUp(e); drag.up(e); }, onPointerCancel: e => { shot.onPointerCancel(e); drag.up(e); }, onPointerLeave: shot.onPointerLeave };
  return <>
    {fpp && <div id="look" onPointerDown={drag.down} onPointerMove={drag.move} onPointerUp={drag.up} onPointerCancel={drag.up} />}
    <div id="pad" ref={pad} {...handlers.current} /><div id="knob" ref={knob} hidden><i ref={dot} /></div>
    <button className="b tb blue" id="bDive" ref={bind('dive')} {...hold('b')}>{fpp ? <><Jump />Jump</> : <><Dive />Dive</>}</button>
    <button className={'b tb ' + (primary === 'jump' ? 'grn' : 'redb')} id="bHit" {...(aimShot || shot)}>{fpp ? <><Aim2 />Shoot</> : primary === 'jump' ? <><Jump />Jump</> : kick ? <><Boot />Kick</> : <><Fist />Hit</>}</button>
  </>;
}
function Emotes() {
  const [open, setOpen] = useState(false), playing = useUi(s => s.screen === 'hud' && !s.stop); // not on top of the pause menu
  if (!playing) return null;
  const pick = key => e => { e.preventDefault(); press(key, true); press(key, false); setOpen(false); };
  return (
    <div id="emotes">
      <button className="b" id="emote" aria-expanded={open} onPointerDown={e => { e.preventDefault(); setOpen(!open); }}>Emote</button>
      {open && <div>{['Wave', 'Dance', 'Laugh'].map((name, i) => <button key={name} className="b yel" onPointerDown={pick('e' + (i + 1))}>{name}<small>{i + 1}</small></button>)}</div>}
    </div>
  );
}
export default function Hud() {
  const { spec, online, fpp } = useUi(s => s.hud), tip = useUi(s => s.tip);
  return (
    <div id="hud" className={spec ? 'gone' : ''}>
      {fpp && <Aim />}<Thumbs /><Count /><Middle /><Quest /><Emotes />
      <button className="b" id="pause" onClick={pause}>{online ? 'Menu' : 'Pause'}</button>
      <Feed />
      <div id="tip" className={tip ? 'on' : ''}>{tip && RULES[tip]?.tip.map((t, i) => <p key={i} dangerouslySetInnerHTML={{ __html: t }} />)}</div>
      {spec && <p id="spec" role="status">{spec}</p>}
    </div>
  );
}
