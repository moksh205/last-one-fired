// The screen in Shift Wars: score and time, health and shots, the shop, the score list and the mini map.
import { useEffect, useRef, useState } from 'react';
import { bind, useUi, getUi, setUi } from '../game/core/store.js';
import { touch } from '../game/core/device.js';
import { press } from '../game/core/input.js';
import { order, pause, toggleShop } from '../game/index.js';
import { GUNS, VESTS, POWERS, KEYS } from '../game/squad/guns.js';
import { gunPicture, squadMap } from '../game/squad/pictures.js';
import { Reload, Cart, Hand, Clock, Vest, PowerIcon, Aim } from './Icons.jsx';

const time = n => `${(n / 60) | 0}:${String(n % 60).padStart(2, '0')}`, money = n => '$' + n.toLocaleString('en-US');
const Gun = ({ kind }) => { const [src, set] = useState(''); useEffect(() => { const t = requestAnimationFrame(() => set(gunPicture(kind))); return () => cancelAnimationFrame(t); }, [kind]); return src ? <img src={src} alt="" /> : <span />; };
const WHY = { out: ['The other team is out', 'Your team is out'], time: ['Time ran out', 'Time ran out'], boom: ['The clock rang!', 'The clock rang'], off: ['The clock is off!', 'They turned the clock off'] };

export default function SquadHud() {
  const q = useUi(s => s.info?.sq), shop = useUi(s => s.shop), kill = useUi(s => s.kill), from = useUi(s => s.from), list = useUi(s => s.board2), playing = useUi(s => s.screen === 'hud' && !s.stop), map = useRef(null);
  useEffect(() => { const t = setInterval(() => map.current && squadMap(map.current), 60); return () => clearInterval(t); }, []); if (!q) return null;
  const mine = q.team.filter(f => f.mine), others = q.team.filter(f => !f.mine), hot = q.ph === 'set', low = q.hp <= 35 && !q.dead, last = q.left <= 10 && q.ph !== 'end';
  return <>
    <div id="white" ref={bind('white')} />
    {q.zoom && <div id="scope"><i /></div>}
    {from && <div id="from" key={from.id} style={{ rotate: from.a + 'rad' }}><i /></div>}
    <div id="sqtop">
      <div className="men">{mine.map((f, i) => <i key={i} className={(f.x ? 'x ' : '') + (f.me ? 'me' : '')} style={{ background: f.c }}>{f.clock && <Clock />}</i>)}</div>
      <b className="us">{q.score[0]}</b><div className={'time' + (last || hot ? ' hot' : '')}>{hot ? <Clock /> : null}<b>{q.ph === 'end' ? '–' : time(q.left)}</b><small>{q.ph === 'buy' ? 'Buy time' : hot ? `Clock at ${q.site}` : `Round ${q.round}`}</small></div><b className="them">{q.score[1]}</b>
      <div className="men">{others.map((f, i) => <i key={i} className={f.x ? 'x' : ''} style={{ background: f.c }} />)}</div>
    </div>
    <canvas id="sqmap" ref={map} width="330" height="290" />
    <p id="sqjob"><b>{q.side ? 'Attack' : 'Defend'}</b>{q.side ? (q.carry ? 'You have the clock' : hot ? 'Guard the clock' : 'Set the clock at A or B') : hot ? 'Turn off the clock!' : 'Guard A and B'}</p>
    {!q.dead && <div id="sqlife" className={low ? 'low' : ''} aria-label={`Health ${q.hp}`}><b>{q.hp}</b>{q.armor > 0 && <span><Vest />{q.armor}</span>}<u><i style={{ width: q.hp + '%' }} /></u></div>}
    {!q.dead && <div id="sqgun"><div><small>{q.name}</small><b className={q.ammo <= q.size * .25 ? 'few' : ''}>{q.load > 0 ? '…' : q.ammo}<em>/{q.size}</em></b></div><Gun kind={q.gun} />{q.load > 0 && <u><i style={{ width: q.load * 100 + '%' }} /></u>}</div>}
    {!q.dead && <div id="sqpow" className={q.uses ? '' : 'none'}><PowerIcon kind={q.power} /><span>{[...Array(POWERS[q.power].uses)].map((_, i) => <i key={i} className={i < q.uses ? 'on' : ''} />)}</span>{!touch && <kbd>Q</kbd>}</div>}
    {q.use && (q.use.me || q.use.mate || q.use.k === 'stop') && <div id="squse" className={q.use.me || q.use.mate ? '' : 'bad'}><small>{q.use.k === 'plant' ? 'Setting the clock' : q.use.me || q.use.mate ? 'Turning off the clock' : 'They are turning off the clock!'}</small><u><i style={{ width: q.use.t * 100 + '%' }} /></u></div>}
    {q.prompt && !touch && <p id="sqtip">Hold <kbd>F</kbd> {q.prompt === 'plant' ? 'to set the clock' : 'to turn off the clock'}</p>}
    {kill && <div id="sqkill" key={kill.id} className={kill.head ? 'head' : ''}><b>{kill.head ? 'Head shot!' : 'Knockout!'}</b><small>{kill.name}</small></div>}
    {q.ph === 'end' && <div id="sqend" className={q.win ? 'won' : ''}><small>{WHY[q.why]?.[q.win ? 0 : 1] || ''}</small><b>{q.score[0]} : {q.score[1]}</b></div>}
    {q.ph === 'buy' && !shop && playing && <button className="b yel" id="sqbuy" onClick={toggleShop}><Cart />Buy{!touch && <kbd>B</kbd>}</button>}
    {shop && playing && q.ph === 'buy' && !q.dead && <Shop q={q} />}
    {list && <List q={q} />}
    {touch && <button id="sqlist" className="b" onClick={() => setUi({ board2: !getUi().board2 })}>Score</button>}
  </>;
}

