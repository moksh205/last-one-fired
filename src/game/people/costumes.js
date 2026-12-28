// Clothes for the adventure worlds, worn over every character, in that character's own color.
import * as THREE from 'three';
import { box, cyl, ball, cap, cone, torus } from '../world/shapes.js';
import { theme } from '../core/theme.js';

const GOLD = '#f2b632', tone = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const CAPE = c => { const { r, b } = new THREE.Color(c); return r > .5 && b < .45 ? '#2f6fff' : '#e8333c'; }; // it always stands out
const WHITISH = c => { const { r, g, b } = new THREE.Color(c); return Math.min(r, g, b) > .55; };
// A hood is a ball that is open at the face. The second, turned inside out, is its lining.
const shell = r => new THREE.SphereGeometry(r, 22, 14, 0, Math.PI * 2, 0, 2.02);

const WEAR = {
  // Shift Wars: a vest with pockets in the color of your team, and a headset. Everybody keeps their own head.
  squad: (L, c) => ({
    plain: true, bow: null, pants: '#38415f', shoes: '#20273f', hands: L.bare ? L.hands : '#2b3350', arms: '#eef1f8', shirt: c,
    body: [
      [cap(.36, .3, 18), c, [0, .03, 0], [0, 0, 0], [1.1, 1, .85]], [cyl(.372, .378, .1, 20), '#20273f', [0, -.26, 0], [0, 0, 0], [1.05, 1, .82]], [box(.16, .13, .1), '#ffd84d', [0, -.26, .29]], ...[-1, 1].flatMap(s => [[box(.2, .18, .12), tone(c, .72), [s * .17, -.05, .28]], [box(.21, .05, .13), tone(c, .55), [s * .17, .03, .285]], [box(.1, .42, .08), tone(c, .6), [s * .2, .32, .16], [-.35, 0, 0]]]),
      [box(.5, .46, .16), tone(c, .72), [0, .06, -.33]], [box(.36, .08, .02), '#ffffff', [0, .16, -.415]], [box(.05, .3, .02), '#e5383b', [0, .24, .305], [-.1, 0, 0]]
    ],
    head: [[torus(.44, .035, 22, 3.14), '#20273f', [0, .06, -.02]], ...[-1, 1].flatMap(s => [[cyl(.13, .13, .09, 16), '#20273f', [s * .43, .0, -.01], [0, 0, 1.57]], [cyl(.085, .085, .1, 14), c, [s * .44, .0, -.01], [0, 0, 1.57]]]), [cyl(.014, .014, .34, 6), '#20273f', [.33, -.17, .2], [1.1, 0, .5]], [ball(.04, 8), '#ffd84d', [.2, -.22, .37]]]
  }),
  // Hero City: a cape, a mask, gloves and boots. The necktie stays, this is still an office.
  hero: (L, c) => ({
    plain: true, cape: CAPE(c), bow: null, pants: tone(c, .5), shoes: '#ffc51f', hands: L.bare ? L.hands : '#ffc51f', arms: L.arms && L.style === 'none' ? L.arms : c,
    body: [
      ...[-1, 1].map(s => [ball(.12, 10), '#ffc51f', [s * .25, .36, .16]]),
      [cyl(.353, .36, .13, 20), '#ffc51f', [0, -.3, 0], [0, 0, 0], [1.05, 1, .8]], [box(.17, .15, .08), '#ffffff', [0, -.3, .28]], [ball(.2, 16), '#ffffff', [0, .12, .2], [0, 0, 0], [1, 1, .5]], [cap(.05, .17, 8), '#e5383b', [0, .08, .3], [0, 0, 0], [1, 1, .5]], [box(.11, .08, .05), '#e5383b', [0, .22, .295]]
    ],
    head: L.bare || L.style === 'none' ? [] : [[torus(.37, .085, 24), tone(c, .55), [0, .045, .01], [1.57, 0, 0], [1.02, 1.02, 1.5]], [box(.1, .1, .14), tone(c, .55), [-.2, .1, -.42], [.4, .4, .5]], [box(.1, .2, .06), tone(c, .55), [-.26, .02, -.5], [.3, 0, .5]]]
  }),
  palace: (L, c) => ({
    plain: true, bow: null, pants: '#f6ead0', shoes: '#b5722f', arms: L.arms && L.style === 'none' ? L.arms : '#fbf3e2',
    body: [ // vest, sash and a small hourglass
      ...[-1, 1].flatMap(s => [[box(.2, .62, .1), c, [s * .22, .04, .225], [0, s * .42, 0]], [box(.045, .62, .06), GOLD, [s * .125, .04, .285], [0, s * .3, 0]]]), [cap(.345, .34, 16), c, [0, .1, -.034], [0, 0, 0], [1.075, .87, .8]],
      [cyl(.352, .36, .2, 20), '#c8344a', [0, -.3, 0], [0, 0, 0], [1.05, 1, .8]], [torus(.355, .03, 20), GOLD, [0, -.21, 0], [1.57, 0, 0], [1.05, .8, 1]], [box(.13, .5, .06), '#c8344a', [.24, -.5, .22], [-.12, 0, .1]], [box(.13, .06, .07), GOLD, [.27, -.74, .25], [-.12, 0, .1]],
      [cyl(.075, .02, .1, 8), '#ffe7a8', [-.24, -.27, .28]], [cyl(.02, .075, .1, 8), '#ffd06b', [-.24, -.37, .28]], ...[-.21, -.43].map(y => [cyl(.09, .09, .025, 8), GOLD, [-.24, y, .28]])
    ],
    head: L.noHat ? [] : [ // turban with a jewel and a feather
      [torus(.36, .13, 20), c, [0, .27, -.02], [1.45, 0, 0], [1, 1.02, 1]], [torus(.29, .13, 20), tone(c, .86), [0, .41, -.03], [1.72, .15, 0]], [ball(.27, 14), c, [0, .47, -.03], [0, 0, 0], [1, .7, 1]], [ball(.085, 10), '#ff3d5a', [0, .34, .475]], [torus(.092, .028, 14), GOLD, [0, .34, .465]], [cap(.075, .26, 8), '#ffffff', [.03, .62, .4], [-.42, 0, -.12], [1, 1, .35]], [cap(.045, .2, 8), c, [.03, .56, .425], [-.42, 0, -.12], [1, 1, .4]]
    ]
  }),
  night: (L, c, big = L.bare || L.style === 'none' ? 1.14 : 1) => ({
    plain: true, bow: null, pants: '#3a3560', shoes: '#4b2f22', arms: L.arms && L.style === 'none' ? L.arms : tone(c, .8),
    body: [ // tunic with a belt, straps and a cape
      [cyl(.345, .42, .34, 20), c, [0, -.42, 0], [0, 0, 0], [1.05, 1, .82]], [cyl(.36, .36, .12, 20), '#5b3a22', [0, -.24, 0], [0, 0, 0], [1.05, 1, .8]], [box(.16, .16, .08), GOLD, [0, -.24, .29]], [box(.1, .86, .07), '#5b3a22', [0, .08, .262], [0, 0, .72]],
      [box(.74, .5, .09), tone(c, .7), [0, .16, -.3], [.1, 0, 0]], [box(.9, .56, .08), tone(c, .62), [0, -.3, -.385], [.2, 0, 0]], [box(.98, .12, .09), GOLD, [0, -.58, -.445], [.2, 0, 0]], ...[-1, 1].map(s => [ball(.17, 12), tone(c, .7), [s * .31, .33, -.02], [0, 0, 0], [1.1, .8, 1.1]]), [ball(.07, 10), GOLD, [0, .34, .27]]
    ],
    head: [ // hood
      [shell(.5 * big), c, [0, .06, -.07], [-.98, 0, 0], [1.02, 1.04, 1.02]], [shell(.475 * big), tone(c, .38), [0, .06, -.07], [-.98, 0, 0], [-1.02, 1.04, 1.02]], [torus(.452 * big, .042, 22), tone(c, .74), [0, .06 - .16 * big, -.07 + .225 * big], [.59, 0, 0], [1.02, 1.06, 1]], [torus(.3, .11, 18), tone(c, .74), [0, -.4, -.02], [1.57, 0, 0]]
    ]
  })
};
// The same look, dressed for the world you are in.
export function dressUp(look, tint = '') { // tint: the color of your team
  const make = WEAR[theme.now]; if (!make) return look;
  if (theme.now === 'squad') { const c = tint || '#2f8bff', W = WEAR.squad(look, c), { head } = look; return { ...look, ...W, tag: tint || look.shirt, id: `${look.id}@squad${c}`, body: () => W.body, head: () => [...(head ? head() : []), ...W.head] }; }
  const c = WHITISH(look.shirt) ? { palace: '#1f9c94', night: '#b9c2ea', hero: '#2f6fff' }[theme.now] : look.shirt, W = make(look, c), { body, head } = look, own = !!look.bare || look.style === 'none';
  if (theme.now === 'hero') return { ...look, ...W, shirt: own ? look.shirt : c, tag: look.shirt, id: `${look.id}@hero`, body: () => [...(own && body ? body() : []), ...W.body], head: () => [...(head ? head() : []), ...W.head] };
  return { ...look, ...W, hat: 'none', style: look.style === 'none' ? 'none' : 'short',  shirt: theme.now === 'palace' ? (own ? look.shirt : '#fbf3e2') : c, tag: look.shirt, id: `${look.id}@${theme.now}`, body: () => [...(own && body ? body() : []), ...W.body], head: () => [...(head && (own || look.noHat) ? head() : []), ...W.head] };
}

