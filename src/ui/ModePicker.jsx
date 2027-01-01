import { useUi } from '../game/core/store.js';
import { MODES, KINDS_OF_PLAY, safeKind } from '../game/modes/index.js';
import { closeModes, pickMode } from '../game/index.js';
import { PlacePicker, ModeArt } from './Parts.jsx';
import Overlay from './Overlay.jsx';
import { todayShift } from '../game/shifts.js';

const Card = ({ k, kind }) => (
  <button className={`mode art ${MODES[k].color}${k === kind ? ' on' : ''}`} onClick={() => pickMode(k)} aria-pressed={k === kind}>
    <ModeArt kind={k} /><span className="txt"><b className="d">{MODES[k].name}</b><small>{MODES[k].text}</small></span>
  </button>
);
export default function ModePicker() {
  const room = useUi(s => s.room), save = useUi(s => s.save), online = useUi(s => s.screen) === 'room', kind = safeKind(online ? room.kind : save.kind), place = online ? room.place : save.place;
  const shift = todayShift();
  return (
    <Overlay id="modes" title="Game modes" className="wide" onClose={closeModes} returnTo="#modeButton">
        <div className="r"><h2 className="calm">Game modes</h2><button className="b" onClick={closeModes}>Back</button></div>
        <button className={'mode teal shift-card' + (kind === 'inbox' ? ' on' : '')} aria-pressed={kind === 'inbox'} onClick={() => pickMode('inbox')}>
          <ModeArt kind="inbox" />
          <span className="txt">
            <b className="d">Inbox Panic</b>
            <small>Grab a file, find the inbox, beat the clock.</small>
            <span className="shift-lineup"><span>56 seconds</span><span>Free-for-all</span></span>
          </span>
        </button>
        <button className={'mode purple shift-card' + (kind === 'cup' ? ' on' : '')} aria-pressed={kind === 'cup'} onClick={() => pickMode('cup')}>
          <ModeArt kind="cup" />
          <span className="txt">
            <b className="d">Full Shift · {shift.name}</b>
            <small>Today’s knockout lineup</small>
            <span className="shift-lineup">
              {shift.kinds.map(k => <span key={k}>{MODES[k].name}</span>)}
            </span>
          </span>
        </button>
        <h3 className="group">Office games</h3>
        {!MODES[kind].quest && !MODES[kind].open && !MODES[kind].team && <PlacePicker place={place} />}
        <div className="cards">{KINDS_OF_PLAY.filter(k => !['cup', 'inbox'].includes(k) && !MODES[k].quest && !MODES[k].open && !MODES[k].team).map(k => <Card key={k} k={k} kind={kind} />)}</div>
        <h3 className="group">Open worlds</h3>
        <div className="quests">{KINDS_OF_PLAY.filter(k => MODES[k].open).map(k => <Card key={k} k={k} kind={kind} />)}</div>
        <h3 className="group">Adventures</h3>
        <div className="quests">{KINDS_OF_PLAY.filter(k => MODES[k].quest).map(k => <Card key={k} k={k} kind={kind} />)}</div>
        <h3 className="group">Team shooter</h3>
        <div className="quests one">{KINDS_OF_PLAY.filter(k => MODES[k].team).map(k => <Card key={k} k={k} kind={kind} />)}</div>
    </Overlay>
  );
}
