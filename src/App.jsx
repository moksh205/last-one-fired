// Decides which screen to show on top of the 3D game.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useUi } from './game/core/store.js';
import { boot } from './game/index.js';
import { keepAwake, size } from './game/core/stage3d.js';
import MainMenu from './ui/MainMenu.jsx';
import ModePicker from './ui/ModePicker.jsx';
import Characters from './ui/Characters.jsx';
import { Room } from './ui/Room.jsx';
import JoinBox from './ui/JoinBox.jsx';
import NameBox from './ui/NameBox.jsx';
import { Missions, Settings } from './ui/Sheets.jsx';
import Install from './ui/Install.jsx';
import Hud from './ui/Hud.jsx';
import { Results, Board, PauseMenu } from './ui/Panels.jsx';

export default function App() {
  const canvas = useRef(null), labels = useRef(null), view = useUi(s => s.view), screen = useUi(s => s.screen), join = useUi(s => s.join), modes = useUi(s => s.modes), stop = useUi(s => s.stop), naming = useUi(s => s.naming), sheet = useUi(s => s.sheet), fps = useUi(s => (s.save?.fps ? s.fps : 0)), big = useUi(s => s.big), where = useUi(s => s.where), news = useUi(s => s.news), wipe = useUi(s => s.wipe), rewind = useUi(s => s.rewind), back = useRef(null);
  useEffect(() => { if (rewind) back.current?.animate?.([{ opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1.1, offset: .25 }, { opacity: .85, scale: .8, offset: .75 }, { opacity: 0, scale: .6 }], { duration: 1000, easing: 'ease-in-out' }); }, [rewind]);
  const [graphicsError, setGraphicsError] = useState(false);
  useEffect(() => {
    if (!boot(canvas.current, labels.current)) setGraphicsError(true);
  }, []);
  useLayoutEffect(() => { size(); }, [screen]);
  const inMatch = screen === 'hud' || screen === 'board';
  useEffect(() => { if (inMatch) return keepAwake(); }, [inMatch]);
  const style = { width: view.w || '100%', height: view.h || '100%', transform: view.side ? `translateX(${view.h}px) rotate(90deg)` : undefined, '--vw': (view.w || innerWidth) / 100 + 'px' };
  if (graphicsError) return <main className="veil"><div className="sheet card" role="alert">
    <h1>Last One Fired</h1>
    <p>The 3D game couldn’t start. Check that WebGL is enabled in your browser, then try again.</p>
    <button className="b yel" onClick={() => location.reload()}>Try again</button>
  </div></main>;
  const menuBlocked = !!(modes || sheet || join || naming);
  return <>
    <div id="app" inert={!!(join || naming)} className={['side', 'tall', 'short', 'tiny'].filter(k => view[k]).join(' ')} style={style}>
      <div id="canvas" ref={canvas} />
      <div id="over" ref={labels} />
      <div id="back" ref={back} />
      {screen === 'menu' && <MainMenu blocked={menuBlocked} />}
      {screen === 'room' && <Room blocked={!!modes} />}
      {screen === 'shop' && <Characters />}
      {inMatch && <Hud blocked={!!stop || screen !== 'hud'} />}
      {['hud', 'board'].includes(screen) && <>{big && <div id="big" key={'b' + big.id} className={big.cls} aria-live="polite">{big.text}</div>}{where && <div id="where" key={'w' + where.id}>{where.text}</div>}</>}
      {modes && <ModePicker />}
      {screen === 'menu' && sheet === 'missions' && <Missions />}
      {screen === 'menu' && sheet === 'settings' && <Settings />}
      {screen === 'menu' && sheet === 'install' && <Install />}
      {fps > 0 && <div id="fps">{fps} FPS</div>}
      {screen === 'board' && <Board />}
      {screen === 'end' && <Results />}
      {stop && <PauseMenu />}
      {news && <div id="news" key={news.text} className={'card' + (news.busy ? ' busy' : '')} role="status">{news.busy && <i />}<span>{news.text}</span></div>}
      {wipe > 0 && <div id="wipe" key={wipe} />}
    </div>
    {join && <JoinBox key={join.code} />}
    {naming && !join && <NameBox />}
  </>;
}
