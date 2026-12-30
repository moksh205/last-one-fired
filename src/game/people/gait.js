// How a body runs, jumps and lands. Feet stay on the floor while they carry you, knees and elbows
// bend like real ones, and a jump has a start, a top and a way down.
// The points: 0 head, 1 2 shoulders, 3 4 hips, 5 6 left arm, 7 8 right arm, 9 10 left leg, 11 12 right leg.
const THIGH = .396, SHIN = .385, ARM = .375, FORE = .383;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * (3 - 2 * k);

// Steps are longer and quicker when you are faster. The answer is how fast the legs turn.
export const pace = speed => speed < .3 ? 3 : 6.283 * (1.15 + Math.min(12, speed) * .19);

// Puts the foot where it belongs and bends the knee forward to fit.
function leg(P, hip, knee, foot, x, y, z) {
  const hy = P[hip][1], hz = P[hip][2], max = THIGH + SHIN - .012; let dy = y - hy, dz = z - hz, d = Math.hypot(dy, dz) || .01;
  if (d > max) { dy *= max / d; dz *= max / d; d = max; } if (d < .2) { dy *= .2 / d; dz *= .2 / d; d = .2; }
  const a = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d), h = Math.sqrt(Math.max(0, THIGH * THIGH - a * a)), uy = dy / d, uz = dz / d;
  P[foot][0] = x; P[foot][1] = hy + dy; P[foot][2] = hz + dz; P[knee][0] = mix(P[hip][0], x, .5) + Math.sign(x) * .03; P[knee][1] = hy + uy * a + uz * h; P[knee][2] = hz + uz * a - uy * h;
}
// swing: the upper arm, 0 hangs down and more is forward. bend: the elbow. out: away from the body.
function arm(P, s, swing, bend, out) {
  const S = s > 0 ? 1 : 2, E = s > 0 ? 5 : 7, W = E + 1, c = Math.cos(out), o = Math.sin(out), f = swing + bend, i = Math.max(-.35, out - .45);
  P[E][0] = P[S][0] + s * o * ARM; P[E][1] = P[S][1] - Math.cos(swing) * c * ARM; P[E][2] = P[S][2] + Math.sin(swing) * c * ARM;
  P[W][0] = P[E][0] + s * Math.sin(i) * FORE; P[W][1] = P[E][1] - Math.cos(f) * Math.cos(i) * FORE; P[W][2] = P[E][2] + Math.sin(f) * Math.cos(i) * FORE;
}
const TOP = [0, 1, 2, 3, 4];
const shift = (P, x, y, z) => { for (const i of TOP) { P[i][0] += x; P[i][1] += y; P[i][2] += z; } };
const tilt = (P, fwd, side) => { for (const i of TOP) { const h = P[i][1] - .5; P[i][2] += fwd * h; P[i][0] += side * h; } };

// Remembers how you speed up, turn and land. Called once every tick.
export function feel(f, dt) {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw), v = f.vel, fwd = v.x * s + v.z * c, side = v.x * c - v.z * s, m = (f.mo ||= { f: fwd, s: side, lf: 0, ls: 0, land: 0, deep: 0, up: true, vy: 0, lead: 1, twist: 0 });
  const k = 1 - Math.exp(-dt * 9); m.lf += (clamp((fwd - m.f) / dt * .011, -.3, .22) - m.lf) * k; m.ls += (clamp((side - m.s) / dt * .011, -.26, .26) - m.ls) * k; m.f = fwd; m.s = side;
  const up = f.state === 'up' && f.ground; if (up && !m.up && m.vy < -3) { m.deep = clamp(-m.vy / 16, .25, 1); m.land = 1; } if (!up && m.up) m.lead = Math.sin(f.phase) > 0 ? 1 : -1;
  m.up = up; m.vy = v.y; m.land = Math.max(0, m.land - dt / (.2 + m.deep * .16)); return m;
}

