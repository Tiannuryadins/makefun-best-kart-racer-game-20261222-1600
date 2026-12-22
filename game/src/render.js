// render.js — draws the world: themed ground, the road ribbon with its
// surface zones and kerbs, the shortcut causeway, decorations, crates,
// coins, slicks, fireflies, twelve detailed karts with drift smoke and
// boost flame, and the weather laid over everything (monsoon rain, sea
// fog, neon night, dust gale). North-up camera, slight lookahead.

import { TRACK_HALF_WIDTH, WORLD_SCALE } from './track.js';
import { itemById } from './catalog.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const particles = [];
export function spawnParticles(x, y, kind, n = 8) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * 130;
    particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      life: 0.5 + Math.random() * 0.7, t: 0, kind,
      size: 3 + Math.random() * 7,
    });
  }
  if (particles.length > 700) particles.splice(0, particles.length - 700);
}

function stepParticles(ctx, dt, cam) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.t += dt;
    if (p.t >= p.life) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.92; p.vy *= 0.92;
    const k = 1 - p.t / p.life;
    ctx.globalAlpha = k * 0.75;
    ctx.fillStyle =
      p.kind === 'smoke' ? '#e8e8ec' :
      p.kind === 'flame' ? (Math.random() < 0.5 ? '#ff9a2e' : '#ffd23e') :
      p.kind === 'spark' ? '#ffe94a' :
      p.kind === 'splash' ? '#b8dcf2' : '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size * (p.kind === 'smoke' ? 2 - k : 1), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function cameraFor(kart, zoom = 1) {
  const look = 0.22;
  const cx = kart.x + kart.vx * look;
  const cy = kart.y + kart.vy * look;
  return {
    x: cx - VIEW_W / (2 * zoom),
    y: cy - VIEW_H / (2 * zoom),
    cx, cy, zoom,
  };
}

function ribbon(ctx, samples, halfWidth, cam, styleFor) {
  const n = samples.length;
  for (let i = 0; i < n; i += 2) {
    const a = samples[i], b = samples[(i + 2) % n];
    ctx.strokeStyle = styleFor(a, i);
    ctx.lineWidth = halfWidth * 2;
    ctx.beginPath();
    ctx.moveTo(a.x - cam.x, a.y - cam.y);
    ctx.lineTo(b.x - cam.x, b.y - cam.y);
    ctx.stroke();
  }
}

