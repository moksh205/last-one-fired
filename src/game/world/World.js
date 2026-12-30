// The floor of tiles, glass walls, furniture, sky and city. In Rush Hour the floor is swapped for a race course.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PLACES, BLOCKS, carParts } from './places.js';
import { merged, mesh, paint, toy, box, cyl, ball, cone } from './shapes.js';
import { cityMaterial, floorPattern, railings } from './looks.js';
import { SCENES, Backdrop } from './scenes.js';
import { tier } from '../core/device.js';

export const TW = 14, TH = 10, TS = 2, HX = (TW * TS) / 2, HZ = (TH * TS) / 2;
export const SOLID = 0, WARN = 1, FALLING = 2, GONE = 3;
export const NONE = -99; // no floor here
export const FOOT = .3; // how far your feet reach over the edge of a floor before you drop
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), C = new THREE.Color();

const PROP = {
  plant: () => [[cyl(.3, .22, .45), '#ff5fa2', [0, .22, 0]], [ball(.42, 9), '#2fc45c', [0, .85, 0]], [ball(.3, 8), '#5be07f', [.28, 1.12, .1]], [ball(.28, 8), '#1fa84a', [-.26, 1.1, -.1]]],
  cooler: () => [[box(.6, 1.05, .55), '#f7f7f5', [0, .52, 0]], [cyl(.27, .27, .62), '#6cc6ee', [0, 1.36, 0]], [box(.34, .16, .1), '#d7dbe0', [0, .72, .3]], [box(.1, .1, .08), '#e5383b', [-.1, .9, .3]], [box(.1, .1, .08), '#2f7fd6', [.1, .9, .3]]],
  printer: () => [[box(1, .75, .8), '#6f7dff', [0, .38, 0]], [box(1.05, .3, .85), '#e9ecef', [0, .9, 0]], [box(.7, .04, .5), '#ffffff', [0, .82, .55]], [box(.25, .06, .12), '#59d98e', [.3, 1.06, .3]]],
  cone: () => [[box(.6, .07, .6), '#ff7a1a', [0, .04, 0]], [cyl(.06, .24, .75), '#ff7a1a', [0, .42, 0]], [cyl(.115, .165, .18), '#ffffff', [0, .46, 0]]],
  trophy: () => [[box(.6, .5, .6), '#4a2fb0', [0, .25, 0]], [cyl(.1, .16, .3), '#ffc928', [0, .64, 0]], [cyl(.3, .14, .42), '#ffc928', [0, .98, 0]], [box(.8, .1, .08), '#ffc928', [0, 1.04, 0]]],
  bin: () => [[cyl(.28, .22, .6), '#3f8cff', [0, .3, 0]], [ball(.16, 7), '#ffffff', [.05, .62, 0]], [ball(.13, 7), '#f3efe2', [-.1, .6, .08]]]
};

export class World {
  constructor(scene, low) {
    this.scene = scene;
    this.course = null; this.hard = false; this.tint = null; this.goals = false; this.remote = false;

    const top = new RoundedBoxGeometry(TS, .7, TS, 1, .12), nor = top.attributes.normal, shade = new Float32Array(nor.count * 3);
    for (let i = 0; i < nor.count; i++) shade.fill(.7 + .3 * Math.max(0, nor.getY(i)) ** .6, i * 3, i * 3 + 3);
    top.setAttribute('color', new THREE.BufferAttribute(shade, 3));
    this.tileMesh = new THREE.InstancedMesh(top, new THREE.MeshLambertMaterial({ vertexColors: true }), TW * TH);
    this.floorKind = floorPattern(this.tileMesh.material);
    this.tileMesh.receiveShadow = true; this.tileMesh.frustumCulled = false;
    scene.add(this.tileMesh);
    this.tiles = [];
    for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
      this.tiles.push({ i, j, x: (i - (TW - 1) / 2) * TS, z: (j - (TH - 1) / 2) * TS, ring: Math.min(i, j, TW - 1 - i, TH - 1 - j), state: SOLID, y: 0, vy: 0, t: 0, rx: 0, rz: 0 });
    }

