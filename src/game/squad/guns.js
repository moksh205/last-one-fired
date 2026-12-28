// What you can buy and hold in Shift Wars.
//   hit: damage to the body. head: to the head. gap: seconds between shots. size: shots before you
//   reload. wide: how far shots spread when you stand, run: extra when you move. kick: how far the
//   view jumps up. auto: keep the button pressed. zoom: how far it zooms in.
import { merged, box, cyl, ball, torus } from '../world/shapes.js';

export const GUNS = {
  stapler: { name: 'Stapler', price: 0, hit: 26, head: 72, gap: .16, size: 12, load: 1.4, wide: .004, run: .03, kick: .014, move: 1, zoom: 66, sound: 'shotA', text: 'Free. Good for heads.' },
  speedy: { name: 'Speed Stapler', price: 1200, hit: 17, head: 44, gap: .075, size: 30, load: 2, wide: .015, run: .022, kick: .009, auto: true, move: 1, zoom: 62, sound: 'shotB', text: 'Very fast. Best up close.' },
  shredder: { name: 'Shredder', price: 1600, hit: 10, head: 15, pellets: 9, gap: .8, size: 6, load: 2.3, wide: .062, run: .014, kick: .05, move: .97, zoom: 66, sound: 'shotC', text: 'Nine shots at once.' },
  rifle: { name: 'Staple Rifle', price: 2800, hit: 36, head: 130, gap: .11, size: 25, load: 2.2, wide: .0035, run: .05, kick: .015, auto: true, move: .95, zoom: 50, sound: 'shotD', text: 'One head shot is enough.' },
  ruler: { name: 'Long Ruler', price: 4200, hit: 135, head: 260, gap: 1.25, size: 5, load: 2.9, wide: .05, run: .08, kick: .06, move: .86, zoom: 22, scope: true, sound: 'shotE', text: 'Zoom in. One shot.' }
};
export const VESTS = { light: { name: 'Light vest', price: 400, armor: 25 }, heavy: { name: 'Heavy vest', price: 1000, armor: 50 } };
export const POWERS = {
  smoke: { name: 'Printer Smoke', text: 'A big cloud nobody can see through.', uses: 2 }, flash: { name: 'Copy Flash', text: 'Blinds everyone who looks at it.', uses: 2 },
  wall: { name: 'Cubicle Wall', text: 'A wall in front of you.', uses: 2 }, rush: { name: 'Coffee Rush', text: 'Run and reload faster.', uses: 2 }
};
export const KEYS = ['speedy', 'shredder', 'rifle', 'ruler', 'light', 'heavy']; // 1 to 6 while you buy

// The barrel points along +z. They are made from things you find in an office.
const D = '#262d47', W = '#eef1f7', G = '#8d9ab5';
export const SHAPES = {
  speedy: merged([[box(.17, .2, .7), '#ffb52e', [0, .1, .1]], [box(.12, .1, .5), D, [0, .24, .06]], [box(.1, .42, .16), W, [0, -.16, .2], [.12, 0, 0]], [box(.12, .3, .15), D, [0, -.1, -.16], [-.25, 0, 0]], [cyl(.045, .045, .3, 10), D, [0, .12, .58], [1.57, 0, 0]], [box(.05, .07, .05), W, [0, .32, .24]]]),
  shredder: merged([[box(.3, .3, .62), '#4b5677', [0, .1, .12]], [box(.32, .08, .64), W, [0, .28, .12]], [box(.2, .05, .4), D, [0, .33, .12]], ...[-1, 0, 1].map(i => [box(.05, .02, .34), '#ffffff', [i * .08, .36, .14], [-.2, 0, 0]]), [cyl(.085, .1, .34, 12), D, [0, .1, .58], [1.57, 0, 0]], [cyl(.06, .06, .36, 10), '#0d1020', [0, .1, .59], [1.57, 0, 0]], [box(.13, .32, .16), D, [0, -.12, -.12], [-.25, 0, 0]], [box(.18, .1, .24), '#7657ff', [0, -.06, .4]]]),
  rifle: merged([[box(.16, .22, .82), W, [0, .1, .1]], [box(.17, .07, .84), '#7657ff', [0, .06, .1]], [box(.1, .07, .56), D, [0, .245, .1]], [box(.05, .1, .05), D, [0, .33, .34]], [box(.1, .1, .12), D, [0, .32, -.08]], [cyl(.035, .035, .46, 10), D, [0, .12, .74], [1.57, 0, 0]], [cyl(.055, .055, .12, 10), D, [0, .12, .95], [1.57, 0, 0]], [box(.11, .36, .2), '#5a3df0', [0, -.16, .22], [.16, 0, 0]], [box(.12, .3, .15), D, [0, -.1, -.14], [-.25, 0, 0]], [box(.13, .2, .36), W, [0, .05, -.46]], [box(.14, .24, .06), D, [0, .04, -.65]]]),
  ruler: merged([[box(.13, .16, .7), '#1fb591', [0, .1, 0]], [box(.09, .035, 1.5), '#ffd84d', [0, .16, .62]], ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [box(.05, .01, .014), D, [-.02, .182, .1 + i * .13]]), [cyl(.038, .038, 1.1, 10), D, [0, .1, .85], [1.57, 0, 0]], [cyl(.075, .075, .36, 14), D, [0, .3, .06], [1.57, 0, 0]], [cyl(.095, .08, .1, 14), D, [0, .3, .27], [1.57, 0, 0]], [cyl(.08, .08, .02, 14), '#7fd4ff', [0, .3, .325], [1.57, 0, 0]], [box(.05, .1, .06), D, [0, .2, .06]], [box(.12, .28, .15), D, [0, -.1, -.14], [-.25, 0, 0]], [box(.12, .2, .42), '#1fb591', [0, .03, -.5]], [box(.1, .2, .16), W, [0, -.06, .2]]]),
  // The giant alarm clock that the Night Shift brings along.
  clock: merged([[cyl(.42, .42, .26, 26), '#ff4a5e', [0, .5, 0], [1.57, 0, 0]], [cyl(.35, .35, .28, 26), '#fff8e6', [0, .5, .01], [1.57, 0, 0]], [torus(.42, .05, 26), '#c62d44', [0, .5, .12]], [box(.045, .24, .03), D, [0, .6, .16]], [box(.17, .045, .03), D, [.07, .5, .16]], [ball(.045, 8), D, [0, .5, .17]], ...[-1, 1].flatMap(s => [[ball(.17, 14), '#ffc51f', [s * .27, .94, 0], [0, 0, -s * .5], [1, .75, 1]], [cyl(.045, .06, .2, 8), D, [s * .26, .07, 0], [0, 0, s * .35]]]), [cyl(.03, .03, .2, 8), D, [0, 1, 0]], [ball(.06, 8), D, [0, 1.1, 0]]])
};
