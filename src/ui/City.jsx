// The screen in the open cities: mini map, what to do now, people who talk to you, and the big map.
import { useEffect, useRef } from 'react';
import { bind, useUi } from '../game/core/store.js';
import { touch } from '../game/core/device.js';
import { toggleMap, askCity, pickMission, cityNow, bookNow, myCity, findsNow, chosen, quitMission } from '../game/index.js';
import { bigMap, mapSpot } from '../game/radar.js';
import { drawIcon } from '../game/city/icons.js';
import Overlay from './Overlay.jsx';

const Icon = ({ name, size = 80, done }) => { const c = useRef(null); useEffect(() => { const g = c.current.getContext('2d'); g.clearRect(0, 0, size, size); drawIcon(g, name, size / 2, size / 2, size * .46, { done }); }, [name, done]); return <canvas width={size} height={size} ref={c} aria-hidden="true" />; };
const clock = n => `${(n / 60) | 0}:${String(n % 60).padStart(2, '0')}`;

export default function CityHud() {
  const info = useUi(s => s.info), talk = useUi(s => s.talk), won = useUi(s => s.won), map = useUi(s => s.map), playing = useUi(s => s.screen === 'hud' && !s.stop); if (!info || info.done === undefined) return null;
  const { quest: q, mark, next, stress } = info;
  return <>
    <button id="radar" onClick={toggleMap} aria-label="Open the map"><canvas width="260" height="260" ref={bind('radar')} />{!touch && <kbd>Tab</kbd>}</button>
    <div id="life" className={stress > 60 ? 'low' : ''} aria-label={`Health ${100 - stress}%`}><i style={{ width: 100 - stress + '%' }} /></div>
    <div id="pin" ref={bind('pin')} style={{ display: 'none' }}><span><i /><canvas width="80" height="80" /><b className="d" /></span></div>
    {q ? <div className="goal card" id="quest">
      <b className="d">{q.name}{q.left > 0 && <em className={q.left <= 10 ? 'hurry' : ''}>{clock(q.left)}</em>}</b><span>{q.text}{q.foes > 0 ? `: ${q.foes} left` : ''}</span>
      {q.of > 1 && q.of <= 12 && <div className="dots">{Array.from({ length: q.of }, (_, i) => <i key={i} className={i < q.n ? 'on' : ''} />)}</div>}
      {q.meter && <div className={'meter' + (q.meter[2] ? ' bad' : '')}><small>{q.meter[0]}</small><span className="bar"><i style={{ width: q.meter[1] + '%' }} /></span></div>}
    </div> : next && !mark && <div className="goal card" id="quest"><small>Next mission</small><b className="d">{next}</b></div>}
    {mark && playing && !q && <div className="card" id="mark"><Icon name={mark.icon} done={mark.done} /><div><b className="d">{mark.name}</b><span>{touch ? 'Tap Start' : <>Press <kbd>F</kbd> to start</>} · +{mark.done ? Math.round(mark.pay / 3) : mark.pay} coins</span></div></div>}
    {talk && playing && !won && <div className="card" id="talk" key={talk.id} role="status"><b className="d">{talk.who}</b><p>{talk.text}</p></div>}
    {won && <div id="won" key={won.id} role="status"><small>Mission done</small><b className="d">{won.name}</b><span className="coin">+{won.pay}</span>{won.up && <small>Unlocked {won.up}</small>}{won.left > 0 && <small>{won.left} missions left</small>}</div>}
    {map && <Map />}
  </>;
}

function Map() {
  const c = useRef(null), save = useUi(s => s.save), city = cityNow(), book = bookNow(), mine = myCity(), quest = useUi(s => s.info?.quest); void save;
  useEffect(() => { const draw = () => c.current && bigMap(c.current); draw(); const t = setInterval(draw, 250); return () => clearInterval(t); }, []); if (!city) return null;
  const main = chosen();
  return (
    <Overlay id="map" title="City map" className="wide" onClose={toggleMap} returnTo="#radar">
        <div className="chart"><canvas width="1000" height="1000" ref={c} />{city.towers.map((t, i) => mine.towers.includes(i) && <button key={i} className={'tower' + (mapSpot(t.x, t.z)[0] < 16 ? ' lt' : mapSpot(t.x, t.z)[0] > 84 ? ' rt' : '')} style={{ left: mapSpot(t.x, t.z)[0] + '%', top: mapSpot(t.x, t.z)[1] + '%' }} onClick={() => askCity({ a: 'go', i })} aria-label={`Travel to ${t.name}`}><span>{t.name}</span></button>)}</div>
        <div className="half">
          <div className="r"><h2 className="calm">Map</h2><button className="b" onClick={toggleMap}>Close</button></div>
          <p className="group">{mine.towers.length ? `${mine.towers.length} of ${city.towers.length} towers. Tap a green tower to travel there.` : 'Climb the towers to open the map.'} {mine.finds.length} of {findsNow().length} {city.kind === 'hero' ? 'letters' : 'coins'} found.</p>
          <div className="jobs">{book.map(b => { const done = mine.done.includes(b.id), shut = b.need && mine.done.length < b.need && !done; return <button key={b.id} className={'job' + (b === main ? ' on' : '') + (done ? ' done' : '')} disabled={shut || !!quest} onClick={() => pickMission(b.id)}><Icon name={b.icon} done={done} /><span><b>{shut ? 'The big one' : b.name}</b><small>{shut ? `Finish ${b.need - mine.done.length} more missions` : done ? 'Done. Play it again for fun' : b.who}</small></span></button>; })}</div>
          {quest && <button className="b redb" onClick={quitMission}>Give up “{quest.name}”</button>}
        </div>
    </Overlay>
  );
}
