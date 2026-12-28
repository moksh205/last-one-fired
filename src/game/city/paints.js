// The surfaces of the open cities, painted by the graphics chip: windows, streets, bricks and water.
// They only need to know where they are in the world, so one paint covers a whole city.
import * as THREE from 'three';

const HEAD = 'varying vec3 vAt, vFace;\nfloat rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n';
function painted(material, code, key, uniforms = {}) {
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'varying vec3 vAt, vFace;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 at = vec4(position, 1.0); vec3 up = normal;\n#ifdef USE_INSTANCING\n at = instanceMatrix * at; up = mat3(instanceMatrix) * up;\n#endif\n vAt = (modelMatrix * at).xyz; vFace = normalize(mat3(modelMatrix) * up);');
    s.fragmentShader = HEAD + Object.keys(uniforms).map(k => `uniform float ${k};\n`).join('') + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 n = abs(vFace), look = normalize(cameraPosition - vAt); vec2 p = vAt.xz, q = vec2(n.x > n.z ? vAt.z : vAt.x, vAt.y); ${code} }`);
  };
  return material;
}
const plain = () => new THREE.MeshLambertMaterial({ vertexColors: true });
// What the glass mirrors: a bright sky, darker towards the street.
const SKY = 'vec3 r = reflect(-look, vFace); vec3 sky = mix(vec3(.62, .84, 1.0), vec3(.16, .45, .85), clamp(r.y * 1.3 + .25, 0.0, 1.0)); float edge = pow(1.0 - abs(dot(look, vFace)), 2.0);';
const soft = 'float blur = clamp(1.25 - fwidth(q.y) / .9, 0.0, 1.0);'; // far away the windows melt together instead of flickering

export const paints = {
  // Office towers: glass from floor to ceiling with thin frames.
  glass: painted(plain(), `if (n.y < .5) { ${SKY} ${soft}
    vec2 g = vec2(q.x / 1.9, q.y / 3.5), c = fract(g); float frame = max(step(c.x, .07), step(c.y, .16)), h = rnd(floor(g) + floor(vAt.xz * .07));
    vec3 pane = mix(diffuseColor.rgb * .34, sky, .34 + edge * .5) * (.86 + h * .24); pane = mix(pane, vec3(1.0, .9, .62), step(.93, h) * .55);
    diffuseColor.rgb = mix(mix(pane, diffuseColor.rgb, .2), mix(pane, diffuseColor.rgb, frame), blur); }
    else diffuseColor.rgb *= .8 + .06 * rnd(floor(p * 3.0));`, 'glass'),
  // Brick houses: rows of windows with a sill.
  brick: painted(plain(), `if (n.y < .5) { ${SKY} ${soft}
    vec2 g = vec2(q.x / 2.7, q.y / 3.5), c = fract(g); float h = rnd(floor(g) + floor(vAt.xz * .06)), up = step(3.6, q.y);
    float win = step(.27, c.x) * step(c.x, .73) * step(.3, c.y) * step(c.y, .8) * up, rim = step(.22, c.x) * step(c.x, .78) * step(.24, c.y) * step(c.y, .84) * up - win, bar = step(abs(c.x - .5), .018) + step(abs(c.y - .56), .014);
    vec2 b = vec2(q.x / .62 + mod(floor(q.y / .27), 2.0) * .5, q.y / .27); float close = clamp(1.0 - fwidth(q.x) * 9.0, 0.0, 1.0); diffuseColor.rgb *= 1.0 - close * .16 * max(step(.92, fract(b.x)), step(.86, fract(b.y))) + close * .08 * (rnd(floor(b)) - .5);
    vec3 pane = mix(vec3(.12, .2, .34), sky, .3 + edge * .45); pane = mix(pane, vec3(1.0, .86, .55), step(.8, h) * .7); pane = mix(pane, vec3(.95), step(bar, .5) < .5 ? .8 : 0.0);
    diffuseColor.rgb = mix(mix(diffuseColor.rgb, pane, .3 * up), mix(mix(diffuseColor.rgb, pane, win), min(vec3(1.0), diffuseColor.rgb * 1.5 + .12), rim), blur); }
    else diffuseColor.rgb *= .72 + .08 * rnd(floor(p * 4.0));`, 'brick'),
  // Newer blocks: long bands of windows.
  bands: painted(plain(), `if (n.y < .5) { ${SKY} ${soft}
    float y = q.y / 3.5, c = fract(y), h = rnd(vec2(floor(y), floor(q.x / 3.2) + floor(dot(vAt.xz, vec2(.05))))), win = step(.34, c) * step(c, .84) * step(3.6, q.y), post = step(fract(q.x / 3.2), .05);
    vec3 pane = mix(vec3(.13, .24, .4), sky, .36 + edge * .45); pane = mix(pane, vec3(1.0, .88, .6), step(.86, h) * .6);
    diffuseColor.rgb = mix(mix(diffuseColor.rgb, pane, .45), mix(diffuseColor.rgb, pane, win * (1.0 - post)), blur); }
    else diffuseColor.rgb *= .78 + .06 * rnd(floor(p * 3.0));`, 'bands'),
  // Streets of Hero City. Blocks are 44 m apart, the roads 10 m wide.
  streets: painted(new THREE.MeshLambertMaterial(), `vec2 d = vec2(abs(mod(p.x, 44.0) - 22.0), abs(mod(p.y + 100.0, 44.0) - 22.0)); float grain = rnd(floor(p * 7.0)) - .5, lo = min(d.x, d.y), aa = clamp(fwidth(p.x) * 1.5, .02, 1.0);
    vec3 walk = vec3(.77, .76, .8) * (1.0 - .1 * max(step(.95, fract(p.x / 1.25)), step(.95, fract(p.y / 1.25)))), road = vec3(.3, .31, .38) * (1.0 + grain * .16);
    float away = smoothstep(.0, 1.0, 1.0 - aa), line = step(d.x, .11) * step(fract(p.y / 4.4), .55) * step(8.6, d.y) + step(d.y, .11) * step(fract(p.x / 4.4), .55) * step(8.6, d.x), side = step(abs(d.x - 4.6), .06) * step(5.0, d.y) + step(abs(d.y - 4.6), .06) * step(5.0, d.x);
    float zebra = step(d.x, 4.4) * step(5.7, d.y) * step(d.y, 8.0) * step(fract(p.x / 1.3), .52) + step(d.y, 4.4) * step(5.7, d.x) * step(d.x, 8.0) * step(fract(p.y / 1.3), .52);
    road = mix(road, vec3(.95, .82, .35), min(1.0, line) * away); road = mix(road, vec3(.92), min(1.0, zebra + side * .7) * (.35 + .65 * away));
    vec3 lot = vec3(.66, .65, .7) * (1.0 + grain * .05); vec3 c = lo < 5.0 ? road : lo < 5.22 ? vec3(.88) : lo < 7.6 ? walk : lot;
    diffuseColor.rgb = n.y > .5 ? c : vec3(.5, .52, .6) * (.9 + .1 * step(.1, fract(vAt.y / 1.2)));`, 'streets'),
  // Sandy lanes of the Golden City.
  sand: painted(new THREE.MeshLambertMaterial(), `float grain = rnd(floor(p * 6.0)) - .5, wave = sin(p.x * .7 + sin(p.y * .45) * 2.0) * .5 + .5; vec2 b = vec2(p.x / 1.5 + mod(floor(p.y / .9), 2.0) * .5, p.y / .9); float town = step(max(abs(p.x), abs(p.y + 100.0)), 143.0), seam = max(step(.93, fract(b.x)), step(.9, fract(b.y)));
    vec3 c = mix(vec3(.93, .76, .5) * (.95 + wave * .07), vec3(.86, .69, .47) * (.94 + .12 * rnd(floor(b))) * (1.0 - .13 * seam * clamp(1.0 - fwidth(p.x) * 5.0, 0.0, 1.0)), town); diffuseColor.rgb = c * (1.0 + grain * .07);`, 'sand'),
  water: painted(new THREE.MeshLambertMaterial({ transparent: true, opacity: .95 }), `float a = sin(p.x * .35 + uT * 1.1 + sin(p.y * .21 + uT * .6) * 1.6), b = sin(p.y * .5 - uT * .9 + sin(p.x * .17) * 2.0), foam = smoothstep(1.55, 1.9, a + b); float edge = pow(1.0 - abs(dot(look, vFace)), 3.0);
    diffuseColor.rgb = mix(mix(vec3(.08, .46, .66), vec3(.16, .62, .78), a * .25 + .5), vec3(.75, .92, 1.0), edge * .6) + foam * .35;`, 'water', { uT: { value: 0 } }),
  // Shift Wars: painted panels with seams, a darker foot and soft shade in the corners.
  panel: painted(plain(), `if (n.y < .5) { float seam = max(step(fract(q.x / 2.0), .012), step(fract(q.y / 2.5), .01)) * clamp(1.0 - fwidth(q.x) * 12.0, 0.0, 1.0), foot = step(q.y, .42); diffuseColor.rgb *= (1.0 - seam * .22) * mix(1.0, .74, foot) * (.86 + .14 * smoothstep(0.0, 2.4, q.y)) * (.985 + .03 * rnd(floor(q * 3.0))); }
    else diffuseColor.rgb *= .97;`, 'panel'),
  tiles: painted(plain(), `if (n.y > .5) { vec2 c = fract(p / 2.0); float aa = clamp(1.0 - fwidth(p.x) * 6.0, 0.0, 1.0), line = max(step(c.x, .016), step(c.y, .016)) * aa, h = rnd(floor(p / 2.0)); diffuseColor.rgb *= (.955 + .06 * h) * (1.0 - line * .17) * (.985 + .03 * rnd(floor(p * 9.0)) * aa); }`, 'tiles'),
  wall: plain()
};
paints.tick = t => { paints.water.userData.t = t; clock.value = t; };
// (the water keeps its own clock)
const clock = { value: 0 }; { const old = paints.water.onBeforeCompile; paints.water.onBeforeCompile = s => { old(s); s.uniforms.uT = clock; }; }
