// Stone physics: friction, curl from spin, sweeping, elastic collisions,
// out-of-play removal and end scoring. Pure functions over plain objects so
// the same code drives the player's stone, the CPU's stone and shot scenes.

import {
  SHEET, CENTRE_Y, HOUSE, RINGS, HOG_X, BACK_X, STONE_R,
  FRICTION, SWEPT_FRICTION, STOP_SPEED, CURL_ACCEL, RESTITUTION, clamp,
} from './config.js';

let nextId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextId++, team, x, y,
    vx: 0, vy: 0, spin: 0, angle: 0,
    moving: false, out: false, thrown: false,
  };
}

export function speedOf(s) {
  return Math.hypot(s.vx, s.vy);
}

export function anyMoving(stones) {
  return stones.some((s) => !s.out && speedOf(s) > STOP_SPEED);
}

// Advance every stone by dt seconds. `sweeping` applies to the stone the
// throwing team is sweeping (the live stone); it lowers friction, calms the
// curl a little and nudges the line toward the centre, like real sweeping
// straightens a stone out. Returns collision events for sound and sparks.
export function stepStones(stones, dt, sweeping, liveId) {
  const events = [];
  const sub = 4; // substeps keep fast take-outs from tunnelling
  const h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (s.out) continue;
      const sp = speedOf(s);
      if (sp <= 0) continue;
      const isLive = s.id === liveId;
      const swept = sweeping && isLive;
      // Curl: lateral acceleration, perpendicular to travel, growing with
      // spin and with how much speed is left to bend.
      if (sp > 1) {
        const curl = s.spin * CURL_ACCEL * clamp(sp / 420, 0, 1.4) * (swept ? 0.55 : 1);
        s.vx += (-s.vy / sp) * curl * h;
        s.vy += (s.vx / sp) * curl * h;
        if (swept) s.vy += Math.sign(CENTRE_Y - s.y) * 5.5 * h;
      }
      const decel = swept ? SWEPT_FRICTION : FRICTION;
      const ns = Math.max(0, sp - decel * h);
      if (ns <= STOP_SPEED && sp <= STOP_SPEED + decel * h) {
        s.vx = 0; s.vy = 0;
      } else if (sp > 0) {
        s.vx *= ns / sp; s.vy *= ns / sp;
      }
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * 1.6;
      // Side boards: a stone that leaves the sheet sideways is out.
      if (s.y < SHEET.y + 6 || s.y > SHEET.y + SHEET.h - 6) {
        if (speedOf(s) > 0) events.push({ type: 'out', stone: s });
        s.out = true; s.vx = 0; s.vy = 0;
      }
      // Through the back of the house and gone.
      if (s.x > BACK_X + 70 || s.x < SHEET.x - 40) {
        s.out = true; s.vx = 0; s.vy = 0;
      }
    }
    // Stone-stone collisions: equal masses, exchange the velocity component
    // along the line of centres, scaled by restitution.
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        if (a.out || b.out) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy, min = STONE_R * 2;
        if (d2 === 0 || d2 >= min * min) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        const overlap = (min - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const rvn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rvn >= 0) continue;
        const impulse = (-(1 + RESTITUTION) * rvn) / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        // A struck stone picks up a whisper of the striker's spin.
        b.spin = clamp(b.spin + a.spin * 0.25, -1, 1);
        events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: -rvn });
      }
    }
  }
  for (const s of stones) s.moving = !s.out && speedOf(s) > STOP_SPEED;
  return events;
}

// Hog-line rule (implemented): a thrown stone that stops short of the far
// hog line without touching another stone is removed from play.
export function applyHogRule(stone, touchedAny) {
  if (!stone.out && !touchedAny && stone.x + STONE_R < HOG_X) {
    stone.out = true;
    return true;
  }
  return false;
}

export function distToHouse(s) {
  return Math.hypot(s.x - HOUSE.x, s.y - CENTRE_Y);
}

export function inHouse(s) {
  return !s.out && distToHouse(s) <= RINGS[0].r + STONE_R;
}

// Score an end: the team owning the closest stone counts every one of its
// stones nearer the tee than the opponent's best. Blank end scores nothing.
export function scoreEnd(stones) {
  const live = stones.filter((s) => inHouse(s));
  if (!live.length) return { team: null, points: 0, counting: [] };
  const sorted = [...live].sort((a, b) => distToHouse(a) - distToHouse(b));
  const winner = sorted[0].team;
  const oppBest = sorted.find((s) => s.team !== winner);
  const limit = oppBest ? distToHouse(oppBest) : Infinity;
  const counting = sorted.filter((s) => s.team === winner && distToHouse(s) < limit);
  return { team: winner, points: counting.length, counting };
}