export function run(f, P, time) {
  const m = f.mo, v = f.moved || 0, on = smooth(clamp(v / 1.8, 0, 1)), turn = 6.283, hz = pace(Math.max(v, .3)) / turn, stand = clamp(.62 - v * .035, .32, .6), reach = Math.min(1.08, v * stand / hz) / 2, lift = Math.min(.44, .1 + v * .055) * on, t = f.phase / turn;
  const breath = Math.sin(time * 2.6 + (f.seed ||= Math.random() * 6)) * .012 * (1 - on), hit = m ? Math.sin(m.land * m.land * Math.PI * .9) * m.deep : 0; // down fast, up slowly
  const beat = Math.cos((t * 2 - stand) * turn); // twice in every round: low when a foot carries you
  shift(P, Math.sin(f.phase) * .025 * on, breath - beat * .045 * on - .03 * on - hit * .3, 0);
  tilt(P, on * Math.min(.2, v * .026) + (m ? m.lf : 0) + hit * .16, m ? m.ls : 0); P[0][1] -= hit * .05; P[0][2] += .03 * on;
  const tw = Math.cos(f.phase) * .075 * on; P[1][2] -= tw; P[2][2] += tw; P[3][2] += tw * .7; P[4][2] -= tw * .7;
  for (const s of [1, -1]) {
    const u = (((t + (s > 0 ? 0 : .5)) % 1) + 1) % 1; let y = .09, z;
    if (u < stand) z = reach * (1 - 2 * u / stand); // on the floor
    else { const q = (u - stand) / (1 - stand), g = smooth(q); z = mix(-reach, reach, g) - Math.sin(q * Math.PI) * .1 * on * (1 - q); y += Math.pow(Math.sin(Math.pow(q, .78) * Math.PI), 1.15) * lift; }
    leg(P, s > 0 ? 3 : 4, s > 0 ? 9 : 11, s > 0 ? 10 : 12, s * (.2 - .06 * on + hit * .07), y, z * on + (s > 0 ? .02 : 0));
    const a = -Math.cos((u - .02) * turn) * (.25 + Math.min(.75, v * .1)) * on; arm(P, s, a + .1 + hit * .3, mix(.5, 1.45 + a * .35, on) - hit * .1, mix(.52, .3, on) + hit * .35);
  }
}

// rise 1: you just left the floor. 0: the top of the jump. -1: coming down.
export function air(f, P, time) {
  const m = f.mo, k = clamp(f.vel.y / 8.5, -1, 1), up = smooth(Math.max(0, k)), dn = smooth(Math.max(0, -k)), top = 1 - up - dn, v = clamp((f.moved || 0) / 6, 0, 1), L = m?.lead || 1, w = Math.sin(time * 15) * .12 * dn;
  shift(P, 0, up * .05 - top * .02, 0); tilt(P, (up * .2 + top * .1 - dn * .06) * (.35 + v * .65) + (m ? m.lf * .4 : 0), m ? m.ls * .7 : 0); P[0][2] += .02 + up * .03; P[0][1] += up * .02;
  for (const s of [1, -1]) {
    const lead = s === L, hip = s > 0 ? 3 : 4, hy = P[hip][1], hz = P[hip][2];
    // front leg: knee high, then reach for the floor. back leg: stretched, then tucked, then down.
    const y = lead ? up * -.42 + top * -.4 + dn * -.68 : up * -.74 + top * -.52 + dn * -.6, z = lead ? up * .2 + top * .3 + dn * .26 : up * -.3 * (.4 + v * .6) + top * -.26 + dn * .02;
    leg(P, hip, s > 0 ? 9 : 11, s > 0 ? 10 : 12, s * (.17 + dn * .06), hy + y, hz + z);
    const swing = lead ? up * -.5 + top * .5 + dn * .75 : up * 1.7 + top * 1.0 + dn * .75, out = up * .3 + top * .85 + dn * 1.35 + w * s, bend = up * 1.15 + top * .8 + dn * .45; arm(P, s, swing, bend, out);
  }
}
