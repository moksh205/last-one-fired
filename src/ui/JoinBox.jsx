import { useEffect, useRef, useState } from 'react';
import { useUi } from '../game/core/store.js';
import { closeJoin, makeRoom, joinRoom } from '../game/index.js';
import { cleanCode } from '../game/net/text.js';

// How far away your friends can be. An empty relay key shows here, so you can see if it works.
const REACH = { on: 'Friends can join from any internet. ', off: 'The relay is not set up, so use the same Wi-Fi. ', bad: 'The relay does not answer, so use the same Wi-Fi. ' };

// Your name, then make a room or join one. It stays upright on phones, because the keyboard does too.
export default function JoinBox() {
  const join = useUi(s => s.join), relay = useUi(s => s.relay), saved = useUi(s => s.save.name), [name, setName] = useState(saved), [code, setCode] = useState(join.code), nameBox = useRef(null), joinButton = useRef(null);
  useEffect(() => { if (matchMedia('(pointer:coarse)').matches) return; (name ? (code.length === 5 ? joinButton : null) : nameBox)?.current?.focus(); }, []);
  return (
    <div className="veil" id="net">
      <div className="sheet card">
        <h2 className="calm">Play with friends</h2>
        <small>{REACH[relay]}Share the code only with people you know.</small>
        <label><span>Your name</span><input id="name" value={name} onChange={e => setName(e.target.value)} maxLength={12} autoComplete="nickname" spellCheck={false} enterKeyHint="done" ref={nameBox} /></label>
        {join.msg && <p id="msg" role="status">{join.msg}</p>}
        <div className="duo">
          <div className="half"><p>Make a room and send the code to your friends.</p><button className="b yel" id="make" disabled={join.wait} onClick={() => makeRoom(name)}>Create room</button></div>
          <form className="half" onSubmit={e => { e.preventDefault(); if (!join.wait) joinRoom(name, code); }}>
            <input id="roomCode" value={code} onChange={e => setCode(cleanCode(e.target.value))} placeholder="CODE" aria-label="Room code" maxLength={80} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" />
            <button className="b pink" id="joinRoom" disabled={join.wait} ref={joinButton}>Join room</button>
          </form>
        </div>
        <button className="b" id="joinBack" onClick={closeJoin}>Back</button>
      </div>
    </div>
  );
}
