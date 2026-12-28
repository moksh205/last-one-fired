import { useEffect, useState } from 'react';
import { useUi } from '../game/core/store.js';
import { TITLES, levelOf } from '../game/core/save.js';
import { CHARACTERS, GUNS, CHUTE, HATS_BY_LEVEL, closeShop, tryOn, resetLook, buy, click, nudge } from '../game/index.js';
import { Left, Right, Turn } from './Icons.jsx';
import { RARITY } from '../game/people/characters.js';
import { usePortrait } from '../game/people/portraits.js';

const TABS = [['people', 'Characters'], ['hats', 'Hats'], ['guns', 'Weapons']];

function Person({ k, sel, onPick, save }) {
  const c = CHARACTERS[k], own = save.own.includes(k), pic = usePortrait(k), [, light, dark] = RARITY[c.rarity];
  return (
    <button className={'person' + (sel ? ' sel' : '') + (own ? '' : ' lock')} style={{ '--a': light, '--z': dark }} onClick={() => onPick(k)} aria-pressed={sel}>
      {pic ? <img src={pic} alt="" /> : <span className="wait" />}
      <b>{c.name}</b><small className={own ? '' : 'coin'}>{save.outfit === k ? 'Playing' : own ? 'Owned' : c.price}</small>
    </button>
  );
}
const Row = ({ color, name, text, on, sel, lock, onClick }) => (
  <button className={'line' + (on ? ' on' : '') + (sel ? ' sel' : '') + (lock ? ' lock' : '')} onClick={onClick} aria-pressed={sel}><i style={{ background: color }} /><b>{name}</b><small>{text}</small></button>
);

export default function Characters() {
  const save = useUi(s => s.save), [tab, setTab] = useState('people'), [sel, setSel] = useState(save.outfit), level = levelOf(save.xp);
  useEffect(() => () => resetLook(), []);
  const choose = key => { setSel(key); tryOn(tab, key); };
  const item = tab === 'people' ? CHARACTERS[sel] : tab === 'guns' ? GUNS[sel] || (sel === 'chute' ? CHUTE : null) : null, own = tab === 'people' ? save.own.includes(sel) : tab === 'guns' && save.guns.includes(sel);
  const about = tab === 'people' ? item && RARITY[item.rarity][0] : tab === 'hats' ? 'Get promoted to unlock hats.' : item ? item.text : 'New weapons appear on the floor in Last One Fired.';
  return (
    <div id="shop">
      <div className="store card">
        <div className="r"><h2>{item && tab === 'people' ? item.name : 'Characters'}</h2><span className="coin">{save.coins}</span><button className="b" id="shopBack" onClick={closeShop}>Back</button></div>
        <div id="tabs" role="tablist">{TABS.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => { click(); resetLook(); setTab(k); setSel(k === 'people' ? save.outfit : null); }}>{t}</button>)}</div>
        <div id="goods" className={tab}>
          {tab === 'people' && Object.keys(CHARACTERS).map(k => <Person key={k} k={k} save={save} sel={sel === k} onPick={choose} />)}
          {tab === 'hats' && HATS_BY_LEVEL.map(([k, name, color], i) => <Row key={k} color={color} name={name} text={save.hat === i ? 'Wearing it' : i <= level ? 'Unlocked' : `Become ${TITLES[i]}`} on={save.hat === i} sel={sel === i} lock={i > level} onClick={() => choose(i)} />)}
          {tab === 'guns' && <>
            {Object.entries(GUNS).map(([k, g]) => <Row key={k} color={g.color} name={g.name} text={save.guns.includes(k) ? 'Unlocked' : `${g.price} coins`} on={save.guns.includes(k)} sel={sel === k} onClick={() => choose(k)} />)}
            <Row color={CHUTE.color} name={CHUTE.name} text={`${CHUTE.price} coins. You have ${save.chutes}`} sel={sel === 'chute'} onClick={() => choose('chute')} />
          </>}
        </div>
        <p id="about">{about}</p>
        {item && !own && <button className="b grn" id="buy" disabled={save.coins < item.price} onClick={() => buy(tab, sel)}>{save.coins >= item.price ? `Buy for ${item.price}` : `${item.price - save.coins} more coins needed`}</button>}
      </div>
      <div id="turn"><button className="b ic" onClick={() => nudge(-1)} aria-label="Turn left"><Left /></button><span className="pill"><Turn />Drag to turn 360°</span><button className="b ic" onClick={() => nudge(1)} aria-label="Turn right"><Right /></button></div>
    </div>
  );
}