function drawGround(ctx, layout, cam, time) {
  const card = layout.card;
  ctx.fillStyle = card.ground;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mown stripes / ploughed bands so speed reads against the ground.
  ctx.save();
  ctx.translate(-cam.x % 220, -cam.y % 220);
  ctx.fillStyle = card.groundAlt;
  for (let x = -220; x < VIEW_W + 220; x += 220) {
    if ((Math.floor((x + cam.x) / 220) % 2 + 2) % 2 === 0) ctx.fillRect(x, -220, 110, VIEW_H + 440);
  }
  ctx.restore();
  // Water pools in the infield corners.
  ctx.fillStyle = card.water;
  for (const [wx0, wy0, wr0] of [[1300, 1000, 300], [350, 350, 190], [2300, 1750, 230], [350, 1750, 170]]) {
    const wx = wx0 * WORLD_SCALE, wy = wy0 * WORLD_SCALE, wr = wr0 * WORLD_SCALE;
    ctx.beginPath();
    ctx.ellipse(wx - cam.x, wy - cam.y, wr, wr * 0.62, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(wx - cam.x, wy - cam.y, wr * (0.8 + Math.sin(time * 1.4 + wx) * 0.03), wr * 0.5, 0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawDecor(ctx, layout, cam, time, weather) {
  for (const d of layout.decor) {
    const x = d.x - cam.x, y = d.y - cam.y;
    if (x < -90 || y < -90 || x > VIEW_W + 90 || y > VIEW_H + 90) continue;
    if (d.kind === 'tree') {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(x + 7, y + 9, d.size, d.size * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = weather.id === 'neon' ? '#1e4a3a' : `hsl(${105 + d.hue * 40}, 42%, ${26 + d.hue * 14}%)`;
      ctx.beginPath(); ctx.arc(x, y, d.size, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(x - d.size * 0.32, y - d.size * 0.32, d.size * 0.45, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === 'rock') {
      ctx.fillStyle = '#7d838c';
      ctx.beginPath();
      ctx.moveTo(x - d.size, y + d.size * 0.6);
      ctx.lineTo(x - d.size * 0.3, y - d.size * 0.8);
      ctx.lineTo(x + d.size * 0.7, y - d.size * 0.4);
      ctx.lineTo(x + d.size, y + d.size * 0.6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(x - d.size * 0.3, y - d.size * 0.8);
      ctx.lineTo(x + d.size * 0.7, y - d.size * 0.4);
      ctx.lineTo(x + d.size * 0.1, y + d.size * 0.1);
      ctx.closePath(); ctx.fill();
    } else if (d.kind === 'lamp') {
      ctx.strokeStyle = '#2c3038'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, y + 16); ctx.lineTo(x, y - 18); ctx.stroke();
      const glow = weather.id === 'neon' ? 26 + Math.sin(time * 3 + d.x) * 4 : 9;
      const g = ctx.createRadialGradient(x, y - 20, 1, x, y - 20, glow);
      g.addColorStop(0, weather.id === 'neon' ? 'rgba(120,240,255,0.95)' : 'rgba(255,240,190,0.9)');
      g.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y - 20, glow, 0, Math.PI * 2); ctx.fill();
    } else { // grandstand
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(x - 44, y - 20, 96, 48);
      ctx.fillStyle = '#d8dde6';
      ctx.fillRect(x - 48, y - 26, 96, 44);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 12; c++) {
          ctx.fillStyle = `hsl(${(c * 47 + r * 91 + d.hue * 360) % 360}, 65%, 55%)`;
          ctx.fillRect(x - 44 + c * 7.4, y - 22 + r * 10, 5, 6);
        }
      }
      ctx.fillStyle = '#b83a3a';
      ctx.fillRect(x - 52, y - 34, 104, 9);
    }
  }
}

function drawRoad(ctx, layout, cam, time) {
  const samples = layout.samples;
  ctx.lineCap = 'round';
  // Verge shadow, then kerb bands, then the surface zones themselves.
  ribbon(ctx, samples, TRACK_HALF_WIDTH + 16, cam, () => 'rgba(0,0,0,0.28)');
  ribbon(ctx, samples, TRACK_HALF_WIDTH + 9, cam, (s, i) =>
    Math.floor(i / 9) % 2 === 0 ? '#d83a3a' : '#f2eee2');
  ribbon(ctx, samples, TRACK_HALF_WIDTH, cam, (s) => s.surface.color);
  // Centre dashes and racing-line sheen.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 4;
  ctx.setLineDash([26, 34]);
  ctx.beginPath();
  samples.forEach((s, i) => {
    const x = s.x - cam.x, y = s.y - cam.y;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath(); ctx.stroke();
  ctx.setLineDash([]);
  // Surface zone name boards at zone entries.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const [id, from] of layout.card.zones) {
    const s = samples[Math.floor(from * samples.length) % samples.length];
    const x = s.x + s.nx * (TRACK_HALF_WIDTH + 34) - cam.x;
    const y = s.y + s.ny * (TRACK_HALF_WIDTH + 34) - cam.y;
    if (x < -80 || y < -40 || x > VIEW_W + 80 || y > VIEW_H + 40) continue;
    ctx.fillStyle = 'rgba(16,20,28,0.85)';
    ctx.fillRect(x - 52, y - 14, 104, 26);
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(id.toUpperCase(), x, y + 5);
  }
  // Start/finish chequer band + gantry posts.
  const s0 = samples[0];
  ctx.save();
  ctx.translate(s0.x - cam.x, s0.y - cam.y);
  ctx.rotate(Math.atan2(s0.uy, s0.ux));
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 12; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#14161c' : '#f6f2e6';
      ctx.fillRect(r * 16 - 16, -TRACK_HALF_WIDTH + c * (TRACK_HALF_WIDTH * 2 / 12),
        16, TRACK_HALF_WIDTH * 2 / 12);
    }
  }
  ctx.restore();
  // Timing beams (the bank points) as glowing posts at the verge.
  for (let b = 0; b < 8; b++) {
    const s = samples[Math.floor((b / 8) * samples.length) % samples.length];
    for (const side of [-1, 1]) {
      const x = s.x + s.nx * side * (TRACK_HALF_WIDTH + 6) - cam.x;
      const y = s.y + s.ny * side * (TRACK_HALF_WIDTH + 6) - cam.y;
      ctx.fillStyle = '#2ee8c8';
      ctx.beginPath(); ctx.arc(x, y, 5 + Math.sin(time * 4 + b) * 1.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawGate(ctx, layout, cam, time) {
  const pts = layout.gate.points;
  ctx.lineCap = 'round';
  ctx.strokeStyle = layout.gateOpen ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 150;
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x - cam.x, p.y - cam.y) : ctx.lineTo(p.x - cam.x, p.y - cam.y));
  ctx.stroke();
  ctx.strokeStyle = layout.gateOpen ? '#8d8578' : 'rgba(141,133,120,0.45)';
  ctx.lineWidth = 132;
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x - cam.x, p.y - cam.y) : ctx.lineTo(p.x - cam.x, p.y - cam.y));
  ctx.stroke();
  if (layout.gateOpen) {
    ctx.strokeStyle = `rgba(46,232,200,${0.55 + Math.sin(time * 5) * 0.3})`;
    ctx.lineWidth = 5;
    ctx.setLineDash([18, 16]);
    ctx.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x - cam.x, p.y - cam.y) : ctx.lineTo(p.x - cam.x, p.y - cam.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Gate banner at the entry.
  const entry = pts[0];
  const x = entry.x - cam.x, y = entry.y - cam.y;
  if (x > -120 && y > -60 && x < VIEW_W + 120 && y < VIEW_H + 60) {
    ctx.fillStyle = layout.gateOpen ? '#0d5c4a' : '#4a4a52';
    ctx.fillRect(x - 74, y - 58, 148, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(layout.gateOpen ? '⚑ GATE OPEN' : 'GATE CLOSED', x, y - 37);
  }
}

function drawPickups(ctx, race, cam, time) {
  const layout = race.layout;
  for (const coin of layout.coins) {
    if (coin.taken) continue;
    const x = coin.x - cam.x, y = coin.y - cam.y;
    if (x < -30 || y < -30 || x > VIEW_W + 30 || y > VIEW_H + 30) continue;
    const squash = Math.abs(Math.cos(time * 4 + coin.phase));
    ctx.fillStyle = '#ffd23e';
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + Math.sin(time * 3 + coin.phase) * 2, 9 * squash + 2, 11, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¢', x, y + 4);
  }
  for (const crate of layout.crates) {
    const x = crate.x - cam.x, y = crate.y - cam.y;
    if (x < -50 || y < -50 || x > VIEW_W + 50 || y > VIEW_H + 50) continue;
    const bob = Math.sin(time * 3.2 + crate.spin) * 3;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(Math.sin(time * 2 + crate.spin) * 0.14);
    ctx.globalAlpha = crate.taken > 0 ? 0.22 : 1;
    const g = ctx.createLinearGradient(-17, -17, 17, 17);
    g.addColorStop(0, '#7a4ae8'); g.addColorStop(0.5, '#2e9ae8'); g.addColorStop(1, '#2ee8c8');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-18, -18, 36, 36, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, 9);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  for (const slick of race.slicks) {
    const x = slick.x - cam.x, y = slick.y - cam.y;
    ctx.fillStyle = 'rgba(22,22,30,0.88)';
    ctx.beginPath(); ctx.ellipse(x, y, 30, 22, slick.x % 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(140,180,255,0.35)';
    ctx.beginPath(); ctx.ellipse(x - 8, y - 6, 12, 6, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of race.projectiles) {
    const x = p.x - cam.x, y = p.y - cam.y;
    const g = ctx.createRadialGradient(x, y, 1, x, y, 30);
    g.addColorStop(0, 'rgba(255,244,160,1)');
    g.addColorStop(0.4, 'rgba(255,190,60,0.8)');
    g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    spawnParticles(p.x, p.y, 'flame', 1);
  }
}

// One kart, drawn top-down with intent: shadow, tyres, body, nose cone,
// side pods, spoiler, driver helmet, steering front wheels, boost flame,
// drift smoke, bubble shield, name plate for rivals.
export function drawKart(ctx, kart, cam, time, showName = true) {
  const x = kart.x - cam.x, y = kart.y - cam.y;
  if (x < -80 || y < -80 || x > VIEW_W + 80 || y > VIEW_H + 80) return;
  const hop = kart.hopT > 0 ? Math.sin((0.55 - kart.hopT) / 0.55 * Math.PI) * 26 : 0;

  if (kart.drifting && kart.smoke > 0) {
    spawnParticles(kart.x - Math.cos(kart.heading) * 18, kart.y - Math.sin(kart.heading) * 18, 'smoke', 2);
  }
  if (kart.boostT > 0) {
    spawnParticles(kart.x - Math.cos(kart.heading) * 30, kart.y - Math.sin(kart.heading) * 30, 'flame', 3);
  }
  if (kart.slipTarget) {
    ctx.strokeStyle = 'rgba(140,220,255,0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(kart.slipTarget.x - cam.x, kart.slipTarget.y - cam.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.save();
  ctx.translate(x, y);
  // Ground shadow stays on the road while the kart hops.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(4, 7, 30, 20, kart.heading, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, -hop);
  ctx.rotate(kart.heading);
  const scale = 1 + hop / 130;
  ctx.scale(scale, scale);

  // Boost flame cone.
  if (kart.boostT > 0) {
    const flick = 26 + Math.random() * 22;
    const g = ctx.createLinearGradient(-24, 0, -24 - flick, 0);
    g.addColorStop(0, 'rgba(255,220,120,0.95)');
    g.addColorStop(0.5, 'rgba(255,130,40,0.8)');
    g.addColorStop(1, 'rgba(255,60,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-24, -9); ctx.lineTo(-24 - flick, 0); ctx.lineTo(-24, 9);
    ctx.closePath(); ctx.fill();
  }
  // Tyres (front pair steers).
  ctx.fillStyle = '#181a20';
  for (const [wx, wy, front] of [[17, -17, 1], [17, 17, 1], [-17, -18, 0], [-17, 18, 0]]) {
    ctx.save();
    ctx.translate(wx, wy);
    if (front) ctx.rotate(kart.steerVis * 0.5);
    ctx.beginPath(); ctx.roundRect(-8, -5.5, 16, 11, 4); ctx.fill();
    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath(); ctx.roundRect(-5, -2.5, 10, 5, 2); ctx.fill();
    ctx.fillStyle = '#181a20';
    ctx.restore();
  }
  // Body: nose, side pods, seat, spoiler.
  ctx.fillStyle = kart.kartColor;
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.lineTo(16, -11); ctx.lineTo(-6, -14); ctx.lineTo(-20, -10);
  ctx.lineTo(-20, 10); ctx.lineTo(-6, 14); ctx.lineTo(16, 11);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.lineTo(14, -6); ctx.lineTo(14, 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = kart.kartColor;
  ctx.beginPath(); ctx.roundRect(-14, -19, 20, 8, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-14, 11, 20, 8, 3); ctx.fill();
  ctx.fillStyle = '#22262e';
  ctx.beginPath(); ctx.roundRect(-29, -19, 8, 38, 3); ctx.fill();
  ctx.fillStyle = kart.suitColor;
  ctx.fillRect(-29, -19, 8, 6); ctx.fillRect(-29, 13, 8, 6);
  // Driver: suit torso, arms to the wheel, helmet with visor stripe.
  ctx.fillStyle = kart.suitColor;
  ctx.beginPath(); ctx.ellipse(-4, 0, 11, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = kart.suitColor; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(11, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(11, 6); ctx.stroke();
  ctx.strokeStyle = '#22262e'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(13, 0, 6.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = kart.kartColor;
  ctx.beginPath(); ctx.arc(-3, 0, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(20,26,38,0.9)';
  ctx.beginPath(); ctx.ellipse(2.5, 0, 4.5, 7, 0, -Math.PI / 2, Math.PI / 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-11, -2, 16, 4);
  // Exhausts.
  ctx.fillStyle = '#9aa2ae';
  ctx.fillRect(-27, -8, 7, 4); ctx.fillRect(-27, 4, 7, 4);
  ctx.restore();

  if (kart.shield) {
    ctx.strokeStyle = `rgba(122,216,255,${0.7 + Math.sin(time * 6) * 0.25})`;
    ctx.lineWidth = 3.5;
    ctx.fillStyle = 'rgba(122,216,255,0.13)';
    ctx.beginPath(); ctx.arc(x, y - hop, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (kart.spinT > 0) {
    ctx.fillStyle = '#ffe94a';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦ ✦ ✦', x, y - 44 - hop);
  }
  if (showName && !kart.isPlayer) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = `${kart.position} ${kart.name.split(' ')[0]}`;
    const w = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(12,16,24,0.72)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 58 - hop, w, 19, 6); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, x, y - 44 - hop);
  }
  if (kart.isPlayer) {
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 66 - hop + bob);
    ctx.lineTo(x + 11, y - 66 - hop + bob);
    ctx.lineTo(x, y - 50 - hop + bob);
    ctx.closePath(); ctx.fill();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText('YOU').width + 14;
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 92 - hop + bob, w, 20, 6); ctx.fill();
    ctx.fillStyle = '#14161c';
    ctx.fillText('YOU', x, y - 78 - hop + bob);
  }
  if (kart.item) {
    const item = itemById(kart.item);
    ctx.fillStyle = 'rgba(12,16,24,0.8)';
    ctx.beginPath(); ctx.arc(x + 30, y - 34 - hop, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = item.color; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = item.color;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.icon, x + 30, y - 29 - hop);
  }
}

function drawWeather(ctx, weather, time, cam) {
  ctx.fillStyle = weather.tint;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (weather.rain) {
    ctx.strokeStyle = 'rgba(190,220,250,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((i * 173 + time * 620) % (VIEW_W + 80)) - 40;
      const y = ((i * 311 + time * 980) % (VIEW_H + 60)) - 30;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 17);
    }
    ctx.stroke();
  }
  if (weather.fog) {
    for (let i = 0; i < 7; i++) {
      const x = ((i * 389 + time * 26) % (VIEW_W + 500)) - 250;
      const y = (i * 167) % VIEW_H;
      const g = ctx.createRadialGradient(x, y, 10, x, y, 300);
      g.addColorStop(0, 'rgba(225,235,240,0.34)');
      g.addColorStop(1, 'rgba(225,235,240,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 300, y - 300, 600, 600);
    }
  }
  if (weather.id === 'dust') {
    ctx.fillStyle = 'rgba(232,190,120,0.5)';
    for (let i = 0; i < 90; i++) {
      const x = ((i * 211 + time * 840) % (VIEW_W + 60)) - 30;
      const y = ((i * 149 + Math.sin(time * 2 + i) * 22) % VIEW_H + VIEW_H) % VIEW_H;
      ctx.fillRect(x, y, 9, 2.4);
    }
  }
  // Vignette, stronger at night and in fog.
  const v = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, `rgba(6,8,16,${0.24 + weather.view * 0.55})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// Full world frame for a race.
export function drawRaceWorld(ctx, race, cam, dt) {
  const layout = race.layout;
  drawGround(ctx, layout, cam, race.time);
  drawGate(ctx, layout, cam, race.time);
  drawRoad(ctx, layout, cam, race.time);
  drawDecor(ctx, layout, cam, race.time, race.weather);
  drawPickups(ctx, race, cam, race.time);
  const sorted = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, kart, cam, race.time);
  stepParticles(ctx, dt, cam);
  drawWeather(ctx, race.weather, race.time, cam);
}
