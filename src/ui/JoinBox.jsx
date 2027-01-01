import { useState } from 'react';
import { useUi } from '../game/core/store.js';
import { closeJoin, makeRoom, joinRoom } from '../game/index.js';
import { cleanCode } from '../game/net/text.js';
import Overlay from './Overlay.jsx';

// How far away your friends can be. An empty relay key shows here, so you can see if it works.
const REACH = { on: 'Friends can join from any internet. ', off: 'The relay is not set up, so use the same Wi-Fi. ', bad: 'The relay does not answer, so use the same Wi-Fi. ' };

// Your name, then make a room or join one. It stays upright on phones, because the keyboard does too.
export default function JoinBox() {
  const join = useUi(s => s.join), relay = useUi(s => s.relay), saved = useUi(s => s.save.name), [name, setName] = useState(saved), [code, setCode] = useState(join.code);
  const online = useUi(s => s.online), blocked = join.wait || !online;
  const desktop = !matchMedia('(pointer:coarse)').matches;
  return (
    <Overlay id="net" title="Play with friends" onClose={closeJoin} returnTo="#friends">
        <h2 className="calm">Play with friends</h2>
        <small>{online ? `${REACH[relay] || ''}Share the code with the people you want to play with.` : 'Connect to the internet to create or join a room.'}</small>
        <label><span>Your name</span><input id="name" value={name} onChange={e => setName(e.target.value)} maxLength={12} autoComplete="nickname" spellCheck={false} enterKeyHint="done" readOnly={join.wait} data-initial-focus={desktop && !saved ? '' : undefined} /></label>
        <div role="status">{join.msg && <p id="msg">{join.msg}</p>}</div>
        <div className="duo">
          <div className="half"><p>Make a room and send the code to your friends.</p><button className="b yel" id="make" disabled={blocked} onClick={() => makeRoom(name)}>Create room</button></div>
          <form className="half" onSubmit={e => { e.preventDefault(); if (!blocked) joinRoom(name, code); }}>
            <input id="roomCode" value={code} onChange={e => setCode(cleanCode(e.target.value))} placeholder="Room code" aria-label="Room code" readOnly={join.wait} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" />
            <button className="b pink" id="joinRoom" disabled={blocked} data-initial-focus={desktop && saved && join.code ? '' : undefined}>Join room</button>
          </form>
        </div>
        <button className="b" id="joinBack" onClick={closeJoin}>{join.wait ? 'Cancel' : 'Back'}</button>
    </Overlay>
  );
}
