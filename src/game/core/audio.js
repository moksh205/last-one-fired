// Office fight effects are made in code. The music is public/music.mp3, or elevator music made
// here if that file is missing.
let ctx, master, musicBus, sfxBus, levels = [1, 1], song, songBus, songReady = false, noise, timer, next = 0, step = 0, tempo = 1, on = true, mood = '', string = null; // mood: '' for the office, or the name of an adventure world

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? .7 : 0;
  const comp = ctx.createDynamicsCompressor(); master.connect(comp).connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = .3 * levels[0]; musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = levels[1]; sfxBus.connect(master);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  loadSong();
}
// Your own song goes through the same volume controls as everything else.
function loadSong() {
  songBus = ctx.createGain(); songBus.gain.value = mood ? 0 : .4 * levels[0]; songBus.connect(master);
  song = new Audio((import.meta.env.BASE_URL || './') + 'music.mp3'); song.loop = true;
  song.addEventListener('canplay', () => { songReady = true; });
  ctx.createMediaElementSource(song).connect(songBus);
}
const playSong = () => { if (song?.paused && !mood) song.play().catch(() => { /* no file, or not tapped yet */ }); };
function tone(f0, f1, len, type = 'sine', vol = .3, at = 0, bus = sfxBus) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + .02);
}
function hiss(len, freq, vol = .3, type = 'bandpass', at = 0, q = 1, bus = sfxBus) {
  if (!ctx) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + len);
}

export const sfx = {
  punch(v = 1) { hiss(.09, 900, .5 * v, 'lowpass'); tone(190, 60, .13, 'triangle', .5 * v); },
  slam(v = 1) { hiss(.18, 500, .7 * v, 'lowpass'); tone(150, 38, .3, 'sine', .8 * v); },
  keys(v = 1) { for (let i = 0; i < 6; i++) hiss(.03, 2600 + Math.random() * 2500, .35 * v, 'bandpass', i * .022, 3); tone(240, 80, .12, 'square', .15 * v); },
  staple(v = 1) { hiss(.03, 3800, .4 * v, 'bandpass', 0, 4); tone(900, 300, .04, 'square', .12 * v); },
  whoosh(v = 1) { hiss(.2, 700, .22 * v, 'bandpass', 0, .8); },
  glass(v = 1) { for (let i = 0; i < 9; i++) tone(1800 + Math.random() * 3800, 1500, .16 + Math.random() * .2, 'sine', .09 * v, Math.random() * .16); hiss(.3, 5200, .35 * v, 'highpass'); },
  jump(v = 1) { tone(300, 640, .16, 'sine', .22 * v); tone(420, 860, .1, 'triangle', .1 * v, .02); },
  splat(v = 1) { hiss(.25, 380, .5 * v, 'lowpass'); tone(320, 90, .22, 'sawtooth', .1 * v); },
  pickup() { tone(520, 780, .09, 'square', .1); tone(780, 1040, .1, 'square', .1, .07); },
  coffee() { tone(330, 660, .16, 'sine', .22); tone(660, 990, .2, 'sine', .2, .12); },
  dive(v = 1) { tone(260, 620, .2, 'sine', .2 * v); hiss(.2, 1100, .16 * v); },
  alarm() { for (let i = 0; i < 3; i++) { tone(740, 740, .13, 'square', .09, i * .3); tone(560, 560, .13, 'square', .09, i * .3 + .15); } },
  rumble() { hiss(1, 130, .8, 'lowpass'); tone(70, 30, .9, 'sine', .5); },
  tick() { tone(660, 660, .1, 'square', .12); }, go() { tone(990, 990, .35, 'square', .14); tone(1320, 1320, .3, 'square', .08); },
  fired(v = 1) { [392, 370, 349, 311].forEach((f, i) => tone(f, f * (i === 3 ? .84 : .98), i === 3 ? .6 : .2, 'sawtooth', v * .16, i * .2)); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .2, 'square', .13, i * .12)); },
  spray(v = 1) { hiss(.12, 2600, .22 * v, 'bandpass', 0, .6); },
  squeak(v = 1) { tone(700, 1500, .09, 'square', .14 * v); tone(1400, 620, .16, 'square', .12 * v, .09); },
  horn() { for (const a of [0, .32]) { tone(392, 392, .24, 'sawtooth', .13, a); tone(494, 494, .24, 'sawtooth', .13, a); } },
  vroom() { tone(70, 190, .8, 'sawtooth', .28); hiss(.9, 260, .5, 'lowpass'); },
  wind() { hiss(1.6, 500, .4, 'bandpass', 0, .7); hiss(1.6, 900, .3, 'bandpass', .9, .7); },
  coin() { tone(988, 988, .07, 'square', .12); tone(1319, 1319, .25, 'square', .12, .07); },
  no() { tone(220, 160, .16, 'square', .12); },
  click() { tone(700, 500, .05, 'square', .1); }, chute(v = 1) { hiss(.35, 900, .3 * v, 'lowpass'); }
};

