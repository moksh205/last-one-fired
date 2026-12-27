// Pieces shared by several screens.
import { useUi } from '../game/core/store.js';
import { MODES } from '../game/modes/index.js';
import { toggleSound, toggleFull, canFull, openModes, placeInfo, turnPlace, click } from '../game/index.js';
import { Full, Sound, ModeIcon, Left, Right } from './Icons.jsx';

export function SoundButton({ text }) {
  const on = useUi(s => s.save.sound);
  if (text) return <button className="b" onClick={toggleSound}>{on ? 'Sound on' : 'Sound off'}</button>;
  return <button className="b ic" onClick={toggleSound} aria-label={on ? 'Turn sound off' : 'Turn sound on'}><Sound on={on} /></button>;
}
export const FullButton = () => (canFull ? <button className="b ic" onClick={() => { click(); toggleFull(); }} aria-label="Full screen"><Full /></button> : null);

// Shows the chosen mode. Tapping it opens the list of modes.
export function ModeCard({ kind, place, locked }) {
  const m = MODES[kind];
  return (
    <button className={`mode ${m.color}`} onClick={openModes} disabled={locked}>
      <span className="pic"><ModeIcon kind={kind} /></span>
      <span className="txt"><b className="d">{m.name}</b><small>{placeInfo(place).name}</small></span>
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
