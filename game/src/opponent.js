// The CPU skip. It reads the house the way a club curler would: if you are
// sitting shot and a take-out is on, it hits; otherwise it draws toward the
// tee, guarding its own shot stone late in the end. Aim gets a human amount
// of wobble so ends stay winnable.

import { HACK, HOUSE, CENTRE_Y, DRAW_SPEED, FRICTION, clamp } from './config.js';
import { distToHouse, inHouse } from './physics.js';

function speedToReach(x) {
  return Math.sqrt(2 * FRICTION * Math.max(60, x - HACK.x));
}

// Decide a throw. Returns { angle, speed, spin, intent }.
export function planCpuThrow(stones, thrownCpu, rng = Math.random) {
  const inPlay = stones.filter((s) => !s.out);
  const house = inPlay.filter(inHouse).sort((a, b) => distToHouse(a) - distToHouse(b));
  const shot = house[0];
  const late = thrownCpu >= 3;

  // Take-out: you hold shot, the stone is hittable, and it is worth hitting.
  if (shot && shot.team === 'you' && (late || distToHouse(shot) < 70)) {
    const angle = Math.atan2(shot.y - HACK.y, shot.x - HACK.x);
    // Hit weight: arrive at the target still carrying pace.
    const arrive = 300 + rng() * 130;
    const speed = Math.sqrt(arrive * arrive + 2 * FRICTION * (shot.x - HACK.x));
    return {
      angle: angle + (rng() - 0.5) * 0.012,
      speed: clamp(speed, DRAW_SPEED, 750),
      spin: rng() < 0.5 ? -0.35 : 0.35,
      intent: 'take-out',
    };
  }

  // Draw: aim a touch wide of the tee and let the curl bring it home.
  // Late in the end, draw behind its own shot stone for cover.
  let targetX = HOUSE.x + (rng() - 0.5) * 40;
  let targetY = CENTRE_Y + (rng() - 0.5) * 56;
  if (shot && shot.team === 'cpu' && late) {
    targetX = shot.x + 34;
    targetY = shot.y + (rng() - 0.5) * 30;
  }
  const spin = targetY >= CENTRE_Y ? 0.8 : -0.8;
  // Start the stone off-line opposite the curl so it bends onto the target.
  const aimY = targetY - spin * 46;
  const angle = Math.atan2(aimY - HACK.y, targetX - HACK.x) + (rng() - 0.5) * 0.01;
  const speed = speedToReach(targetX) * (0.985 + rng() * 0.045);
  return { angle, speed, spin, intent: 'draw' };
}
