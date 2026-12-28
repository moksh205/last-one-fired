// The two adventure worlds: a desert palace at sunset and an old town at night.
// Each has the same fields as the places in places.js, plus a skyline of its own.
import * as THREE from 'three';
import { merged, box, cyl, ball, cap, cone, torus, toy } from './shapes.js';
import { tier } from '../core/device.js';
import { seeded } from '../core/util.js';
import { paints } from '../city/paints.js';

const lathe = (points, n = 14) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n);
// An onion dome, 1 m wide and about 1.5 m tall.
export const onion = (n = 14) => lathe([[.42, 0], [.5, .1], [.56, .28], [.55, .45], [.44, .68], [.26, .9], [.11, 1.08], [.045, 1.26], [0, 1.5]], n);
// A doorway with a pointed top. w and h are the opening, t the thickness and rim the stone around it.
export function archway(w, h, t, rim = .5) {
  const s = new THREE.Shape(), o = new THREE.Path(), W = w / 2 + rim, H = h + rim * 1.2, a = w / 2;
  s.moveTo(-W, 0); s.lineTo(-W, H); s.lineTo(W, H); s.lineTo(W, 0); s.lineTo(a, 0); s.lineTo(a, h * .55); s.quadraticCurveTo(a * 1.02, h * .84, 0, h); s.quadraticCurveTo(-a * 1.02, h * .84, -a, h * .55); s.lineTo(-a, 0); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -t / 2);
}
export const roofShape = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };

const GOLD = '#f2b632', TEAL = '#1f9c94', SAND = '#e9bf7e', DARK = '#5b2b1c', WINE = '#a62a3c';
const crescent = (x, y, z, k = 1) => [[cyl(.05 * k, .05 * k, .9 * k, 6), GOLD, [x, y + .4 * k, z]], [ball(.13 * k, 8), GOLD, [x, y + .15 * k, z]], [torus(.26 * k, .06 * k, 14, 4.4), GOLD, [x, y + 1.05 * k, z], [0, 0, -.6]]];

export const SCENES = {
  squad: {
    scene: true, name: 'The Depot', danger: 'Watch the corners.', sky: ['#2a3f9c', '#7f97f2', '#ffd6b4'], fog: '#cdcbee', sun: ['#ffe9cf', 2.9], hemi: ['#ffffff', '#a8a9d8', 1.95], windows: ['#2f3f8c', '#ffe2a0', .8],
    floor: 2, city: ['#8f9be0'], stone: 3, tint: t => (t.ring === 0 ? '#c8ff3d' : (t.i + t.j) % 2 ? '#6a75a8' : '#626da0'),
    rail: () => [[box(2, .12, .12), '#c8ff3d', [0, .9, 0]], [box(2, .1, .1), '#38415f', [0, .3, 0]], [box(.14, 1.8, .14), '#38415f', [-1, 0, 0]]]
  },
  hero: {
    scene: true, name: 'Hero City', danger: 'It is a long way down.', sky: ['#1f7fe0', '#7cc6ff', '#dff3ff'], fog: '#c6e4fb', sun: ['#fff1d2', 3.1], hemi: ['#ffffff', '#aebfe6', 1.9], windows: ['#3f6fc4', '#fff2b0', .86],
    floor: 2, city: ['#8fb4dc'], stone: 3, tint: t => (t.ring === 0 ? '#ffc51f' : (t.i + t.j) % 2 ? '#8d97b8' : '#8590b2'),
    rail: () => [[cyl(.07, .07, 2, 7), '#e8433f', [0, .9, 0], [0, 0, Math.PI / 2]], [cyl(.05, .05, 2, 6), '#f4f6fb', [0, .3, 0], [0, 0, Math.PI / 2]], [box(.16, 1.8, .16), '#f4f6fb', [-1, 0, 0]], [ball(.15, 8), '#ffc51f', [-1, .98, 0]]]
  },
  palace: {
    scene: true, name: 'The Sand Palace', danger: 'Blades, spikes and a very long way down.', sky: ['#127f9c', '#7fd0c4', '#ffe3a3'], fog: '#f7d79c', sun: ['#ffd595', 3], hemi: ['#fff1d8', '#b06a3e', 1.55], windows: ['#5b2b1c', '#ffd36b', .7],
    floor: 5, city: ['#e9bf7e'], stone: 1, tint: t => (t.ring === 0 ? '#1f9c94' : t.ring === 1 ? '#f1cf94' : (t.i + t.j) % 2 ? '#e9bd7c' : '#e2b270'),
    rail: () => [[box(2, .26, .42), '#f7deb0', [0, .82, 0]], [box(2, .3, .5), '#d9a765', [0, -.7, 0]], ...[-.5, .5].map(x => [archway(.62, 1.15, .22, .17), SAND, [x, -.58, 0]]), [cyl(.17, .2, 1.75, 10), '#f7deb0', [-1, 0, 0]], [ball(.27, 12), TEAL, [-1, 1.06, 0]], [cone(.09, .3, 8), GOLD, [-1, 1.42, 0]]]
  },
  night: {
    scene: true, name: 'The Old Town', danger: 'Guards with lanterns, and no railings at all.', sky: ['#0a1030', '#25357f', '#7a5fae'], fog: '#2b356f', sun: ['#c3d0ff', 2.7], hemi: ['#b3c0ff', '#4a3d78', 1.95], windows: ['#1a2050', '#ffd36b', .7],
    floor: 6, city: ['#4a5aa0'], stone: 2, tint: t => (t.ring === 0 ? '#5d6aa8' : (t.i + t.j) % 2 ? '#7f8bc4' : '#7682ba'),
    rail: () => [[box(2, .8, .34), '#6f7ab8', [0, -.35, 0]], ...[-.5, .5].map(x => [box(.62, .55, .4), '#8893cf', [x, .3, 0]]), [box(.4, 1.5, .5), '#5d68a6', [-1, 0, 0]], [cyl(.03, .03, .5, 6), '#2a2350', [-1, 1, 0]], [box(.26, .34, .26), '#ffd36b', [-1, 1.35, 0]], [cone(.26, .22, 4), '#2a2350', [-1, 1.62, 0], [0, .785, 0]]]
  }
};
export const isScene = key => Object.hasOwn(SCENES, key);

