import { useEffect, useState } from 'react';
import { useUi } from '../game/core/store.js';
import { newer } from '../game/core/fresh.js';
import { TITLES, progress } from '../game/core/save.js';
import { daily, didDaily } from '../game/match.js';
import { play, openShop, openJoin, openName, openSheet, click } from '../game/index.js';
import { missions } from '../game/missions.js';
import { Gear, Pencil } from './Icons.jsx';
import { THEMES } from '../game/core/theme.js';
import { VERSION } from '../game/net/peer.js';
import { ModeCard, SoundButton, FullButton } from './Parts.jsx';

export default function MainMenu() {
  const save = useUi(s => s.save), T = THEMES[useUi(s => s.theme)], p = progress(save.xp), done = didDaily();
  const [fresh, setFresh] = useState(false);
  useEffect(() => { let on = true; const look = () => { if (!document.hidden) newer().then(n => on && n && setFresh(true)); }; look(); const t = setInterval(look, 60000); document.addEventListener('visibilitychange', look); return () => { on = false; clearInterval(t); document.removeEventListener('visibilitychange', look); }; }, []);
  const list = missions(), ready = list.filter(q => q.have >= q.goal).length + (done ? 1 : 0);
  return (
    <div className="scr" id="menu">
      <div>
        <div className="logo">{T && <small>{T.sub}</small>}<h1>{T ? T.logo[0] : 'LAST ONE'}<b>{T ? T.logo[1] : 'FIRED'}</b></h1></div>
        <div className="card badge">
          <button className="name" id="nameButton" onClick={openName}><b className="d">{save.name || 'Add your name'}</b><Pencil /></button>
          <div className="r"><span className="job">{TITLES[p.level]}</span><small>{p.text}</small></div><span className="bar"><i style={{ width: p.percent + '%' }} /></span><small className="career">Wins {save.wins} · Rounds {save.rounds} · Fired {save.fired || 0}</small>
        </div>
        <span className="sp" />
        <button className={'card day' + (done ? ' ok' : '')} id="missionsButton" onClick={() => openSheet('missions')}><em>Missions {ready}/{list.length + 1}</em><span>{daily().text}</span><small>{done ? (save.streak > 1 ? `Done. ${save.streak} days in a row!` : 'Done. New one tomorrow.') : '+50 coins'}</small></button>
        <button className="b" id="characters" onClick={openShop}>Characters</button>
      </div>
      <div>
        <div className="tops"><span className="coin pill">{save.coins}</span><button className="b ic" id="gear" onClick={() => openSheet('settings')} aria-label="Settings"><Gear /></button><FullButton /><SoundButton /></div>
        <span className="sp" />
        <ModeCard kind={save.kind} place={save.place} />
        <button className="b pink" id="friends" onClick={() => { click(); openJoin(); }}>Play with friends</button>
        <button className="b yel huge" id="play" onClick={play}>{T ? T.play : 'PLAY'}</button>
      </div>
      {fresh ? <button className="ver b yel" id="update" onClick={() => location.reload()}>New version! Tap to update</button> : <span className="ver">Version {VERSION}</span>}
    </div>
  );
}
