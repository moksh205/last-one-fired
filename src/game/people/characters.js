// The characters you can play as. Every one is our own design.
//   skin, shirt, arms, hands, pants, shoes, tie: colours. hair + style: see hats.js.
//   head: extra shapes on the head. body: extra shapes on the chest.
//   plain: no collar, tie or belt. bow: a bow tie in this colour.
//   bare: no human head underneath, noHat: wears its own headgear, eyes: false hides the eyes,
//   eyeZ: moves the face forward, face: false hides mouth, brows and cheeks.
import * as THREE from 'three';
import { box, cyl, ball, cap, cone, torus } from '../world/shapes.js';

const INK = '#1a1433', W = '#ffffff';
const both = fn => [-1, 1].flatMap(fn);
const eye = (x, y, z, r = .12) => [[ball(r, 14), W, [x, y, z], [0, 0, 0], [1, 1.25, .75]], [ball(r * .62, 12), INK, [x * .92, y, z + r * .55], [0, 0, 0], [1, 1.25, .6]], [ball(r * .22, 8), W, [x * .92 + .02, y + r * .4, z + r * .92]]];
const belly = (color, r = .3) => [ball(r, 14), color, [0, -.04, .1], [0, 0, 0], [.92, 1.25, .74]];
const smile = z => [[ball(.075, 9), '#8a2f48', [0, -.17, z], [0, 0, 0], [1.35, .75, .5]], [ball(.05, 8), '#ff8fa8', [0, -.195, z + .02], [0, 0, 0], [1.1, .5, .5]]];

export const RARITY = {
  common: ['Common', '#7cc0ff', '#2f8bff'], rare: ['Rare', '#86f0a6', '#1fbf5b'], epic: ['Epic', '#c9a3ff', '#8a4dff'], legendary: ['Legendary', '#ffe57a', '#ffae00']
};

