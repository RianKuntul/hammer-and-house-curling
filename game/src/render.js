// Everything drawn on the canvas: the sheet from above, stones, the frosty
// swept trail, aim and power aids, the always-on scoreboard HUD and the
// title / end / match overlays. Flat colours and a light hand with texture
// keep it crisp (and the screenshots small).

import {
  W, H, SHEET, CENTRE_Y, HACK, HOUSE, RINGS, HOG_X, BACK_X, STONE_R,
  STONES_PER_END, ENDS, TEAMS,
} from './config.js';
import { distToHouse } from './physics.js';

// Deterministic ice marks, generated once: faint scratches and pebble.
const MARKS = (() => {
  let seed = 20261229;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const scratches = [];
  for (let i = 0; i < 90; i++) {
    scratches.push({
      x: SHEET.x + rnd() * SHEET.w, y: SHEET.y + rnd() * SHEET.h,
      len: 24 + rnd() * 90, a: (rnd() - 0.5) * 0.35, o: 0.05 + rnd() * 0.08,
    });
  }
  const pebble = [];
  for (let i = 0; i < 260; i++) {
    pebble.push({ x: SHEET.x + rnd() * SHEET.w, y: SHEET.y + rnd() * SHEET.h, r: 1 + rnd() * 1.6 });
  }
  return { scratches, pebble };
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSheet(ctx) {
  // Arena floor and boards.
  ctx.fillStyle = '#17233b';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1f3355';
  ctx.fillRect(0, 84, W, H - 84);
  // Side boards with the club name.
  ctx.fillStyle = '#8c2f2f';
  ctx.fillRect(0, 84, W, 20);
  ctx.fillRect(0, H - 36, W, 20);
  ctx.fillStyle = '#f6e8d8';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let x = 160; x < W; x += 320) {
    ctx.fillText('HAMMER & HOUSE CURLING CLUB', x, 99);
    ctx.fillText('EST. 2026 · SHEET 1 · GOOD CURLING!', x, H - 21);
  }
  // Ice.
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x, SHEET.y + SHEET.h);
  ice.addColorStop(0, '#eef6fb');
  ice.addColorStop(0.5, '#e2eff8');
  ice.addColorStop(1, '#d7e9f4');
  ctx.fillStyle = ice;
  ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  ctx.strokeStyle = '#9db8cc';
  ctx.lineWidth = 2;
  ctx.strokeRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  // Pebble and skate scratches.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (const p of MARKS.pebble) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  ctx.lineWidth = 1;
  for (const s of MARKS.scratches) {
    ctx.strokeStyle = `rgba(120,160,190,${s.o})`;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + Math.cos(s.a) * s.len, s.y + Math.sin(s.a) * s.len);
    ctx.stroke();
  }
  // Centre line.
  ctx.strokeStyle = 'rgba(43,108,176,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 12]);
  ctx.beginPath(); ctx.moveTo(SHEET.x, CENTRE_Y); ctx.lineTo(SHEET.x + SHEET.w, CENTRE_Y); ctx.stroke();
  ctx.setLineDash([]);
  // Hog line (far) and a near hog line for looks.
  for (const hx of [HOG_X, 330]) {
    ctx.fillStyle = 'rgba(197,48,48,0.8)';
    ctx.fillRect(hx - 3, SHEET.y, 6, SHEET.h);
  }
  // Tee and back lines.
  ctx.fillStyle = 'rgba(43,108,176,0.65)';
  ctx.fillRect(HOUSE.x - 2, SHEET.y, 4, SHEET.h);
  ctx.fillRect(BACK_X - 2, SHEET.y, 4, SHEET.h);
  // House rings, outside in.
  for (const ring of RINGS) {
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, ring.r, 0, 7);
    ctx.fillStyle = ring.fill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,35,59,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // Tee cross.
  ctx.strokeStyle = '#17233b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(HOUSE.x - 13, HOUSE.y); ctx.lineTo(HOUSE.x + 13, HOUSE.y);
  ctx.moveTo(HOUSE.x, HOUSE.y - 13); ctx.lineTo(HOUSE.x, HOUSE.y + 13);
  ctx.stroke();
  // Hack: two footholds the thrower pushes from.
  ctx.fillStyle = '#4a5568';
  roundRect(ctx, HACK.x - 26, CENTRE_Y - 34, 16, 26, 4); ctx.fill();
  roundRect(ctx, HACK.x - 26, CENTRE_Y + 8, 16, 26, 4); ctx.fill();
  ctx.fillStyle = '#718096';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('HACK', HACK.x - 18, CENTRE_Y - 44);
  ctx.fillText('HOG LINE', HOG_X, SHEET.y + 18);
  ctx.fillText('TEE', HOUSE.x, HOUSE.y - RINGS[0].r - 10);
}