// Robbers, thieves, the merchant and the two bosses of the open cities.
const SKINS = ['#f6c9a0', '#8d5a3b', '#e9b083'];
const mask = c => [[torus(.37, .085, 24), c, [0, .045, .01], [1.57, 0, 0], [1.02, 1.02, 1.5]]];
const ROLES = {
  hero: {
    crook: i => { const c = ['#2a2438', '#5b3a86', '#1f6b52'][i]; return { shirt: '#f4f4f8', arms: c, pants: '#33304a', shoes: '#1d1a28', hands: '#1d1a28', style: 'bald', body: () => [-.24, -.02, .2].map(y => [cyl(.352, .356, .12, 20), c, [0, y, 0], [0, 0, 0], [1.03, 1, .8]]), head: () => [...mask('#1d1a28'), [ball(.43, 18), c, [0, .16, -.02], [0, 0, 0], [1, .74, 1]], [torus(.4, .07, 20), tone(c, .7), [0, .2, -.01], [1.5, 0, 0]], [ball(.1, 8), '#ffffff', [0, .5, -.04]]] }; },
    thief: () => ({ shirt: '#c2417d', arms: '#c2417d', pants: '#2f3658', shoes: '#ffffff', style: 'none', body: () => [[ball(.42, 14), '#e0a92f', [0, .02, -.46], [0, 0, 0], [1, 1.1, .8]], [torus(.13, .05, 12), '#8a5a1c', [0, .46, -.46]], [box(.1, .8, .06), '#8a5a1c', [0, .06, .27], [0, 0, .7]]], head: () => [...mask('#1d1a28'), [shell(.5), '#c2417d', [0, .06, -.07], [-.98, 0, 0], [1.02, 1.04, 1.02]], [shell(.475), '#7a2450', [0, .06, -.07], [-.98, 0, 0], [-1.02, 1.04, 1.02]]] }),
    boss: () => ({ cape: '#e8333c', shirt: '#3a2a6e', arms: '#3a2a6e', pants: '#241a48', shoes: '#ff5a4a', hands: '#ffffff', skin: '#cfe3b8', hair: '#ffffff', style: 'bald', body: () => [[ball(.31, 20), '#ffc51f', [0, .06, .2], [0, 0, 0], [1, 1, .5]], [ball(.26, 20), '#fff8e2', [0, .06, .245], [0, 0, 0], [1, 1, .5]], [box(.04, .2, .04), '#1d1a28', [0, .13, .385]], [box(.14, .04, .04), '#e8333c', [.06, .06, .385]], ...[-1, 1].map(s => [cone(.2, .34, 5), '#ffc51f', [s * .38, .44, 0], [0, 0, -s * .7]])], head: () => [...[-1, 0, 1, 2, -2].map(i => [cone(.16, .6, 6), '#ffffff', [i * .19, .46 - Math.abs(i) * .1, -.05], [0, 0, -i * .42]]), ...[-1, 1].map(s => [torus(.14, .035, 16), '#1d1a28', [s * .15, .05, .43]]), [box(.1, .04, .04), '#1d1a28', [0, .06, .46]], ...[-1, 1].map(s => [cap(.05, .2, 7), '#ffffff', [s * .12, -.14, .42], [0, 0, s * 1.1]])] })
  },
  gold: {
    crook: i => { const c = ['#2a2438', '#7a2430', '#24507a'][i]; return { shirt: c, arms: c, pants: '#e6d2a4', shoes: '#5b3a22', style: 'bald', body: () => [[cyl(.352, .36, .2, 20), '#f2b632', [0, -.3, 0], [0, 0, 0], [1.05, 1, .8]], [box(.1, .8, .06), '#5b3a22', [0, .06, .27], [0, 0, .7]]], head: () => [[torus(.36, .12, 20), c, [0, .27, -.02], [1.45, 0, 0]], [ball(.33, 14), c, [0, .4, -.03], [0, 0, 0], [1, .7, 1]], [cyl(.4, .36, .26, 18), c, [0, -.24, .03]], [box(.14, .4, .08), c, [.34, .1, -.3], [.3, 0, .3]]] }; },
    thief: () => ({ shirt: '#8b5fbf', arms: '#8b5fbf', pants: '#3a2a5e', shoes: '#f2b632', style: 'bald', body: () => [[ball(.4, 14), '#b5722f', [0, .02, -.46], [0, 0, 0], [1, 1.1, .8]], [cyl(.352, .36, .16, 20), '#f2b632', [0, -.3, 0], [0, 0, 0], [1.05, 1, .8]]], head: () => [[torus(.35, .1, 20), '#8b5fbf', [0, .24, -.02], [1.45, 0, 0]], [ball(.32, 14), '#6d469c', [0, .36, -.03], [0, 0, 0], [1, .6, 1]]] }),
    merchant: () => ({ shirt: '#1f9c94', arms: '#1f9c94', pants: '#fbf3e2', shoes: '#a62a3c', style: 'bald', body: () => [[cone(.55, 1, 18), '#1f9c94', [0, -.5, 0]], [box(.2, .9, .05), '#f2b632', [0, -.1, .3]], [torus(.3, .05, 18), '#f2b632', [0, .3, .06], [1.2, 0, 0]]], head: () => [[torus(.38, .16, 20), '#fff3d6', [0, .3, -.02], [1.45, 0, 0]], [ball(.36, 14), '#f2b632', [0, .52, -.03], [0, 0, 0], [1, .8, 1]], ...[-1, 1].map(s => [cap(.05, .24, 7), '#2a1a10', [s * .13, -.14, .41], [0, 0, s * 1.2]])] }),
    boss: () => ({ cape: '#c22f48', shirt: '#7a1f3a', arms: '#7a1f3a', pants: '#4a1026', shoes: '#f2b632', hands: '#f2b632', style: 'bald', body: () => [[ball(.44, 18), '#7a1f3a', [0, -.2, .08], [0, 0, 0], [1.1, 1, 1]], [cyl(.47, .47, .12, 22), '#f2b632', [0, -.28, .05]], [torus(.3, .07, 18), '#ffd84d', [0, .28, .1], [1.1, 0, 0]], [ball(.13, 12), '#ff3d5a', [0, .08, .46]]], head: () => [[torus(.4, .15, 20), '#a62a3c', [0, .28, -.02], [1.45, 0, 0]], [cyl(.28, .34, .55, 16), '#f2b632', [0, .58, -.02]], [ball(.28, 14), '#a62a3c', [0, .86, -.02], [0, 0, 0], [1, .6, 1]], [ball(.1, 10), '#3fc4cf', [0, .4, .42]], ...[-1, 1].map(s => [cap(.06, .32, 7), '#1d1414', [s * .17, -.12, .4], [0, 0, s * 1.25]]), [cone(.12, .34, 8), '#1d1414', [0, -.42, .34], [3.3, 0, 0]]] })
  }
};
export const roleLook = (world, role, i) => ({ skin: SKINS[i], hair: '#1d1a28', plain: true, hat: 'none', name: role, ...(ROLES[world][role] || ROLES[world].crook)(i) });