export const CHARACTERS = {
  classic: { name: 'New Hire', rarity: 'common', price: 0, shirt: '#fdfcf8', pants: '#2b3444', tie: '#e5383b' },
  chef: {
    name: 'Cafeteria Chef', rarity: 'common', price: 0, noHat: true, style: 'short', shirt: '#fdfcf8', pants: '#4a5568', tie: '#ff3d5a',
    body: () => [...[-.06, .1, .24].flatMap(y => both(s => [[ball(.032, 7), '#2b3444', [s * .1, y - .08, .29]]])), [torus(.24, .07, 16), '#ff3d5a', [0, .36, .02], [1.57, 0, 0]]],
    head: () => [[cyl(.36, .34, .26, 18), W, [0, .48, -.02]], [ball(.24, 10), W, [0, .74, -.02]], ...[0, 1, 2, 3, 4].map(i => [ball(.22, 10), W, [Math.sin(i * 1.257) * .24, .68, Math.cos(i * 1.257) * .24 - .02]])]
  },
  frog: {
    name: 'Fred the Frog', rarity: 'rare', price: 0, style: 'none', skin: '#5fd06a', shirt: '#5fd06a', pants: '#46b553', shoes: '#ffc61a', plain: true, bow: '#ff4f9a', eyes: false, face: false,
    body: () => [belly('#dcf8b4')],
    head: () => [...both(s => [[ball(.19, 12), '#5fd06a', [s * .23, .33, .1]], ...eye(s * .23, .36, .2, .135)]), [cap(.035, .32), '#2c7a3a', [0, -.13, .37], [0, 0, 1.57], [1, 1, .6]], ...both(s => [[ball(.06, 8), '#ff9f9f', [s * .27, -.06, .29], [0, 0, 0], [1, .6, .4]]])]
  },
  panda: {
    name: 'HR Panda', rarity: 'rare', price: 0, style: 'none', skin: W, shirt: W, arms: '#2a2438', hands: '#2a2438', pants: '#2a2438', shoes: '#2a2438', tie: '#2ed16b', eyeZ: .03, brows: false,
    head: () => [...both(s => [[ball(.15, 10), '#2a2438', [s * .3, .34, -.04]], [ball(.16, 12), '#2a2438', [s * .16, .03, .3], [0, 0, s * .5], [1, 1.35, .62]]]), [ball(.06, 8), '#2a2438', [0, -.06, .42], [0, 0, 0], [1.3, .9, .7]]]
  },
  casual: {
    name: 'Casual Friday', rarity: 'common', price: 60, shirt: '#ff8a3a', pants: '#e8d9b0', tie: '#ff8a3a',
    body: () => [[ball(.1, 7), '#ffe27a', [.2, .1, .24]], [ball(.1, 7), W, [-.2, -.08, .24]], [ball(.09, 7), '#3fb8a5', [-.16, .24, .23]], [ball(.09, 7), '#ffe27a', [.18, -.2, .24]], [box(.16, .34, .05), '#f6c9a0', [0, .26, .25]]],
    head: () => [...both(s => [[ball(.13, 12), '#2a2438', [s * .155, .06, .36], [0, 0, 0], [1.15, .9, .5]]]), [box(.12, .04, .04), '#2a2438', [0, .08, .43]]]
  },
  hoodie: {
    name: 'IT Hoodie', rarity: 'common', price: 90, shirt: '#3b4a6b', pants: '#4a5568', tie: '#59d98e',
    body: () => [[box(.46, .2, .06), '#4d5f88', [0, -.14, .27]], [ball(.3, 12), '#3b4a6b', [0, .42, -.2], [0, 0, 0], [1.1, .7, .8]], [box(.24, .12, .04), '#59d98e', [0, .16, .285]]]
  },
  penguin: {
    name: 'Cold Caller', rarity: 'rare', price: 120, style: 'none', skin: '#33425f', shirt: '#33425f', pants: '#33425f', shoes: '#ff9a1a', plain: true, bow: '#ff3d5a', face: false, eyeZ: .04,
    body: () => [belly(W, .32)],
    head: () => [...both(s => [[ball(.24, 12), W, [s * .14, .0, .2], [0, 0, 0], [1, 1.15, .9]]]), [cone(.1, .26, 8), '#ff9a1a', [0, -.08, .5], [1.57, 0, 0], [1.3, 1, .8]], [cap(.05, .2), '#33425f', [0, .46, -.02], [-.4, 0, 0]]]
  },
  builder: {
    name: 'Hi-vis Hank', rarity: 'common', price: 140, noHat: true, style: 'short', shirt: '#ff7a1a', pants: '#3a465c', tie: '#ff7a1a', shoes: '#c98a3a',
    body: () => [[cyl(.37, .37, .08, 16), '#f2ff5a', [0, .08, 0], [0, 0, 0], [1, 1, .78]], [cyl(.37, .37, .08, 16), '#f2ff5a', [0, -.12, 0], [0, 0, 0], [1, 1, .78]]],
    head: () => [[ball(.46, 14), '#ffd21f', [0, .16, -.03], [0, 0, 0], [1, .86, 1]], [cyl(.5, .52, .06, 18), '#ffd21f', [0, .22, .08]], [box(.14, .12, .8), '#ffb800', [0, .5, -.02]]]
  },
  bunny: {
    name: 'Bouncy Bunny', rarity: 'rare', price: 160, style: 'none', skin: '#fff3f7', shirt: '#ff8fc0', hands: '#fff3f7', pants: '#ff8fc0', shoes: '#fff3f7', plain: true, bow: '#ffd84d',
    body: () => [belly('#fff3f7'), [ball(.16, 9), W, [0, -.3, -.34]]],
    head: () => both(s => [[cap(.11, .46), '#fff3f7', [s * .17, .66, -.03], [0, 0, -s * .16]], [cap(.06, .36), '#ff8fc0', [s * .17, .66, .05], [0, 0, -s * .16]]])
  },
  zombie: {
    name: 'Monday Zombie', rarity: 'rare', price: 180, skin: '#9fd68a', hair: '#4a5b3a', style: 'short', shirt: '#8fa3b8', pants: '#5b5470', tie: '#a33b4a', shoes: '#5b5470', face: false,
    body: () => [[box(.2, .16, .05), '#9fd68a', [-.17, .12, .26], [0, 0, .5]], [box(.16, .2, .05), '#9fd68a', [.2, -.16, .25], [0, 0, -.4]]],
    head: () => [[ball(.16, 12), '#7fb86a', [.15, .05, .29], [0, 0, 0], [1, 1.25, .6]], [cap(.03, .22), '#5b3a44', [0, -.18, .37], [0, 0, 1.57]], ...[-.09, 0, .09].map(x => [box(.03, .09, .03), W, [x, -.17, .4]]), [cap(.016, .2, 5), '#5b7a4a', [-.25, .24, .3], [0, 0, .6]], ...[0, 1, 2].map(i => [cap(.012, .06, 5), '#5b7a4a', [-.3 + i * .05, .19 + i * .05, .31], [0, 0, -.9]])]
  },
  tuxedo: {
    name: 'Black Tie', rarity: 'common', price: 200, shirt: '#241d3a', pants: '#241d3a', tie: W, shoes: '#241d3a',
    body: () => [[box(.26, .46, .05), W, [0, .1, .265]], ...both(s => [[box(.12, .11, .08), '#ff3d5a', [s * .09, .32, .28], [0, 0, s * .6]]]), [ball(.035, 6), INK, [0, .1, .3]], [ball(.035, 6), INK, [0, -.04, .3]]]
  },
  ninja: {
    name: 'Night Shift Ninja', rarity: 'epic', price: 240, style: 'none', noHat: true, skin: '#2a2350', shirt: '#2a2350', hands: '#2a2350', pants: '#2a2350', shoes: '#ff3d5a', tie: '#2a2350', face: false, eyeZ: .045,
    body: () => [[cyl(.37, .37, .12, 16), '#ff3d5a', [0, -.24, 0], [0, 0, 0], [1.02, 1, .8]], [box(.1, .26, .05), '#ff3d5a', [.14, -.36, .28], [0, 0, .2]], [cap(.05, .9), '#8fa3c8', [.12, .16, -.34], [0, 0, .7]]],
    head: () => [[ball(.43, 16), '#2a2350', [0, 0, -.02], [0, 0, 0], [1.02, 1.02, .97]], [ball(.42, 16), '#f6c9a0', [0, .05, .06], [0, 0, 0], [.94, .42, .9]], [torus(.43, .06, 20), '#ff3d5a', [0, .23, -.02], [1.57, 0, 0], [.95, .95, 1.2]], [box(.1, .4, .05), '#ff3d5a', [.1, .06, -.48], [.3, 0, .35]], [box(.1, .34, .05), '#ff3d5a', [-.06, .06, -.48], [.3, 0, -.25]]]
  },
  duck: {
    name: 'Rubber Duck', rarity: 'epic', price: 260, style: 'none', skin: '#ffd21f', shirt: '#ffd21f', pants: '#ffd21f', shoes: '#ff8a1a', plain: true, bow: '#2f8bff', face: false,
    body: () => [[ball(.2, 10), '#ffbe0a', [0, -.2, -.34], [-.6, 0, 0], [1, .7, 1.3]]],
    head: () => [[ball(.17, 12), '#ff8a1a', [0, -.1, .42], [0, 0, 0], [1.35, .42, 1]], [ball(.15, 12), '#ff7a00', [0, -.16, .4], [0, 0, 0], [1.2, .36, 1]], [cone(.09, .24, 7), '#ffbe0a', [0, .46, -.04], [-.5, 0, 0]], [cone(.07, .2, 7), '#ffbe0a', [.09, .43, -.08], [-.6, 0, -.4]]]
  },
  hero: {
    name: 'Super Employee', rarity: 'epic', price: 280, shirt: '#2f8bff', pants: '#ff3d5a', shoes: '#ff3d5a', hands: '#ffd84d', tie: '#ffd84d',
    body: () => [[box(.72, 1.15, .05), '#ff3d5a', [0, -.16, -.36], [.14, 0, 0]], [box(.3, .24, .06), '#ffd84d', [0, .14, .28], [0, 0, .785]], [box(.62, .1, .5), '#ffd84d', [0, -.33, 0]]],
    head: () => both(s => [[ball(.17, 12), '#ff3d5a', [s * .15, .05, .285], [0, 0, -s * .3], [1.2, 1.05, .6]]])
  },
  cat: {
    name: 'Boss Cat', rarity: 'epic', price: 300, style: 'none', skin: '#ffab4d', shirt: '#4a2f8f', hands: '#ffab4d', pants: '#4a2f8f', tie: '#ffd84d', brows: false,
    body: () => [[box(.2, .4, .05), W, [0, .12, .262]], [cap(.06, .5), '#ffab4d', [.24, -.2, -.5], [.9, 0, -.4]]],
    head: () => [...both(s => [[cone(.16, .3, 5), '#ffab4d', [s * .26, .44, -.02], [0, 0, -s * .35]], [cone(.09, .2, 5), '#ff8fa8', [s * .25, .42, .05], [0, 0, -s * .35]], ...[-.02, .07].map(y => [cap(.01, .22, 4), W, [s * .34, -.12 + y, .3], [0, s * .5, 1.57 + s * y * 3]])]), ...[-.13, 0, .13].map(x => [box(.05, .18, .06), '#e8842a', [x, .34, .22], [-.7, 0, 0]]), [ball(.05, 8), '#ff5f7a', [0, -.05, .42]]]
  },
  box: {
    name: 'Boxed Up', rarity: 'epic', price: 320, bare: true, noHat: true, eyes: false, face: false, shirt: '#d9a066', hands: '#f6c9a0', pants: '#6b5a48', tie: '#b97f45',
    body: () => [[box(.76, .72, .62), '#d9a066', [0, .02, 0]], [box(.18, .74, .64), '#f0d9a8', [0, .02, 0]], [box(.24, .16, .04), '#ff3d5a', [.2, -.16, .31]]],
    head: () => [[box(.86, .78, .78), '#d9a066', [0, .04, 0]], [box(.16, .8, .8), '#f0d9a8', [0, .04, 0]], ...both(s => [[box(.4, .05, .7), '#c78d52', [s * .52, .5, 0], [0, 0, s * .5]], [ball(.1, 12), INK, [s * .18, .08, .39], [0, 0, 0], [1, 1.3, .4]], [ball(.03, 7), W, [s * .18 + .02, .14, .43]]]), [torus(.12, .03, 14, Math.PI), INK, [0, -.1, .4], [Math.PI, 0, 0]]]
  },
  pirate: {
    name: 'Payroll Pirate', rarity: 'epic', price: 340, noHat: true, hair: '#3b2616', style: 'long', shirt: '#c9283f', pants: '#2b3444', tie: '#ffd84d', shoes: '#3b2616',
    body: () => [[box(.24, .56, .05), W, [0, .04, .258]], [cyl(.38, .38, .13, 16), '#3b2616', [0, -.24, 0], [0, 0, 0], [1.02, 1, .8]], [box(.17, .15, .06), '#ffd84d', [0, -.24, .31]]],
    head: () => [[ball(.12, 12), INK, [.15, .05, .36], [0, 0, 0], [1.1, 1.2, .5]], [cap(.02, .74), INK, [0, .16, .3], [0, 0, 1.15], [1, 1, .6]], [cyl(.6, .56, .08, 20), '#241d3a', [0, .36, 0], [0, 0, 0], [1, 1, .74]], [ball(.36, 14), '#241d3a', [0, .42, 0], [0, 0, 0], [1.25, .82, .8]], ...both(s => [[ball(.14, 8), '#241d3a', [s * .52, .46, 0]]]), [cyl(.1, .1, .05, 14), '#ffd84d', [0, .52, .3], [1.35, 0, 0]]]
  },
  alien: {
    name: 'Remote Worker', rarity: 'epic', price: 360, style: 'none', skin: '#8ef0a8', shirt: '#c9d2ea', hands: '#8ef0a8', pants: '#5b5f7a', tie: '#8a4dff', face: false, eyes: false,
    head: () => [...both(s => [[ball(.16, 14), INK, [s * .17, .04, .32], [0, s * .35, s * .45], [1, 1.45, .6]], [ball(.04, 8), W, [s * .19, .12, .43]], [cyl(.022, .022, .34, 7), '#8ef0a8', [s * .18, .52, 0], [0, 0, -s * .35]], [ball(.08, 9), '#ff4f9a', [s * .25, .7, 0]]]), ...smile(.37)]
  },
  shark: {
    name: 'Shark Suit', rarity: 'epic', price: 380, noHat: true, style: 'short', shirt: '#6f9fd3', pants: '#6f9fd3', shoes: '#6f9fd3', plain: true,
    body: () => [belly('#f4f8fb', .32), [cone(.2, .5, 4), '#4f82ba', [0, .1, -.44], [-.9, .785, 0]]],
    head: () => [[ball(.47, 14), '#6f9fd3', [0, .1, -.1], [0, 0, 0], [1, 1, .95]], [cone(.17, .42, 4), '#4f82ba', [0, .62, -.1], [-.4, .785, 0]], ...[-2, -1, 0, 1, 2].map(i => [cone(.05, .13, 4), W, [i * .13, .32 - Math.abs(i) * .03, .33], [Math.PI + .3, 0, 0]]), ...both(s => [[ball(.06, 8), INK, [s * .36, .38, .12]]])]
  },
  wizard: {
    name: 'Password Wizard', rarity: 'epic', price: 420, noHat: true, hair: '#eef1f8', style: 'long', shirt: '#5a35c9', pants: '#5a35c9', tie: '#ffd84d', shoes: '#ffd84d',
    body: () => [[cyl(.3, .5, .6, 16), '#5a35c9', [0, -.42, 0], [0, 0, 0], [1, 1, .85]], [cyl(.5, .52, .08, 16), '#ffd84d', [0, -.7, 0], [0, 0, 0], [1, 1, .85]], ...[[-.2, .1], [.2, -.08], [-.12, -.4], [.24, -.46]].map(([x, y]) => [ball(.045, 7), '#ffd84d', [x, y, .3 - y * .12]])],
    head: () => [[cyl(.62, .62, .06, 22), '#5a35c9', [0, .3, 0]], [cyl(.05, .42, .85, 16), '#5a35c9', [0, .74, -.02], [-.12, 0, 0]], [cyl(.43, .44, .12, 18), '#ffd84d', [0, .37, 0]], [ball(.1, 8), '#ffd84d', [0, .72, .24]], [ball(.26, 12), '#eef1f8', [0, -.36, .24], [0, 0, 0], [1, 1.35, .62]], ...both(s => [[cap(.05, .14), '#eef1f8', [s * .1, -.12, .42], [0, 0, 1.2 * s]]])]
  },
  robot: {
    name: 'Copy Bot', rarity: 'legendary', price: 480, bare: true, noHat: true, eyes: false, face: false, shirt: '#dfe6f5', arms: '#8fa3c8', hands: '#ff8a1a', pants: '#8fa3c8', shoes: '#ff8a1a', plain: true,
    body: () => [[box(.8, .82, .64), '#dfe6f5', [0, .02, 0]], [box(.56, .1, .1), INK, [0, .2, .3]], [box(.46, .05, .34), W, [0, .17, .42], [.25, 0, 0]], ...['#ff3d5a', '#ffc61a', '#2ed16b'].map((c, i) => [cyl(.06, .06, .05, 12), c, [-.18 + i * .18, -.1, .33], [1.57, 0, 0]])],
    head: () => [[box(.86, .7, .72), '#dfe6f5', [0, .04, 0]], [box(.7, .48, .1), '#1d2a5a', [0, .05, .34]], ...both(s => [[ball(.095, 12), '#5fe8ff', [s * .17, .1, .39], [0, 0, 0], [1, 1.35, .35]], [cyl(.12, .12, .1, 12), '#ff8a1a', [s * .46, .04, 0], [0, 0, 1.57]]]), [cap(.022, .2), '#5fe8ff', [0, -.09, .4], [0, 0, 1.57]], [cyl(.03, .03, .26, 7), '#8fa3c8', [0, .5, 0]], [ball(.09, 10), '#ff3d5a', [0, .66, 0]]]
  },
  dino: {
    name: 'Deadline Dino', rarity: 'legendary', price: 520, noHat: true, style: 'none', shirt: '#2fc26e', hands: '#2fc26e', pants: '#2fc26e', shoes: '#ffd84d', plain: true,
    body: () => [belly('#ffe08a', .32), [cap(.2, .4), '#2fc26e', [0, -.38, -.42], [1, 0, 0]], [cone(.17, .5, 9), '#2fc26e', [0, -.62, -.82], [-1.9, 0, 0]], ...[0, 1, 2].map(i => [cone(.1, .22, 5), '#ff8a1a', [0, .28 - i * .26, -.38 - i * .05], [-1.5, 0, 0]])],
    head: () => [[ball(.48, 16), '#2fc26e', [0, .08, -.09], [0, 0, 0], [1, 1.02, .97]], [ball(.26, 12), '#2fc26e', [0, .36, .24], [0, 0, 0], [1.2, .62, 1.1]], ...both(s => [[ball(.12, 10), W, [s * .2, .5, .14]], [ball(.07, 9), INK, [s * .2, .52, .23]], [ball(.03, 6), '#1c8a4a', [s * .08, .42, .5]]]), ...[-2, -1, 0, 1, 2].map(i => [cone(.045, .12, 4), W, [i * .12, .26, .42 - Math.abs(i) * .05], [Math.PI, 0, 0]]), ...[0, 1, 2].map(i => [cone(.11, .24, 5), '#ff8a1a', [0, .56 - i * .24, -.26 - i * .18], [-.7 - i * .4, 0, 0]])]
  },
  gold: {
    name: 'Bonus Day', rarity: 'legendary', price: 600, shirt: '#ffc928', pants: '#d99a10', tie: '#241d3a', shoes: '#ffe57a', hands: '#ffe57a', skin: '#ffd84d', hair: '#ffae00',
    body: () => [[ball(.06, 7), W, [.22, .18, .22]], [box(.14, .12, .04), W, [.2, .12, .275]], [box(.3, .03, .04), '#fff2b8', [-.14, .2, .27], [0, 0, .5]]]
  },
  yeti: {
    name: 'Server Room Yeti', rarity: 'legendary', price: 650, style: 'none', noHat: true, skin: '#bfe6ff', shirt: W, hands: '#bfe6ff', pants: W, shoes: '#bfe6ff', plain: true, bow: '#ff3d5a',
    body: () => [belly('#e4f4ff', .32)],
    head: () => [[ball(.47, 16), W, [0, .1, -.12]], ...[-2, -1, 0, 1, 2].map(i => [ball(.13, 9), W, [i * .15, .39 - Math.abs(i) * .05, .16]]), ...both(s => [[cone(.1, .32, 7), '#5fb8e8', [s * .36, .5, -.02], [0, 0, -s * .7]], [ball(.16, 10), W, [s * .34, -.2, .06]]])]
  },
  astro: {
    name: 'Space Intern', rarity: 'legendary', price: 700, noHat: true, style: 'short', plain: true, shirt: '#f4f6ff', hands: '#ff7a1a', pants: '#f4f6ff', shoes: '#ff7a1a', tie: '#f4f6ff',
    body: () => [[box(.62, .7, .3), '#c3cde6', [0, .08, -.38]], ...both(s => [[cyl(.1, .1, .6, 10), '#ff7a1a', [s * .2, .06, -.54]]]), [box(.4, .26, .08), '#3b4a8f', [0, .1, .27]], ...['#ff3d5a', '#2ed16b', '#ffc61a'].map((c, i) => [ball(.035, 7), c, [-.1 + i * .1, .12, .32]]), [cyl(.38, .38, .07, 16), '#ff7a1a', [0, -.2, 0], [0, 0, 0], [1.02, 1, .8]]],
    head: () => [[new THREE.SphereGeometry(.55, 20, 12, 0, 6.2832, .92, 2.22), '#f4f6ff', [0, .03, -.03], [1.5708, 0, 0]], [torus(.44, .06, 24), '#ff7a1a', [0, .03, .3]], ...both(s => [[cyl(.14, .14, .1, 14), '#3b4a8f', [s * .55, .03, -.05], [0, 0, 1.57]]]), [cyl(.02, .02, .3, 6), '#3b4a8f', [.55, .28, -.05]], [ball(.06, 8), '#ff3d5a', [.55, .45, -.05]]]
  },
  mug: {
    name: 'Captain Coffee', rarity: 'legendary', price: 800, bare: true, noHat: true, shirt: '#7a4526', hands: W, pants: '#5a3219', tie: '#ffd84d', shoes: W, eyeZ: .1, mouthZ: .455, cheeks: true, hair: '#7a4526',
    body: () => [[ball(.09, 8), '#e8b06a', [-.2, .1, .25], [0, 0, .6], [1.4, .9, .6]], [ball(.09, 8), '#e8b06a', [.2, -.12, .25], [0, 0, -.5], [1.4, .9, .6]]],
    head: () => [[cyl(.47, .42, .82, 24), W, [0, .06, 0]], [torus(.44, .05, 24), '#ff3d5a', [0, .46, 0], [1.57, 0, 0]], [cyl(.42, .42, .04, 24), '#6b3f1d', [0, .45, 0]], [torus(.2, .07, 16), W, [.55, .06, -.02], [0, 0, 0], [.9, 1.15, 1]], ...[[0, 0], [.17, .06], [-.15, .1], [.05, -.18], [-.18, -.1]].map(([x, z]) => [ball(.16, 9), '#fff3dc', [x, .5, z], [0, 0, 0], [1, .6, 1]])]
  },
  unicorn: {
    name: 'Unicorn Startup', rarity: 'legendary', price: 1000, noHat: true, style: 'none', skin: W, shirt: '#ffd3ec', hands: W, pants: '#c9a3ff', shoes: '#ffd84d', plain: true, bow: '#5fd0ff', brows: false,
    body: () => [belly(W), ...['#ff4f9a', '#ffc61a', '#2ed16b', '#2f8bff', '#8a4dff'].map((c, i) => [cap(.07, .3), c, [-.16 + i * .08, -.26, -.42 - (i % 2) * .05], [-.5, 0, 0]])],
    head: () => [[cone(.11, .52, 10), '#ffd84d', [0, .62, .16], [.3, 0, 0]], ...both(s => [[cone(.1, .24, 6), W, [s * .27, .42, .02], [0, 0, -s * .3]], [cone(.055, .15, 6), '#ff8fc0', [s * .265, .41, .06], [0, 0, -s * .3]]]), ...['#ff4f9a', '#ff9a1a', '#ffd84d', '#2ed16b', '#2f8bff', '#8a4dff'].map((c, i) => [ball(.17, 10), c, [(i % 2 ? .07 : -.07), .42 - i * .13, -.18 - Math.sin(i * .55) * .27]]), [ball(.13, 9), '#ff4f9a', [.1, .4, .2]], [ball(.12, 9), '#5fd0ff', [-.1, .4, .2]], [ball(.1, 9), '#ffd84d', [.2, .33, .22]], [ball(.1, 9), '#8a4dff', [-.2, .33, .22]]]
  }
};
export const FREE = Object.keys(CHARACTERS).filter(k => CHARACTERS[k].price === 0);

