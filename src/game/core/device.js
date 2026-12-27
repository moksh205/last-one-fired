// What kind of machine this is, and how much detail to draw on it.
import { save } from './save.js';

export const touch = matchMedia('(pointer:coarse)').matches;
const weak = touch || (navigator.hardwareConcurrency || 8) <= 4;
// 0 low, 1 medium, 2 high. "Auto" picks medium for phones and weak computers.
export const tier = save.gfx === 'low' ? 0 : save.gfx === 'high' ? 2 : weak ? 1 : 2;
export const low = tier < 2;
