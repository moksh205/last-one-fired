import { useState } from 'react';
import { useUi } from '../game/core/store.js';
import { closeName, saveName } from '../game/index.js';
import Overlay from './Overlay.jsx';

// Sits outside the turned game, like the friends box, so phone keyboards work.
export default function NameBox() {
  const [name, setName] = useState(useUi(s => s.save.name));
  return (
    <Overlay id="namer" title="Your name" onClose={closeName} returnTo="#nameButton">
      <form className="half" onSubmit={e => { e.preventDefault(); saveName(name); }}>
        <h2 className="calm">Your name</h2>
        <input id="myName" aria-label="Your name" value={name} onChange={e => setName(e.target.value)} placeholder="You" maxLength={12} autoComplete="nickname" spellCheck={false} enterKeyHint="done" data-initial-focus={!matchMedia('(pointer:coarse)').matches ? '' : undefined} />
        <button className="b yel">Save</button>
        <button type="button" className="b" onClick={closeName}>Back</button>
      </form>
    </Overlay>
  );
}
