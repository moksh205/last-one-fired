// The four places. Each has its own colours, furniture and danger.
import * as THREE from 'three';
import { box as soft, cyl, ball } from './shapes.js';

const box = (x, y, z) => soft(x, y, z, .2);
const H = Math.PI / 2;

const wheel = (x, z) => [cyl(.34, .34, .24, 14), '#33245f', [x, .34, z], [0, 0, H]];
export const carParts = c => [
  [box(1.8, .55, 3.7), c, [0, .62, 0]], [box(1.55, .5, 1.9), '#cfeaf6', [0, 1.1, -.15]], [box(1.6, .1, 1.7), c, [0, 1.38, -.15]], [box(1.84, .16, 3.76), '#2b3444', [0, .4, 0]],
  [box(.42, .18, .08), '#fff3b0', [.6, .68, 1.86]], [box(.42, .18, .08), '#fff3b0', [-.6, .68, 1.86]], [box(.42, .16, .08), '#e5383b', [.6, .7, -1.86]], [box(.42, .16, .08), '#e5383b', [-.6, .7, -1.86]],
  wheel(.86, 1.15), wheel(-.86, 1.15), wheel(.86, -1.15), wheel(-.86, -1.15)
];

// hx, hz: half size on the floor. top: height you can land on.
export const BLOCKS = {
  desk: { hx: 1.5, hz: .7, top: 1.02, parts: () => [
    [box(3, .2, 1.4), '#ffb13d', [0, .92, 0]], [box(.2, .85, 1.2), '#ffffff', [-1.3, .43, 0]], [box(.2, .85, 1.2), '#ffffff', [1.3, .43, 0]], [box(2.6, .5, .1), '#ff7ab2', [0, .62, -.55]],
    [box(1.05, .7, .12), '#5b4bd6', [-.55, 1.5, -.33]], [box(.85, .5, .02), '#7fe0ff', [-.55, 1.5, -.255]], [box(.12, .25, .1), '#2b3444', [-.55, 1.12, -.32]],
    [box(.5, .03, .65), '#ffffff', [.35, 1.04, .1], [0, .2, 0]], [box(.5, .05, .65), '#ffd84d', [.95, 1.05, -.1], [0, -.25, 0]], [cyl(.1, .09, .22), '#e5383b', [.15, 1.13, -.35]]] },
  ac: { hx: 1.25, hz: .95, top: 1.3, parts: () => [
    [box(2.5, 1.2, 1.9), '#ffffff', [0, .66, 0]], [box(2.6, .1, 2), '#4cc4ff', [0, 1.28, 0]], [cyl(.55, .55, .1, 18), '#3a4558', [-.55, 1.33, 0]], [box(1, .04, .14), '#9aa4b3', [-.55, 1.4, 0]], [box(.14, .04, 1), '#9aa4b3', [-.55, 1.4, 0]],
    ...[0, 1, 2, 3].map(i => [box(1.9, .08, .06), '#9aa4b3', [0, .35 + i * .22, .97]]), [box(.4, .4, .05), '#ffb020', [.95, .8, .98]]] },
  sky: { hx: 1.3, hz: 1.3, top: .8, parts: () => [[box(2.6, .5, 2.6), '#ff7ab2', [0, .25, 0]], [box(2.3, .28, 2.3), '#8fe0ff', [0, .62, 0]], [box(2.36, .06, .1), '#ffffff', [0, .77, 0]], [box(.1, .06, 2.36), '#ffffff', [0, .77, 0]]] },
  dish: { hx: .6, hz: .6, top: 1, parts: () => [[cyl(.5, .6, .4), '#8b95a5', [0, .2, 0]], [cyl(.09, .09, 1), '#8b95a5', [0, .8, 0]], [new THREE.SphereGeometry(.85, 16, 8, 0, 6.283, 0, 1.1), '#f7f7f5', [0, 1.5, .35], [-1, 0, 0]], [ball(.1, 8), '#e5383b', [0, 1.75, .1]]] },
  car: { hx: .95, hz: 1.9, top: 1.42, parts: k => carParts(['#e5383b', '#3d7fe0', '#ffd84d', '#4aa84a', '#8a5be0', '#f08a24'][k % 6]) },
  pillar: { hx: .5, hz: .5, top: 3.4, parts: () => [[box(1, 3.4, 1), '#ffffff', [0, 1.7, 0]], [box(1.02, .3, 1.02), '#ffd84d', [0, .55, 0]], [box(1.02, .3, 1.02), '#33245f', [0, .85, 0]], [box(1.02, .3, 1.02), '#ffd84d', [0, 1.15, 0]]] },
  boss: { hx: 2.6, hz: 1, top: 1.12, parts: () => [
    [box(5.2, .18, 2), '#9a55ff', [0, 1.02, 0]], [box(5, .95, 1.8), '#7f3df0', [0, .48, 0]], [box(4.6, .6, .06), '#ffc93c', [0, .5, .92]], [box(4.4, .46, .06), '#7f3df0', [0, .5, .94]],
    [box(1.1, .1, .3), '#ffc93c', [0, 1.17, .7]], [cyl(.16, .2, .4), '#ffc93c', [1.8, 1.3, .1]], [ball(.24), '#ffc93c', [1.8, 1.6, .1]], [box(.9, .05, .65), '#ffffff', [-1, 1.14, .1], [0, .3, 0]], [cyl(.05, .05, .5), '#33245f', [-1.9, 1.35, -.2]], [ball(.28), '#59d98e', [-1.9, 1.65, -.2]],
    [box(1.3, 1.9, .3), '#4a2fb0', [0, 1.4, -1.5]], [box(1.05, 1.5, .1), '#e5383b', [0, 1.5, -1.32]]] },
  sofa: { hx: .75, hz: 1.7, top: .72, parts: () => [[box(1.5, .5, 3.4), '#ff5fa2', [0, .4, 0]], [box(.4, 1, 3.4), '#ff7ab2', [-.55, .75, 0]], [box(1.5, .75, .35), '#ff7ab2', [0, .55, 1.55]], [box(1.5, .75, .35), '#ff7ab2', [0, .55, -1.55]], [box(.5, .4, .5), '#ffd84d', [.05, .82, .9], [0, .4, .3]]] },
  tank: { hx: 1.3, hz: .55, top: 1.75, parts: () => [[box(2.6, .6, 1.1), '#4a2fb0', [0, .3, 0]], [box(2.5, 1.05, 1), '#5cc9ee', [0, 1.13, 0]], [box(2.6, .1, 1.1), '#4a2fb0', [0, 1.7, 0]], [ball(.16, 9), '#ff8a3a', [-.5, 1.2, .52], [0, 0, 0], [1.5, 1, .4]], [ball(.13, 9), '#ffd84d', [.5, 1.35, .52], [0, 0, 0], [1.5, 1, .4]], [box(.1, .5, .08), '#4aa84a', [.9, .9, .52]]] }
};

