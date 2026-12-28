// One picture of the round, packed into about 1 KB, and the buttons friends send back.
export const KINDS = ['stapler', 'keyboard', 'chair', 'lunch', 'coffee', 'extinguisher', 'duck', 'cactus', 'staple', 'mop', 'speedy', 'shredder', 'rifle', 'ruler'];
export const STATES = ['count', 'play', 'over', 'board', 'done'];

const buf = new ArrayBuffer(4096), dv = new DataView(buf);
let o = 0;
const u8 = n => dv.setUint8(o++, n);
const u16 = n => { dv.setUint16(o, n & 65535); o += 2; };
const i16 = n => { dv.setInt16(o, Math.max(-32767, Math.min(32767, Math.round(n)))); o += 2; };
const m = n => i16(n * 200); // metres
const v = n => i16(n * 500); // speed
const FAR = 100, z = n => m(n + FAR); // the race course runs a long way towards -z
const a = n => i16(Math.atan2(Math.sin(n), Math.cos(n)) * 10000); // angle

export function pack(s) {
  o = 0; u8(1); u8(s.round); dv.setUint32(o, s.t >>> 0); o += 4; u8(s.state); u16(s.ct * 100); u8(s.ex[0]); u8(s.ex[1]); u16(s.ex[2]); u8((s.grid ? 1 : 0) | (s.ball ? 2 : 0) | (s.brawl ? 4 : 0));
  for (const f of s.f) {
    u8(f.s | (f.fl << 2)); if (f.s === 3) continue;
    u8(f.stress); u8(f.item); u8(f.ammo); u8(f.kills); u8(f.cd); a(f.yaw); for (let i = 0; i < 39; i++) (i % 3 === 2 ? z : m)(f.p[i]);
    if (f.fl & 16) { u16(f.n); m(f.pos.x); m(f.pos.y); z(f.pos.z); v(f.vel.x); v(f.vel.y); v(f.vel.z); v(f.kick.x); v(f.kick.z); const q = f.trail; u8((q.side + 1) | ((q.last + 1) << 2) | (q.held ? 16 : 0)); u8(q.wr * 100); }
    if (f.fl & 32) { const r = f.trail.rope; m(r.x); m(r.y); z(r.z); m(r.px); z(r.pz); u16(r.len * 100); u16(r.want * 100); } // the cord somebody swings on
  }
  if (s.grid) {
    for (let i = 0; i < 140; i += 4) u8(s.tiles[i] | (s.tiles[i + 1] << 2) | (s.tiles[i + 2] << 4) | (s.tiles[i + 3] << 6));
    for (let i = 0; i < 48; i += 8) { let b = 0; for (let j = 0; j < 8; j++) if (s.panes[i + j]) b |= 1 << j; u8(b); }
  }
  if (s.ball) { u8(s.ball.live ? 1 : 0); m(s.ball.pos.x); m(s.ball.pos.y); m(s.ball.pos.z); }
  if (s.brawl) {
    const b = s.brawl; u8(b.gust); u8(b.lane); u8(b.car.on ? 1 : 0); m(b.car.x); m(b.car.y); m(b.car.z); u8(b.car.dir > 0 ? 1 : 0);
    u8(b.props.length); for (const p of b.props) { u8(p.i); m(p.x); m(p.y); m(p.z); a(p.rx); a(p.rz); }
    u8(b.items.length); for (const p of b.items) { u8(p.id); u8(p.k); m(p.x); m(p.z); }
    u8(b.shots.length); for (const p of b.shots) { u8(p.id); u8(p.k); m(p.x); m(p.y); m(p.z); a(p.rx); a(p.ry); a(p.rz); }
    u8(b.stinks.length); for (const p of b.stinks) { m(p.x); m(p.z); }
  }
  return buf.slice(0, o);
}

