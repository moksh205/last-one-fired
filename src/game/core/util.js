// Small helpers used everywhere.
export const R = Math.random;
export const pick = a => a[(R() * a.length) | 0];
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const ord = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
export const shuffle = (a, rnd = R) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

// The shortest turn from angle b to angle a.
export const angDiff = (a, b) => {
  let d = (a - b) % 6.28319;
  if (d > Math.PI) d -= 6.28319;
  if (d < -Math.PI) d += 6.28319;
  return d;
};

// Random numbers that come out the same for the same seed, so everyone in a room gets the same course.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
