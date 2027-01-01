import { useState } from 'react';
import { useUi } from '../game/core/store.js';
import { play, leaveRoom, changeRoom, invite, canLink, click } from '../game/index.js';
import { ModeCard, SoundButton } from './Parts.jsx';
import { MODES } from '../game/modes/index.js';

// The room: everyone stands in the middle, the host picks the mode and starts.
export function Room({ blocked }) {
  const { role, code, list, kind, place, bots, split, busy } = useUi(s => s.room), [copied, setCopied] = useState(''), host = role === 'host', n = list.length, alone = host && n < 2;
  const open = MODES[kind].open;
  const send = async () => { const word = await invite(); setCopied(word); setTimeout(() => setCopied(''), 1800); };
  const text = host ? (alone ? (open || bots ? 'Share the code, or start now.' : 'Wait for a friend, or turn bots on.') : 'Everyone here plays when you press Start.') : busy ? 'A match is in progress. Waiting for a spot…' : `Waiting for ${list[0]?.n || 'the host'} to start…`;
  return (
    <div className="scr" id="room" inert={blocked}>
      <div>
        <div className="card tick"><span>Room code</span><b className="d" id="code">{code}</b><button className="b yel" onClick={send}>{copied || (matchMedia('(pointer:coarse)').matches && navigator.share && canLink ? 'Invite friends' : canLink ? 'Copy invite link' : 'Copy code')}</button></div>
        <span className="sp" />
        <button className="b" id="leave" onClick={() => { click(); leaveRoom(); }}>Leave room</button>
      </div>
      <div>
        <div className="tops"><span className="pill mid">{n} of 8 people</span><SoundButton /></div>
        <span className="sp" />
        <ModeCard kind={kind} place={place} locked={!host} />
        {!open && <button className="b pur" id="bots" disabled={!host} onClick={() => changeRoom({ bots: !bots })}>{bots ? (n < 8 ? `Bots on (${8 - n})` : 'Bots on') : 'Bots off'}</button>}
        {MODES[kind]?.team && host && bots && n < 5 && <button className="b pur" id="split" onClick={() => changeRoom({ split: !split })}>{split ? 'Friends: two teams' : 'Friends: one team'}</button>}
        <p className="tell" role="status">{text}</p>
        {host && <button className="b yel huge" id="start" disabled={alone && !bots && !open} onClick={play}>START</button>}
      </div>
    </div>
  );
}
