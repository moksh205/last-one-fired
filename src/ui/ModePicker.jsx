import { useUi } from '../game/core/store.js';
import { MODES, KINDS_OF_PLAY } from '../game/modes/index.js';
import { closeModes, pickMode } from '../game/index.js';
import { ModeIcon } from './Icons.jsx';
import { PlacePicker } from './Parts.jsx';

export default function ModePicker() {
  const room = useUi(s => s.room), save = useUi(s => s.save), online = useUi(s => s.screen) === 'room', kind = online ? room.kind : save.kind, place = online ? room.place : save.place;
  return (
    <div className="veil" id="modes">
      <div className="sheet card wide">
        <div className="r"><h2 className="calm">Pick a mode</h2><button className="b" onClick={closeModes}>Back</button></div>
        <div className="cards">
          {KINDS_OF_PLAY.map(k => (
            <button key={k} className={`mode tall ${MODES[k].color}${k === kind ? ' on' : ''}`} onClick={() => pickMode(k)} aria-pressed={k === kind}>
              <span className="pic"><ModeIcon kind={k} /></span><span className="txt"><b className="d">{MODES[k].name}</b><small>{MODES[k].text}</small></span>
            </button>
          ))}
        </div>
        <PlacePicker place={place} />
      </div>
    </div>
  );
}