    // Glass walls: one pane for each edge tile.
    this.panes = [];
    const pane = (x, z, rot, tile) => this.panes.push({ x, z, rot, tile, ok: true, ghost: false });
    for (const t of this.tiles) {
      if (t.i === 0) pane(-HX, t.z, Math.PI / 2, t);
      if (t.i === TW - 1) pane(HX, t.z, Math.PI / 2, t);
      if (t.j === 0) pane(t.x, -HZ, 0, t);
      if (t.j === TH - 1) pane(t.x, HZ, 0, t);
    }
    this.glass = new THREE.InstancedMesh(box(TS - .12, 1.7, .08), new THREE.MeshLambertMaterial({ transparent: true, opacity: .34, depthWrite: false }), this.panes.length);
    this.rails = railings();
    this.frame = new THREE.InstancedMesh(this.rails.office, toy, this.panes.length);
    this.glass.frustumCulled = this.frame.frustumCulled = false;
    scene.add(this.glass, this.frame);

    this.desks = []; this.props = [];
    this.scenery(low);

    // The runaway car, used in the parking lot.
    this.car = mesh(carParts('#ff3d5a')); this.car.visible = false;
    this.lane = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, 2.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff4b42', transparent: true, opacity: .5, depthWrite: false }));
    this.lane.visible = false;
    scene.add(this.car, this.lane);
    this.setPlace('office');
  }

  setPlace(key) {
    if (this.key !== key) {
      this.key = key;
      const T = (this.place = PLACES[key] || SCENES[key]), s = this.scene;
      for (const d of [...this.desks, ...this.props]) { s.remove(d.mesh); d.mesh.geometry.dispose(); }
      this.desks = (T.blocks || []).map(([type, x, z, turn], k) => {
        const B = BLOCKS[type], m = mesh(B.parts(k)), rot = turn ? Math.PI : 0;
        s.add(m);
        return { type, x, z, hx: B.hx, hz: B.hz, top: B.top, mesh: m, turn: rot, y: 0, vy: 0, fell: false };
      });
      // Loose props fly when something hits them.
      this.props = (T.props || []).map(([type, x, z]) => {
        const m = mesh(PROP[type]());
        s.add(m);
        return { type, hx: x, hz: z, mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), spin: new THREE.Vector3(), loose: false, gone: false };
      });
      const g = this.skyC.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
      T.sky.forEach((c, i) => gr.addColorStop([0, .55, 1][i], c));
      g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
      s.background.needsUpdate = true;
      s.fog.color.set(T.fog);
      this.sun.color.set(T.sun[0]); this.sun.intensity = T.sun[1];
      this.hemi.color.set(T.hemi[0]); this.hemi.groundColor.set(T.hemi[1]); this.hemi.intensity = T.hemi[2];
      this.frame.geometry = this.rails[key] ||= merged(T.rail());
      this.backdrops ||= {}; if (T.scene) this.backdrops[key] ||= new Backdrop(s, key);
      this.backdrop = T.scene ? this.backdrops[key] : null;
      this.cityLook.set(T.windows);
      for (let i = 0; i < this.city.count; i++) this.city.setColorAt(i, C.set(T.city[(i * 7 + 3) % T.city.length]));
      this.city.instanceColor.needsUpdate = true;
      this.glass.material.color.set(T.glass?.[0] || '#c9f0ff'); this.glass.material.opacity = T.glass?.[1] || .34;
    }
    this.prepare();
  }

  // Sets up the floor for a mode.
  prepare({ panes = true, blocks = true, hard = false, goals = false, tint = null, course = null } = {}) {
    this.course?.dispose();
    Object.assign(this, { course, hard, goals, tint });
    this.floorKind(tint || !tier ? 0 : this.place.floor); // called colours and the pitch stay plain
    const grid = !course;
    const own = !this.place.scene; // the adventure worlds bring their own buildings
    this.tileMesh.visible = this.frame.visible = grid; this.glass.visible = this.tower.visible = grid && own; this.city.visible = own;
    for (const m of [...this.balloons, ...this.clouds]) m.visible = own;
    for (const b of Object.values(this.backdrops || {})) b.show(b === this.backdrop && !course?.city, grid);
    this.city.position.z = course ? -45 : 0;
    for (const t of this.tiles) Object.assign(t, { state: SOLID, trap: 0, y: 0, vy: 0, t: 0, due: 0, rx: 0, rz: 0, step: 0 });
    for (const p of this.panes) { p.ok = grid && panes; p.ghost = goals && p.rot !== 0 && Math.abs(p.z) < 4; }
    this.car.visible = this.lane.visible = false;
    const show = grid && blocks;
    for (const d of this.desks) {
      Object.assign(d, { y: 0, vy: 0, fell: !show });
      d.mesh.position.set(d.x, 0, d.z); d.mesh.rotation.set(0, d.turn, 0); d.mesh.visible = show;
    }
    for (const p of this.props) {
      p.pos.set(p.hx, 0, p.hz); p.vel.set(0, 0, 0); p.spin.set(0, 0, 0); p.loose = false; p.gone = !show;
      p.mesh.visible = show; p.mesh.rotation.set(0, p.hx, 0); p.mesh.position.copy(p.pos);
    }
    this.focus(0, 0, 0);
    if (grid) { this.drawPanes(); this.drawTiles(0); }
  }

  // Moves the sun's shadow to where the action is.
  focus(x, y, z) { this.sun.position.set(x - 14, y + 30, z + 12); this.sun.target.position.set(x, y, z); }

  scenery(low) {
    const s = this.scene, c = document.createElement('canvas');
    c.width = 4; c.height = 256; this.skyC = c;
    s.background = new THREE.CanvasTexture(c); s.background.colorSpace = THREE.SRGBColorSpace;
    s.fog = new THREE.Fog('#cfe6ea', 45, 150);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#cfe0ff', 2);
    const sun = (this.sun = new THREE.DirectionalLight('#fff0d2', 2.5));
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 17, bottom: -17, near: 5, far: 60 });
    sun.shadow.bias = -.0008; sun.shadow.normalBias = .03;
    s.add(this.hemi, sun, sun.target);

    // Our own tower, narrower than the office so the outer floor hangs in the air.
    const parts = [[box(12, 90, 4), '#ffc94d', [0, -45.8, 0]]];
    for (let y = 0; y < 14; y++) for (let x = 0; x < 6; x++) parts.push([box(1.3, 1.5, .1), (x * 7 + y * 3) % 5 ? '#3f8cff' : '#ffffff', [-5 + x * 2, -3 - y * 3, 2.02]]);
    this.tower = mesh(parts, paint, false);

    const N = !tier ? 50 : low ? 90 : 150, cols = ['#5ab8ff', '#ff8fb8', '#ffd25e', '#7fe0a0', '#b79bff', '#ff9f6b'];
    this.cityLook = cityMaterial();
    const city = (this.city = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, .06), this.cityLook.material, N));
    let k = 0, seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    while (k < N) {
      const x = (rnd() - .5) * 190, z = -100 + rnd() * 130;
      if (Math.abs(x) < 24 && z > -26) continue;
      const h = 14 + rnd() * 42, w = 6 + rnd() * 8;
      city.setMatrixAt(k, M.compose(V.set(x, -72 + h / 2, z), Q.identity(), S.set(w, h, 6 + rnd() * 8)));
      city.setColorAt(k++, C.set(cols[(rnd() * cols.length) | 0]));
    }
    S.set(1, 1, 1); city.frustumCulled = false;
    s.add(this.tower, city);

    // Party balloons and clouds drifting past.
    this.balloons = ['#ff4f9a', '#ffc61a', '#3ddc6e', '#4aa3ff', '#b77bff', '#ff7a3a'].flatMap((col, i) => [0, 1].map(j => {
      const m = mesh([[ball(1, 18), col, [0, 0, 0], [0, 0, 0], [1, 1.18, 1]], [cone(.2, .3, 10), col, [0, -1.25, 0]], [cyl(.025, .025, 3, 5), '#ffffff', [0, -2.8, 0]]], toy, false), side = (i + j) % 2 ? 1 : -1;
      m.position.set(side * (19 + rnd() * 14), -10 + rnd() * 22, 0); m.scale.setScalar(.9 + rnd() * .9);
      m.userData = { v: .5 + rnd() * .7, z: -30 + rnd() * 34 };
      s.add(m);
      return m;
    }));
    this.clouds = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(merged([[ball(3, 9), '#ffffff'], [ball(2.3, 9), '#ffffff', [3, -.4, .3]], [ball(2, 9), '#ffffff', [-2.8, -.5, 0]], [ball(1.6, 8), '#ffffff', [5, -.9, 0]]]), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#63788c' }));
      m.scale.y = .55; m.position.set(-60 + i * 15, -11 - rnd() * 9, 0); m.userData = { v: .5 + rnd(), z: -34 + rnd() * 48 };
      s.add(m); this.clouds.push(m);
    }
  }

  /* ---------- Questions about the floor ---------- */
  tileAt(x, z) {
    const i = Math.floor((x + HX) / TS), j = Math.floor((z + HZ) / TS);
    return i < 0 || j < 0 || i >= TW || j >= TH ? null : this.tiles[j * TW + i];
  }
  // The height of the floor under a point, or NONE. y is how high the point is.
  ground(x, z, y) {
    if (this.course) return this.course.ground(x, z, y);
    const t = y > -.7 && this.holder(x, z); return t ? (t.state === FALLING ? Math.min(0, t.y) : 0) : NONE;
  }
  // The tile that holds you: the one below you, or one next to it that your feet still touch.
  // A tile that starts to fall takes you down a little before it lets go, so you can still jump off.
  holder(x, z) {
    const t = this.tileAt(x, z); if (t && t.state < FALLING) return t;
    for (const [a, b] of AROUND) { const q = this.tileAt(x + a * FOOT, z + b * FOOT); if (q && q.state < FALLING) return q; }
    return t && t.state === FALLING && t.y > -.3 ? t : null;
  }
  solid(x, z) {
    if (this.course) return this.course.ground(x, z, 50) !== NONE;
    const t = this.tileAt(x, z);
    return !!t && t.state < FALLING;
  }
  safe(x, z) { const t = this.tileAt(x, z); return !!t && t.state === SOLID; }
  killY(z) { return this.course ? this.course.killY(z) : -3; }
  carry(f) { return this.course ? this.course.carry(f.pos.x, f.pos.z, f.pos.y) : null; }
  deskAt(x, z, pad = 0) {
    return this.course ? undefined : this.desks.find(d => !d.fell && Math.abs(x - d.x) < d.hx + pad && Math.abs(z - d.z) < d.hz + pad);
  }
  // Is something tall between two points? The camera asks this.
  between(a, b) {
    if (this.course) return this.course.between(a, b);
    return this.desks.some(d => { for (let n = 1; !d.fell && n <= 9; n++) { const k = n / 9, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k; if (a.y + (b.y - a.y) * k < d.top + .4 && Math.abs(x - d.x) < d.hx + .4 && Math.abs(z - d.z) < d.hz + .4) return true; } return false; });
  }
  paneAt(x, z, axis) {
    if (this.course) return null;
    for (const p of this.panes) {
      if (!p.ok || (axis === 'x') !== (p.rot !== 0)) continue;
      if (axis === 'x' ? Math.sign(p.x) === Math.sign(x) && Math.abs(p.z - z) <= 1 : Math.sign(p.z) === Math.sign(z) && Math.abs(p.x - x) <= 1) return p;
    }
    return null;
  }
  randomSpot(margin = 0) {
    const ok = this.tiles.filter(t => t.state === SOLID && t.ring >= margin && !this.deskAt(t.x, t.z, .7));
    const t = ok.length ? ok[(Math.random() * ok.length) | 0] : this.tiles[((TH / 2) | 0) * TW + ((TW / 2) | 0)];
    return { x: t.x + (Math.random() - .5), z: t.z + (Math.random() - .5) };
  }

  /* ---------- Changes to the floor ---------- */
  breakPane(p) { if (this.hard) return; p.ok = false; this.drawPanes(); this.onGlass?.(p); }
  warnRing(r) { for (const t of this.tiles) if (t.ring === r && t.state === SOLID) { t.state = WARN; t.t = 0; } }
  dropRing(r) {
    for (const t of this.tiles) if (t.ring === r && t.state < FALLING) this.dropTile(t, Math.random() * .7);
    for (const p of this.panes) if (p.ok && p.tile.ring === r) { p.ok = false; if (Math.random() < .3) this.onGlass?.(p); }
    this.drawPanes();
  }
  // delay: the tile stays red, and stays solid, until its time has come.
  dropTile(t, delay = 0) { if (delay > 0) { if (t.state === SOLID) t.t = 0; t.state = WARN; t.due = delay; } else { t.state = FALLING; t.vy = 0; t.t = 0; t.due = 0; } }
  growTile(t) { Object.assign(t, { state: SOLID, y: -1.5, vy: 0, t: 0, due: 0, rx: 0, rz: 0, step: 0 }); }

  update(dt, time) {
    for (const m of this.clouds) {
      m.position.x += m.userData.v * dt;
      if (m.position.x > 75) m.position.x = -75;
      m.position.z = m.userData.z + this.sun.target.position.z;
    }
    for (const b of this.balloons) {
      b.position.y += b.userData.v * dt; b.rotation.z = Math.sin(time * .7 + b.position.x) * .12;
      if (b.position.y > 17) b.position.y = -16;
      b.position.z = b.userData.z + this.sun.target.position.z;
    }
    this.backdrop?.update(dt, time, this.sun.target.position.z, this.sun.target.position.y);
    if (this.course) return;

    for (const t of this.tiles) {
      if (t.state === WARN) { t.t += dt; if (t.due > 0 && (t.due -= dt) <= 0) this.dropTile(t); }
      else if (t.state === FALLING) {
        t.t += dt;
        if (t.t > 0) { t.vy -= 26 * dt; t.y += t.vy * dt; t.rx += dt * ((t.i % 3) - 1); t.rz += dt * ((t.j % 3) - 1); if (t.y < -45) t.state = GONE; }
      }
      if (t.state < FALLING && t.y < 0) t.y = Math.min(0, t.y + dt * 8);
    }
    for (const d of this.desks) {
      if (!d.fell && !this.solid(d.x, d.z) && !(this.solid(d.x - d.hx * .8, d.z) && this.solid(d.x + d.hx * .8, d.z))) d.fell = true;
      if (d.fell && d.mesh.visible) {
        d.vy -= 24 * dt; d.y += d.vy * dt; d.mesh.position.y = d.y; d.mesh.rotation.x += dt * .9; d.mesh.rotation.z += dt * .5;
        if (d.y < -45) d.mesh.visible = false;
      }
    }
    if (!this.remote) for (const p of this.props) {
      if (p.gone) continue;
      if (!p.loose && !this.solid(p.pos.x, p.pos.z)) p.loose = true;
      if (!p.loose) continue;
      p.vel.y -= 22 * dt; p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y < 0 && p.pos.y > -1 && this.solid(p.pos.x, p.pos.z)) {
        p.pos.y = 0; p.vel.y *= -.35; p.vel.x *= .7; p.vel.z *= .7; p.spin.multiplyScalar(.6);
        if (p.vel.length() < .6) { p.loose = false; p.vel.set(0, 0, 0); p.mesh.rotation.x = p.mesh.rotation.z = 0; }
      }
      p.mesh.position.copy(p.pos); p.mesh.rotation.x += p.spin.x * dt; p.mesh.rotation.z += p.spin.z * dt;
      if (p.pos.y < -45) { p.gone = true; p.mesh.visible = false; }
    }
    this.drawTiles(time);
  }

  hitProp(p, dx, dz, power) { p.loose = true; p.vel.set(dx * power, 3 + power * .35, dz * power); p.spin.set(dz * power, 0, -dx * power); }

  drawTiles(time) {
    const blink = Math.sin(time * 14) > 0, tint = this.tint || this.place.tint;
    this.tiles.forEach((t, k) => {
      const wobble = t.state === WARN ? Math.sin(time * 50 + k) * .04 : 0;
      M.compose(V.set(t.x + wobble, t.y - .35, t.z), Q.setFromEuler(E.set(t.rx, 0, t.rz)), t.state === GONE ? S.set(0, 0, 0) : S.set(1, 1, 1));
      this.tileMesh.setMatrixAt(k, M);
      C.set(this.tint ? tint(t, blink) : t.state === WARN ? (blink ? '#ff2e3d' : '#ff9d2e') : t.state >= FALLING ? '#ff6b4a' : tint(t));
      this.tileMesh.setColorAt(k, C);
    });
    S.set(1, 1, 1);
    this.tileMesh.instanceMatrix.needsUpdate = true; this.tileMesh.instanceColor.needsUpdate = true;
  }
  drawPanes() {
    this.panes.forEach((p, k) => {
      M.compose(V.set(p.x, .88, p.z), Q.setFromEuler(E.set(0, p.rot, 0)), p.ok && !p.ghost ? S.set(1, 1, 1) : S.set(0, 0, 0));
      this.glass.setMatrixAt(k, M); this.frame.setMatrixAt(k, M);
    });
    S.set(1, 1, 1);
    this.glass.instanceMatrix.needsUpdate = this.frame.instanceMatrix.needsUpdate = true;
  }
}
