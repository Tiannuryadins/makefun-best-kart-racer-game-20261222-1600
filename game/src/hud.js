// hud.js — everything the driver reads at speed: position and lap,
// the live standings tower, minimap with the gate state, speedometer,
// the drift BANK meter with its three tiers, item slot, coin purse,
// weather card, corner-grade popups and the SHIFT banner.

import { VIEW_W, VIEW_H } from './render.js';
import { itemById } from './catalog.js';
import { WORLD_W, WORLD_H } from './track.js';

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(10,14,22,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5; ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#ffffff', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, race, ui) {
  const p = race.player;
  const layout = race.layout;

  // --- top-left: position + lap, big enough to read in a thumbnail
  panel(ctx, 18, 16, 236, 104);
  text(ctx, `${p.position}`, 40, 84, 62, '#ffd23e');
  text(ctx, `/ ${race.karts.length}`, 108, 84, 30, '#cfd6e2');
  text(ctx, `LAP ${Math.min(p.lap, race.lapsTotal)} / ${race.lapsTotal}`, 40, 110, 21, '#ffffff');
  const leader = race.standings?.[0];
  if (leader && leader !== p) {
    const gap = (leader.raceDist - p.raceDist) / 230;
    text(ctx, `leader +${gap.toFixed(1)}s`, 150, 110, 16, '#9fb4cc');
  } else {
    text(ctx, 'LEADING', 150, 110, 16, '#2ee8c8');
  }

  // --- top-centre: circuit + weather + gate state card
  panel(ctx, VIEW_W / 2 - 252, 16, 504, 62);
  text(ctx, `${layout.name.toUpperCase()} · ${layout.card.place}`, VIEW_W / 2, 42, 20, '#ffffff', 'center');
  text(ctx,
    `${race.weather.name} · surface ${p.surface.name} · ${layout.gateOpen ? '⚑ GATE OPEN' : 'gate closed'} · shift #${race.shiftCount}`,
    VIEW_W / 2, 66, 16, layout.gateOpen ? '#2ee8c8' : '#b8c4d4', 'center', '600');

  // --- right: standings tower, all 12 karts with colour chips
  const tx = VIEW_W - 252, ty = 16;
  panel(ctx, tx, ty, 234, 30 + race.karts.length * 27);
  text(ctx, 'STANDINGS', tx + 14, ty + 24, 15, '#9fb4cc');
  text(ctx, formatTime(race.time), tx + 220, ty + 24, 15, '#ffffff', 'right');
  (race.standings || race.karts).forEach((kart, i) => {
    const y = ty + 48 + i * 27;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,62,0.22)';
      ctx.beginPath(); ctx.roundRect(tx + 6, y - 18, 222, 25, 6); ctx.fill();
    }
    text(ctx, `${i + 1}`, tx + 16, y, 16, kart.isPlayer ? '#ffd23e' : '#cfd6e2');
    ctx.fillStyle = kart.kartColor;
    ctx.beginPath(); ctx.roundRect(tx + 42, y - 13, 20, 13, 3); ctx.fill();
    text(ctx, kart.name, tx + 70, y, 15, kart.isPlayer ? '#ffd23e' : '#ffffff', 'left', kart.isPlayer ? 'bold' : '600');
    if (kart.finished) text(ctx, 'FIN', tx + 220, y, 13, '#2ee8c8', 'right');
    else if (kart.item) text(ctx, itemById(kart.item).icon, tx + 220, y, 15, itemById(kart.item).color, 'right');
  });

  // --- bottom-left: minimap with every kart and the gate chord
  const mx = 18, my = VIEW_H - 252, mw = 300, mh = 234;
  panel(ctx, mx, my, mw, mh, 0.72);
  text(ctx, 'CIRCUIT MAP', mx + 14, my + 24, 14, '#9fb4cc');
  text(ctx, layout.gateOpen ? '⚑ gate open' : 'gate shut', mx + mw - 14, my + 24, 14,
    layout.gateOpen ? '#2ee8c8' : '#8a97a8', 'right');
  const sx = (x) => mx + 18 + (x / WORLD_W) * (mw - 36);
  const sy = (y) => my + 36 + (y / WORLD_H) * (mh - 52);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath();
  layout.samples.forEach((s, i) => i === 0 ? ctx.moveTo(sx(s.x), sy(s.y)) : ctx.lineTo(sx(s.x), sy(s.y)));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = layout.gateOpen ? '#2ee8c8' : 'rgba(140,150,165,0.5)';
  ctx.lineWidth = 4;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  layout.gate.points.forEach((pt, i) => i === 0 ? ctx.moveTo(sx(pt.x), sy(pt.y)) : ctx.lineTo(sx(pt.x), sy(pt.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  for (const kart of race.karts) {
    ctx.fillStyle = kart.kartColor;
    ctx.strokeStyle = kart.isPlayer ? '#ffd23e' : 'rgba(0,0,0,0.6)';
    ctx.lineWidth = kart.isPlayer ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(sx(kart.x), sy(kart.y), kart.isPlayer ? 7 : 5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  // --- bottom-right: speed, bank meter, item, coins
  const bx = VIEW_W - 340, by = VIEW_H - 168;
  panel(ctx, bx, by, 322, 150);
  const kmh = Math.round(Math.abs(p.speed) * 0.36);
  text(ctx, `${kmh}`, bx + 24, by + 66, 54, '#ffffff');
  text(ctx, 'km/h', bx + 132, by + 66, 19, '#9fb4cc');
  text(ctx, `¢ ${p.coins}`, bx + 298, by + 44, 24, '#ffd23e', 'right');
  // Bank meter: three tier blocks that fill as drift charges.
  text(ctx, 'DRIFT BANK', bx + 24, by + 94, 15, '#9fb4cc');
  for (let tier = 0; tier < 3; tier++) {
    const x = bx + 24 + tier * 76;
    const fill = Math.max(0, Math.min(1, (p.bank - tier * 0.55) / 0.55));
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.roundRect(x, by + 104, 68, 20, 6); ctx.fill();
    if (fill > 0) {
      ctx.fillStyle = ['#2e9ae8', '#9b3de8', '#ff7a2e'][tier];
      ctx.beginPath(); ctx.roundRect(x, by + 104, 68 * fill, 20, 6); ctx.fill();
    }
    text(ctx, ['I', 'II', 'III'][tier], x + 34, by + 119, 14, '#ffffff', 'center');
  }
  text(ctx, p.bankTier > 0 ? 'bank it!' : 'drift!',
    bx + 128, by + 94, 15, p.bankTier > 0 ? '#2ee8c8' : '#8a97a8', 'left', '600');
  // Item slot.
  const ix = bx + 252, iy = by + 52;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath(); ctx.roundRect(ix, iy, 52, 52, 10); ctx.fill();
  ctx.strokeStyle = p.item ? itemById(p.item).color : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 3; ctx.stroke();
  if (p.item) {
    text(ctx, itemById(p.item).icon, ix + 26, iy + 38, 32, itemById(p.item).color, 'center');
  } else {
    text(ctx, '?', ix + 26, iy + 38, 28, '#5e6a7a', 'center');
  }
  if (p.shield) text(ctx, '○ shield', bx + 298, by + 140, 14, '#7ad8ff', 'right');
  if (p.slipTarget) text(ctx, '≋ SLIPSTREAM', bx + 24, by + 140, 15, '#8cdcff');

  // --- corner grade popup + event toast
  if (ui.cornerPopup && ui.cornerPopup.t > 0) {
    const { corner, grade } = ui.cornerPopup;
    const colors = { S: '#ffd23e', A: '#2ee8c8', B: '#8cdcff', C: '#b8c4d4' };
    panel(ctx, VIEW_W / 2 - 190, 96, 380, 58, 0.82);
    text(ctx, grade, VIEW_W / 2 - 150, 140, 44, colors[grade], 'center');
    text(ctx, corner.name, VIEW_W / 2 + 24, 122, 21, '#ffffff', 'center');
    text(ctx, grade === 'S' ? 'perfect line' : grade === 'A' ? 'clean and brave' : 'corner graded',
      VIEW_W / 2 + 24, 144, 15, '#9fb4cc', 'center', '600');
  }
  if (ui.toast && ui.toast.t > 0) {
    panel(ctx, VIEW_W / 2 - 230, VIEW_H - 104, 460, 44, 0.85);
    text(ctx, ui.toast.text, VIEW_W / 2, VIEW_H - 75, 20, ui.toast.color || '#ffffff', 'center');
  }

  // --- SHIFT banner
  if (race.banner) {
    const a = Math.min(1, race.banner.t);
    ctx.globalAlpha = a;
    panel(ctx, VIEW_W / 2 - 340, 168, 680, 92, 0.88);
    text(ctx, race.banner.text, VIEW_W / 2, 212, 34, '#2ee8c8', 'center');
    text(ctx, race.banner.sub, VIEW_W / 2, 242, 18, '#cfd6e2', 'center', '600');
    ctx.globalAlpha = 1;
  }

  // --- countdown / GO
  if (race.phase === 'countdown') {
    const n = Math.ceil(race.countdown - 0.6);
    ctx.fillStyle = 'rgba(6,10,18,0.20)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < 3 - n ? '#e23b3b' : 'rgba(255,255,255,0.30)';
      ctx.strokeStyle = 'rgba(10,14,22,0.8)'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(VIEW_W / 2 - 64 + i * 64, 150, 24, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    text(ctx, n > 0 ? `${n}` : 'GO!', VIEW_W / 2, 268, 104,
      n > 0 ? '#ffffff' : '#2ee8c8', 'center');
    text(ctx, `${layout.name} · ${race.lapsTotal} laps · the circuit shifts every lap`,
      VIEW_W / 2, VIEW_H - 128, 24, '#ffd23e', 'center');
  }
  if (ui.goFlash > 0) {
    text(ctx, 'GO!', VIEW_W / 2, 268, 104, '#2ee8c8', 'center');
  }

  // --- controls strip
  text(ctx, 'WASD / arrows drive · SPACE drift · E or click item · P pause · R restart · M mute',
    VIEW_W / 2, VIEW_H - 14, 15, 'rgba(255,255,255,0.75)', 'center', '600');
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
