// Missions and settings, opened from the main screen.
import { useUi } from '../game/core/store.js';
import { daily, didDaily } from '../game/match.js';
import { missions } from '../game/missions.js';
import { closeSheet, setGraphics, toggleFps } from '../game/index.js';
import { SoundOptions } from './Parts.jsx';

const Task = ({ text, have, goal, reward, tag }) => (
  <div className={'task' + (have >= goal ? ' ok' : '')}>
    <span>{text}</span><b>{have >= goal ? 'Done' : `+${reward}`}</b>
    <small>{tag}{goal > 1 ? ` · ${have} of ${goal}` : ''}</small>
  </div>
);
export function Missions() {
  useUi(s => s.save);
  const [a, b, week] = missions();
  return (
    <div className="veil" id="missions"><div className="sheet card">
      <h2 className="calm">Missions</h2>
      <Task text={daily().text} have={didDaily() ? 1 : 0} goal={1} reward={50} tag="Daily challenge" />
      <Task {...a} tag="Today" /><Task {...b} tag="Today" /><Task {...week} tag="This week" />
      <button className="b" onClick={closeSheet}>Back</button>
    </div></div>
  );
}
const CHOICES = [['auto', 'Auto'], ['low', 'Low'], ['high', 'High']];
export function Settings() {
  const save = useUi(s => s.save);
  return (
    <div className="veil" id="settings"><div className="sheet card">
      <h2 className="calm">Settings</h2>
      <SoundOptions />
      <div className="opt"><span>Graphics</span><div className="choices">{CHOICES.map(([k, name]) => <button key={k} className={'b' + (save.gfx === k ? ' yel' : '')} aria-pressed={save.gfx === k} onClick={() => setGraphics(k)}>{name}</button>)}</div></div>
      <small className="hint">Pick Low if the game is slow. Changing it restarts the game.</small>
      <div className="opt"><span>FPS counter</span><button className={'b' + (save.fps ? ' grn' : '')} id="fpsToggle" aria-pressed={save.fps} onClick={toggleFps}>{save.fps ? 'On' : 'Off'}</button></div>
      <button className="b yel" onClick={closeSheet}>Done</button>
    </div></div>
  );
}