function drawTrail(ctx, trail) {
  if (trail.length < 2) return;
  // Frosty swept path: a wide pale band with a brighter brushed core.
  for (const [width, style] of [[34, 'rgba(255,255,255,0.35)'], [20, 'rgba(255,255,255,0.55)'], [7, 'rgba(190,225,245,0.8)']]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(trail[0].x, trail[0].y);
    for (const p of trail) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  // Brush strokes across the path.
  ctx.strokeStyle = 'rgba(140,190,225,0.65)';
  ctx.lineWidth = 2;
  for (let i = 2; i < trail.length; i += 3) {
    const p = trail[i];
    ctx.beginPath();
    ctx.moveTo(p.x - 4, p.y - 13);
    ctx.lineTo(p.x + 6, p.y + 13);
    ctx.stroke();
  }
}

export function drawStone(ctx, s, highlight = false) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.translate(s.x, s.y);
  // Shadow.
  ctx.beginPath();
  ctx.ellipse(4, 6, STONE_R, STONE_R * 0.92, 0, 0, 7);
  ctx.fillStyle = 'rgba(23,35,59,0.28)';
  ctx.fill();
  // Granite body.
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R + 2);
  body.addColorStop(0, '#a0aec0');
  body.addColorStop(0.65, '#718096');
  body.addColorStop(1, '#4a5568');
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, 7);
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#2d3748'; ctx.lineWidth = 1.5; ctx.stroke();
  // Running band highlight.
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 4, 0, 7);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  // Handle, rotated by the stone's spin so curl is visible.
  ctx.rotate(s.angle);
  ctx.fillStyle = team.handleDark;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.handle;
  roundRect(ctx, -11, -4.5, 22, 6, 3); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 7);
  ctx.fillStyle = '#e2e8f0'; ctx.fill();
  ctx.strokeStyle = '#4a5568'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
  if (highlight) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, STONE_R + 6, 0, 7);
    ctx.strokeStyle = '#dd6b20';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawSweepers(ctx, state, time) {
  const live = state.stones.find((s) => s.id === state.liveId && !s.out);
  if (!live || (!state.sweeping && state.phase !== 'slide')) return;
  if (!state.sweeping) return;
  const wiggle = Math.sin(time * 26) * 7;
  for (const side of [-1, 1]) {
    const bx = live.x + 30, by = live.y + side * 26 + wiggle * side;
    // Brush head scrubbing the ice just ahead of the stone.
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(0.5 * side);
    ctx.fillStyle = '#b7791f';
    roundRect(ctx, -4, -20, 9, 40, 3); ctx.fill();
    ctx.fillStyle = '#975a16';
    for (let i = -16; i <= 16; i += 6) ctx.fillRect(4, i, 5, 3);
    ctx.restore();
    // Sweeper, top-down: head, shoulders, team jacket.
    const px = live.x - 6, py = live.y + side * 52;
    ctx.beginPath(); ctx.ellipse(px, py, 15, 11, 0, 0, 7);
    ctx.fillStyle = TEAMS[live.team].handle; ctx.fill();
    ctx.beginPath(); ctx.arc(px + 3, py, 8, 0, 7);
    ctx.fillStyle = '#fbd9b0'; ctx.fill();
    ctx.strokeStyle = 'rgba(23,35,59,0.4)'; ctx.lineWidth = 1; ctx.stroke();
    // Arms to the brush.
    ctx.strokeStyle = TEAMS[live.team].handleDark;
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px + 8, py - side * 4); ctx.lineTo(bx - 4, by); ctx.stroke();
  }
  // SWEEP! callout.
  ctx.save();
  ctx.translate(live.x + 6, live.y - 78);
  ctx.rotate(-0.06);
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 7; ctx.strokeStyle = '#17233b';
  ctx.strokeText('SWEEP!', 0, 0);
  ctx.fillStyle = '#f6e05e';
  ctx.fillText('SWEEP!', 0, 0);
  ctx.restore();
}

