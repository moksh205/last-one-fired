import { useLayoutEffect, useRef, useState } from 'react';
import { useUi } from '../game/core/store.js';
import { levelOf } from '../game/core/save.js';
import { CHARACTERS, GUNS, CHUTE, HATS_BY_LEVEL, closeShop, tryOn, resetLook, buy, click, nudge } from '../game/index.js';
import { Left, Right, Turn } from './Icons.jsx';
import { RARITY } from '../game/people/characters.js';
import { usePortrait } from '../game/people/portraits.js';

const TABS = [['people', 'Characters'], ['hats', 'Hats'], ['guns', 'Weapons']];

function Person({ k, sel, onPick, save }) {
  const card = useRef(null), c = CHARACTERS[k], own = save.own.includes(k), pic = usePortrait(k, card), [, light, dark] = RARITY[c.rarity];
  return (
    <button ref={card} className={'person' + (sel ? ' sel' : '') + (own ? '' : ' lock')} style={{ '--a': light, '--z': dark }} onClick={() => onPick(k)} aria-pressed={sel}>
      {pic ? <img src={pic} alt="" draggable="false" /> : <span className="wait" />}
      <b>{c.name}</b><small className={own ? '' : 'coin'}>{save.outfit === k ? 'Equipped' : own ? 'Owned' : c.price}</small>
    </button>
  );
}
const Row = ({ color, name, text, on, sel, lock, onClick }) => (
  <button className={'line' + (on ? ' on' : '') + (sel ? ' sel' : '') + (lock ? ' lock' : '')} onClick={onClick} aria-pressed={sel}><i style={{ background: color }} /><b>{name}</b><small>{text}</small></button>
);

export default function Characters() {
  const save = useUi(s => s.save), [tab, setTab] = useState('people'), [sel, setSel] = useState(save.outfit), level = levelOf(save.xp);
  const [query, setQuery] = useState(''), [ownedOnly, setOwnedOnly] = useState(false), goods = useRef(null), back = useRef(null);
  useLayoutEffect(() => { back.current.focus({ preventScroll: true }); }, []);
  useLayoutEffect(() => { goods.current.scrollTop = 0; }, [tab, query, ownedOnly]);
  const choose = key => { setSel(key); tryOn(tab, key); };
  const changeTab = key => {
    if (key === tab) return;
    click(); resetLook(); setTab(key); setSel(key === 'people' ? save.outfit : key === 'hats' ? Math.min(save.hat, level) : null);
  };
  const tabKeys = event => {
    const index = TABS.findIndex(([key]) => key === tab), total = TABS.length;
    const to = { ArrowRight: (index + 1) % total, ArrowLeft: (index + total - 1) % total, Home: 0, End: total - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const [key] = TABS[to];
    changeTab(key);
    document.getElementById('wardrobe-' + key).focus();
  };
  const close = () => {
    closeShop();
    requestAnimationFrame(() => document.getElementById('characters')?.focus({ preventScroll: true }));
  };
  const people = tab === 'people', hats = tab === 'hats';
  const search = query.trim().toLowerCase();
  const matches = people ? Object.keys(CHARACTERS).filter(key => (!ownedOnly || save.own.includes(key)) && CHARACTERS[key].name.toLowerCase().includes(search)) : [];
  const item = people && matches.includes(sel) ? CHARACTERS[sel] : tab === 'guns' ? GUNS[sel] || (sel === 'chute' ? CHUTE : null) : null;
  const hat = hats && HATS_BY_LEVEL[sel];
  const wornHat = Math.min(save.hat, level);
  const owned = people ? save.own.includes(sel) : save.guns.includes(sel);
  const equipable = (people && item && owned && sel !== save.outfit) || (hat && sel <= level && sel !== wornHat);
  const about = people
    ? item && [item.name, RARITY[item.rarity][0], ...(sel === save.outfit ? ['Equipped'] : [])].join(' · ')
    : hats ? hat && (sel === wornHat ? 'Equipped' : sel > level ? `Unlocks at level ${sel + 1}` : 'Ready to wear')
    : item?.text || 'Unlocked weapons can appear during office brawls.';
  return (
    <div id="shop" onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } }}>
      <section className="store card" aria-labelledby="wardrobeTitle">
        <div className="r"><h2 id="wardrobeTitle">Wardrobe</h2><span className="coin" aria-label={`${save.coins} coins`}>{save.coins}</span><button ref={back} className="b" id="shopBack" onClick={close}>Back</button></div>
        <div id="tabs" role="tablist" aria-label="Wardrobe" onKeyDown={tabKeys}>{TABS.map(([k, t]) => <button key={k} id={'wardrobe-' + k} role="tab" aria-controls="goods" aria-selected={tab === k} tabIndex={tab === k ? 0 : -1} onClick={() => changeTab(k)}>{t}</button>)}</div>
        {people && <div className="wardrobe-filter">
          <input type="search" aria-label="Search characters" placeholder="Search characters" value={query} onChange={event => setQuery(event.target.value)} />
          <button className={'b' + (ownedOnly ? ' yel' : '')} aria-pressed={ownedOnly} onClick={() => setOwnedOnly(value => !value)}>Owned</button>
        </div>}
        <div id="goods" ref={goods} className={tab} role="tabpanel" aria-labelledby={'wardrobe-' + tab} tabIndex={0}>
          {people && (matches.length ? matches.map(k => <Person key={k} k={k} save={save} sel={sel === k} onPick={choose} />) : <p className="wardrobe-empty" role="status">No characters found.</p>)}
          {hats && HATS_BY_LEVEL.map(([k, name, color], i) => <Row key={k} color={color} name={name} text={wornHat === i ? 'Equipped' : i <= level ? 'Unlocked' : `Level ${i + 1}`} on={wornHat === i} sel={sel === i} lock={i > level} onClick={() => choose(i)} />)}
          {tab === 'guns' && <>
            {Object.entries(GUNS).map(([k, g]) => <Row key={k} color={g.color} name={g.name} text={save.guns.includes(k) ? 'Unlocked' : `${g.price} coins`} on={save.guns.includes(k)} sel={sel === k} onClick={() => choose(k)} />)}
            <Row color={CHUTE.color} name={CHUTE.name} text={`${CHUTE.price} coins. You have ${save.chutes}`} sel={sel === 'chute'} onClick={() => choose('chute')} />
          </>}
        </div>
        {(about || equipable || item) && <div className="wardrobe-details">
          {about && <p id="about" role="status">{about}</p>}
          {equipable && <button className="b grn" onClick={() => tryOn(tab, sel, true)}>Equip</button>}
          {item && !owned && <button className="b grn" id="buy" disabled={save.coins < item.price} onClick={() => buy(tab, sel)}>{save.coins >= item.price ? `Buy for ${item.price}` : `Need ${item.price - save.coins} more coins`}</button>}
        </div>}
      </section>
      <div id="turn"><button className="b ic" onClick={() => nudge(-1)} aria-label="Turn left"><Left /></button><span className="pill"><Turn />Drag to rotate</span><button className="b ic" onClick={() => nudge(1)} aria-label="Turn right"><Right /></button></div>
    </div>
  );
}