export const PLACES = {
  office: {
    name: 'The office', danger: 'Glass walls. Smash through them.', panes: true, sky: ['#1f9bff', '#7fdcff', '#e6fbff'], fog: '#b8ecff', sun: ['#fff4dc', 2.5], hemi: ['#ffffff', '#cfe0ff', 2.3],
    tint: t => t.ring === 0 ? '#ffc93c' : (t.i + t.j) % 2 ? '#4cc4ff' : '#35b2f5',
    blocks: [['desk', -7.6, -4], ['desk', 2.6, -4.8], ['desk', 8, -3.4], ['desk', -8, 3.6, 1], ['desk', -2.6, 4.6, 1], ['desk', 7.6, 4, 1]],
    props: [['plant', -12.6, -8.6], ['plant', 12.6, 8.6], ['plant', -3, -.6], ['cooler', 12.5, -8.5], ['cooler', 3.4, .6], ['printer', -12.3, 8.4], ['bin', -4.6, 6.8], ['bin', 4.7, -6.7], ['bin', 10, .4], ['plant', -10, .2]]
  },
  roof: {
    name: 'Rooftop', danger: 'Weak railings. Strong wind.', panes: true, weak: 6, glass: ['#fff2b0', .34], sky: ['#6a4dff', '#ff86b4', '#ffd98a'], fog: '#ffb0b8', sun: ['#ffe0b8', 2.5], hemi: ['#fff4ee', '#e0c8ff', 2.2],
    tint: t => { const h = t.j > 2 && t.j < 7 && ((t.i === 5 || t.i === 8) || ((t.i === 6 || t.i === 7) && (t.j === 4 || t.j === 5))); return h ? '#ffffff' : t.ring === 0 ? '#a06bff' : (t.i + t.j) % 2 ? '#ffd98c' : '#ffcd70'; },
    blocks: [['ac', -8.2, -4.4], ['ac', 8.4, 4.4], ['sky', -8, 4], ['sky', 8.2, -4], ['dish', 0, -6.6]],
    props: [['cone', -4, -7.4], ['cone', 4.4, 7.2], ['cone', -11.4, 0], ['cone', 11.4, .2], ['bin', 4.8, -7], ['plant', -4.6, 7]]
  },
  park: {
    name: 'Parking lot', danger: 'Runaway cars. Listen for the horn.', panes: true, weak: 6.5, glass: ['#9fb0ff', .3], sky: ['#2b1fa8', '#8a4dff', '#ff9ad8'], fog: '#a97bff', sun: ['#fff0ff', 2.3], hemi: ['#f4f0ff', '#cdbcff', 2.3],
    tint: t => (t.j === 4 || t.j === 5) ? (t.i % 2 ? '#c9b8ff' : '#bca8ff') : t.ring === 0 ? '#ffc93c' : (t.i + t.j) % 2 ? '#8b74ff' : '#7c64f2',
    blocks: [['car', -9, -5.8], ['car', -3.4, -5.8], ['car', 5, -5.8, 2], ['car', 8.7, 5.8, 1], ['car', 3.4, 5.8], ['car', -6.4, 5.8, 1], ['pillar', 0, -3.4], ['pillar', 0, 3.4]],
    props: [['cone', -11, -2.6], ['cone', 11, 2.6], ['cone', 6.4, 2.8], ['cone', -6.2, -2.8], ['bin', 12, -8], ['bin', -12, 8]]
  },
  boss: {
    name: 'Boss’s office', danger: 'Trapdoors. The boss has a button.', panes: true, sky: ['#12a8d8', '#8ff0e0', '#fff7c9'], fog: '#c4f5ea', sun: ['#fff2d0', 2.5], hemi: ['#ffffff', '#cdf5dc', 2.2],
    tint: t => t.ring === 0 ? '#ffffff' : t.ring === 1 ? '#ffc93c' : (t.i + t.j) % 2 ? '#5fdc83' : '#4bcf72',
    blocks: [['boss', 0, -5.6], ['sofa', -9.4, 0], ['sofa', 9.4, 0, 1], ['tank', -5, 5, 0], ['tank', 5, 5, 0]],
    props: [['plant', -12.4, -8.4], ['plant', 12.4, -8.4], ['trophy', -5, -6.4], ['trophy', 5, -6.4], ['plant', -12.4, 8.4], ['plant', 12.4, 8.4], ['trophy', -2.4, 7.4]]
  }
};
