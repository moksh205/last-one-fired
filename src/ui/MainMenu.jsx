import { useEffect, useState } from 'react';
import { useUi } from '../game/core/store.js';
import { newer } from '../game/core/fresh.js';
import { progress } from '../game/core/save.js';
import { updateGame } from '../game/core/install.js';
import { play, openShop, openJoin, openName, openSheet, click } from '../game/index.js';
import { Gear, Pencil } from './Icons.jsx';
import { VERSION } from '../game/net/peer.js';
import { ModeCard, SoundButton, FullButton } from './Parts.jsx';

export default function MainMenu({ blocked }) {
  const save = useUi(s => s.save), p = progress(save.xp);
  const installed = useUi(s => s.installed), online = useUi(s => s.online), updateReady = useUi(s => s.updateReady);
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    let on = true;
    const look = () => { if (!document.hidden) newer().then(next => on && next && setFresh(true)); };
    look();
    const interval = setInterval(look, 60000);
    document.addEventListener('visibilitychange', look);
    return () => { on = false; clearInterval(interval); document.removeEventListener('visibilitychange', look); };
  }, []);
  return (
    <main className="scr" id="menu" inert={blocked}>
      <header className="logo"><h1>LAST ONE <b>FIRED</b></h1></header>
      <div className="tops">
        <span className="coin pill" aria-label={`${save.coins} coins`}>{save.coins}</span>
        <button className="b ic" id="gear" onClick={() => openSheet('settings')} aria-label="Settings"><Gear /></button><FullButton /><SoundButton />
      </div>
      <div className="launch card">
        <ModeCard kind={save.kind} place={save.place} />
        <button className="b yel huge" id="play" onClick={play}>Play solo</button>
        <button className="b" id="friends" disabled={!online} onClick={() => { click(); openJoin(); }}>{online ? 'Play with friends' : 'Friends need internet'}</button>
      </div>
      <div className="menu-profile">
        <div className="card badge">
          <button className="name" id="nameButton" onClick={openName}><b className="d">{save.name || 'Add your name'}</b><Pencil /></button>
          <div className="r"><span className="job">Level {p.level}</span><small>{p.text}</small></div>
          <span className="bar" role="progressbar" aria-label="Level progress" aria-valuenow={Math.round(p.percent)}><i style={{ width: p.percent + '%' }} /></span>
          <small className="career">{save.wins} wins · {save.rounds} matches</small>
        </div>
        <div className="home-actions">
          <button className="b" id="characters" onClick={openShop}>Wardrobe</button>
          <button className="b" id="missionsButton" onClick={() => openSheet('missions')}>Challenges</button>
          <button className="b" id="installButton" onClick={() => openSheet('install')}>{installed ? 'Offline play' : 'Install game'}</button>
        </div>
      </div>
      {updateReady || fresh ? <button className="ver b yel" id="update" onClick={updateGame}>Update game</button> : <span className="ver">Version {VERSION}</span>}
    </main>
  );
}