// Extra sounds for the adventure worlds, and new versions of some that everyone knows.
Object.assign(sfx, {
  sand() { hiss(1, 2600, .34, 'bandpass', 0, .7); tone(180, 1500, .8, 'sine', .14); tone(270, 2250, .8, 'sine', .07, .04); },
  blade(v = 1) { hiss(.22, 3200, .26 * v, 'bandpass', 0, 2.5); tone(2300, 900, .16, 'triangle', .05 * v); },
  gem(v = 1) { tone(1175, 1175, .1, 'sine', .16 * v); tone(1760, 1760, .28, 'sine', .14 * v, .05); },
  spot(v = 1) { tone(587, 587, .1, 'square', .12 * v); tone(622, 622, .3, 'square', .14 * v, .1); hiss(.2, 1800, .2 * v); },
  hay(v = 1) { for (let i = 0; i < 5; i++) hiss(.09, 2200 + Math.random() * 1800, .2 * v, 'bandpass', i * .035, .8); tone(120, 60, .16, 'sine', .3 * v); },
  smoke(v = 1) { hiss(.7, 620, .5 * v, 'lowpass'); tone(110, 50, .2, 'sine', .4 * v); }
});
const DRUM = { dum: (v = 1, at = 0, bus) => { tone(128, 58, .26, 'sine', .85 * v, at, bus); hiss(.03, 700, .3 * v, 'lowpass', at, 1, bus); }, tek: (v = 1, at = 0, bus) => { hiss(.05, 3400, .5 * v, 'bandpass', at, 2.4, bus); tone(820, 520, .05, 'triangle', .2 * v, at, bus); } };
const riff = (notes, gap, v) => notes.forEach((n, i) => n && pluck(n, v, i * gap, sfxBus));
const OTHER = { // sounds that change with the world
  tick: () => DRUM.tek(1, 0, sfxBus), go: () => { DRUM.dum(1, 0, sfxBus); riff([62, 69, 74], .05, .6); }, click: () => pluck(mood === 'night' ? 62 : 74, .3, 0, sfxBus), coin: () => riff([74, 78], .07, .4),
  win: () => { riff(mood === 'night' ? [62, 65, 69, 74, 72, 74] : [62, 66, 69, 70, 69, 74, 78], .11, .7); DRUM.dum(.9, 0, sfxBus); DRUM.dum(.9, .66, sfxBus); }
};
for (const [k, fn] of Object.entries(OTHER)) { const usual = sfx[k]; sfx[k] = v => (mood ? ctx && fn(v) : usual(v)); }

