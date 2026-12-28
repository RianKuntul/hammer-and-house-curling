// Player input: mouse aims, press-and-hold charges power, release throws.
// While a stone slides, holding Space or the mouse sweeps. Keyboard covers
// fine aim (arrows), curl choice (A/D), sweep/confirm (Space), restart (R)
// and mute (M). All game rules live in main.js; this file only translates
// events into calls on the handler object it is given.

import { W, H, HACK, clamp } from './config.js';

export function attachInput(canvas, game) {
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event);
    game.onAim(Math.atan2(p.y - HACK.y, Math.max(40, p.x - HACK.x)));
  });

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    game.onPress();
  });

  canvas.addEventListener('pointerup', () => game.onRelease());
  canvas.addEventListener('pointercancel', () => game.onRelease());

  const held = new Set();
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (held.has(key)) return;
    held.add(key);
    if (key === ' ') game.onPress();
    else if (key === 'a') game.onSpin(-1);
    else if (key === 'd') game.onSpin(1);
    else if (key === 's') game.onSpin(0);
    else if (key === 'r') game.onRestart();
    else if (key === 'm') game.onMute();
    else if (key === 'arrowup' || key === 'arrowleft') game.onFineAim(-0.004);
    else if (key === 'arrowdown' || key === 'arrowright') game.onFineAim(0.004);
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    held.delete(key);
    if (key === ' ') game.onRelease();
  });

  // Keep the aim sane if the pointer leaves mid-charge.
  canvas.addEventListener('pointerleave', () => {
    game.onAim(clamp(game.state.aimAngle, -0.32, 0.32));
  });
}
