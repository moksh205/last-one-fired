// What kind of machine this is, so weaker ones can draw less.
export const touch = matchMedia('(pointer:coarse)').matches;
export const low = touch || (navigator.hardwareConcurrency || 8) <= 4;