const hz = n => 440 * 2 ** ((n - 69) / 12);
// A plucked string, worked out once and then played faster or slower for every note.
function pluck(n, vol = .5, at = 0, bus = musicBus) {
  if (!ctx) return;
  if (!string) { const r = ctx.sampleRate, N = Math.round(r / 220), ring = Float32Array.from({ length: N }, () => Math.random() * 2 - 1); string = ctx.createBuffer(1, r * 1.5, r); const d = string.getChannelData(0); for (let i = 0; i < d.length; i++) { const a = i % N; d[i] = ring[a]; ring[a] = (ring[a] * .55 + ring[(a + 1) % N] * .45) * .9965; } }
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = string; s.playbackRate.value = hz(n) / 220;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.15); s.connect(g).connect(bus); s.start(t); s.stop(t + 1.2);
}
function drone(n, len, vol, at) { // a long low string
  const t = ctx.currentTime + at, f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 420;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * .25); g.gain.linearRampToValueAtTime(.0001, t + len * 1.05); f.connect(g).connect(musicBus);
  for (const d of [-4, 5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + len * 1.06); }
}
// Each tune gets the step (four to a beat) and how many seconds from now it sounds.
const SCORE = {
  palace: { beat: .139, play(i, at) {
    const b = i % 16, bar = (i >> 4) % 8, half = i >> 7, m = [69, 0, 70, 69, 67, 66, 67, 0, 66, 0, 63, 66, 62, 0, 0, 0, 69, 0, 70, 69, 67, 66, 67, 69, 70, 69, 67, 66, 67, 0, 0, 0, 74, 0, 72, 70, 69, 0, 70, 72, 70, 69, 67, 66, 69, 0, 0, 0, 67, 66, 63, 62, 63, 0, 66, 67, 66, 63, 62, 0, 62, 0, 0, 0][(i >> 1) % 64], root = [38, 38, 43, 38, 43, 38, 39, 38][bar];
    if (i % 2 === 0 && m) { pluck(m, .5, at); if (half % 2) pluck(m + 12, .16, at + .012); if (b % 8 === 6) pluck(m + 1, .14, at + .07); }
    if (b === 0) { drone(root, .139 * 16, .13, at); drone(root + 7, .139 * 16, .07, at); } if ([0, 6, 8].includes(b)) pluck(root + 12, .34, at);
    if (b === 0 || b === 8) DRUM.dum(.6, at, musicBus); if ([2, 6, 12].includes(b)) DRUM.tek(.55, at, musicBus); else if (b % 2 && (i * 7) % 5 < 2) DRUM.tek(.16, at, musicBus);
    if (half % 2 && b % 4 === 2) hiss(.05, 8200, .09, 'highpass', at, 1, musicBus);
  } },
  night: { beat: .172, play(i, at) {
    const b = i % 16, bar = (i >> 4) % 8, half = i >> 7, low = [[50, 57, 62, 57], [50, 58, 62, 58], [50, 57, 62, 57], [48, 55, 60, 55]][bar % 4], m = [74, 0, 0, 72, 70, 0, 69, 0, 0, 0, 65, 67, 69, 0, 0, 0, 70, 0, 0, 69, 67, 0, 65, 0, 64, 0, 65, 0, 62, 0, 0, 0][(i >> 1) % 32];
    if (b % 2 === 0) pluck(low[(b >> 1) % 4], b % 8 ? .26 : .36, at); if (b === 0) { drone(bar % 4 === 3 ? 36 : 38, .172 * 16, .16, at); drone(bar % 4 === 3 ? 43 : 45, .172 * 16, .08, at); }
    if (m && i % 2 === 0 && bar < 4 + 4 * (half % 2)) { tone(hz(m), hz(m), .5, 'sine', .17, at, musicBus); tone(hz(m) * 1.004, hz(m) * 1.004, .42, 'triangle', .05, at, musicBus); }
    if (b === 0 || b === 10) DRUM.dum(.4, at, musicBus); if (b === 4 || b === 12) hiss(.09, 5200, .07, 'highpass', at, 1, musicBus);
    if (i % 64 === 0) { tone(880, 878, 1.6, 'sine', .07, at, musicBus); tone(1318, 1316, 1.2, 'sine', .04, at, musicBus); }
  } }
};
function perform() {
  const S = SCORE[mood], len = S.beat / tempo; if (next < ctx.currentTime) next = ctx.currentTime + .05;
  while (next < ctx.currentTime + .3) { S.play(step, next - ctx.currentTime); next += len; step++; }
}
const CH = [[50, [65, 69, 72, 76]], [43, [65, 69, 71, 76]], [48, [64, 67, 71, 74]], [45, [64, 67, 73, 76]]];
const TUNE = [81, 0, 79, 76, 0, 77, 0, 74, 76, 0, 74, 71, 0, 72, 0, 0, 79, 0, 76, 74, 0, 76, 0, 72, 73, 0, 76, 79, 0, 81, 0, 0];
function sched() {
  if (!ctx || ctx.state !== 'running') return; if (mood) return perform();
  if (songReady) return; const len = .145 / tempo;
  if (next < ctx.currentTime) next = ctx.currentTime + .05;
  while (next < ctx.currentTime + .3) {
    const at = next - ctx.currentTime, i = step % 64, [root, notes] = CH[i >> 4], b = i % 16;
    if ([0, 6, 8, 14].includes(b)) tone(hz(root - (b === 6 || b === 14 ? 5 : 0)), hz(root - (b === 6 || b === 14 ? 5 : 0)), .3, 'triangle', .5, at, musicBus);
    if ([0, 3, 6, 10, 13].includes(b)) notes.forEach(n => tone(hz(n), hz(n), .16, 'triangle', .1, at, musicBus));
    if (b % 2 === 0) hiss(.04, 7000, .1, 'highpass', at, 1, musicBus);
    if (b === 4 || b === 12) hiss(.05, 2400, .14, 'bandpass', at, 3, musicBus);
    const m = TUNE[(step >> 1) % 32]; if (m && step % 2 === 0 && (step >> 6) % 2 === 0) tone(hz(m), hz(m), .24, 'sine', .22, at, musicBus);
    next += len; step++;
  }
}
export const audio = {
  start() { init(); ctx?.resume(); playSong(); if (!timer && ctx) timer = setInterval(sched, 80); },
  tempo(t) { tempo = t; if (song) song.playbackRate = Math.min(1.25, t); },
  // How loud the music and the effects are, 0 to 1.
  mix(music, effects) { levels = [music, effects]; if (musicBus) musicBus.gain.value = .3 * music; if (sfxBus) sfxBus.gain.value = effects; if (songBus) songBus.gain.value = mood ? 0 : .4 * music; },
  // The adventure worlds have their own music, so your song waits.
  mood(name) { mood = name; step = 0; next = 0; if (songBus) songBus.gain.value = name ? 0 : .4 * levels[0]; if (name) song?.pause(); else if (timer) playSong(); },
  toggle() { on = !on; if (master) master.gain.value = on ? .7 : 0; return on; },
  set(v) { on = v; if (master) master.gain.value = on ? .7 : 0; },
  pause(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); if (p) song?.pause(); else playSong(); },
  get on() { return on; }
};