/* ---------- Stone with a pattern painted by the graphics chip ---------- */
function pattern(material, sides, tops) {
  material.customProgramCacheKey = () => sides + tops; // or every pattern would look like the first one
  material.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vW, vN;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 at = vec4(position, 1.0); vec3 up = normal;
      #ifdef USE_INSTANCING
        at = instanceMatrix * at; up = mat3(instanceMatrix) * up;
      #endif
      vW = (modelMatrix * at).xyz; vN = normalize(mat3(modelMatrix) * up);`);
    s.fragmentShader = `varying vec3 vW, vN;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 n = abs(vN); float k = 1.0, grain = h2(floor(vW.xz * 9.0) + floor(vW.y * 9.0)) - .5;
        if (n.y > .7) { vec2 p = vW.xz; ${tops} } else { vec2 q = vec2(n.x > .5 ? vW.z : vW.x, vW.y); ${sides} }
        diffuseColor.rgb *= k * (1.0 + grain * .06); }`);
  };
  return material;
}
const bricks = (h, w, dark) => `float row = floor(q.y / ${h}), u = q.x / ${w} + mod(row, 2.0) * .5; k *= .95 + .1 * h2(vec2(floor(u), row)); k *= 1.0 - ${dark} * max(step(.93, fract(u)), step(.9, fract(q.y / ${h})));`;
const star = `vec2 g = abs(fract(p / 2.0) - .5); float s = min(max(g.x, g.y), (g.x + g.y) * .7071); k *= 1.0 - .2 * step(abs(s - .33), .016) - .2 * step(abs(s - .27), .008); k *= s < .27 ? 1.07 : 1.0; k *= 1.0 - .1 * step(.485, max(g.x, g.y));`;
const roofTiles = `vec2 t = vec2(p.x / .5, p.y / .62 + mod(floor(p.x / .5), 2.0) * .5); vec2 c = fract(t); k *= .9 + .16 * h2(floor(t)); k *= 1.0 - .22 * max(step(.9, c.x), step(.88, c.y));`;
export const stones = {
  3: paints.glass,
  1: pattern(new THREE.MeshLambertMaterial({ vertexColors: true }), bricks('.62', '1.35', '.16'), star),
  2: pattern(new THREE.MeshLambertMaterial({ vertexColors: true }), bricks('.5', '1.05', '.14'), roofTiles)
};
// The town far below: small roofs and streets, painted on one flat sheet.
const town = (street, lamp) => pattern(new THREE.MeshLambertMaterial({ vertexColors: false }), '', `vec2 b = p / 9.0, c = floor(b), f = fract(b); float r = h2(c), a = step(.13, f.x) * step(.13, f.y), q = step(.5, fract(r * 7.0)) * step(abs(f.x - .56), .02) + step(fract(r * 7.0), .5) * step(abs(f.y - .56), .02);
  k = mix(${street}, .78 + r * .5, a) * (1.0 - .25 * a * min(1.0, q)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.0 + (r - .5) * .5, 1.0, 1.0 - (r - .5) * .5), a); diffuseColor.rgb += ${lamp} * (1.0 - a) * step(.86, h2(floor(p / 1.6))) * step(length(fract(p / 1.6) - .5), .3);`);
const TOWNS = { squad: () => { const m = town('.5', 'vec3(0.0)'); m.color.set('#5d68a8'); return m; }, hero: () => { const m = town('.5', 'vec3(0.0)'); m.color.set('#7f9cc4'); return m; }, palace: () => { const m = town('1.25', 'vec3(0.0)'); m.color.set('#b0705a'); return m; }, night: () => { const m = town('.55', 'vec3(1.6, .95, .3)'); m.color.set('#38427f'); return m; } };
// Lamps, windows and eyes that shine by themselves.
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true });

/* ---------- Buildings of the skyline ---------- */
const windowsOf = (w, h, d, color, rows, cols, ww = .7, wh = 1.3, skip = () => false) => { const out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (skip(r, c)) continue; const x = (c - (cols - 1) / 2) * (w / cols), y = h * (.24 + (r * .62) / rows); out.push([box(ww, wh, .1), color, [x, y, d / 2 + .02]], [box(.1, wh, ww), color, [w / 2 + .02, y, x * (d / w)]], [box(.1, wh, ww), color, [-w / 2 - .02, y, x * (d / w)]]); } return out; };
const KITS = {
  squad: () => [
    { stone: [[new THREE.BoxGeometry(10, 24, 9), '#7d8be0', [0, 12, 0]], [new THREE.BoxGeometry(10.6, .7, 9.6), '#c8ff3d', [0, 24, 0]]], lit: [] }, { stone: [[new THREE.BoxGeometry(8, 33, 8), '#6573cc', [0, 16.5, 0]], [cyl(.12, .3, 8, 6), '#ffffff', [0, 37, 0]]], lit: [] },
    { stone: [[new THREE.BoxGeometry(13, 17, 8), '#e3b79c', [0, 8.5, 0]], [new THREE.BoxGeometry(13.6, .7, 8.6), '#fff2e2', [0, 17, 0]]], lit: [] }, { stone: [[new THREE.BoxGeometry(9, 27, 9), '#a8a2ea', [0, 13.5, 0]], [new THREE.BoxGeometry(4, 4, 4), '#fff2e2', [0, 29, 0]]], lit: [] }
  ],
  hero: () => [
    { stone: [[new THREE.BoxGeometry(9, 26, 9), '#7fb2e6', [0, 13, 0]], [new THREE.BoxGeometry(6, 8, 6), '#8fc0ee', [0, 30, 0]], [cyl(.1, .25, 7, 6), '#ffffff', [0, 37, 0]]], lit: [] }, { stone: [[new THREE.BoxGeometry(8, 34, 8), '#6f8ff0', [0, 17, 0]], [new THREE.BoxGeometry(8.6, .8, 8.6), '#f4f6fb', [0, 34, 0]]], lit: [] },
    { stone: [[new THREE.BoxGeometry(12, 18, 7), '#c99a86', [0, 9, 0]], [new THREE.BoxGeometry(12.6, .7, 7.6), '#efe0c8', [0, 18, 0]], [cyl(1.2, 1.2, 2.4, 10), '#a5713d', [3, 20, 0]]], lit: [] }, { stone: [[new THREE.BoxGeometry(10, 23, 10), '#8fd0c8', [0, 11.5, 0]], [new THREE.BoxGeometry(5, 5, 5), '#f4f6fb', [0, 25, 0]]], lit: [] }
  ],
  palace: () => [
    { stone: [[box(9, 16, 9), '#e6b877', [0, 8, 0]], [box(9.8, .8, 9.8), '#f7deb0', [0, 16, 0]], [cyl(3.7, 3.9, 2.4, 12), '#f1cf94', [0, 17.5, 0]], [onion(14), TEAL, [0, 18.5, 0], [0, 0, 0], [7.6, 6, 7.6]], ...crescent(0, 27, 0, 1.6), ...[-1, 1].flatMap(x => [-1, 1].flatMap(z => [[cyl(.7, .8, 3, 8), '#f7deb0', [x * 4.2, 17.5, z * 4.2]], [onion(8), GOLD, [x * 4.2, 19, z * 4.2], [0, 0, 0], [1.7, 1.6, 1.7]]]))], lit: windowsOf(9, 16, 9, DARK, 3, 3, 1.1, 2.1) },
    { stone: [[cyl(1.3, 1.9, 30, 10), '#efca8c', [0, 15, 0]], ...[10, 19, 26].flatMap(y => [[cyl(2.3, 1.7, .9, 10), '#f7deb0', [0, y, 0]], [cyl(2.3, 2.3, .3, 10), TEAL, [0, y + .6, 0]]]), [cyl(1.1, 1.1, 4, 8), '#e6b877', [0, 31, 0]], [onion(10), GOLD, [0, 33, 0], [0, 0, 0], [3, 3, 3]], ...crescent(0, 37.3, 0, 1.2)], lit: [] },
    { stone: [[box(8, 9, 7), '#dba867', [0, 4.5, 0]], [box(8.6, .6, 7.6), '#f1cf94', [0, 9.1, 0]], ...[-3, -1, 1, 3].map(x => [box(1, .9, .6), '#f1cf94', [x, 9.8, 3.3]]), [box(4, 4, 4), '#e6b877', [-1.4, 11, -.6]], [onion(10), WINE, [-1.4, 13, -.6], [0, 0, 0], [3.6, 2.6, 3.6]]], lit: windowsOf(8, 9, 7, DARK, 2, 3, .9, 1.6) },
    { stone: [[archway(6, 11, 3, 2), '#e9bf7e', [0, 0, 0]], [box(11, 1, 3.6), '#f7deb0', [0, 13.6, 0]], ...[-4, 0, 4].map(x => [onion(8), x ? TEAL : GOLD, [x, 14, 0], [0, 0, 0], [2.2, 2.4, 2.2]])], lit: [] }
  ],
  night: () => [
    { stone: [[box(8, 12, 8), '#6b75b4', [0, 6, 0]], [roofShape(9.4, 5, 9), '#8a3f63', [0, 12, 0]], [box(1.2, 4, 1.2), '#4d5690', [2.4, 14.6, 1]], [box(8.2, .4, 8.2), '#4d5690', [0, 6.2, 0]], [box(.4, 12, .3), '#4d5690', [-3.9, 6, 4]], [box(.4, 12, .3), '#4d5690', [3.9, 6, 4]]], lit: windowsOf(8, 12, 8, '#ffc95c', 3, 3, .8, 1.3, (r, c) => (r * 5 + c * 3) % 4 === 1) },
    { stone: [[box(5, 24, 5), '#5f6aa8', [0, 12, 0]], [box(6, 1, 6), '#7f8ac6', [0, 24, 0]], [cone(4.4, 9, 4), '#4b3f86', [0, 29, 0], [0, .785, 0]], [ball(.4, 8), GOLD, [0, 33.8, 0]], ...[-1, 1].flatMap(x => [-1, 1].map(z => [cone(.7, 2.4, 4), '#4b3f86', [x * 2.7, 25.6, z * 2.7], [0, .785, 0]]))], lit: [...windowsOf(5, 24, 5, '#ffc95c', 4, 1, .9, 1.8, r => r === 1), [cyl(1.3, 1.3, .15, 18), '#fff0b8', [0, 20.6, 2.5], [1.57, 0, 0]]] },
    { stone: [[box(10, 8, 7), '#59639f', [0, 4, 0]], [roofShape(8, 4, 11), '#5a3f7e', [0, 8, 0], [0, 1.571, 0]], [box(1, 3, 1), '#454d84', [-3, 11, 0]]], lit: windowsOf(10, 8, 7, '#ffc95c', 2, 4, .8, 1.2, (r, c) => (r + c) % 3 === 0) },
    { stone: [[cyl(3.4, 3.8, 15, 12), '#656fae', [0, 7.5, 0]], [cyl(4, 4, 1, 12), '#7f8ac6', [0, 15, 0]], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [box(1, 1.1, .7), '#7f8ac6', [Math.sin(i * .785) * 3.6, 16, Math.cos(i * .785) * 3.6], [0, i * .785, 0]]), [cone(3, 5, 12), '#8a3f63', [0, 19, 0]]], lit: [[box(.8, 1.6, .2), '#ffc95c', [0, 9, 3.6]], [box(.8, 1.6, .2), '#ffc95c', [0, 4.5, 3.75]]] }
  ]
};
// The big building in the middle, behind the main screen.
const GRAND = {
  squad: () => ({ stone: [[new THREE.BoxGeometry(44, 26, 16), '#7d8be0', [0, 13, 0]], [new THREE.BoxGeometry(45, 1.2, 17), '#c8ff3d', [0, 26, 0]], [new THREE.BoxGeometry(17, 22, 15), '#8f9cee', [0, 37, 0]], [new THREE.BoxGeometry(18, 1.2, 16), '#fff2e2', [0, 48, 0]], [cyl(6.6, 6.6, 1.2, 40), '#fff8e6', [0, 37, 7.8], [1.57, 0, 0]], [torus(6.7, .6, 40), '#ff4a5e', [0, 37, 8.3]], [new THREE.BoxGeometry(.8, 4.8, .4), '#262d47', [0, 39, 8.6]], [new THREE.BoxGeometry(3.4, .8, .4), '#262d47', [1.4, 37, 8.6]], ...[-30, 30].flatMap(x => [[new THREE.BoxGeometry(14, 34, 12), '#a8a2ea', [x, 17, 0]], [new THREE.BoxGeometry(14.8, 1, 12.8), '#fff2e2', [x, 34, 0]]])], lit: [...[-16, -11, 11, 16].flatMap(x => [6, 12, 18].map(y => [new THREE.BoxGeometry(3, 3.4, .2), '#ffe2a0', [x, y, 8.05]]))] }),
  hero: () => ({ stone: [[new THREE.BoxGeometry(24, 62, 18), '#6f8ff0', [0, 31, 0]], [new THREE.BoxGeometry(18, 14, 14), '#86a3f6', [0, 69, 0]], [new THREE.BoxGeometry(25, 1.4, 19), '#ffc51f', [0, 62, 0]], [cyl(.3, .8, 20, 8), '#e8433f', [0, 86, 0]], ...[-30, 30].flatMap(x => [[new THREE.BoxGeometry(18, 40, 14), '#8fd0c8', [x, 20, 0]], [new THREE.BoxGeometry(18.8, 1, 14.8), '#f4f6fb', [x, 40, 0]]])], lit: [] }),
  palace: () => ({ stone: [[box(46, 16, 14), '#e6b877', [0, 8, 0]], [box(48, 1, 15), '#f7deb0', [0, 16, 0]], [box(22, 12, 14), '#efca8c', [0, 22, 0]], [box(23.4, 1, 15), '#f7deb0', [0, 28, 0]], [cyl(7.4, 7.8, 4, 20), '#f1cf94', [0, 30, 0]], [onion(24), TEAL, [0, 31.6, 0], [0, 0, 0], [15.4, 12, 15.4]], ...crescent(0, 49, 0, 2.8), ...[-15, 15].flatMap(x => [[cyl(4, 4.2, 3, 16), '#f1cf94', [x, 17.6, 0]], [onion(18), GOLD, [x, 19, 0], [0, 0, 0], [8, 6.6, 8]]]), ...[-25, 25].flatMap(x => [[cyl(1.6, 2.2, 38, 12), '#efca8c', [x, 19, 3]], [cyl(2.8, 2, 1, 12), '#f7deb0', [x, 30, 3]], [cyl(2.8, 2.8, .4, 12), TEAL, [x, 30.7, 3]], [onion(12), TEAL, [x, 38, 3], [0, 0, 0], [3.8, 3.8, 3.8]]]), ...[-18, -12, -6, 6, 12, 18].map(x => [archway(3.6, 9, 1, .5), '#f7deb0', [x, 1, 7.1]]), [archway(6, 13, 1.6, 1), '#fbe9c4', [0, 0, 7.4]]], lit: [...[-18, -12, -6, 6, 12, 18].map(x => [box(3.4, 7.6, .2), DARK, [x, 4.6, 6.95]]), [box(6, 11, .2), '#7a2030', [0, 5.5, 7.05]], ...[-7, -3.5, 0, 3.5, 7].map(x => [box(1.4, 4, .2), DARK, [x, 23, 7.05]])] }),
  night: () => ({ stone: [[box(18, 26, 16), '#626da9', [0, 13, 0]], [roofShape(21, 12, 17), '#8a3f63', [0, 26, 0]], ...[-13, 13].flatMap(x => [[box(8, 36, 8), '#5a649e', [x, 18, 2]], [box(9.2, 1.4, 9.2), '#7f8ac6', [x, 36, 2]], [cone(7, 15, 4), '#4b3f86', [x, 44, 2], [0, .785, 0]], [ball(.7, 8), GOLD, [x, 52, 2]]]), ...[-32, 32].map(x => [box(16, 14, 12), '#525c96', [x, 7, 0]]), ...[-32, 32].map(x => [roofShape(18, 8, 13), '#5a3f7e', [x, 14, 0]]), [archway(4.4, 10, 1, .9), '#8893cf', [0, 0, 8.2]]], lit: [[cyl(3.2, 3.2, .3, 28), '#ffe08a', [0, 20.5, 8.05], [1.57, 0, 0]], [box(4.4, 8.6, .2), '#ff9d4a', [0, 4.3, 8.02]], ...[-13, 13].flatMap(x => [8, 17, 27].map(y => [box(1.6, 3.4, .2), '#ffc95c', [x, y, 6.05]])), ...[-32, 32].flatMap(x => [-4, 0, 4].map(o => [box(1.6, 2.6, .2), '#ffc95c', [x + o, 8, 6.05]]))] })
};
// Things standing around you on the main screen.
const flame = (x, y, z, k = 1) => [[ball(.2 * k, 10), '#ffb52e', [x, y, z], [0, 0, 0], [1, 1.6, 1]], [ball(.12 * k, 8), '#fff0a8', [x, y - .03, z + .06 * k], [0, 0, 0], [1, 1.5, 1]]];
const palm = (x, z, h = 5) => [...[0, 1, 2, 3, 4].map(i => [cyl(.17 - i * .012, .21 - i * .012, h / 5 + .1, 8), i % 2 ? '#a5713d' : '#b9824a', [x + i * i * .035, (h / 5) * (i + .5), z], [0, 0, -.05 * i]]), ...[0, 1, 2, 3, 4, 5, 6].map(i => [cap(.17, 1.7, 7), i % 2 ? '#2f9e52' : '#3fb865', [x + .56 + Math.sin(i * .9) * .95, h + .12, z + Math.cos(i * .9) * .95], [Math.cos(i * .9) * 1.95, 0, -Math.sin(i * .9) * 1.95], [1, 1, .4]]), ...[0, 1, 2].map(i => [ball(.14, 8), '#7a3f1d', [x + .56 + Math.sin(i * 2) * .22, h - .12, z + Math.cos(i * 2) * .22]])];
const STAGE = {
  squad: () => ({
    stone: [], lit: [...[-6.6, 6.6].map(x => [box(.2, 3, .2), '#c8ff3d', [x, 4.6, -4.4]])],
    toy: [...[-9.6, -8.4, -7.2].flatMap((x, i) => [[box(1.1, 3.6, 1), i % 2 ? '#7d8be0' : '#6a78d4', [x, 1.8, -4.4]], [box(.5, .07, .06), '#262d47', [x, 2.9, -3.88]], [box(.5, .07, .06), '#262d47', [x, 2.7, -3.88]], [box(.08, .3, .08), '#ffd84d', [x + .36, 1.8, -3.86]]]), ...[[8.4, 0, -3.8, 1.7], [10, 0, -3.4, 1.4], [8.9, 1.7, -3.7, 1.2]].flatMap(([x, y, z, s]) => [[box(s, s, s), '#cf9a58', [x, y + s / 2, z]], [box(s * 1.02, s * .14, s * 1.02), '#f6ead2', [x, y + s * .5, z]]]),
      ...[-6.6, 6.6].map(x => [box(.4, 6.2, .4), '#38415f', [x, 3.1, -4.6]]), [cyl(1.1, 1.1, .7, 28), '#ff4a5e', [5.2, 1.3, .2], [1.57, 0, 0]], [cyl(.92, .92, .74, 28), '#fff8e6', [5.2, 1.3, .22], [1.57, 0, 0]], [torus(1.1, .12, 28), '#c62d44', [5.2, 1.3, .52]], [box(.11, .62, .06), '#262d47', [5.2, 1.56, .62]], [box(.44, .11, .06), '#262d47', [5.4, 1.3, .62]], ...[-1, 1].flatMap(s => [[ball(.44, 16), '#ffc51f', [5.2 + s * .7, 2.42, .2], [0, 0, -s * .5], [1, .75, 1]], [cyl(.11, .15, .5, 8), '#262d47', [5.2 + s * .66, .2, .2], [0, 0, s * .35]]]),
      ...[-5.4].flatMap(x => [[cyl(.9, .9, .12, 26), '#ffffff', [x, 1.7, -.6], [1.57, 0, .3]], [cyl(.62, .62, .14, 26), '#ff4a5e', [x, 1.7, -.6], [1.57, 0, .3]], [cyl(.34, .34, .16, 26), '#ffffff', [x, 1.7, -.6], [1.57, 0, .3]], [cyl(.14, .14, .18, 18), '#ff4a5e', [x, 1.7, -.6], [1.57, 0, .3]], [box(.12, 1.7, .12), '#8a5a36', [x, .8, -.75]]])]
  }),
  hero: () => ({
    stone: [], lit: [...[-7.6, 7.6].map(x => [ball(.3, 8), '#ff5a4a', [x, 7.4, -5]])],
    toy: [...[-9.4].flatMap(x => [[cyl(1.7, 1.7, 2.8, 16), '#b9824a', [x, 3.4, -4.6]], [cone(2, 1.3, 16), '#5a4a5e', [x, 5.4, -4.6]], ...[2.6, 4.1].map(y => [cyl(1.74, 1.74, .14, 16), '#6b4526', [x, y, -4.6]]), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [cyl(.1, .1, 2, 6), '#4b4360', [x + a * 1.1, 1, -4.6 + b * 1.1]])]), [box(2.4, 1.5, 2), '#d5dbe8', [9.4, .75, -4.4]], [cyl(.8, .8, .1, 18), '#4a5270', [9.4, 1.54, -4.4]], [box(1.8, 1.2, 1.6), '#c3cad8', [10.6, .6, -1.6]], [cyl(.62, .62, .1, 18), '#4a5270', [10.6, 1.24, -1.6]], ...[-7.6, 7.6].flatMap(x => [[cyl(.09, .16, 7.2, 8), '#e8433f', [x, 3.6, -5]], [cyl(.5, .5, .1, 12), '#ffffff', [x, 5, -5]]]), [cap(.13, 2, 8), '#ff4f6a', [-5.4, .16, 1.6], [0, .4, 1.57]], [ball(.3, 12), '#ff4f6a', [-6.4, .34, 1.2]], [ball(.3, 12), '#ff4f6a', [-4.5, .34, 2]], [box(1.2, .8, .9), '#8a5a36', [5.2, .4, 1.6], [0, -.4, 0]], [box(.4, .16, .1), '#ffc51f', [5.1, .84, 2], [0, -.4, 0]]]
  }),
  palace: () => ({
    stone: [...[-7.2, 7.2].flatMap(x => [[cyl(.62, .7, 6.4, 14), '#f1cf94', [x, 3.2, -4]], [cyl(.95, .7, .6, 14), '#f7deb0', [x, 6.5, -4]], [cyl(.9, 1, .5, 14), '#d9a765', [x, .25, -4]]]), [archway(12.6, 5.4, 1, .8), '#e9bf7e', [0, 1.6, -4]], [box(16.6, .7, 1.7), '#f7deb0', [0, 8.2, -4]], ...[-6, 0, 6].map(x => [onion(14), x ? TEAL : GOLD, [x, 8.5, -4], [0, 0, 0], [1.7, 1.8, 1.7]]), [cyl(1.9, 2.1, .5, 20), '#f7deb0', [-9.6, .25, 1]], [cyl(.4, .6, 1.3, 12), '#f7deb0', [-9.6, 1, 1]], [cyl(1, .4, .4, 16), '#f7deb0', [-9.6, 1.7, 1]]],
    toy: [...palm(-11.4, -6.4, 6), ...palm(11.2, -5.6, 5.2), ...palm(9.9, 4.4, 3.8), [cyl(1.7, 1.7, .12, 20), '#4fd0d8', [-9.6, .5, 1]], ...[-5.4, 5.4].flatMap(x => [[box(1.5, 4.4, .12), WINE, [x, 5, -3.35]], [box(1.5, .3, .14), GOLD, [x, 2.9, -3.34]], [ball(.34, 10), GOLD, [x, 4.9, -3.3], [0, 0, 0], [1, 1, .3]]]), [box(5.4, .05, 3.6), '#8f2136', [0, .03, .8]], [box(4.9, .06, 3.1), '#c33a4d', [0, .035, .8]], ...[-3.9, -3.2].map((x, i) => [ball(.42, 12), i ? '#1f9c94' : '#d1495b', [x, .3, -1.4 + i * .5], [0, 0, 0], [1.2, .7, 1]]), ...[[3.6, -1.5, .5], [4.3, -1, .38]].flatMap(([x, z, r]) => [[ball(r, 14), '#c96f3a', [x, r * .95, z], [0, 0, 0], [1, 1.15, 1]], [cyl(r * .42, r * .5, r * .5, 12), '#c96f3a', [x, r * 2.1, z]], [torus(r * .44, r * .1, 14), GOLD, [x, r * 2.35, z], [1.57, 0, 0]]]), ...[-4.6, 4.6].flatMap(x => [[cyl(.1, .16, 1.3, 8), '#8a5a1c', [x, .65, 1.4]], [cyl(.42, .2, .3, 12), GOLD, [x, 1.4, 1.4]]])],
    lit: [...flame(-4.6, 1.78, 1.4, 1.3), ...flame(4.6, 1.78, 1.4, 1.3)]
  }),
  night: () => ({
    stone: [[box(4.6, 5, 4.4), '#626da9', [-9.4, 2.5, -5.4]], [roofShape(5.6, 2.8, 5), '#8a3f63', [-9.4, 5, -5.4]], [box(5, 3.6, 4), '#59639f', [9.2, 1.8, -5.6]], [roofShape(6, 2.6, 4.8), '#5a3f7e', [9.2, 3.6, -5.6]], [box(1.1, 3, 1.1), '#454d84', [4.4, 1.5, -5.8]], [box(1.4, .3, 1.4), '#7f8ac6', [4.4, 3.1, -5.8]], [cyl(1.6, 1.7, 7, 12), '#5a649e', [-4.6, 3.5, -7.4]], [cone(2.3, 3.4, 12), '#4b3f86', [-4.6, 8.7, -7.4]]],
    toy: [...[[-6.6, 1.2, 1.5], [6.9, 1.8, 1.25]].flatMap(([x, z, r]) => [[ball(r, 14), '#d9a93f', [x, .1, z], [0, 0, 0], [1, .85, 1]], [ball(r * .7, 12), '#efc65a', [x + .3, r * .55, z + .1], [0, 0, 0], [1, .7, 1]]]), ...[-3.6, 4.2].flatMap((x, i) => [[box(.95, .95, .95), '#7d5534', [x, .48, -2 - i], [0, .3 + i, 0]], [box(1.02, .13, 1.02), '#5b3c24', [x, .12, -2 - i], [0, .3 + i, 0]], [box(1.02, .13, 1.02), '#5b3c24', [x, .86, -2 - i], [0, .3 + i, 0]]]), [cyl(.07, .07, 13, 6), '#3a2f63', [0, 5.2, -4.6], [0, 0, 1.57]], ...[-4.4, -1.6, 1.6, 4.4].map((x, i) => [box(1, 1.3, .06), ['#d1495b', '#4f7bd1', '#e2a33c', '#3f9f86'][i], [x, 4.5, -4.6], [0, 0, i % 2 ? .05 : -.05]]), [cyl(.08, .1, 3.4, 8), '#2a2350', [4.9, 1.7, 1.2]], [box(.9, .08, .08), '#2a2350', [4.5, 3.4, 1.2]], [cyl(.08, .1, 3.4, 8), '#2a2350', [-4.9, 1.7, 1.2]], [box(.9, .08, .08), '#2a2350', [-4.5, 3.4, 1.2]]],
    lit: [...[-4.2, 4.2].map(x => [box(.42, .56, .42), '#ffcf5c', [x, 3, 1.2]]), [box(.9, 1.3, .1), '#ffc95c', [-9.4, 2.7, -3.18]], [box(.8, 1.1, .1), '#ffc95c', [8, 2, -3.58]], [box(.8, 1.1, .1), '#ffc95c', [10.4, 2, -3.58]], [box(.7, 1.2, .1), '#ffc95c', [-4.6, 5, -5.78]]]
  })
};

function disc(draw) { // a soft round picture for the sun, the moon and lamp light
  const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const halo = (inner, outer, r) => disc(g => { const a = g.createRadialGradient(128, 128, r, 128, 128, 126); a.addColorStop(0, outer + 'aa'); a.addColorStop(.35, outer + '40'); a.addColorStop(1, outer + '00'); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = inner; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); });

// Warm light on the ground around a lamp.
let poolMap = null;
export function lightPool(list) {
  poolMap ||= disc(g => { const a = g.createRadialGradient(128, 128, 4, 128, 128, 126); a.addColorStop(0, '#ffc66eff'); a.addColorStop(.4, '#ff9d4a70'); a.addColorStop(1, '#ff8a3a00'); g.fillStyle = a; g.fillRect(0, 0, 256, 256); });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: poolMap, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), list.length), M = new THREE.Matrix4();
  list.forEach(([x, y, z], i) => m.setMatrixAt(i, M.makeTranslation(x, y + .05, z))); m.frustumCulled = false; return m;
}
// Everything behind the course or the main screen. Built the first time a world is opened.
export class Backdrop {
  constructor(scene, key) {
    this.group = new THREE.Group(); this.grand = new THREE.Group(); this.drift = []; const rnd = seeded(key.length * 77 + 5), stone = stones[SCENES[key].stone], add = (g, parts, material, shadow = false) => { if (!parts?.length) return null; const m = new THREE.Mesh(merged(parts), material); m.castShadow = m.receiveShadow = shadow; g.add(m); return m; };
    const G = GRAND[key](), P = STAGE[key](), far = new THREE.Group();
    add(far, G.stone, stone); add(far, G.lit, glow); far.position.set(0, -20, -78); this.grand.add(far);
    add(this.grand, P.stone, stone, true); add(this.grand, P.toy, toy, true); this.lamps = add(this.grand, P.lit, glow);
    // Two rows of buildings left and right, all the way along the course.
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), U = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), kits = KITS[key](), each = Math.round([7, 11, 15][tier]);
    kits.forEach((kit, n) => {
      const spots = Array.from({ length: each }, (_, i) => { const side = (i + n) % 2 ? 1 : -1, z = 14 - ((i + rnd() * .8) / each) * 300, x = side * (25 + rnd() * 44 + n * 3), k = .85 + rnd() * .8; return M.compose(V.set(x, -35, z), Q.setFromAxisAngle(Y, ((rnd() * 4) | 0) * 1.571 + rnd() * .3), U.set(k, k * (1 + rnd() * .75), k)).clone(); });
      for (const [parts, material] of [[kit.stone, stone], [kit.lit, glow]]) if (parts.length) { const m = new THREE.InstancedMesh(merged(parts), material, each); spots.forEach((s, i) => m.setMatrixAt(i, s)); m.frustumCulled = false; this.group.add(m); }
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 520, 1, 1).rotateX(-Math.PI / 2), TOWNS[key]()); ground.position.set(0, -34.6, -120); this.group.add(ground);
    // Sun or moon, stars, and lights floating up.
    const moon = key === 'night', big = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: moon ? disc(g => { const a = g.createRadialGradient(128, 128, 50, 128, 128, 126); a.addColorStop(0, '#cfe0ff90'); a.addColorStop(1, '#8fa8ff00'); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f6f3dc'; g.beginPath(); g.arc(128, 128, 58, 0, 7); g.fill(); g.fillStyle = '#ddd9bd'; for (const [x, y, r] of [[108, 112, 12], [146, 138, 16], [134, 96, 7], [104, 146, 8], [158, 110, 6]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }) : halo('#fff6d8', '#ffdf9a', 34), transparent: true, depthWrite: false, fog: false }));
    big.scale.setScalar(moon ? 92 : 120); big.position.set(moon ? 46 : -40, moon ? 50 : 30, -190); big.renderOrder = -2; this.sky = big; this.group.add(big);
    if (moon) {
      const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = -1.5 + rnd() * 3, e = .08 + rnd() * 1.1, r = 215; p.set([Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r - 12, -Math.cos(a) * Math.cos(e) * r], i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe6ff', size: 1.5, sizeAttenuation: false, transparent: true, opacity: .9, fog: false, depthWrite: false })); this.stars.renderOrder = -3; this.stars.frustumCulled = false; this.group.add(this.stars);
    }
    const lamp = moon ? [[ball(.8, 12), '#f07f3a', [0, 0, 0], [0, 0, 0], [1, 1.25, 1]], [ball(.62, 12), '#ffc56b', [0, -.34, .28], [0, 0, 0], [1, 1.05, 1]], [cyl(.6, .6, .12, 12), '#7a2f3a', [0, -.95, 0]]] : [[ball(1.5, 14), '#e8574a', [0, 0, 0], [0, 0, 0], [1, 1.15, 1]], [ball(1.52, 14), GOLD, [0, 0, 0], [0, 0, 0], [1, .34, 1]], [box(.8, .55, .8), '#7a4a2a', [0, -2.5, 0]], ...[-1, 1].flatMap(x => [-1, 1].map(z => [cyl(.03, .03, 1.3, 4), '#5b2b1c', [x * .45, -1.8, z * .45], [z * .2, 0, -x * .2]]))];
    for (let i = 0; i < [5, 8, 12][tier]; i++) { const m = new THREE.Mesh(merged(lamp), moon ? glow : toy); m.scale.setScalar(.5 + rnd() * .5); m.userData = { x: (i % 2 ? 1 : -1) * (13 + rnd() * 18), y: rnd() * 30 - 8, z: -50 + rnd() * 54, v: .35 + rnd() * .5, s: rnd() * 6 }; this.group.add(m); this.drift.push(m); }
    scene.add(this.group, this.grand);
  }
  show(on, stage) { this.group.visible = on; this.grand.visible = on && stage; }
  update(dt, time, z, y) {
    this.sky.position.z = z - 190; if (this.stars) this.stars.position.z = z; if (this.lamps) this.lamps.material.color.setScalar(.94 + Math.sin(time * 9) * .03 + Math.sin(time * 23) * .03);
    for (const m of this.drift) { const u = m.userData; u.y += u.v * dt; if (u.y > 26) u.y = -12; m.position.set(u.x + Math.sin(time * .4 + u.s) * 1.2, y + u.y, z + u.z); m.rotation.y = time * .2 + u.s; }
  }
}
