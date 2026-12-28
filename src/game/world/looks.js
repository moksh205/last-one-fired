// Surface detail painted by the graphics chip, so it costs no extra shapes: windows on the city and a
// pattern on each place's floor. Also the railing that goes round each place.
import * as THREE from 'three';
import { merged, box, cyl, ball, cap, torus } from './shapes.js';

const HASH = 'float hash21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n';
const patch = (material, uniforms, vertex, head, colour) => {
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = head.varyings + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex);
    s.fragmentShader = head.varyings + head.uniforms + HASH + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + colour);
  };
};

export function cityMaterial() {
  const u = { uGlass: { value: new THREE.Color('#3f6fc4') }, uLamp: { value: new THREE.Color('#fff2b0') }, uDark: { value: .86 } };
  const m = new THREE.MeshLambertMaterial();
  patch(m, u, 'vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));\nvBlock = position * size; vSide = normal; vTop = .5 * size.y - position.y * size.y;',
    { varyings: 'varying vec3 vBlock, vSide;\nvarying float vTop;\n', uniforms: 'uniform vec3 uGlass, uLamp;\nuniform float uDark;\n' }, `
    if (abs(vSide.y) < .5) {
      vec2 g = vec2((abs(vSide.x) > .5 ? vBlock.z : vBlock.x) / 2.1, vTop / 2.7), c = fract(g);
      float win = step(.2, c.x) * step(c.x, .8) * step(.28, c.y) * step(c.y, .76) * step(1.0, g.y);
      vec3 pane = mix(uGlass, uLamp, step(uDark, hash21(floor(g) + floor(vBlock.xz * .13))));
      diffuseColor.rgb = mix(diffuseColor.rgb, pane, win * .85);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), step(vTop, .55) * .45);
    }`);
  return { material: m, set: ([glass, lamp, dark]) => { u.uGlass.value.set(glass); u.uLamp.value.set(lamp); u.uDark.value = dark; } };
}

// kind: 0 plain, 1 carpet, 2 roof slabs, 3 asphalt with painted bays, 4 wooden boards, 5 palace mosaic, 6 old roof tiles.
export function floorPattern(material) {
  const u = { uKind: { value: 0 } };
  patch(material, u, 'vFloor = position.xz + instanceMatrix[3].xz; vLocal = position.xz; vUp = normal.y;',
    { varyings: 'varying vec2 vFloor, vLocal;\nvarying float vUp;\n', uniforms: 'uniform int uKind;\n' }, `
    if (vUp > .9 && uKind > 0) {
      float edge = max(abs(vLocal.x), abs(vLocal.y)), grain = hash21(floor(vFloor * 11.0)) - .5;
      if (uKind == 1) {
        diffuseColor.rgb *= 1.0 + grain * .13;
        diffuseColor.rgb *= 1.0 - .07 * step(.8, fract((vFloor.x + vFloor.y) * 2.5));
      } else if (uKind == 2) {
        diffuseColor.rgb *= 1.0 + grain * .16;
        diffuseColor.rgb *= 1.0 - .14 * step(.72, edge) * step(edge, .8);
      } else if (uKind == 3) {
        diffuseColor.rgb *= 1.0 + grain * .14;
        float z = abs(vFloor.y);
        float bay = step(abs(fract(vFloor.x / 3.0) - .5), .025) * step(3.6, z) * step(z, 8.0);
        float middle = step(z, .16) * step(fract(vFloor.x / 2.6), .55);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92), max(bay, middle) * .8);
      } else if (uKind == 5) {
        vec2 g = abs(fract(vFloor / 2.0) - .5); float s = min(max(g.x, g.y), (g.x + g.y) * .7071);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .33, .31), step(s, .2) * .85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.88, .47, .05), step(s, .1) * .9);
        diffuseColor.rgb *= (1.0 - .3 * step(abs(s - .34), .014)) * (1.0 + grain * .07);
      } else if (uKind == 6) {
        vec2 t = vec2(vFloor.x / .5, vFloor.y / .62 + mod(floor(vFloor.x / .5), 2.0) * .5), c = fract(t);
        diffuseColor.rgb *= (.88 + .2 * hash21(floor(t))) * (1.0 - .26 * max(step(.9, c.x), step(.88, c.y)));
      } else if (abs(vFloor.x) < 6.0 && abs(vFloor.y) < 4.0) { // the rug
        diffuseColor.rgb *= 1.0 + grain * .13;
        diffuseColor.rgb *= 1.0 - .07 * step(.8, fract((vFloor.x + vFloor.y) * 2.5));
      } else {
        float row = floor(vFloor.y * 2.0), shift = hash21(vec2(row, 7.0));
        diffuseColor.rgb *= .93 + .14 * hash21(vec2(row, floor(vFloor.x / 3.0 + shift)));
        diffuseColor.rgb *= 1.0 - .2 * max(step(.93, fract(vFloor.y * 2.0)), step(.988, fract(vFloor.x / 3.0 + shift)));
        diffuseColor.rgb *= 1.0 + .06 * sin(vFloor.y * 40.0 + sin(vFloor.x * 3.0) * 2.0);
      }
    }`);
  return kind => { u.uKind.value = kind; };
}

// One section of railing, 2 m wide, centred .88 above the floor.
export function railings() {
  const ends = (parts, x = -1) => merged(parts(x));
  return {
    office: ends(x => [[cap(.12, 1.9, 7), '#3f8cff', [0, .9, 0], [0, 0, Math.PI / 2]], [cyl(.1, .1, 1.8, 7), '#ffffff', [x, 0, 0]], [ball(.18, 8), '#ffc61a', [x, .96, 0]]]),
    roof: ends(x => [[cyl(.07, .07, 2, 7), '#aab6cc', [0, .9, 0], [0, 0, Math.PI / 2]], [cyl(.05, .05, 2, 6), '#aab6cc', [0, .25, 0], [0, 0, Math.PI / 2]], [box(.18, 1.85, .18), '#4a5270', [x, .02, 0]], [box(.3, .12, .3), '#ff7a1a', [x, .98, 0]]]),
    park: ends(x => [[box(2, .34, .14), '#ffc61a', [0, .66, 0]], ...[-.66, 0, .66].map(at => [box(.26, .36, .16), '#2a2745', [at, .66, 0], [0, 0, -.5], [1, .92, 1]]), [cyl(.13, .15, 1.75, 8), '#e9ecf5', [x, -.02, 0]], [ball(.15, 8), '#ff3d5a', [x, .9, 0]]]),
    boss: ends(x => [[torus(1, .075, 20, Math.PI), '#d9304f', [0, .86, 0], [Math.PI, 0, 0], [1, .3, 1]], [cyl(.08, .08, 1.8, 8), '#ffc93c', [x, 0, 0]], [cyl(.2, .24, .12, 12), '#ffc93c', [x, -.84, 0]], [ball(.2, 10), '#ffc93c', [x, .95, 0]]])
  };
}