function drawAim(ctx, state) {
  if (state.phase !== 'aim' && state.phase !== 'charge') return;
  const a = state.aimAngle;
  // Dotted aim line, bending the way the chosen spin will curl it.
  ctx.fillStyle = 'rgba(23,35,59,0.75)';
  for (let i = 1; i <= 26; i++) {
    const d = i * 30;
    const bend = state.spinChoice * 0.00016 * d * d;
    const x = HACK.x + Math.cos(a) * d - Math.sin(a) * bend;
    const y = HACK.y + Math.sin(a) * d + Math.cos(a) * bend;
    if (x > SHEET.x + SHEET.w) break;
    ctx.beginPath();
    ctx.arc(x, y, i % 5 === 0 ? 4.5 : 3, 0, 7);
    ctx.fill();
  }
  // Power meter beside the hack.
  const mx = 64, my = 300, mh = 248;
  ctx.fillStyle = 'rgba(23,35,59,0.88)';
  roundRect(ctx, mx - 12, my - 40, 58, mh + 76, 12); ctx.fill();
  ctx.fillStyle = '#f7fafc';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POWER', mx + 17, my - 20);
  ctx.fillStyle = '#2d3748';
  roundRect(ctx, mx, my, 34, mh, 8); ctx.fill();
  const p = state.phase === 'charge' ? state.power : state.lastPower;
  const grad = ctx.createLinearGradient(0, my + mh, 0, my);
  grad.addColorStop(0, '#48bb78');
  grad.addColorStop(0.55, '#ecc94b');
  grad.addColorStop(1, '#e53e3e');
  ctx.fillStyle = grad;
  const fh = Math.max(6, p * mh);
  roundRect(ctx, mx + 3, my + mh - fh, 28, fh, 6); ctx.fill();
  // Draw-weight marker: the power that stops on the tee.
  const drawP = 0.34;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mx - 4, my + mh - drawP * mh);
  ctx.lineTo(mx + 38, my + mh - drawP * mh);
  ctx.stroke();
  ctx.fillStyle = '#f7fafc';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillText('TEE', mx + 17, my + mh - drawP * mh - 5);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(`${Math.round(p * 100)}%`, mx + 17, my + mh + 24);
  // Spin choice.
  const spinLabel = state.spinChoice < 0 ? '◀ CURL LEFT (A)' : state.spinChoice > 0 ? 'CURL RIGHT (D) ▶' : 'NO CURL';
  ctx.fillStyle = 'rgba(23,35,59,0.88)';
  roundRect(ctx, HACK.x - 96, CENTRE_Y + 74, 192, 34, 10); ctx.fill();
  ctx.fillStyle = '#f6e05e';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(spinLabel, HACK.x, CENTRE_Y + 96);
}

