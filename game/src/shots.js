// Deterministic screenshot scenes, selected with ?shot=cover|play|sweep|score.
// Each scene arranges a believable mid-match moment by hand — same stones,
// same trail, same HUD every render — so the four screenshots always show
// the house, both teams, the swept trail and the scoreboard honestly.

import { HOUSE, CENTRE_Y } from './config.js';
import { makeStone, scoreEnd } from './physics.js';

function placed(state, team, dx, dy, angle = 0.4) {
  const s = makeStone(team, HOUSE.x + dx, CENTRE_Y + dy);
  s.thrown = true;
  s.angle = angle;
  state.stones.push(s);
  return s;
}

function trailTo(state, fromX, fromY, toX, toY, bend = 26) {
  state.trail = [];
  const steps = 42;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    state.trail.push({
      x: fromX + (toX - fromX) * t,
      y: fromY + (toY - fromY) * t + Math.sin(t * Math.PI) * bend,
    });
  }
}

function base(state) {
  state.end = 3;
  state.scoreYou = 3;
  state.scoreCpu = 2;
  state.hammer = 'cpu';
  state.message = '';
  state.countingIds = [];
}

// Mid-end: house full of red and yellow, your last stone still sliding in
// on a frosty swept path.
function cover(state) {
  base(state);
  placed(state, 'you', -18, -34, 0.5);
  placed(state, 'cpu', 42, 28, -0.7);
  placed(state, 'you', -88, 62, 1.2);
  placed(state, 'cpu', -122, -58, 0.2);
  placed(state, 'cpu', 96, -84, -1.4);
  placed(state, 'you', 118, 92, 2.1);
  const live = placed(state, 'you', -252, 96, 0.9);
  live.vx = 190; live.vy = -42; live.spin = 0.8; live.moving = true;
  state.liveId = live.id;
  state.sweeping = true;
  state.phase = 'slide';
  state.thrownYou = 4;
  state.thrownCpu = 3;
  trailTo(state, 330, CENTRE_Y + 148, live.x, live.y, -30);
  state.message = 'End 3 — your draw is curling toward the house. Hold SPACE to sweep!';
}

// Aiming view: dotted line bending with the chosen curl, power meter up.
function play(state) {
  base(state);
  state.end = 2;
  state.scoreYou = 1;
  state.scoreCpu = 2;
  state.hammer = 'you';
  placed(state, 'cpu', -30, 18, -0.4);
  placed(state, 'you', -104, -72, 0.8);
  placed(state, 'cpu', 74, -96, 1.7);
  const ready = placed(state, 'you', 0, 0);
  ready.x = 150; ready.y = CENTRE_Y; ready.thrown = false; ready.angle = 0.3;
  state.phase = 'charge';
  state.aimAngle = -0.045;
  state.spinChoice = 1;
  state.power = 0.42;
  state.lastPower = 0.42;
  state.thrownYou = 3;
  state.thrownCpu = 3;
  state.message = 'Aim with the mouse, release to throw — white mark is tee weight.';
}

// Sweeping, up close and loud: brush trail, sweepers, SWEEP! callout.
function sweep(state) {
  base(state);
  placed(state, 'cpu', -24, -20, -0.9);
  placed(state, 'you', -96, 54, 0.6);
  placed(state, 'cpu', 88, 66, 1.1);
  const live = placed(state, 'you', -196, -88, 1.3);
  live.vx = 230; live.vy = 30; live.spin = -0.8; live.moving = true;
  state.liveId = live.id;
  state.sweeping = true;
  state.phase = 'slide';
  state.thrownYou = 5;
  state.thrownCpu = 5;
  trailTo(state, 300, CENTRE_Y - 168, live.x, live.y, 44);
  state.message = 'Sweeping cuts friction and straightens the line — drag it home!';
}

// End complete: counting stones ringed, scoreboard banner up.
function score(state) {
  base(state);
  state.end = 3;
  placed(state, 'you', -14, 10, 0.4);
  placed(state, 'you', 46, -38, -1.1);
  placed(state, 'you', -72, -64, 1.9);
  placed(state, 'cpu', 92, 58, 0.1);
  placed(state, 'cpu', -128, 84, -0.5);
  placed(state, 'cpu', 138, -104, 2.4);
  const result = scoreEnd(state.stones);
  state.scoreYou += result.points;
  state.countingIds = result.counting.map((s) => s.id);
  state.endResult = result;
  state.hammer = 'cpu';
  state.phase = 'endScore';
  state.thrownYou = 6;
  state.thrownCpu = 6;
  state.message = 'Counting stones are ringed in orange.';
}

const SCENES = { cover, play, sweep, score };

export function applyShot(state, name) {
  const scene = SCENES[name];
  if (!scene) return false;
  scene(state);
  return true;
}
