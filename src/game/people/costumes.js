// Clothes for the adventure worlds, worn over every character, in that character's own color.
import * as THREE from 'three';
import { box, cyl, ball, cap, cone, torus } from '../world/shapes.js';
import { theme } from '../core/theme.js';

const GOLD = '#f2b632', tone = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const WHITISH = c => { const { r, g, b } = new THREE.Color(c); return Math.min(r, g, b) > .55; };
// A hood is a ball that is open at the face. The second, turned inside out, is its lining.
const shell = r => new THREE.SphereGeometry(r, 22, 14, 0, Math.PI * 2, 0, 2.02);

const WEAR = {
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
export function dressUp(look) {
  const make = WEAR[theme.now]; if (!make) return look;
  const c = WHITISH(look.shirt) ? { palace: '#1f9c94', night: '#b9c2ea' }[theme.now] : look.shirt, W = make(look, c), { body, head } = look, own = !!look.bare || look.style === 'none';
  return { ...look, ...W, hat: 'none', style: look.style === 'none' ? 'none' : 'short',  shirt: theme.now === 'palace' ? (own ? look.shirt : '#fbf3e2') : c, tag: look.shirt, id: `${look.id}@${theme.now}`, body: () => [...(own && body ? body() : []), ...W.body], head: () => [...(head && (own || look.noHat) ? head() : []), ...W.head] };
}
