// Finds the way between two browsers. STUN tells a browser its own address, which is enough on some
// networks. The relay (TURN) carries the game when the two networks do not let each other in.
import iceServers from '../../relay.js';

const relays = (Array.isArray(iceServers) ? iceServers : []).filter(s => [s?.urls].flat().some(u => /^turns?:/.test(u)) && s.username && s.credential);
export const SERVERS = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, ...relays];

// Asks the relay for a place, the same way a room does.
async function ask() {
  if (!relays.length) return 'off';
  let pc, t;
  try {
    pc = new RTCPeerConnection({ iceServers: relays, iceTransportPolicy: 'relay' }); pc.createDataChannel('test');
    return await new Promise((ok, no) => {
      t = setTimeout(() => ok('bad'), 9000);
      pc.onicecandidate = e => { if (!e.candidate) ok('bad'); else if (e.candidate.candidate) ok('on'); };
      pc.createOffer().then(o => pc.setLocalDescription(o)).catch(no);
    });
  } catch { return 'bad'; } finally { clearTimeout(t); pc?.close(); }
}
// on: friends can be anywhere. off: nothing pasted yet. bad: the relay said no or did not answer.
let asked = null;
export const checkRelay = () => (asked ??= ask().then(s => { if (s === 'bad') asked = null; return s; }));
