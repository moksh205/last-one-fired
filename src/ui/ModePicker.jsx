import { useUi } from '../game/core/store.js';
import { MODES, KINDS_OF_PLAY } from '../game/modes/index.js';
import { closeModes, pickMode } from '../game/index.js';
import { PlacePicker, ModeArt } from './Parts.jsx';

const Card = ({ k, kind, fresh }) => (
  <button className={`mode art ${MODES[k].color}${k === kind ? ' on' : ''}`} onClick={() => pickMode(k)} aria-pressed={k === kind}>
    <ModeArt kind={k} />{fresh && <span className="fresh">New</span>}<span className="txt"><b className="d">{MODES[k].name}</b><small>{MODES[k].text}</small></span>
  </button>
);
export default function ModePicker() {
  const room = useUi(s => s.room), save = useUi(s => s.save), online = useUi(s => s.screen) === 'room', kind = online ? room.kind : save.kind, place = online ? room.place : save.place;
  return (
    <div className="veil" id="modes">
      <div className="sheet card wide">
        <div className="r"><h2 className="calm">Pick a mode</h2><button className="b" onClick={closeModes}>Back</button></div>
        <p className="group">Team shooter. Seen through your own eyes.</p>
        <div className="quests one">{KINDS_OF_PLAY.filter(k => MODES[k].team).map(k => <Card key={k} k={k} kind={kind} fresh />)}</div>
        <p className="group">Open world. Go where you like and do missions.</p>
        <div className="quests">{KINDS_OF_PLAY.filter(k => MODES[k].open).map(k => <Card key={k} k={k} kind={kind} />)}</div>
        <p className="group">Adventures. They change the whole game.</p>
        <div className="quests">{KINDS_OF_PLAY.filter(k => MODES[k].quest).map(k => <Card key={k} k={k} kind={kind} />)}</div>
        <p className="group">Office games</p>
        <div className="cards">{KINDS_OF_PLAY.filter(k => !MODES[k].quest && !MODES[k].open && !MODES[k].team).map(k => <Card key={k} k={k} kind={kind} />)}</div>
        {!MODES[kind].quest && !MODES[kind].open && !MODES[kind].team && <PlacePicker place={place} />}
      </div>
    </div>
  );
}