function Shop({ q }) {
  const refund = q.bought ? GUNS[q.bought].price : 0;
  return (
    <div id="gearShop"><div className="card">
      <div className="r"><h2>Buy gear</h2><span className="cash">{money(q.cash)}</span><span className="left">{time(q.left)}</span><button className="b" onClick={pause}>Menu</button><button className="b yel" onClick={toggleShop}>Ready{!touch && <kbd>B</kbd>}</button></div>
      <div className="items">{KEYS.map((k, i) => <Item key={k} k={k} n={i + 1} q={q} refund={refund} />)}</div>
      <p>Your power, free every round</p>
      <div className="powers">{Object.entries(POWERS).map(([k, p]) => <button key={k} className={'item' + (q.power === k ? ' have' : '')} onClick={() => order(k)}><PowerIcon kind={k} /><span><b>{p.name}</b><small>{p.text}</small></span></button>)}</div>
    </div></div>
  );
}
function Item({ k, n, q, refund }) {
  const gun = GUNS[k], vest = VESTS[k], item = gun || vest;
  const owned = gun ? q.gun === k : q.armor >= vest.armor;
  const sell = q.bought === k, poor = !owned && q.cash + (gun ? refund : 0) < item.price;
  return (
    <button className={'item' + (owned ? ' have' : '') + (poor ? ' poor' : '')} onClick={() => order(k)}>
      {!touch && <kbd>{n}</kbd>}<span className="pic">{gun ? <Gun kind={k} /> : <Vest />}</span>
      <b>{item.name}</b><small>{gun ? gun.text : `Takes ${vest.armor} damage`}</small>
      <em>{sell ? 'Sell back' : owned ? 'Yours' : money(item.price)}</em>
    </button>
  );
}
function List({ q }) {
  const Rows = ({ mine }) => q.team.filter(f => f.mine === mine).sort((a, b) => b.k - a.k).map((f, i) => <tr key={i} className={(f.x ? 'x ' : '') + (f.me ? 'me' : '')}><td><i style={{ background: f.c }} />{f.n}{f.human && !f.me ? ' ★' : ''}</td><td>{f.k}</td><td>{f.d}</td><td>{f.$ >= 0 ? money(f.$) : ''}</td><td>{f.g}</td></tr>);
  return <div id="sqboard" className="card"><table><thead><tr><th>First to {q.all} rounds</th><th>KOs</th><th>Out</th><th>Cash</th><th>Holds</th></tr></thead><tbody><Rows mine /><tr className="gap"><td colSpan="5">{q.score[0]} : {q.score[1]}</td></tr><Rows mine={false} /></tbody></table></div>;
}

// Extra buttons for phones.
export function SquadThumbs() {
  const q = useUi(s => s.info?.sq), [zoom, setZoom] = useState(false); useEffect(() => { press('zoom', zoom && !q?.dead); return () => press('zoom', false); }, [zoom, q?.dead]); if (!touch || !q || q.dead) return null;
  const hold = name => { const off = () => press(name, false); return { onPointerDown: e => { e.preventDefault(); press(name, true); }, onPointerUp: off, onPointerCancel: off, onPointerLeave: off }; };
  return <>
    <button className="b tb sq" id="bPow" disabled={!q.uses} {...hold('pow')}><PowerIcon kind={q.power} /></button><button className="b tb sq" id="bLoad" {...hold('load')}><Reload /></button>
    <button className={'b tb sq' + (zoom ? ' yel' : '')} id="bZoom" onPointerDown={e => { e.preventDefault(); setZoom(!zoom); }}><Aim /></button>
    {(q.prompt || q.use?.me) && <button className="b tb yel sq" id="bUse" {...hold('use')}><Hand />{q.prompt === 'stop' || q.use?.k === 'stop' ? 'Stop' : 'Set'}</button>}
  </>;
}
