// Decides which screen to show on top of the 3D game.
import { useEffect, useRef } from 'react';
import { useUi } from './game/core/store.js';
import { boot } from './game/index.js';
import MainMenu from './ui/MainMenu.jsx';
import ModePicker from './ui/ModePicker.jsx';
import Characters from './ui/Characters.jsx';
import { Room } from './ui/Room.jsx';
import JoinBox from './ui/JoinBox.jsx';
import NameBox from './ui/NameBox.jsx';
import { Missions, Settings } from './ui/Sheets.jsx';
import Hud from './ui/Hud.jsx';
import { Results, Board, AskAgain, PauseMenu } from './ui/Panels.jsx';

export default function App() {
  const canvas = useRef(null), labels = useRef(null), view = useUi(s => s.view), screen = useUi(s => s.screen), join = useUi(s => s.join), modes = useUi(s => s.modes), stop = useUi(s => s.stop), naming = useUi(s => s.naming), sheet = useUi(s => s.sheet), fps = useUi(s => (s.save?.fps ? s.fps : 0)), big = useUi(s => s.big), where = useUi(s => s.where), news = useUi(s => s.news), wipe = useUi(s => s.wipe), rewind = useUi(s => s.rewind), back = useRef(null);
  useEffect(() => { if (rewind) back.current?.animate?.([{ opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1.1, offset: .25 }, { opacity: .85, scale: .8, offset: .75 }, { opacity: 0, scale: .6 }], { duration: 1000, easing: 'ease-in-out' }); }, [rewind]);
  useEffect(() => { boot(canvas.current, labels.current); }, []);
  const style = { width: view.w || '100%', height: view.h || '100%', transform: view.side ? `translateX(${view.h}px) rotate(90deg)` : undefined, '--vw': (view.w || innerWidth) / 100 + 'px' };
  return <>
    <div id="app" className={['side', 'tall', 'short', 'tiny'].filter(k => view[k]).join(' ')} style={style}>
      <div id="canvas" ref={canvas} />
      <div id="over" ref={labels} />
      <div id="back" ref={back} />
      {screen === 'menu' && !join && !naming && <MainMenu />}
      {screen === 'room' && <Room />}
      {screen === 'shop' && <Characters />}
      {['hud', 'ask', 'board', 'end'].includes(screen) && <Hud />}
      {['hud', 'board'].includes(screen) && <>{big && <div id="big" key={'b' + big.id} className={big.cls} aria-live="polite">{big.text}</div>}{where && <div id="where" key={'w' + where.id}>{where.text}</div>}</>}
      {modes && <ModePicker />}
      {screen === 'menu' && sheet === 'missions' && <Missions />}
      {screen === 'menu' && sheet === 'settings' && <Settings />}
      {fps > 0 && <div id="fps">{fps} FPS</div>}
      {screen === 'ask' && <AskAgain />}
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
