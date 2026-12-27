import * as THREE from 'three';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), C = new THREE.Color();

// Small flying cubes: glass, paper, keys, confetti, splashes.
export class Bits {
  constructor(scene, max = 420) {
    this.max = max; this.list = Array.from({ length: max }, () => ({ life: 0 })); this.next = 0;
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ emissive: '#555' }), max);
    this.mesh.frustumCulled = false; scene.add(this.mesh);
    for (let i = 0; i < max; i++) { this.mesh.setMatrixAt(i, M.makeScale(0, 0, 0)); this.mesh.setColorAt(i, C.set('#fff')); }
  }
  burst(x, y, z, n, colors, o = {}) {
    const { speed = 6, up = 4, size = .16, flat = false, life = 1, drag = 0, grav = 16 } = o;
    for (let i = 0; i < n; i++) {
      const b = this.list[this.next], a = Math.random() * 6.283, s = Math.random() * speed;
      Object.assign(b, { x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (.4 + Math.random()), life: life * (.6 + Math.random() * .6), size: size * (.6 + Math.random() * .8), flat, drag, grav, r: Math.random() * 6, s: (Math.random() - .5) * 16 });
      this.mesh.setColorAt(this.next, C.set(colors[Math.random() * colors.length | 0])); this.next = (this.next + 1) % this.max;
    }
    this.mesh.instanceColor.needsUpdate = true;
  }
  update(dt, world) {
    this.list.forEach((b, i) => {
      if (b.life <= 0) { if (!b.off) { this.mesh.setMatrixAt(i, M.makeScale(0, 0, 0)); b.off = true; } return; }
      b.off = false; b.life -= dt; b.vy -= b.grav * dt; const d = Math.max(0, 1 - b.drag * dt); b.vx *= d; b.vz *= d; b.vy *= d;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.s * dt;
      if (b.y < .06 && b.y > -.6 && world.solid(b.x, b.z)) { b.y = .06; b.vy *= -.3; b.vx *= .7; b.vz *= .7; b.s *= .6; }
      const s = b.size * Math.min(1, b.life * 4);
      this.mesh.setMatrixAt(i, M.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.r, b.r * .7, 0)), S.set(s, b.flat ? s * .12 : s, b.flat ? s * 1.35 : s)));
    });
    S.set(1, 1, 1); this.mesh.instanceMatrix.needsUpdate = true;
  }
}
