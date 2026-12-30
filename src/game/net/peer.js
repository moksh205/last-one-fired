// Online rooms. The person who makes the room runs the round in their browser; friends send their
// buttons and get back pictures of the round 30 times a second. PeerJS' free server only introduces
// the browsers to each other. After that they talk directly, or through the relay (relay.js).
// If the host goes away, a friend becomes the host and the others follow (see handover.js).
import { Peer } from 'peerjs';
import { newCode, cleanName } from './text.js';
import { SERVERS } from './relay.js';

export const VERSION = 18, MAX = 8;
export const lineOf = code => 'last-one-fired-v5-' + code; // where you reach the host of a room
const options = () => ({ debug: 0, config: { iceServers: SERVERS, sdpSemantics: 'unified-plan' }, ...(window.__lofPeer || {}) }); // __lofPeer: a test server
// Keeps the line to the room service open, so friends can always find you.
const stay = p => p.on('disconnected', () => setTimeout(() => { if (!p.destroyed && p.disconnected) try { p.reconnect(); } catch { /* next time */ } }, 1200));

// Text messages can arrive out of order, so each has a number and waits for its turn.
class Link {
  constructor(conn, onText, onData) {
    this.conn = conn; this.out = 0; this.next = 0; this.wait = new Map(); this.heard = performance.now();
    conn.on('data', d => {
      this.heard = performance.now();
      if (typeof d !== 'string') { const b = d instanceof ArrayBuffer ? d : d?.buffer instanceof ArrayBuffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : null; if (b) onData(b); return; }
      if (d.length > 20000) return; let m; try { m = JSON.parse(d); } catch { return; }
      if (!Array.isArray(m) || !Number.isInteger(m[0]) || m[0] < this.next || m[0] > this.next + 500) return;
      this.wait.set(m[0], m[1]); while (this.wait.has(this.next)) { const x = this.wait.get(this.next); this.wait.delete(this.next++); if (x && typeof x === 'object') onText(x); }
    });
  }
  say(m) { if (this.conn.open) try { this.conn.send(JSON.stringify([this.out++, m])); } catch {} }
  // Skips a picture when the line is already full, so nobody falls behind.
  data(b) { const c = this.conn; if (c.open && (c.dataChannel?.bufferedAmount || 0) < 48000) try { c.send(b); } catch {} }
  close() { try { this.conn.close(); } catch {} }
}

export class Host {
  constructor(on) { this.on = on; this.guests = []; this.ids = 1; this.lines = []; this.queue = []; this.duty = false; this.shut = false; this.seen = Date.now(); }
  open(tries = 4) {
    return new Promise((ok, no) => {
      this.code = newCode();
      const p = this.first = new Peer(lineOf(this.code), options()); let done = false;
      const t = setTimeout(() => { if (!done) { done = true; p.destroy(); no(new Error('slow')); } }, 12000);
      p.on('open', () => { if (done) return; done = true; clearTimeout(t); this.start(p); ok(this.code); });
      p.on('error', e => { if (!done && e.type === 'unavailable-id' && tries) { done = true; clearTimeout(t); p.destroy(); this.open(tries - 1).then(ok, no); } else if (!done) { done = true; clearTimeout(t); p.destroy(); no(e); } });
      p.on('connection', c => this.meet(c)); stay(p);
    });
  }
  start(p) {
    this.lines.push(p); if (this.duty) return; this.duty = true; this.seen = Date.now(); this.beat = setInterval(() => this.check(), 2000);
    for (const [g, m] of this.queue.splice(0)) if (g.link.conn.open) this.enter(g, m);
  }
  // A friend becomes the host. They keep the line the others already know, and the room code follows a moment later.
  adopt(p, code) { this.code = code; this.start(p); setTimeout(() => this.claim(), 600); }
  claim(n = 80) {
    if (this.shut || !n) return; const p = new Peer(lineOf(this.code), options()); let mine = false, dead = false;
    p.on('connection', c => this.meet(c)); stay(p);
    p.on('open', () => { if (this.shut) p.destroy(); else if (!mine) { mine = true; this.lines.push(p); } });
    p.on('error', () => { if (mine || dead) return; dead = true; p.destroy(); setTimeout(() => this.claim(n - 1), 2500); }); // the old host still has it
  }
  meet(conn) {
    const g = { id: 0, name: '', wins: 0, in: false, peer: conn.peer };
    g.link = new Link(conn, m => {
      if (m.t === 'hi' && !g.in && !g.hi) {
        g.hi = true; if (this.duty) return this.enter(g, m);
        this.queue.push([g, m]); setTimeout(() => { if (!this.duty) { this.queue = this.queue.filter(q => q[0] !== g); this.refuse(g, 'busy'); } }, 6000); // they found out first that the host is gone
      } else if (g.in && m.t === 'bye') this.drop(g); else if (g.in && m.t === 'ask') this.on.ask?.(g, m);
    }, b => { if (g.in) this.on.input(g, b); });
    const wait = () => setTimeout(() => this.drop(g), 8000); conn.on('close', wait); conn.on('error', wait); // the line broke without a goodbye: they may be back in a moment, and keep their seat
    setTimeout(() => { if (!g.in) g.link.close(); }, 30000);
  }
  refuse(g, why) { g.link.say({ t: 'no', why }); setTimeout(() => g.link.close(), 600); }
  enter(g, m) {
    const was = this.guests.find(x => x.peer === g.peer); // the same person on a new line
    const why = this.shut ? 'busy' : m.v !== VERSION ? 'version' : !was && this.guests.length >= MAX - 1 ? 'full' : ''; if (why) return this.refuse(g, why);
    if (was) { was.in = false; this.guests = this.guests.filter(x => x !== was); was.link.close(); }
    g.id = this.ids++; g.name = cleanName(m.name) || 'Guest'; g.outfit = String(m.outfit || ''); g.hat = m.hat | 0; g.in = true; this.guests.push(g); this.on.join(g, was);
  }
  drop(g) {
    if (!g.in || this.shut) return; if (Date.now() - this.seen > 8500) this.on.woke();
    g.in = false; this.guests = this.guests.filter(x => x !== g); g.link.close(); this.on.leave(g);
  }
  check() {
    const now = performance.now(), slept = Date.now() - this.seen > 8500; if (slept && this.guests.length) this.on.woke(); this.seen = Date.now();
    const quiet = slept ? [] : this.guests.filter(g => now - g.link.heard > 16000); if (quiet.length && quiet.length === this.guests.length) this.on.woke(5); // nobody answers: maybe it is us
    for (const g of [...this.guests]) if (quiet.includes(g)) { g.link.say({ t: 'out' }); this.drop(g); } else g.link.say({ t: 'p' });
  }
  all(m) { for (const g of this.guests) g.link.say(m); }
  data(b) { for (const g of this.guests) if (g.seat >= 0) g.link.data(b); }
  close(bye = {}) { if (this.shut) return; clearInterval(this.beat); this.all({ t: 'bye', ...bye }); this.shut = true; const l = [...this.lines, this.first]; setTimeout(() => l.forEach(p => p?.destroy()), 250); this.guests = []; }
}

