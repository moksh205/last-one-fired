// Shapes and shiny toy materials.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), C = new THREE.Color();

// Joins several coloured shapes into one mesh, so each object costs one draw call.
// A part is [geometry, colour, position, rotation, scale, shade]. shade darkens the sides, for floors.
export function merged(parts) {
  return mergeGeometries(parts.map(([g, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], shade = false]) => {
    const geo = g.index ? g.toNonIndexed() : g.clone();
    geo.deleteAttribute('uv');
    geo.applyMatrix4(M.compose(V.set(...pos), Q.setFromEuler(E.set(...rot)), new THREE.Vector3(...scale)));
    const n = geo.attributes.position.count, col = new Float32Array(n * 3), nor = geo.attributes.normal;
    C.set(color);
    for (let i = 0; i < n; i++) {
      const k = shade ? .7 + .3 * Math.max(0, nor.getY(i)) ** .6 : 1;
      col[i * 3] = C.r * k; col[i * 3 + 1] = C.g * k; col[i * 3 + 2] = C.b * k;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  }));
}

export const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
export const toy = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: '#4a4a55' });

// People get a softer shine and a thin light around their edges, so they stand out from the floor.
export const skinToy = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: '#33323c' });
skinToy.onBeforeCompile = s => {
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * pow(1.0 - saturate(dot(normal, geometryViewDir)), 2.5) * .45 + vec3(.5, .65, 1.0) * pow(1.0 - saturate(dot(normal, geometryViewDir)), 4.0) * .22;\n#include <opaque_fragment>');
};

// Soft corners on everything big enough to see them.
export const box = (x, y, z, round = .13) => {
  const m = Math.min(x, y, z);
  return m < .1 ? new THREE.BoxGeometry(x, y, z) : new RoundedBoxGeometry(x, y, z, 1, Math.min(round, m * .32));
};
// People are built with more sides than furniture, so they look round up close.
let detail = 1;
export function detailed(amount, build) { detail = amount; try { return build(); } finally { detail = 1; } }
const sides = n => Math.round(n * detail);
export const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n >= 12 ? sides(n) : n);
export const ball = (r, n = 16) => new THREE.SphereGeometry(r, sides(n), Math.max(6, (sides(n) * .7) | 0));
export const cap = (r, l, n = 10) => new THREE.CapsuleGeometry(r, l, sides(3), sides(n));
export const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
export const torus = (r, t, n = 18, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, sides(8), sides(n), arc);
export function mesh(parts, material = paint, shadow = true) {
  const m = new THREE.Mesh(merged(parts), material);
  m.castShadow = shadow;
  return m;
}