function stonePips(ctx, x, y, team, remaining) {
  for (let i = 0; i < STONES_PER_END; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 26, y, 9, 0, 7);
    if (i < remaining) {
      ctx.fillStyle = '#a0aec0'; ctx.fill();
      ctx.fillStyle = TEAMS[team].handle;
      roundRect(ctx, x + i * 26 - 6, y - 2.5, 12, 5, 2.5); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = '#101a2e';
  ctx.fillRect(0, 0, W, 84);
  ctx.fillStyle = '#f6e05e';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HAMMER & HOUSE', 28, 38);
  ctx.fillStyle = '#a0aec0';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('curling · you are red, CPU is yellow', 28, 60);
  // End and hammer.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7fafc';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`End ${state.end} / ${ENDS}`, 452, 38);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = state.hammer === 'you' ? '#fc8181' : '#f6e05e';
  ctx.fillText(`HAMMER: ${TEAMS[state.hammer].label}`, 452, 63);
  // Score.
  ctx.fillStyle = '#1f3355';
  roundRect(ctx, 560, 10, 250, 64, 12); ctx.fill();
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = '#fc8181';
  ctx.fillText('YOU', 622, 34);
  ctx.fillStyle = '#f6e05e';
  ctx.fillText('CPU', 748, 34);
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillStyle = '#f7fafc';
  ctx.fillText(`${state.scoreYou} – ${state.scoreCpu}`, 685, 68);
  // Stones remaining.
  ctx.textAlign = 'left';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#fc8181';
  ctx.fillText('YOUR STONES', 848, 30);
  ctx.fillStyle = '#f6e05e';
  ctx.fillText('CPU STONES', 848, 62);
  stonePips(ctx, 962, 26, 'you', STONES_PER_END - state.thrownYou);
  stonePips(ctx, 962, 58, 'cpu', STONES_PER_END - state.thrownCpu);
  if (state.muted) {
    ctx.fillStyle = '#a0aec0';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('MUTED (M)', W - 24, 30);
  }
}

function drawBanner(ctx, title, lines, accent = '#f6e05e', cx = W / 2, width = 660) {
  ctx.fillStyle = 'rgba(16,26,46,0.88)';
  roundRect(ctx, cx - width / 2, 218, width, 92 + lines.length * 30, 18);
  ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(title, cx, 278);
  ctx.fillStyle = '#f7fafc';
  ctx.font = '600 19px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, cx, 318 + i * 30));
}

export function draw(ctx, state, time) {
  drawSheet(ctx);
  drawTrail(ctx, state.trail);
  drawAim(ctx, state);
  const counting = new Set((state.countingIds || []));
  for (const s of state.stones) {
    if (!s.out) drawStone(ctx, s, counting.has(s.id));
  }
  drawSweepers(ctx, state, time);
  drawHud(ctx, state);
  // Status line under the sheet.
  ctx.fillStyle = '#101a2e';
  ctx.fillRect(0, H - 16, W, 16);
  ctx.fillStyle = '#cbd5e0';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  if (state.message) ctx.fillText(state.message, W / 2, H - 4);
  if (state.phase === 'title') {
    drawBanner(ctx, 'HAMMER & HOUSE', [
      'Four ends. Six stones each. Closest to the tee scores.',
      'Aim with the mouse · hold click for power · release to throw',
      'A / D choose curl · hold SPACE to sweep · R restart · M mute',
      'Click or press SPACE to start — you throw first, CPU has hammer',
    ]);
  } else if (state.phase === 'endScore' && state.endResult) {
    const r = state.endResult;
    drawBanner(
      ctx,
      r.team ? `${TEAMS[r.team].label} ${r.team === 'you' ? 'SCORE' : 'SCORES'} ${r.points}` : 'BLANK END',
      [
        `End ${state.end} of ${ENDS} complete · score You ${state.scoreYou} – ${state.scoreCpu} CPU`,
        r.team ? `Hammer passes to ${TEAMS[state.hammer].label}` : 'Hammer stays put',
        'Click or press SPACE for the next end',
      ],
      r.team === 'you' ? '#fc8181' : '#f6e05e',
      408, 620,
    );
  } else if (state.phase === 'matchEnd') {
    const won = state.scoreYou > state.scoreCpu;
    const tied = state.scoreYou === state.scoreCpu;
    drawBanner(ctx, tied ? 'A DRAWN MATCH' : won ? 'YOU WIN THE MATCH!' : 'CPU TAKES THE MATCH', [
      `Final score — You ${state.scoreYou} · CPU ${state.scoreCpu}`,
      won ? 'The hammer was yours when it mattered. Good curling!' : 'Shake hands, sweep harder next time.',
      'Press R or click to play again',
    ], won ? '#68d391' : '#f6e05e');
  }
}
