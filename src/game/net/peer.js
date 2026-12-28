// Online rooms. The person who makes the room runs the round in their browser; friends send their
// buttons and get back pictures of the round 30 times a second. PeerJS' free server only introduces
// the browsers to each other. After that they talk directly, or through the relay (relay.js).
import { Peer } from 'peerjs';
import { newCode, cleanName } from './text.js';
import { findRelay } from './relay.js';

const PRE = 'last-one-fired-v5-';
export const VERSION = 10, MAX = 8;
const options = async () => ({ debug: 0, config: { iceServers: (await findRelay()).list, sdpSemantics: 'unified-plan' }, ...(window.__lofPeer || {}) }); // __lofPeer: a test server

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
  constructor(on) { this.on = on; this.guests = []; this.ids = 1; }
  async open(tries = 4) {
    const how = await options();
    return new Promise((ok, no) => {
      this.code = newCode();
      const p = this.peer = new Peer(PRE + this.code, how); let done = false;
      const t = setTimeout(() => { if (!done) { done = true; p.destroy(); no(new Error('slow')); } }, 12000);
      p.on('open', () => { done = true; clearTimeout(t); this.beat = setInterval(() => this.check(), 2000); ok(this.code); });
      p.on('error', e => { if (!done && e.type === 'unavailable-id' && tries) { done = true; clearTimeout(t); p.destroy(); this.open(tries - 1).then(ok, no); } else if (!done) { done = true; clearTimeout(t); p.destroy(); no(e); } });
      p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => { try { p.reconnect(); } catch {} }, 1500); });
      p.on('connection', c => this.meet(c));
    });
  }
  meet(conn) {
    const g = { id: this.ids++, name: '', wins: 0, in: false };
    g.link = new Link(conn, m => {
      if (m.t === 'hi' && !g.in) {
        const why = m.v !== VERSION ? 'version' : this.guests.length >= MAX - 1 ? 'full' : ''; if (why) { g.link.say({ t: 'no', why }); setTimeout(() => g.link.close(), 600); return; }
        g.name = cleanName(m.name) || 'Guest'; g.outfit = String(m.outfit || ''); g.hat = m.hat | 0; g.in = true; this.guests.push(g); this.on.join(g);
      } else if (g.in && m.t === 'bye') this.drop(g);
    }, b => { if (g.in) this.on.input(g, b); });
    conn.on('close', () => this.drop(g)); conn.on('error', () => this.drop(g));
    setTimeout(() => { if (!g.in) g.link.close(); }, 30000);
  }
  drop(g) { if (!g.in) return; g.in = false; this.guests = this.guests.filter(x => x !== g); g.link.close(); this.on.leave(g); }
  check() { const now = performance.now(); for (const g of [...this.guests]) if (now - g.link.heard > 12000) this.drop(g); else g.link.say({ t: 'p' }); }
  all(m) { for (const g of this.guests) g.link.say(m); }
  data(b) { for (const g of this.guests) if (g.seat >= 0) g.link.data(b); }
  close() { clearInterval(this.beat); this.all({ t: 'bye' }); const p = this.peer; setTimeout(() => p?.destroy(), 250); this.guests = []; }
}

export class Guest {
  constructor(on) { this.on = on; }
  async join(code, hi) {
    const how = await options(); if (this.gone) throw new Error('closed');
    return new Promise((ok, no) => {
      const p = this.peer = new Peer(how); let done = false;
      const fail = w => { if (done) return; done = true; clearTimeout(t); this.close(); no(new Error(w)); }, t = setTimeout(() => fail(this.met ? 'blocked' : 'slow'), 28000);
      p.on('error', e => { if (!done) fail(e.type === 'peer-unavailable' ? 'missing' : e.type === 'negotiation-failed' ? 'blocked' : e.type || 'error'); });
      p.on('open', () => {
        this.met = true; const c = p.connect(PRE + code, { reliable: false, serialization: 'raw' });
        this.link = new Link(c, m => { if (m.t === 'p') return; if (m.t === 'no') return fail(m.why); if (m.t === 'lobby' && !done) { done = true; clearTimeout(t); this.beat = setInterval(() => { this.link.say({ t: 'p' }); if (performance.now() - this.link.heard > 12000) this.lost(); }, 2000); ok(); } this.on.text(m); }, b => this.on.data(b));
        c.on('open', () => this.link.say({ t: 'hi', v: VERSION, ...hi })); c.on('close', () => done ? this.lost() : fail('closed')); c.on('error', () => done ? this.lost() : fail('blocked'));
      });
    });
  }
  lost() { if (this.gone) return; this.close(); this.on.lost(); }
  say(m) { this.link?.say(m); }
  data(b) { this.link?.data(b); }
  close() { this.gone = true; clearInterval(this.beat); this.link?.say({ t: 'bye' }); const p = this.peer; setTimeout(() => p?.destroy(), 250); }
}
