// The panels that appear between and during rounds.
import { useUi } from '../game/core/store.js';
import { MODES } from '../game/modes/index.js';
import { ord } from '../game/core/util.js';
import { play, goHome, beg, acceptIt, pause, quit, quitMission, toRoom } from '../game/index.js';
import { Dot, SoundButton, SoundOptions } from './Parts.jsx';
import { ModeIcon } from './Icons.jsx';
import { THEMES } from '../game/core/theme.js';

export function Results() {
  const end = useUi(s => s.end); if (!end) return null;
  const guest = end.role === 'guest', ball = end.kind === 'ball', team = ball || !!MODES[end.kind]?.team, loot = THEMES[end.kind]?.gems, found = n => (loot ? loot[n === 1 ? 0 : 1] : ball ? (n === 1 ? 'goal' : 'goals') : 'fired');
  return (
    <div className="veil" id="end">
      <div className={'sheet card two' + (end.won ? ' won' : '')}>
        <div className="half">
          <h2 id="title">{end.title}</h2><p id="text">{end.text}</p>
          {end.rows && <div className="ppl">{end.rows.map(q => <div key={q.s} className={q.p === 1 ? 'top' : ''}><Dot color={q.c} /><span>{q.n}{q.s === end.me ? ' (you)' : ''}</span><b>{team ? (q.p === 1 ? 'Won' : 'Lost') : ord(q.p)}{q.f > 0 ? `, ${q.f} ${found(q.f)}` : ''}</b></div>)}</div>}
          {end.promo && <div id="promo">{end.promo}</div>}
          <div><div className="r"><span className="d job">{end.job}</span><small>{end.next}</small></div><span className="bar grow"><i key={end.to} style={{ '--from': end.from + '%', width: end.to + '%' }} /></span></div>
        </div>
        <div className="half">
          <div className="pts">{end.lines.map(([a, b]) => <div key={a}><span>{a}</span><b>{b}</b></div>)}<div className="cn"><span>Coins</span><b>+{end.coins}</b></div></div>
          {end.daily && <div className="bonus">Daily challenge done! +50 coins</div>}
          {end.missions > 0 && <div className="bonus">Mission done! +{end.missions} coins</div>}
          {guest ? <p>Waiting for the host to start the next round…</p> : <button className="b yel huge" id="again" onClick={play}>{end.role ? 'Next round' : 'Play again'}</button>}
          <button className="b" id="home" onClick={goHome}>{end.role === 'host' ? 'Back to the room' : guest ? 'Leave room' : 'Main menu'}</button>
        </div>
      </div>
    </div>
  );
}

// Between the rounds of Full Shift.
export function Board() {
  const b = useUi(s => s.board); if (!b) return null;
  return (
    <div className="veil" id="board">
      <div className={'sheet card two' + (b.good ? ' won' : '')}>
        <div className="half"><h2>{b.title}</h2><p>{b.rows.filter(q => q.in).length} people stay for round {b.n + 1}.</p>
          <div className={`mode ${MODES[b.next].color}`}><span className="pic"><ModeIcon kind={b.next} /></span><span className="txt"><small>Next round</small><b className="d">{MODES[b.next].name}</b></span></div></div>
        <div className="half"><div className="ppl">{b.rows.map(q => <div key={q.s} className={q.in ? 'top' : 'off'}><Dot color={q.c} /><span>{q.n}{q.s === b.me && q.n !== 'You' ? ' (you)' : ''}</span><b>{q.in ? 'Stays' : 'Fired'}</b></div>)}</div></div>
      </div>
    </div>
  );
}
export function AskAgain() {
  const a = useUi(s => s.ask); if (!a) return null;
  return <div className="veil" id="ask"><div className="sheet card"><h2>You’re fired</h2><p>{a.place}</p><p>{a.line}</p><button className="b yel huge" id="beg" onClick={beg}>Beg for your job</button><button className="b" id="accept" onClick={acceptIt}>Accept it</button></div></div>;
}
export function PauseMenu() {
  const { online } = useUi(s => s.hud), T = THEMES[useUi(s => s.theme)], host = useUi(s => s.room.role) === 'host', pals = useUi(s => s.room.list.length) > 1;
  const city = useUi(s => MODES[s.hud.kind]?.open), quest = useUi(s => s.info?.quest);
  return (
    <div className="veil" id="stop"><div className="sheet card">
      <h2 className="calm">{online ? 'Menu' : T?.pause || 'Coffee break'}</h2>
      {city && !online && <p>Your progress is saved. You can come back any time.</p>}{online && <p>{city ? (host && pals ? 'The city keeps going. If you leave, a friend becomes the host.' : 'The city keeps going.') : host && pals ? 'The round keeps going. If you leave, a friend becomes the host.' : 'The round keeps going.'}</p>}
      <button className="b yel huge" id="resume" onClick={pause}>{T?.back || 'Back to work'}</button>{city && quest && <button className="b" id="giveup" onClick={quitMission}>Give up this mission</button>}{city && host && <button className="b pur" id="toroom" onClick={toRoom}>Everyone back to the room</button>}<SoundButton text /><SoundOptions /><button className="b redb" id="quit" onClick={quit}>{online ? 'Leave room' : T?.leave || 'Leave the round'}</button>
    </div></div>
  );
}
