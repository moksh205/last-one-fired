// Turning the camera all the way around you while you play. Drag on the right half of a phone,
// hold the right mouse button, or use Q and E. Moving always follows what you see.
import { setUi, getUi } from './store.js';
import { clamp } from './util.js';

export const orbit = { yaw: 0, tilt: 0, at: -1e9 }; // at: when you last turned it yourself
export function turnView(dx, dy = 0) { orbit.at = performance.now(); orbit.yaw = Math.atan2(Math.sin(orbit.yaw - dx), Math.cos(orbit.yaw - dx)); orbit.tilt = clamp(orbit.tilt + dy, -.6, .9); }
export function straight() { orbit.yaw = orbit.tilt = 0; }
// Your stick says "away from the camera". The game wants to know which way that is on the map.
export function fromView(x, z) { const s = Math.sin(orbit.yaw), c = Math.cos(orbit.yaw); return orbit.yaw ? [x * c + z * s, z * c - x * s] : [x, z]; }
// Shows the button that turns the camera back.
export function showTurned(on) { if (getUi().turned !== on) setUi({ turned: on }); }
