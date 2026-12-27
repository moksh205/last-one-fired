import { useState } from 'react';
import { useUi } from '../game/core/store.js';
import { closeName, saveName } from '../game/index.js';

// Sits outside the turned game, like the friends box, so phone keyboards work.
export default function NameBox() {
  const [name, setName] = useState(useUi(s => s.save.name));
  return (
    <div className="veil" id="namer" onKeyDown={e => e.key === 'Escape' && closeName()}>
      <form className="sheet card" onSubmit={e => { e.preventDefault(); saveName(name); }}>
        <h2 className="calm">Your name</h2>
        <input id="myName" aria-label="Your name" value={name} onChange={e => setName(e.target.value)} placeholder="You" maxLength={12} autoComplete="nickname" spellCheck={false} enterKeyHint="done" autoFocus={!matchMedia('(pointer:coarse)').matches} />
        <button className="b yel">Save</button>
        <button type="button" className="b" onClick={closeName}>Back</button>
      </form>
    </div>
  );
}