export class Guest {
  // desk: where the others knock if you become the host.
  constructor(on) { this.on = on; this.desk = new Host(on.desk); this.limit = 20000; this.n = 0; }
  line() {
    if (this.peer && !this.peer.destroyed) return this.peer;
    const p = this.peer = new Peer(options()); stay(p); p.on('connection', c => this.desk.meet(c)); return p;
  }
  // to: the host's line. Used to join, to come back, and to follow the room to a new host.
  join(to, hi, wait = 28000) {
    this.hangUp();
    return new Promise((ok, no) => {
      const p = this.line(); let done = false, met = false, link = null;
      const end = () => { done = true; clearTimeout(t); p.off('error', bad); p.off('open', call); };
      const fail = w => { if (done) return; end(); link?.close(); no(new Error(w)); }, t = setTimeout(() => fail(met ? 'blocked' : 'slow'), wait);
      const bad = e => { if (e.type !== 'disconnected') fail(e.type === 'peer-unavailable' ? 'missing' : e.type === 'negotiation-failed' ? 'blocked' : e.type || 'error'); };
      const call = () => {
        p.off('open', call); met = true; const c = p.connect(to, { reliable: false, serialization: 'raw' }); if (!c) return fail('slow');
        const l = link = new Link(c, m => {
          if (m.t === 'p' || this.gone) return; if (m.t === 'no') return fail(String(m.why)); if (m.t === 'out') return this.link === l && this.lost('away');
          if (m.t === 'lobby' && !done) { end(); this.link = l; this.watch(); this.on.enter?.(); ok(); }
          if (this.link === l) this.on.text(m);
        }, b => { if (this.link === l) this.on.data(b); });
        c.on('open', () => l.say({ t: 'hi', v: VERSION, ...hi }));
        c.on('close', () => { if (!done) fail('closed'); else if (this.link === l) this.lost('closed'); }); c.on('error', () => { if (!done) fail('blocked'); else if (this.link === l) this.lost('weak'); });
      };
      p.on('error', bad); if (p.open) call(); else { p.on('open', call); if (p.disconnected && !p.destroyed) try { p.reconnect(); } catch { /* it already does */ } }
    });
  }
  watch() { this.seen = Date.now(); this.slept = -1e9; clearInterval(this.beat); this.beat = setInterval(() => this.check(), 1000); }
  check() {
    const now = performance.now(), l = this.link; if (!l) return;
    if (Date.now() - this.seen > 5000) { this.slept = now; l.heard = Math.max(l.heard, now - this.limit + 4000); } // your phone slept: first see if the host still answers
    this.seen = Date.now(); if (++this.n % 2) l.say({ t: 'p' });
    if (now - l.heard > this.limit) this.lost(l.conn.peerConnection?.connectionState === 'connected' ? 'asleep' : 'weak');
  }
  // how: closed (the host is gone), asleep (their phone is), weak (the internet is), away (you were).
  lost(how) { if (this.gone || !this.link) return; if (Date.now() - this.seen > 5000 || performance.now() - this.slept < 30000) how = 'away'; this.hangUp(); this.on.lost(how); }
  say(m) { this.link?.say(m); }
  data(b) { this.link?.data(b); }
  hangUp() { clearInterval(this.beat); const l = this.link; this.link = null; l?.close(); }
  give() { this.gone = true; this.hangUp(); return this.line(); } // you become the host and keep your line
  close() { if (this.gone) return; this.gone = true; clearInterval(this.beat); this.link?.say({ t: 'bye' }); const p = this.peer; setTimeout(() => p?.destroy(), 250); }
}