export const GUNS = {
  extinguisher: { name: 'Extinguisher', price: 120, color: '#e5383b', text: 'Hold to blow people away.' },
  duck: { name: 'Giant rubber duck', price: 220, color: '#ffd21f', text: 'Huge squeaky swing.' },
  cactus: { name: 'Desk cactus', price: 320, color: '#3f9b4b', text: 'Throw it. Lots of stress.' }
};
export const CHUTE = { name: 'Golden parachute', price: 40, color: '#ffc928', text: 'Saves you from one fall in solo Rooftop Rumble. Used once.' };

// One challenge a day, the same for everybody. ok() reads what you did in the round.
const brawl = fn => s => s.kind === 'brawl' && fn(s);
export const DAILY = [
  { kind: 'brawl', text: 'Knock out 2 rivals in one Rooftop Rumble', ok: brawl(s => s.kills >= 2) },
  { kind: 'race', text: 'Win Rush Hour', ok: s => s.kind === 'race' && s.place === 1 },
  { kind: 'brawl', text: 'Knock out a rival with an office chair', ok: brawl(s => s.by.chair > 0) },
  { kind: 'says', text: 'Finish in the top 3 of Boss Says', ok: s => s.kind === 'says' && s.place <= 3 },
  { kind: 'brawl', text: 'Drink 2 coffees and finish in the top 4 of Rooftop Rumble', ok: brawl(s => s.coffee >= 2 && s.place <= 4) },
  { kind: 'ball', text: 'Win a game of Office Football', ok: s => s.kind === 'ball' && s.place === 1 },
  { kind: 'brawl', text: 'Knock out a rival with a keyboard', ok: brawl(s => s.by.keyboard > 0) },
  { kind: 'floor', text: 'Finish in the top 3 of Shaky Floor', ok: s => s.kind === 'floor' && s.place <= 3 },
  { kind: 'brawl', text: 'Win any round', ok: s => s.place === 1 },
  { kind: 'brawl', text: 'Knock out a rival with a dive tackle', ok: brawl(s => s.by.dive > 0) },
  { kind: 'cup', text: 'Reach round 3 of Full Shift', ok: s => s.cup === 3 }
];
export const dayNo = () => { const d = new Date(); return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); };
