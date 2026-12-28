// Hammer & House Curling — shared constants.
// The sheet is drawn top-down and thrown left to right: hack on the left,
// house on the right. All distances are canvas pixels, speeds pixels/second.

export const W = 1280;
export const H = 800;

export const SHEET = { x: 36, y: 104, w: 1208, h: 640 };
export const CENTRE_Y = SHEET.y + SHEET.h / 2; // 424
export const HACK = { x: 150, y: CENTRE_Y };
export const HOUSE = { x: 1024, y: CENTRE_Y };
export const RINGS = [
  { r: 152, fill: '#2b6cb0' },
  { r: 104, fill: '#f7fafc' },
  { r: 58, fill: '#c53030' },
  { r: 24, fill: '#f7fafc' },
];
export const HOG_X = 812; // far hog line, before the house
export const BACK_X = HOUSE.x + 196; // back line behind the house
export const TEE_X = HOUSE.x;

export const STONE_R = 19;
export const STONES_PER_END = 6;
export const ENDS = 4;

export const TEAMS = {
  you: { name: 'You', handle: '#c53030', handleDark: '#822727', label: 'YOU' },
  cpu: { name: 'CPU', handle: '#d69e2e', handleDark: '#975a16', label: 'CPU' },
};

// Physics tuning. Friction is a steady deceleration; sweeping roughly
// halves it, which is what lets a sweeper drag a stone several feet farther.
export const FRICTION = 58; // px/s^2 on untouched ice
export const SWEPT_FRICTION = 27; // px/s^2 while sweeping hard
export const STOP_SPEED = 7; // below this a stone is at rest
export const CURL_ACCEL = 21; // lateral px/s^2 at full spin and draw weight
export const RESTITUTION = 0.92; // granite on granite is lively, not perfect

export const MIN_SPEED = 250;
export const MAX_SPEED = 760;

// A draw that stops on the tee: v = sqrt(2 * friction * distance).
export const DRAW_SPEED = Math.sqrt(2 * FRICTION * (HOUSE.x - HACK.x));

export function otherTeam(team) {
  return team === 'you' ? 'cpu' : 'you';
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
