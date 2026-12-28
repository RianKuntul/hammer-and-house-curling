// Hammer & House Curling — match flow.
// Four ends, six stones per team per end, alternating throws. The team
// without the hammer throws first; the hammer passes to the team that did
// not score, and stays put after a blank end. A thrown stone that stops
// short of the far hog line without touching anything is removed (the
// hog-line rule), which is why tee weight matters.

import {
  W, H, HACK, STONES_PER_END, ENDS, TEAMS,
  MIN_SPEED, MAX_SPEED, otherTeam, clamp,
} from './config.js';
import { makeStone, stepStones, anyMoving, applyHogRule, scoreEnd, speedOf } from './physics.js';
import { planCpuThrow } from './opponent.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import * as sound from './sound.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const state = {
  stones: [], trail: [], countingIds: [],
  end: 1, scoreYou: 0, scoreCpu: 0, hammer: 'cpu',
  thrownYou: 0, thrownCpu: 0, turn: 'you',
  phase: 'title', aimAngle: 0, spinChoice: 1,
  power: 0, lastPower: 0.34, powerDir: 1,
  liveId: null, sweeping: false, touched: false,
  message: '', endResult: null, muted: false, cpuTimer: 0,
};

const shotName = new URLSearchParams(location.search).get('shot');
const shotMode = shotName ? applyShot(state, shotName) : false;

function firstThrower() {
  return otherTeam(state.hammer);
}

function readyStone(team) {
  const s = makeStone(team, HACK.x, HACK.y);
  state.stones.push(s);
  return s;
}

function startEnd() {
  state.stones = [];
  state.trail = [];
  state.countingIds = [];
  state.endResult = null;
  state.thrownYou = 0;
  state.thrownCpu = 0;
  state.turn = firstThrower();
  beginTurn();
}

function beginTurn() {
  state.sweeping = false;
  state.touched = false;
  state.trail = [];
  if (state.turn === 'you') {
    const s = readyStone('you');
    state.liveId = s.id;
    state.phase = 'aim';
    state.power = 0;
    state.message = `Your throw — stone ${state.thrownYou + 1} of ${STONES_PER_END}. Aim, hold click for power, release!`;
  } else {
    state.phase = 'cpuWait';
    state.cpuTimer = 0.95;
    state.message = 'CPU is reading the house…';
  }
}

function throwStone(team, angle, speed, spin) {
  let s = state.stones.find((st) => st.id === state.liveId && !st.thrown);
  if (!s || s.team !== team) s = readyStone(team);
  s.thrown = true;
  s.vx = Math.cos(angle) * speed;
  s.vy = Math.sin(angle) * speed;
  s.spin = spin;
  s.moving = true;
  state.liveId = s.id;
  state.touched = false;
  state.trail = [];
  state.phase = 'slide';
  if (team === 'you') state.thrownYou++; else state.thrownCpu++;
  sound.release();
  state.message = team === 'you'
    ? 'Away it goes — hold SPACE or the mouse to sweep!'
    : 'CPU delivers…';
}

function finishThrow() {
  const live = state.stones.find((s) => s.id === state.liveId);
  sound.setRumble(0);
  state.sweeping = false;
  if (live && applyHogRule(live, state.touched)) {
    state.message = 'Hogged! Short of the hog line — stone removed.';
  }
  const done = state.thrownYou + state.thrownCpu >= STONES_PER_END * 2;
  if (done) {
    finishEnd();
    return;
  }
  state.turn = otherTeam(state.turn);
  beginTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.endResult = result;
  state.countingIds = result.counting.map((s) => s.id);
  if (result.team === 'you') state.scoreYou += result.points;
  if (result.team === 'cpu') state.scoreCpu += result.points;
  if (result.team) state.hammer = otherTeam(result.team);
  if (result.team === 'you') sound.cheer();
  state.phase = state.end >= ENDS ? 'matchEnd' : 'endScore';
  state.message = result.team
    ? `${TEAMS[result.team].label} counts ${result.points}.`
    : 'Blank end — nobody counts.';
}

function newMatch() {
  state.end = 1;
  state.scoreYou = 0;
  state.scoreCpu = 0;
  state.hammer = 'cpu'; // you throw first, CPU holds last stone
  startEnd();
}

let swishTimer = 0;

function update(dt) {
  if (state.phase === 'charge') {
    state.power += state.powerDir * dt / 1.35;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
    state.lastPower = state.power;
  }
  if (state.phase === 'cpuWait') {
    state.cpuTimer -= dt;
    if (state.cpuTimer <= 0) {
      const plan = planCpuThrow(state.stones, state.thrownCpu);
      throwStone('cpu', plan.angle, plan.speed, plan.spin);
      state.message = plan.intent === 'take-out'
        ? 'CPU calls the take-out!'
        : 'CPU draws toward the house…';
    }
  }
  if (state.phase === 'slide') {
    const live = state.stones.find((s) => s.id === state.liveId);
    // The CPU sweeps its own draw when it looks light.
    if (live && live.team === 'cpu') {
      state.sweeping = live.x > 520 && speedOf(live) < 270 && speedOf(live) > 40;
    }
    const events = stepStones(state.stones, dt, state.sweeping, state.liveId);
    for (const ev of events) {
      if (ev.type === 'hit') {
        state.touched = true;
        sound.clack(ev.power);
      }
    }
    if (live && !live.out) {
      sound.setRumble(speedOf(live));
      if (state.sweeping && speedOf(live) > 30) {
        const last = state.trail[state.trail.length - 1];
        if (!last || Math.hypot(live.x - last.x, live.y - last.y) > 14) {
          state.trail.push({ x: live.x, y: live.y });
        }
        swishTimer -= dt;
        if (swishTimer <= 0) { sound.swish(); swishTimer = 0.28; }
      }
    }
    if (!anyMoving(state.stones)) finishThrow();
  }
}

const game = {
  state,
  onAim(angle) {
    if (state.phase === 'aim' || state.phase === 'charge') {
      state.aimAngle = clamp(angle, -0.32, 0.32);
    }
  },
  onFineAim(delta) {
    if (state.phase === 'aim' || state.phase === 'charge') {
      state.aimAngle = clamp(state.aimAngle + delta, -0.32, 0.32);
    }
  },
  onSpin(value) {
    if (state.phase === 'aim' || state.phase === 'charge') state.spinChoice = value;
  },
  onPress() {
    sound.unlockAudio();
    if (shotMode) return;
    if (state.phase === 'title') { newMatch(); return; }
    if (state.phase === 'endScore') { state.end++; startEnd(); return; }
    if (state.phase === 'matchEnd') { newMatch(); return; }
    if (state.phase === 'aim') {
      state.phase = 'charge';
      state.power = 0;
      state.powerDir = 1;
    } else if (state.phase === 'slide') {
      const live = state.stones.find((s) => s.id === state.liveId);
      if (live && live.team === 'you') state.sweeping = true;
    }
  },
  onRelease() {
    if (shotMode) return;
    if (state.phase === 'charge') {
      const speed = MIN_SPEED + state.power * (MAX_SPEED - MIN_SPEED);
      throwStone('you', state.aimAngle, speed, state.spinChoice * 0.9);
    } else if (state.phase === 'slide') {
      const live = state.stones.find((s) => s.id === state.liveId);
      if (live && live.team === 'you') state.sweeping = false;
    }
  },
  onRestart() {
    if (!shotMode) newMatch();
  },
  onMute() {
    state.muted = sound.setMuted(!sound.isMuted());
  },
};

attachInput(canvas, game);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shotMode) update(dt);
  draw(ctx, state, shotMode ? 1.0 : now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
