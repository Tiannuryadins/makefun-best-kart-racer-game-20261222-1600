// screens.js — the meta game around the racing: title screen with the
// quantified scope on it, the garage where coins become upgrades, the
// championship calendar, results with grades and medals, the final
// trophy screen, pause and help. Every button is a real mouse target.

import { VIEW_W, VIEW_H } from './render.js';
import {
  GAME_NAME, GAME_TWIST, SCOPE, UPGRADES, MEDALS, CHAMPIONSHIP,
  CIRCUITS, RIVALS, SURFACES, WEATHERS, ITEMS, weatherById,
} from './catalog.js';
import { formatTime } from './hud.js';

export const buttons = [];
function button(ctx, id, x, y, w, h, label, mouse, accent = '#ffd23e', size = 21) {
  const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  buttons.push({ id, x, y, w, h });
  ctx.fillStyle = hover ? accent : 'rgba(14,20,32,0.88)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = hover ? '#14161c' : '#ffffff';
  ctx.fillText(label, x + w / 2, y + h / 2 + size * 0.36);
  return hover;
}

function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(10,14,22,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5; ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#ffffff', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Animated chequered-flag backdrop shared by the menu screens.
export function menuBackdrop(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#16283e');
  g.addColorStop(0.55, '#1e4a5e');
  g.addColorStop(1, '#0d2a33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A road ribbon sweeping through the backdrop.
  ctx.lineCap = 'round';
  for (const [w, style] of [[190, 'rgba(0,0,0,0.35)'], [168, '#d83a3a'], [150, '#3d4149']]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let x = -80; x <= VIEW_W + 80; x += 40) {
      const y = VIEW_H * 0.78 + Math.sin(x / 330 + time * 0.25) * 90;
      if (x === -80) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 5;
  ctx.setLineDash([34, 40]);
  ctx.lineDashOffset = -time * 160;
  ctx.beginPath();
  for (let x = -80; x <= VIEW_W + 80; x += 40) {
    const y = VIEW_H * 0.78 + Math.sin(x / 330 + time * 0.25) * 90;
    if (x === -80) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  // Chequer strips top and bottom.
  for (const y0 of [0, VIEW_H - 26]) {
    for (let c = 0; c < 50; c++) {
      for (let r = 0; r < 2; r++) {
        ctx.fillStyle = (c + r) % 2 === 0 ? '#14161c' : '#f6f2e6';
        ctx.fillRect(c * 26, y0 + r * 13, 26, 13);
      }
    }
  }
}

export function drawTitle(ctx, time, mouse, champ) {
  buttons.length = 0;
  menuBackdrop(ctx, time);
  text(ctx, GAME_NAME, VIEW_W / 2, 118, 76, '#ffd23e', 'center');
  text(ctx, GAME_TWIST, VIEW_W / 2, 160, 25, '#ffffff', 'center', '600');

  // Scope strip: the quantified promise, computed from the catalog.
  const stats = [
    [`${SCOPE.layouts}`, 'layouts'],
    [`${SCOPE.surfaces}`, 'surfaces'],
    [`${SCOPE.weathers}`, 'weathers'],
    [`${SCOPE.races}`, 'race championship'],
    [`${SCOPE.medals}`, 'medals'],
    [`${SCOPE.karts}`, 'karts'],
    [`${SCOPE.items}`, 'items'],
    [`${SCOPE.upgrades}`, 'upgrades'],
  ];
  panel(ctx, 90, 192, VIEW_W - 180, 96);
  stats.forEach(([num, label], i) => {
    const x = 160 + i * ((VIEW_W - 320) / 7);
    text(ctx, num, x, 244, 42, '#2ee8c8', 'center');
    text(ctx, label, x, 272, 15, '#b8c4d4', 'center', '600');
  });

  // How the twist works, in three beats.
  panel(ctx, 90, 308, 640, 196);
  text(ctx, 'HOW SHIFTLINE WORKS', 118, 344, 19, '#9fb4cc');
  const lines = [
    ['1  DRIFT', 'hold SPACE through a corner to charge the bank'],
    ['2  BANK', 'cross a glowing timing beam clean — tiered boost + coins'],
    ['3  SHIFT', 'every lap the circuit rebuilds: apexes move, the gate flips'],
    ['✦  RISK', 'spin or wall-tap and the whole bank burns'],
  ];
  lines.forEach(([head, body], i) => {
    text(ctx, head, 118, 384 + i * 32, 19, '#ffd23e');
    text(ctx, body, 238, 384 + i * 32, 18, '#e8eef6', 'left', '600');
  });

  // The field you will face.
  panel(ctx, 754, 308, 436, 196);
  text(ctx, 'THE FIELD — 11 RIVALS', 782, 344, 19, '#9fb4cc');
  RIVALS.forEach((rival, i) => {
    const x = 782 + (i % 2) * 214;
    const y = 372 + Math.floor(i / 2) * 23;
    ctx.fillStyle = rival.kart;
    ctx.beginPath(); ctx.roundRect(x, y - 12, 18, 12, 3); ctx.fill();
    text(ctx, rival.name, x + 26, y, 14.5, '#ffffff', 'left', '600');
  });

  const started = champ && champ.round > 0 && !champ.done;
  button(ctx, 'championship', VIEW_W / 2 - 330, 536, 320, 62,
    started ? `▶ CONTINUE — RACE ${champ.round + 1} / ${SCOPE.races}` : '▶  CHAMPIONSHIP', mouse, '#ffd23e', 22);
  button(ctx, 'quickrace', VIEW_W / 2 + 10, 536, 320, 62, 'QUICK RACE', mouse, '#2ee8c8', 22);
  button(ctx, 'garage', VIEW_W / 2 - 330, 614, 320, 52, 'GARAGE & MEDALS', mouse, '#8cdcff', 19);
  button(ctx, 'help', VIEW_W / 2 + 10, 614, 320, 52, 'HOW TO DRIVE', mouse, '#ff7ab8', 19);
  text(ctx, 'keyboard + mouse · WASD drive · SPACE drift · E item · Enter starts',
    VIEW_W / 2, 700, 16, 'rgba(255,255,255,0.8)', 'center', '600');
}

export function drawGarage(ctx, time, mouse, champ) {
  buttons.length = 0;
  menuBackdrop(ctx, time);
  text(ctx, 'GARAGE', 70, 92, 48, '#ffd23e');
  text(ctx, `¢ ${champ.coins} coins`, VIEW_W - 70, 92, 34, '#ffd23e', 'right');
  const next = champ.done ? null : champ.circuit;
  text(ctx, champ.done
    ? 'championship complete'
    : `next: race ${champ.round + 1} — ${next.name}${champ.card.reverse ? ' Reverse' : ''} · ${weatherById(champ.card.weather).name} · ${champ.card.laps} laps`,
    70, 128, 20, '#cfd6e2', 'left', '600');

  UPGRADES.forEach((up, i) => {
    const x = 70 + (i % 4) * 292;
    const y = 150 + Math.floor(i / 4) * 188;
    const level = champ.upgrades[up.id] || 0;
    panel(ctx, x, y, 272, 178);
    text(ctx, up.icon, x + 26, y + 48, 34, '#2ee8c8');
    text(ctx, up.name, x + 66, y + 44, 21, '#ffffff');
    text(ctx, up.blurb, x + 22, y + 76, 15.5, '#b8c4d4', 'left', '600');
    for (let l = 0; l < 3; l++) {
      ctx.fillStyle = l < level ? '#ffd23e' : 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.roundRect(x + 22 + l * 52, y + 92, 44, 16, 5); ctx.fill();
    }
    if (level >= 3) {
      text(ctx, 'MAXED', x + 136, y + 150, 19, '#2ee8c8', 'center');
    } else {
      const cost = up.costs[level];
      const afford = champ.coins >= cost;
      button(ctx, `buy:${up.id}`, x + 22, y + 122, 228, 42,
        `BUY LV${level + 1} — ¢${cost}`, mouse, afford ? '#ffd23e' : '#5e6a7a', 18);
    }
  });

  // Medal wall + championship table side by side.
  panel(ctx, 70, 528, 700, 116);
  text(ctx, `MEDAL WALL — ${champ.medalsWon.size} / ${SCOPE.medals}`, 94, 560, 18, '#9fb4cc');
  MEDALS.forEach((medal, i) => {
    const won = [...champ.medalsWon].some((k) => k.endsWith(`:${medal.id}`));
    const x = 110 + i * 56;
    ctx.fillStyle = won ? '#ffd23e' : 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(x, 594, 19, 0, Math.PI * 2); ctx.fill();
    text(ctx, medal.icon, x, 601, 17, won ? '#14161c' : '#8a97a8', 'center');
  });
  text(ctx, '12 medal kinds × 12 races — win, podium, banker, comeback, gate runner…',
    94, 634, 15, '#b8c4d4', 'left', '600');

  panel(ctx, 794, 528, 416, 116);
  text(ctx, 'CHAMPIONSHIP', 818, 560, 18, '#9fb4cc');
  champ.table().slice(0, 3).forEach((row, i) => {
    text(ctx, `${i + 1}. ${row.name}`, 818, 584 + i * 20, 16,
      row.isPlayer ? '#ffd23e' : '#ffffff', 'left', '600');
    text(ctx, `${row.points} pts`, 1186, 584 + i * 20, 16, '#cfd6e2', 'right', '600');
  });
  text(ctx, `you are P${champ.playerRank()} of ${SCOPE.karts}`, 1186, 634, 15, '#ffd23e', 'right', '600');

  button(ctx, 'back', 70, 652, 200, 38, '← TITLE', mouse, '#8cdcff', 17);
  if (!champ.done) {
    button(ctx, 'race-next', VIEW_W - 370, 652, 300, 38,
      `RACE ${champ.round + 1} →`, mouse, '#ffd23e', 19);
  }
}

export function drawResults(ctx, time, mouse, race, results, champ, mode) {
  buttons.length = 0;
  menuBackdrop(ctx, time);
  const p = results.record;
  const headline = p.position === 1 ? '★ VICTORY' : p.position <= 3 ? `PODIUM — P${p.position}` : `FINISHED P${p.position}`;
  text(ctx, headline, 70, 92, 52, p.position === 1 ? '#ffd23e' : '#ffffff');
  text(ctx, `${race.layout.name} · ${race.weather.name} · ${race.lapsTotal} laps · ${race.shiftCount} circuit shifts`,
    70, 128, 20, '#cfd6e2', 'left', '600');

  // Classification.
  panel(ctx, 70, 152, 560, 452);
  text(ctx, 'CLASSIFICATION', 94, 186, 18, '#9fb4cc');
  results.rows.forEach((row, i) => {
    const y = 218 + i * 32;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,62,0.20)';
      ctx.beginPath(); ctx.roundRect(82, y - 22, 536, 30, 7); ctx.fill();
    }
    text(ctx, `${row.position}`, 100, y, 19, row.isPlayer ? '#ffd23e' : '#cfd6e2');
    text(ctx, row.name, 146, y, 19, row.isPlayer ? '#ffd23e' : '#ffffff', 'left', row.isPlayer ? 'bold' : '600');
    text(ctx, row.gap === null ? (row.time ? formatTime(row.time) : '—')
      : row.position === 1 ? formatTime(row.time) : `+${row.gap.toFixed(1)}s`,
      470, y, 17, '#b8c4d4', 'right', '600');
    text(ctx, `${row.points} pts`, 606, y, 17, '#2ee8c8', 'right');
  });

  // Your race story: grades, bank, medals.
  panel(ctx, 654, 152, 556, 452);
  text(ctx, 'YOUR RACE', 678, 186, 18, '#9fb4cc');
  const story = [
    ['drift banks landed', `${p.banked}`],
    ['S-grade corners', `${p.sCorners}`],
    ['positions gained', `${p.bestGain}`],
    ['firefly hits', `${p.itemHits}`],
    ['slipstream', `${p.slipSeconds.toFixed(1)}s`],
    ['gate shortcuts', `${p.shortcuts}`],
    ['coins gathered', `¢ ${p.coins}`],
    ['spins', `${p.spins}`],
  ];
  story.forEach(([label, value], i) => {
    const x = 678 + (i % 2) * 276;
    const y = 224 + Math.floor(i / 2) * 44;
    text(ctx, value, x, y, 26, '#ffd23e');
    text(ctx, label, x, y + 22, 14.5, '#b8c4d4', 'left', '600');
  });
  text(ctx, 'CORNER GRADES', 678, 420, 16, '#9fb4cc');
  // One line per named corner (its latest grade) so the board never pads.
  const byCorner = new Map();
  for (const g of results.cornerGrades) byCorner.set(g.corner, g);
  const grades = [...byCorner.values()].slice(-9);
  if (grades.length === 0) text(ctx, 'no named corners graded', 678, 448, 16, '#8a97a8', 'left', '600');
  grades.forEach((g, i) => {
    const x = 678 + (i % 3) * 182;
    const y = 452 + Math.floor(i / 3) * 30;
    const colors = { S: '#ffd23e', A: '#2ee8c8', B: '#8cdcff', C: '#b8c4d4' };
    text(ctx, g.grade, x, y, 22, colors[g.grade]);
    text(ctx, g.corner, x + 30, y, 15, '#e8eef6', 'left', '600');
  });
  text(ctx, `MEDALS EARNED — ${results.medals.length}`, 678, 556, 16, '#9fb4cc');
  if (results.medals.length === 0) text(ctx, 'none this time — bank more drift', 678, 584, 16, '#8a97a8', 'left', '600');
  results.medals.slice(0, 6).forEach((medal, i) => {
    const x = 700 + i * 84;
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(x, 584, 17, 0, Math.PI * 2); ctx.fill();
    text(ctx, medal.icon, x, 591, 16, '#14161c', 'center');
  });

  if (mode === 'championship' && champ) {
    text(ctx, champ.done
      ? `final championship rank: P${champ.playerRank()} of ${SCOPE.karts}`
      : `championship: P${champ.playerRank()} · ¢${champ.coins} for the garage · next race ${champ.round + 1}/${SCOPE.races}`,
      VIEW_W / 2, 640, 20, '#ffd23e', 'center');
    button(ctx, 'garage', VIEW_W / 2 - 330, 656, 320, 46, 'GARAGE →', mouse, '#8cdcff', 20);
    button(ctx, champ.done ? 'back' : 'race-next', VIEW_W / 2 + 10, 656, 320, 46,
      champ.done ? 'TITLE' : `RACE ${champ.round + 1} →`, mouse, '#ffd23e', 20);
  } else {
    button(ctx, 'quickrace', VIEW_W / 2 - 330, 656, 320, 46, 'RACE AGAIN', mouse, '#2ee8c8', 20);
    button(ctx, 'back', VIEW_W / 2 + 10, 656, 320, 46, 'TITLE', mouse, '#ffd23e', 20);
  }
}

export function drawCalendar(ctx, time, mouse, champ) {
  buttons.length = 0;
  menuBackdrop(ctx, time);
  text(ctx, 'CHAMPIONSHIP CALENDAR', 70, 92, 44, '#ffd23e');
  text(ctx, `${SCOPE.races} races · every circuit once · directions alternate · the road shifts every lap`,
    70, 128, 19, '#cfd6e2', 'left', '600');
  CHAMPIONSHIP.forEach((card, i) => {
    const circuit = CIRCUITS.find((c) => c.id === card.circuitId);
    const x = 70 + (i % 3) * 392;
    const y = 156 + Math.floor(i / 3) * 118;
    const state = i < champ.round ? 'done' : i === champ.round ? 'next' : 'later';
    panel(ctx, x, y, 372, 102, state === 'later' ? 0.62 : 0.9);
    if (state === 'next') {
      ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x, y, 372, 102, 16); ctx.stroke();
    }
    text(ctx, `R${card.round}`, x + 20, y + 40, 26, state === 'next' ? '#ffd23e' : '#9fb4cc');
    text(ctx, circuit.name + (card.reverse ? ' Reverse' : ''), x + 84, y + 38, 19, '#ffffff');
    text(ctx, `${circuit.place} · ${weatherById(card.weather).name} · ${card.laps} laps`,
      x + 84, y + 64, 15, '#b8c4d4', 'left', '600');
    const hist = champ.history.find((h) => h.round === i);
    text(ctx, state === 'done' ? `finished P${hist ? hist.position : '—'}`
      : state === 'next' ? '▶ NEXT RACE' : `${circuit.base} base`,
      x + 84, y + 88, 15, state === 'next' ? '#2ee8c8' : '#8a97a8', 'left', '600');
  });
  button(ctx, 'back', 70, 648, 200, 46, '← TITLE', mouse, '#8cdcff', 18);
  if (!champ.done) {
    button(ctx, 'race-next', VIEW_W - 390, 648, 320, 46,
      `RACE ${champ.round + 1} — ${champ.circuit.name.toUpperCase()} →`, mouse, '#ffd23e', 17);
  }
}

export function drawHelp(ctx, time, mouse) {
  buttons.length = 0;
  menuBackdrop(ctx, time);
  text(ctx, 'HOW TO DRIVE', 70, 92, 48, '#ffd23e');
  panel(ctx, 70, 124, 700, 520);
  const rows = [
    ['W / ↑', 'accelerate'],
    ['S / ↓', 'brake, then reverse'],
    ['A D / ← →', 'steer (mouse: hold and point to steer)'],
    ['SPACE / SHIFT', 'drift — charge the bank through corners'],
    ['E / click', 'use item'],
    ['P / Esc', 'pause'],
    ['R', 'restart race'],
    ['M', 'mute'],
  ];
  rows.forEach(([key, what], i) => {
    text(ctx, key, 100, 176 + i * 40, 20, '#2ee8c8');
    text(ctx, what, 330, 176 + i * 40, 19, '#e8eef6', 'left', '600');
  });
  text(ctx, 'THE BANK', 100, 516, 19, '#9fb4cc');
  text(ctx, 'Drift fills three bank tiers. Cross a glowing timing beam', 100, 546, 18, '#e8eef6', 'left', '600');
  text(ctx, 'clean to cash it as boost + coins. Spin or wall-tap and it burns.', 100, 574, 18, '#e8eef6', 'left', '600');
  text(ctx, 'THE SHIFT', 100, 612, 19, '#9fb4cc');
  text(ctx, 'Each lap the circuit rebuilds and the shortcut gate flips.', 100, 640, 18, '#e8eef6', 'left', '600');

  panel(ctx, 794, 124, 416, 520);
  text(ctx, 'SURFACES', 822, 162, 18, '#9fb4cc');
  SURFACES.forEach((s, i) => {
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.roundRect(822, 178 + i * 34, 34, 20, 4); ctx.fill();
    text(ctx, s.name, 868, 194 + i * 34, 17, '#ffffff', 'left', '600');
    text(ctx, `grip ${s.grip.toFixed(2)}`, 1182, 194 + i * 34, 15, '#b8c4d4', 'right', '600');
  });
  text(ctx, 'WEATHERS', 822, 412, 18, '#9fb4cc');
  WEATHERS.forEach((w, i) => {
    text(ctx, w.name, 822, 442 + i * 30, 16.5, '#ffffff', 'left', '600');
    text(ctx, `grip ×${w.gripMul.toFixed(2)}`, 1182, 442 + i * 30, 15, '#b8c4d4', 'right', '600');
  });
  text(ctx, 'ITEMS', 822, 632, 18, '#9fb4cc');
  text(ctx, ITEMS.map((i) => `${i.icon} ${i.name}`).join('   '), 822, 660 - 34, 15, '#e8eef6', 'left', '600');
  button(ctx, 'back', 70, 660, 200, 42, '← TITLE', mouse, '#8cdcff', 18);
}

export function drawPause(ctx, mouse) {
  buttons.length = 0;
  ctx.fillStyle = 'rgba(6,10,18,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 240, 190, 480, 330);
  text(ctx, 'PAUSED', VIEW_W / 2, 262, 48, '#ffd23e', 'center');
  button(ctx, 'resume', VIEW_W / 2 - 170, 300, 340, 54, '▶ RESUME', mouse, '#2ee8c8', 21);
  button(ctx, 'restart', VIEW_W / 2 - 170, 368, 340, 54, '↻ RESTART RACE', mouse, '#ffd23e', 21);
  button(ctx, 'quit', VIEW_W / 2 - 170, 436, 340, 54, 'QUIT TO TITLE', mouse, '#ff7ab8', 21);
}
