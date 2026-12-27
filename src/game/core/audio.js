// Office fight effects are made in code. The music is public/music.mp3, or elevator music made
// here if that file is missing.
let ctx, master, musicBus, sfxBus, levels = [1, 1], song, songBus, songReady = false, noise, timer, next = 0, step = 0, tempo = 1, on = true;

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
  songBus = ctx.createGain(); songBus.gain.value = .4 * levels[0]; songBus.connect(master);
  song = new Audio((import.meta.env.BASE_URL || './') + 'music.mp3'); song.loop = true;
  song.addEventListener('canplay', () => { songReady = true; });
  ctx.createMediaElementSource(song).connect(songBus);
}
const playSong = () => { if (song?.paused) song.play().catch(() => { /* no file, or not tapped yet */ }); };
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

const hz = n => 440 * 2 ** ((n - 69) / 12);
const CH = [[50, [65, 69, 72, 76]], [43, [65, 69, 71, 76]], [48, [64, 67, 71, 74]], [45, [64, 67, 73, 76]]];
const TUNE = [81, 0, 79, 76, 0, 77, 0, 74, 76, 0, 74, 71, 0, 72, 0, 0, 79, 0, 76, 74, 0, 76, 0, 72, 73, 0, 76, 79, 0, 81, 0, 0];
function sched() {
  if (!ctx || ctx.state !== 'running' || songReady) return; const len = .145 / tempo;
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
  mix(music, effects) { levels = [music, effects]; if (musicBus) musicBus.gain.value = .3 * music; if (sfxBus) sfxBus.gain.value = effects; if (songBus) songBus.gain.value = .4 * music; },
  toggle() { on = !on; if (master) master.gain.value = on ? .7 : 0; return on; },
  set(v) { on = v; if (master) master.gain.value = on ? .7 : 0; },
  pause(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); if (p) song?.pause(); else playSong(); },
  get on() { return on; }
};
