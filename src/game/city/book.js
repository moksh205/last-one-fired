// The missions of both cities. Each is a list of steps, and the engine in modes/open.js knows how to
// run every kind of step:
//   go (be somewhere), rings (in order), collect (in any order), carry, fight, chase, van, tail,
//   sneak (do not be seen), leap (into hay), boss.
// Places come from the city itself, so every browser builds the same list.
import { MID } from './City.js';

export function bookOf(city) {
  const up = (r, h = 1.3) => ({ ...city.free(r), y: r.top + h });
  const flat = city.roofs.filter(r => r.hx > 3.4 && r.hz > 3.4), taken = new Set();
  // The nearest free roof to a point, between two heights.
  const roof = (x, z, lo = 0, hi = 999) => { const r = flat.filter(q => !taken.has(q) && q.top >= lo && q.top <= hi).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; taken.add(r); return r; };
  const street = (x, z) => ({ ...city.streetBy(x, z), y: 0 }), P = city.spots, y = MID;
  if (city.kind === 'hero') {
    const s = P.start, X = [-110, -66, -22, 22, 66, 110], Z = [y - 110, y - 66, y - 22, y + 22, y + 66, y + 110];
    return [
      { id: 'first', icon: 'rings', name: 'First Day as a Hero', who: 'Dana, Dispatch', at: { x: s.x - 3.4, y: s.top, z: s.z - 4.4 }, pay: 30, steps: [
        { t: 'rings', text: 'Swing through the rings', say: 'Hi, hero! Jump off the roof and HOLD Jump. Your phone cord does the rest. Let go at the top!', pts: [[X[2], 24, s.z - 6], [X[2], 17, s.z - 30], [X[2], 25, s.z - 54], [X[2], 18, s.z - 78], [X[2], 27, Z[1] + 14], [-4, 24, Z[1]], [18, 20, Z[1]], [40, 27, Z[1]]] }] },
      { id: 'coffee', icon: 'cup', name: 'Hot Coffee', who: 'Barista Bo', at: street(X[3] - 7, Z[3] - 7), pay: 40, steps: [
        { t: 'collect', item: 'cup', text: 'Bring the coffee to the roofs', time: 95, say: 'Three coffees, three roofs, and nobody likes it cold. Go, go, go!', pts: [up(roof(60, y + 50, 12, 30)), up(roof(74, y - 8, 12, 30)), up(roof(36, y - 52, 12, 30))] }] },
      { id: 'bank', icon: 'fist', name: 'Bank Trouble', who: 'Officer Ortiz', at: { x: P.bank.x - 8, y: 0, z: P.bank.z + 3 }, pay: 60, steps: [
        { t: 'fight', at: { x: P.bank.x, y: 0, z: P.bank.z + 5 }, waves: [3, 4], text: 'Stop the robbers', say: 'They want to rob the City Bank! Press Hit when you are close to them.' }] },
      { id: 'cat', icon: 'paw', name: 'Cat on the Clock', who: 'Little Mia', at: street(P.statue.x + 7, P.statue.z + 3), pay: 50, steps: [
        { t: 'go', at: P.clock, item: 'cat', r: 3.4, text: 'Climb the clock tower and get the cat', say: 'Mr. Pickles is on top of the clock tower! Please bring him home!' }, { t: 'carry', item: 'cat', to: { x: P.statue.x, y: 0, z: P.statue.z + 2 }, text: 'Bring Mr. Pickles back to Mia', say: 'Got him! Now take him back to the statue in the park.' }] },
      { id: 'van', icon: 'van', name: 'Runaway Van', who: 'Dana, Dispatch', at: { x: X[2] + 7, y: 0, z: Z[2] - 7 }, pay: 70, steps: [
        { t: 'van', speed: 11, hits: 6, time: 160, text: 'Land on the van and hit it', say: 'A van full of stolen staplers! Get on the roof and hit it until it stops.', path: [[X[2], Z[2]], [X[2], Z[0]], [X[4], Z[0]], [X[4], Z[3]], [X[1], Z[3]], [X[1], Z[1]], [X[3], Z[1]], [X[3], Z[4]], [X[2], Z[4]], [X[2], Z[2]]] }, { t: 'fight', van: true, waves: [3], text: 'Catch the drivers', say: 'It stopped! Now get the drivers.' }] },
      { id: 'race', icon: 'clock', name: 'Morning Commute', who: 'Speedy Steve', at: { x: X[4] - 7, y: 0, z: Z[4] - 7 }, pay: 60, steps: [
        { t: 'rings', time: 80, text: 'Beat the clock', say: 'Twelve rings before the first meeting. I did it once. In a taxi.', pts: [[X[4], 16, Z[4] - 14], [X[4], 24, Z[3] + 8], [X[4], 18, Z[3] - 16], [X[4], 27, Z[2] + 4], [X[3] + 18, 26, Z[2]], [X[3] - 4, 20, Z[2]], [0, 27, Z[2]], [X[2], 22, Z[2] + 4], [X[2], 27, Z[2] + 30], [X[2], 18, Z[3] + 4], [X[2] + 20, 25, Z[3] + 1], [X[3], 14, Z[3]]] }] },
      { id: 'site', icon: 'hammer', name: 'Building Site Blues', who: 'Foreman Fay', at: street(P.site.x - 4, P.site.z + 19), pay: 70, steps: [
        { t: 'fight', at: P.site, r: 9, waves: [3, 3, 4], text: 'Clear the top floor', say: 'Some clowns took over my top floor. Send them home, please!' }] },
      { id: 'thief', icon: 'bag', name: 'Bag Thief', who: 'Grandma June', at: { x: X[1] + 7, y: 0, z: Z[3] - 7 }, pay: 50, steps: [
        { t: 'chase', pace: .84, text: 'Catch the bag thief', say: 'That rascal took my bag! My best cookies are in there!', path: [[X[1] + 6, Z[2] - 2], [X[1] + 6, Z[2] - 6], [X[2] - 6, Z[2] - 6], [X[2] - 6, Z[1] - 6], [X[1] - 6, Z[1] - 6], [X[1] - 6, Z[0] + 6], [X[0] + 6, Z[0] + 6], [X[0] + 6, Z[2] + 6], [X[1] - 6, Z[2] + 6], [X[1] - 6, Z[4] - 6], [X[3] + 6, Z[4] - 6], [X[3] + 6, Z[3] + 6]] }] },
      { id: 'balloons', icon: 'balloon', name: 'Lost Balloons', who: 'Party Pat', at: street(city.parks[2].x - 6, city.parks[2].z + 15), pay: 60, steps: [
        { t: 'collect', item: 'balloon', r: 3.4, time: 120, text: 'Catch the balloons', say: 'The office party balloons flew away! The boss turns fifty today. Again.', pts: Array.from({ length: 8 }, (_, i) => { const a = i * .785 + .3, r = 34 + (i % 3) * 14; return up(roof(Math.cos(a) * r, y + Math.sin(a) * r, 12, 60), 2.6); }) }] },
      { id: 'boss', icon: 'star', name: 'Dr. Deadline', who: 'Dana, Dispatch', need: 6, at: { x: X[2] + 7, y: 0, z: Z[2] + 7 }, pay: 200, steps: [
        { t: 'go', at: { ...P.hq, y: P.hq.y }, r: 8, text: 'Go to the top of the headquarters', say: 'Dr. Deadline is on our own roof! He wants every report by yesterday. Climb up there!' }, { t: 'boss', at: P.hq, r: 9, name: 'Dr. Deadline', text: 'Beat Dr. Deadline', say: '“You are LATE, hero! Everybody is late!”', win: 'The city can finally take a lunch break. Thank you, hero!' }] }
    ];
  }
  const s = P.start, L = n => 16 + 32 * n, Z = n => y + 16 + 32 * n; // lanes run between the blocks
  // A path over the roofs: from roof to roof, always a bit closer to the goal.
  const path = (from, gx, gz, n) => { const out = []; let r = from; for (let i = 0; i < n; i++) { const next = flat.filter(q => q !== r && !out.includes(q) && q.top < 13 && Math.hypot(q.x - r.x, q.z - r.z) < 21 && Math.hypot(gx - q.x, gz - q.z) < Math.hypot(gx - r.x, gz - r.z) - 3).sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) + Math.abs(a.top - r.top) * 2 - Math.hypot(b.x - r.x, b.z - r.z) - Math.abs(b.top - r.top) * 2)[0]; if (!next) break; out.push(next); r = next; } return out; };
  const amira = street(-L(1) - 3, Z(1)); const first = path(s, -40, y + 30, 9), gate = city.towers.find(t => t.name === 'Gate Tower'), hayBy = t => city.hay.slice().sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z))[0];
  return [
    { id: 'roofs', icon: 'rings', name: 'Over the Roofs', who: 'Old Yusuf', at: { x: s.x, y: s.top, z: s.z - Math.min(4.6, s.hz - .8) }, pay: 30, steps: [
      { t: 'rings', text: 'Follow the rings over the roofs', say: 'Welcome, young friend! In this city only donkeys use the street. Jump at a wall and push forward to climb it.', pts: first.map(r => [r.x, r.top + 1.4, r.z]) }] },
    { id: 'leap', icon: 'leap', name: 'The Big Leap', who: 'Old Yusuf', at: street(gate.x + 12, gate.z - 14), pay: 40, steps: [
      { t: 'go', at: { x: gate.x, y: gate.y, z: gate.z }, r: 4.5, text: 'Climb to the top of the Gate Tower', say: 'See that tower? From up there you can see everything. Climb it with your hands, like the lizards.' }, { t: 'leap', at: { ...hayBy(gate), y: 1 }, text: 'Leap into the hay', say: 'Now jump into the hay! Trust me. I did it twice.' }] },
    { id: 'bread', icon: 'bread', name: 'Bread Before Noon', who: 'Baker Salma', at: street(P.markets[2].x - 14, P.markets[2].z + 13), pay: 50, steps: [
      { t: 'collect', item: 'bread', text: 'Bring the bread to the roofs', time: 85, say: 'Four families are waiting for breakfast. They live upstairs. All of them!', pts: [[-70, 40], [-40, 78], [-96, 66], [-60, 104]].map(([a, b]) => up(roof(a, y + b, 0, 13))) }] },
    { id: 'quiet', icon: 'scroll', name: 'Quiet Feet', who: 'Lady Amira', at: amira, pay: 80, steps: [
      { t: 'go', sneak: true, at: { ...P.palace.room, y: .8 }, r: 3, item: 'scroll', text: 'Take the scroll. Stay out of the light!', say: 'The Tax Collector keeps a secret scroll in the palace yard. Climb the wall and do not let the guards see you.' }, { t: 'carry', sneak: true, item: 'scroll', to: amira, text: 'Bring the scroll to Lady Amira', say: 'You have it! Now get out, and still no noise.' }] },
    { id: 'runner', icon: 'bag', name: 'The Runner', who: 'Merchant Malik', at: street(P.markets[0].x + 14, P.markets[0].z + 13), pay: 60, steps: [
      { t: 'chase', pace: .82, text: 'Catch the runner', say: 'He took my golden lamp! Take the roofs, they are shorter!', path: [[L(0), Z(-4)], [L(0), Z(-5)], [L(2), Z(-5)], [L(2), Z(-3)], [L(3), Z(-3)], [L(3), Z(0)], [L(2), Z(0)], [L(2), Z(2)], [-L(0), Z(2)], [-L(0), Z(3)], [-L(2), Z(3)], [-L(2), Z(0)], [-L(3), Z(0)], [-L(3), Z(-2)]] }] },
    { id: 'gate', icon: 'fist', name: 'Bandits at the Gate', who: 'Captain Nadir', at: { x: 7, y: 0, z: y + 133 }, pay: 60, steps: [
      { t: 'fight', at: { x: 0, y: 0, z: y + 142 }, r: 7, waves: [3, 4], text: 'Beat the bandits', say: 'Bandits at the south gate, and my guards are at lunch. All of them!' }] },
    { id: 'tail', icon: 'eye', name: 'Where Is He Going?', who: 'Lady Amira', at: street(L(2), Z(-1) + 8), pay: 70, steps: [
      { t: 'tail', pace: .36, text: 'Follow the merchant. Not too close!', say: 'That merchant works for the Tax Collector. Follow him, but do not let him notice you.', path: [[L(2), Z(0)], [L(2), Z(2)], [L(0), Z(2)], [L(0), Z(3)], [-L(1), Z(3)]] }, { t: 'fight', waves: [4], here: true, text: 'It was a trap!', say: '“I knew somebody was there. Get them!”' }] },
    { id: 'lamps', icon: 'lamp', name: 'Lamp Lighter', who: 'Little Omar', at: street(-L(2), Z(-3)), pay: 60, steps: [
      { t: 'collect', item: 'lamp', text: 'Light the lamps on the roofs', time: 100, say: 'My grandpa lights the lamps every evening, but his knee hurts. Can you do it?', pts: [[-104, -40], [-72, -70], [-104, -100], [-70, -108], [-36, -84], [-8, -100], [24, -72], [40, -104]].map(([a, b]) => up(roof(a, y + b, 0, 13))) }] },
    { id: 'cart', icon: 'van', name: 'The Golden Cart', who: 'Captain Nadir', at: { x: -L(2), y: 0, z: Z(1) - 6 }, pay: 80, steps: [
      { t: 'van', speed: 6.8, hits: 6, time: 160, text: 'Get on the cart and hit it', say: 'That cart is full of stolen tax gold, and the donkeys do not want to stop!', path: [[-L(2), Z(1)], [-L(2), Z(-3)], [-L(0), Z(-3)], [-L(0), Z(-4)], [L(2), Z(-4)], [L(2), Z(1)], [L(3), Z(1)], [L(3), Z(2)], [-L(0), Z(2)], [-L(0), Z(3)], [-L(2), Z(3)], [-L(2), Z(1)]] }, { t: 'fight', van: true, waves: [3], text: 'Beat the drivers', say: 'Stopped! Now the drivers.' }] },
    { id: 'boss', icon: 'star', name: 'The Tax Collector', who: 'Lady Amira', need: 6, at: { x: 9, y: 0, z: y + 54 }, pay: 200, steps: [
      { t: 'go', at: { x: P.palace.x, y: 0, z: y + 8 }, r: 9, text: 'Go into the palace yard', say: 'It is time. The Tax Collector counts his gold behind the palace gate. End this!' }, { t: 'boss', at: { x: P.palace.x, y: 0, z: y + 8 }, r: 12, name: 'The Tax Collector', text: 'Beat the Tax Collector', say: '“You owe me a tax on jumping! And on climbing! And on hats!”', win: 'The gold goes back to the people. The whole city is dancing!' }] }
  ];
}

// Small jobs that pop up while you explore.
export const CRIMES = {
  hero: [{ t: 'fight', waves: [3], text: 'Stop the robbers', name: 'Robbery!' }, { t: 'fight', waves: [2, 2], text: 'Stop the vending machine thieves', name: 'Snack attack!' }, { t: 'chase', pace: .84, text: 'Catch the thief', name: 'Stop, thief!' }],
  gold: [{ t: 'fight', waves: [3], text: 'Beat the bandits', name: 'Bandits!' }, { t: 'chase', pace: .86, text: 'Catch the pickpocket', name: 'Pickpocket!' }]
};
// Where the lost things are: letters in Hero City, old coins in the Golden City.
export function findsOf(city) {
  const flat = city.roofs.filter(r => r.hx > 2.5), out = []; for (let i = 0; i < 24; i++) { const r = flat[(i * 37 + 11) % flat.length]; out.push({ ...city.free(r, .55, .5), y: r.top + 1.1 }); } for (const t of city.towers) out.push({ x: t.x + (city.kind === 'hero' ? 3 : -3.2), y: t.y + 1.1, z: t.z }); return out;
}
