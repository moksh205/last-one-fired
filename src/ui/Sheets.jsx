// Missions and settings, opened from the main screen.
import { useUi } from '../game/core/store.js';
import { daily, didDaily } from '../game/match.js';
import { missions } from '../game/missions.js';
import { closeSheet, playDaily, setGraphics, toggleFps } from '../game/index.js';
import { MODES } from '../game/modes/index.js';
import { ModeArt, SoundOptions } from './Parts.jsx';
import Overlay from './Overlay.jsx';

const Task = ({ text, have, goal, reward, tag }) => (
  <div className={'task' + (have >= goal ? ' ok' : '')}>
    <span>{text}</span><b>{have >= goal ? 'Done' : `+${reward}`}</b>
    <small>{tag}{goal > 1 ? ` · ${have} of ${goal}` : ''}</small>
  </div>
);
export function Missions() {
  useUi(s => s.save);
  const [a, b, week] = missions(), challenge = daily(), done = didDaily();
  return (
    <Overlay id="missions" title="Challenges" onClose={closeSheet} returnTo="#missionsButton">
      <h2 className="calm">Challenges</h2>
      <div className={'daily-challenge ' + MODES[challenge.kind].color}>
        <ModeArt kind={challenge.kind} />
        <div className="r"><h3>Daily challenge</h3><span className={'daily-reward' + (done ? ' earned' : '')}>{done ? 'Completed' : '+50 coins'}</span></div>
        <p>{challenge.text}</p>
        <button className="b yel" id="dailyPlay" onClick={playDaily}>{done ? 'Play again' : 'Start challenge'}</button>
      </div>
      <Task {...a} tag="Today" /><Task {...b} tag="Today" /><Task {...week} tag="This week" />
      <button className="b" onClick={closeSheet}>Back</button>
    </Overlay>
  );
}
const CHOICES = [['auto', 'Auto'], ['low', 'Low'], ['high', 'High']];
export function Settings() {
  const save = useUi(s => s.save);
  return (
    <Overlay id="settings" title="Settings" onClose={closeSheet} returnTo="#gear">
      <h2 className="calm">Settings</h2>
      <SoundOptions />
      <div className="opt"><span>Graphics</span><div className="choices">{CHOICES.map(([k, name]) => <button key={k} className={'b' + (save.gfx === k ? ' yel' : '')} aria-pressed={save.gfx === k} onClick={() => setGraphics(k)}>{name}</button>)}</div></div>
      <small className="hint">Pick Low if the game is slow. Changing it restarts the game.</small>
      <div className="opt"><span>FPS counter</span><button className={'b' + (save.fps ? ' grn' : '')} id="fpsToggle" aria-pressed={save.fps} onClick={toggleFps}>{save.fps ? 'On' : 'Off'}</button></div>
      <button className="b yel" onClick={closeSheet}>Done</button>
    </Overlay>
  );
}
