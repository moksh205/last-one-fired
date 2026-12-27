// Everything on the screen while you play.
import { useEffect, useRef, useState } from 'react';
import { bind, useUi } from '../game/core/store.js';
import { press, stickHandlers, resetInput } from '../game/core/input.js';
import { RULES } from '../game/modes/index.js';
import { TEAMS } from '../game/modes/football.js';
import { ord } from '../game/core/util.js';
import { pause } from '../game/index.js';
import { Dive, Fist, Jump, Boot } from './Icons.jsx';

const clock = n => `${(n / 60) | 0}:${String(n % 60).padStart(2, '0')}`;

// The card in the top left corner.
function Count() {
  const { kind, left, faces, stage } = useUi(s => s.hud), info = useUi(s => s.info);
  if (kind === 'ball') return null;
  return (
    <div className="topl card">
      {kind === 'race' ? <p><span className="d">{info?.rank ? ord(info.rank) : '–'}</span>of {info?.total || faces.length}</p> : <p><span className="d">{left}</span>still employed</p>}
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
  if (kind === 'race') return <div className="goal card track">{info.dots?.map(d => <i key={d.id} className={d.me ? 'me' : ''} style={{ left: d.at * 100 + '%', background: d.color }} />)}<b className="flag" />{info.limit > 0 && <span className="limit">{info.limit}s left</span>}</div>;
  if (kind === 'says') return <div className="goal card call"><span className="d"><i style={{ background: info.call.color }} />{info.call.text}</span><span className="bar"><i style={{ width: info.left * 100 + '%', background: info.call.color }} /></span></div>;
  if (kind === 'ball') return <div className="goal score">{[0, 1].map(t => <b key={t} className="d" style={{ background: TEAMS[t][1], order: t * 2 }}>{info.score[t]}{info.team === t && <small>You</small>}</b>)}<span className="card d" style={{ order: 1 }}>{info.last ? 'Last goal' : clock(info.left)}</span></div>;
  return <div className="goal card small"><span className="d">{info.text}</span></div>;
}
function Feed() {
  const feed = useUi(s => s.feed);
  return <div id="feed" role="log">{feed.map(n => <div key={n.id}>{n.parts.map((p, i) => <span key={i} className={p.cls || ''}>{p.t}</span>)}</div>)}</div>;
}
function Thumbs() {
  const { primary, kick } = useUi(s => s.hud), knob = useRef(null), dot = useRef(null), pad = useRef(null);
  const handlers = useRef(null);
  useEffect(() => resetInput, []);
  handlers.current ||= stickHandlers((x, y, dx, dy) => {
    const on = x !== null; knob.current.hidden = !on; pad.current.classList.toggle('moving', on); if (!on) return;
    knob.current.style.left = x + 'px'; knob.current.style.top = y + 'px'; dot.current.style.transform = `translate(${dx * 66}%,${dy * 66}%)`;
  });
  const hold = name => { const off = e => { press(name, false); e.currentTarget.classList.remove('on'); }; return { onPointerDown: e => { e.preventDefault(); press(name, true); e.currentTarget.classList.add('on'); }, onPointerUp: off, onPointerCancel: off, onPointerLeave: off }; };
  return <>
    <div id="pad" ref={pad} {...handlers.current} /><div id="knob" ref={knob} hidden><i ref={dot} /></div>
    <button className="b tb blue" id="bDive" ref={bind('dive')} {...hold('b')}><Dive />Dive</button>
    <button className={'b tb ' + (primary === 'jump' ? 'grn' : 'redb')} id="bHit" {...hold('a')}>{primary === 'jump' ? <><Jump />Jump</> : kick ? <><Boot />Kick</> : <><Fist />Hit</>}</button>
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
  const { spec, online } = useUi(s => s.hud), tip = useUi(s => s.tip);
  return (
    <div id="hud" className={spec ? 'gone' : ''}>
      <Thumbs /><Count /><Middle /><Emotes />
      <button className="b" id="pause" onClick={pause}>{online ? 'Menu' : 'Pause'}</button>
      <Feed />
      <div id="tip" className={tip ? 'on' : ''}>{tip && RULES[tip]?.tip.map((t, i) => <p key={i} dangerouslySetInnerHTML={{ __html: t }} />)}</div>
      {spec && <p id="spec" role="status">{spec}</p>}
    </div>
  );
}