export function unpack(b) {
  const d = new DataView(b); let k = 0;
  const r8 = () => d.getUint8(k++), r16 = () => { k += 2; return d.getUint16(k - 2); }, ri = () => { k += 2; return d.getInt16(k - 2); }, rm = () => ri() / 200, rv = () => ri() / 500, ra = () => ri() / 10000, many = (max, fn) => Array.from({ length: Math.min(max, r8()) }, fn);
  try {
    if (r8() !== 1) return null;
    const s = { round: r8(), t: (k += 4, d.getUint32(k - 4)), state: r8(), ct: r16() / 100, ex: [r8(), r8(), r16()], f: [], tiles: null, panes: null, ball: null, brawl: null }, has = r8();
    for (let i = 0; i < 8; i++) {
      const q = r8(), f = { s: q & 3, fl: q >> 2 };
      if (f.s !== 3) {
        f.stress = r8(); f.item = r8(); f.ammo = r8(); f.kills = r8(); f.cd = r8(); f.yaw = ra(); f.p = new Float32Array(39); for (let j = 0; j < 39; j++) f.p[j] = rm() - (j % 3 === 2 ? FAR : 0);
        if (f.fl & 16) f.own = { n: r16(), pos: [rm(), rm(), rm() - FAR], vel: [rv(), rv(), rv()], kick: [rv(), rv()], trail: (q => ({ side: (q & 3) - 1, last: ((q >> 2) & 3) - 1, held: !!(q & 16), wr: r8() / 100 }))(r8()) };
        if (f.fl & 32) f.rope = { x: rm(), y: rm(), z: rm() - FAR, px: rm(), pz: rm() - FAR, len: r16() / 100, want: r16() / 100 };
      }
      s.f.push(f);
    }
    if (has & 1) {
      s.tiles = new Uint8Array(140); s.panes = [];
      for (let i = 0; i < 140; i += 4) { const q = r8(); for (let j = 0; j < 4; j++) s.tiles[i + j] = (q >> (j * 2)) & 3; }
      for (let i = 0; i < 48; i += 8) { const q = r8(); for (let j = 0; j < 8; j++) s.panes.push((q >> j) & 1); }
    }
    if (has & 2) s.ball = { live: r8() === 1, x: rm(), y: rm(), z: rm() };
    if (has & 4) {
      s.brawl = { gust: r8(), lane: r8(), car: { on: r8() === 1, x: rm(), y: rm(), z: rm(), dir: r8() ? 1 : -1 } };
      s.brawl.props = many(16, () => ({ i: r8(), x: rm(), y: rm(), z: rm(), rx: ra(), rz: ra() })); s.brawl.items = many(16, () => ({ id: r8(), k: r8(), x: rm(), z: rm() }));
      s.brawl.shots = many(40, () => ({ id: r8(), k: r8(), x: rm(), y: rm(), z: rm(), rx: ra(), ry: ra(), rz: ra() })); s.brawl.stinks = many(12, () => ({ x: rm(), z: rm() }));
    }
    return s;
  } catch { return null; }
}

const clampPitch = n => Math.max(-.9, Math.min(.9, n));
const unit = n => Math.round(Math.max(-1, Math.min(1, n)) * 100);
export function packKeys(n, i) {
  const more = i.seen !== undefined, b = new ArrayBuffer(more ? 13 : 10), d = new DataView(b), aims = i.yaw !== undefined;
  d.setUint8(0, 2); d.setUint16(1, n & 65535); d.setInt8(3, unit(i.x)); d.setInt8(4, unit(i.z)); d.setUint8(5, (i.hit ? 1 : 0) | (i.dive ? 2 : 0) | (((i.emote || 0) & 3) << 2) | (aims ? 16 : 0));
  if (aims) { d.setInt16(6, Math.round(Math.atan2(Math.sin(i.yaw), Math.cos(i.yaw)) * 10000)); d.setInt16(8, Math.round(i.pitch * 10000)); }
  if (more) { d.setUint8(10, (i.use ? 1 : 0) | (i.power ? 2 : 0) | (i.reload ? 4 : 0) | (i.zoom ? 8 : 0) | (i.walk ? 16 : 0)); d.setUint16(11, i.seen & 65535); } // Shift Wars. seen: the moment on your screen when you pressed
  return b;
}
export function unpackKeys(b) {
  if (b.byteLength !== 10 && b.byteLength !== 13) return null; const more = d => { const k = d.getUint8(10); return { use: !!(k & 1), power: !!(k & 2), reload: !!(k & 4), zoom: !!(k & 8), walk: !!(k & 16), seen: d.getUint16(11) }; };
  const d = new DataView(b); if (d.getUint8(0) !== 2) return null;
  const f = d.getUint8(5); return { n: d.getUint16(1), x: d.getInt8(3) / 100, z: d.getInt8(4) / 100, hit: !!(f & 1), dive: !!(f & 2), emote: (f >> 2) & 3, ...(f & 16 ? { yaw: d.getInt16(6) / 10000, pitch: clampPitch(d.getInt16(8) / 10000) } : {}), ...(b.byteLength === 13 ? more(d) : {}) };
}
