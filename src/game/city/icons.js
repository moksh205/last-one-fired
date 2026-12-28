// Little pictures for the mini map, the big map and the signs in the city. All drawn in code.
export const COLORS = { rings: '#3f8cff', cup: '#b5722f', fist: '#e8433f', paw: '#ff8a3a', van: '#6a45d8', clock: '#1fa67a', hammer: '#e08a1c', bag: '#c2417d', balloon: '#ff4f9a', star: '#ffc51f', leap: '#1f9c94', bread: '#c98a3a', scroll: '#8b2440', eye: '#5b4aa8', lamp: '#e08a1c', crime: '#ff2e3d', tower: '#2b3a8f', goal: '#ffc51f', pal: '#4be08a' };
const line = (g, w, pts, close) => { g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const DRAW = { // in a square from -1 to 1
  rings(g) { g.lineWidth = .3; g.beginPath(); g.arc(0, 0, .5, 0, 7); g.stroke(); },
  cup(g) { g.fillRect(-.5, -.3, .8, .85); g.lineWidth = .16; g.beginPath(); g.arc(.32, .05, .24, -1.5, 1.5); g.stroke(); line(g, .13, [[-.3, -.45], [-.22, -.7]]); g.stroke(); line(g, .13, [[.02, -.45], [.1, -.7]]); g.stroke(); },
  fist(g) { for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-.6 + i * .3, -.5 + (i % 3 ? 0 : .08), .27, .6, .13); g.fill(); } g.beginPath(); g.roundRect(-.6, -.05, 1.2, .62, .22); g.fill(); },
  paw(g) { dot(g, 0, .25, .36); for (const [x, y] of [[-.5, -.05], [-.2, -.42], [.2, -.42], [.5, -.05]]) dot(g, x, y, .17); },
  van(g) { g.beginPath(); g.roundRect(-.68, -.42, 1.36, .74, .14); g.fill(); g.globalCompositeOperation = 'destination-out'; g.fillRect(.22, -.28, .32, .28); g.globalCompositeOperation = 'source-over'; dot(g, -.35, .4, .2); dot(g, .35, .4, .2); },
  clock(g) { g.lineWidth = .18; g.beginPath(); g.arc(0, .04, .55, 0, 7); g.stroke(); line(g, .16, [[0, -.26], [0, .06], [.24, .2]]); g.stroke(); },
  hammer(g) { g.save(); g.rotate(.7); g.fillRect(-.1, -.3, .2, .95); g.fillRect(-.42, -.6, .84, .36); g.restore(); },
  bag(g) { g.beginPath(); g.roundRect(-.55, -.2, 1.1, .75, .16); g.fill(); g.lineWidth = .15; g.beginPath(); g.arc(0, -.2, .3, Math.PI, 0); g.stroke(); },
  balloon(g) { g.beginPath(); g.ellipse(0, -.18, .42, .5, 0, 0, 7); g.fill(); line(g, .1, [[0, .32], [.1, .5], [-.06, .75]]); g.stroke(); },
  star(g) { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? .3 : .72, a = i * .6283 - 1.571; p.push([Math.cos(a) * r, Math.sin(a) * r]); } line(g, .1, p, true); g.fill(); },
  leap(g) { line(g, .2, [[0, -.65], [0, .2]]); g.stroke(); line(g, .2, [[-.35, -.1], [0, .28], [.35, -.1]]); g.stroke(); g.beginPath(); g.ellipse(0, .55, .6, .16, 0, 0, 7); g.fill(); },
  bread(g) { g.beginPath(); g.ellipse(0, .05, .68, .4, -.35, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; for (const x of [-.28, .02, .32]) { line(g, .09, [[x - .1, -.12 - x * .3], [x + .08, .2 - x * .3]]); g.stroke(); } g.globalCompositeOperation = 'source-over'; },
  scroll(g) { g.fillRect(-.42, -.5, .84, 1); g.beginPath(); g.roundRect(-.6, -.66, 1.2, .24, .12); g.fill(); g.beginPath(); g.roundRect(-.6, .42, 1.2, .24, .12); g.fill(); },
  eye(g) { g.lineWidth = .16; g.beginPath(); g.moveTo(-.7, 0); g.quadraticCurveTo(0, -.7, .7, 0); g.quadraticCurveTo(0, .7, -.7, 0); g.stroke(); dot(g, 0, 0, .22); },
  lamp(g) { g.beginPath(); g.moveTo(0, -.7); g.quadraticCurveTo(.5, 0, 0, .35); g.quadraticCurveTo(-.5, 0, 0, -.7); g.fill(); g.fillRect(-.45, .42, .9, .2); },
  crime(g) { g.fillRect(-.12, -.62, .24, .78); dot(g, 0, .46, .16); },
  tower(g) { line(g, .16, [[-.4, .62], [0, -.5], [.4, .62]]); g.stroke(); line(g, .12, [[-.22, .16], [.22, .16]]); g.stroke(); dot(g, 0, -.5, .18); },
  goal(g) { dot(g, 0, 0, .42); }, tick(g) { line(g, .26, [[-.45, .02], [-.12, .38], [.5, -.36]]); g.stroke(); }
};
export function drawIcon(g, name, x, y, r, { color = COLORS[name] || '#3f8cff', done = false, fade = 1 } = {}) {
  g.save(); g.translate(x, y); g.globalAlpha = fade; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = done ? '#7c86a8' : color; g.beginPath(); g.arc(0, 0, r * .86, 0, 7); g.fill(); g.restore();
  const c = pictures[name] ||= paint(name); g.globalAlpha = fade; g.drawImage(c, x - r * .82, y - r * .82, r * 1.64, r * 1.64); if (done) { g.save(); g.translate(x + r * .62, y + r * .62); g.fillStyle = '#2ed16b'; g.beginPath(); g.arc(0, 0, r * .5, 0, 7); g.fill(); g.scale(r * .5, r * .5); g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; DRAW.tick(g); g.restore(); } g.globalAlpha = 1;
}
const pictures = {};
function paint(name) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); g.scale(58, 58); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; (DRAW[name] || DRAW.goal)(g); return c; }
