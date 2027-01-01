// Pieces shared by several screens.
import { useUi } from '../game/core/store.js';
import { MODES, safeKind } from '../game/modes/index.js';
import { THEMES } from '../game/core/theme.js';
import { toggleSound, setLevel, toggleShake, toggleFull, canFull, openModes, placeInfo, turnPlace, click } from '../game/index.js';
import { Full, Sound, ModeIcon, Left, Right } from './Icons.jsx';
import { todayShift } from '../game/shifts.js';

export function SoundButton({ text }) {
  const on = useUi(s => s.save.sound);
  if (text) return <button className="b" onClick={toggleSound}>{on ? 'Sound on' : 'Sound off'}</button>;
  return <button className="b ic" onClick={toggleSound} aria-label={on ? 'Turn sound off' : 'Turn sound on'}><Sound on={on} /></button>;
}
export const FullButton = () => (canFull ? <button className="b ic" onClick={() => { click(); toggleFull(); }} aria-label="Full screen"><Full /></button> : null);

// Music, effects and screen shake: in Settings and in the pause menu.
const LEVELS = [[0, 'Off'], [.4, 'Low'], [1, 'Full']];
export function SoundOptions() {
  const save = useUi(s => s.save);
  return <>
    {[['music', 'Music'], ['effects', 'Effects']].map(([key, name]) => (
      <div className="opt" key={key}><span>{name}</span><div className="choices">{LEVELS.map(([v, label]) => <button key={v} className={'b' + (save[key] === v ? ' yel' : '')} aria-pressed={save[key] === v} onClick={() => setLevel(key, v)}>{label}</button>)}</div></div>
    ))}
    <div className="opt"><span>Aim speed</span><div className="choices">{[[.6, 'Slow'], [1, 'Normal'], [1.6, 'Fast']].map(([v, label]) => <button key={v} className={'b' + ((save.aim || 1) === v ? ' yel' : '')} aria-pressed={(save.aim || 1) === v} onClick={() => setLevel('aim', v)}>{label}</button>)}</div></div>
    <div className="opt"><span>Screen shake</span><button className={'b' + (save.shake ? ' grn' : '')} id="shakeToggle" aria-pressed={save.shake} onClick={toggleShake}>{save.shake ? 'On' : 'Off'}</button></div>
  </>;
}

// A picture of the mode, taken in the game, with its sign in the corner.
export const ModeArt = ({ kind }) => <span className="shot"><img src={`${import.meta.env.BASE_URL}modes/${kind}.jpg`} alt="" /><i><ModeIcon kind={kind} /></i></span>;

// Shows the chosen mode. Tapping it opens the list of modes.
export function ModeCard({ kind, place, locked }) {
  const selected = safeKind(kind), m = MODES[selected];
  return (
    <button id="modeButton" className={`mode wide ${m.color}`} onClick={openModes} disabled={locked} aria-haspopup={locked ? undefined : 'dialog'}>
      <ModeArt kind={selected} />
      <span className="txt">{!locked && <span className="mode-action">Change mode</span>}<b className="d">{m.name}</b><small>{selected === 'cup' ? (locked ? 'Three-round knockout' : todayShift().name) : THEMES[selected]?.place || placeInfo(place).name}</small></span>
      {!locked && <span className="go"><Right /></span>}
    </button>
  );
}
export function PlacePicker({ place }) {
  const p = placeInfo(place);
  return (
    <div className="card pick">
      <button onClick={() => turnPlace(-1)} aria-label="Previous place"><Left /></button>
      <div><span className="d">{p.name}</span><small>{p.text}</small></div>
      <button onClick={() => turnPlace(1)} aria-label="Next place"><Right /></button>
    </div>
  );
}
export const Dot = ({ color }) => <i style={{ background: /^#[0-9a-f]{6}$/i.test(color) ? color : '#fff' }} />;
