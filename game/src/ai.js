// ai.js — the 11 named rivals. Each drives the racing line with their own
// lateral habit, brakes by nerve, drifts the sharp corners to feed their
// own bank, takes the shortcut gate when it opens (Suki always does),
// and spends items by spite. Mild rubber-banding keeps the pack honest
// without ever teleporting anyone.

import { TRACK_HALF_WIDTH, roadPoint } from './track.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function attachDriver(kart, rival) {
  kart.ai = {
    skill: rival.skill, nerve: rival.nerve, spite: rival.spite,
    line: rival.line, wobble: Math.random() * Math.PI * 2,
    itemTimer: 2 + Math.random() * 4, gateBias: rival.name === 'SUKI AMARI' ? 1 : 0.45,
  };
}

// Produce this frame's input for a rival kart.
export function driveRival(kart, race, dt) {
  const ai = kart.ai;
  // Anti-stuck: if the nose is buried in the verge, back out and re-aim.
  if (Math.abs(kart.speed) < 45 && race.phase === 'race' && kart.spinT <= 0) {
    ai.stuckT = (ai.stuckT || 0) + dt;
  } else {
    ai.stuckT = 0;
  }
  if (ai.stuckT > 0.9) ai.reverseT = 0.75;
  if (ai.reverseT > 0) {
    ai.reverseT -= dt;
    ai.stuckT = 0;
    return { throttle: -1, steer: kart.lateral > 0 ? 1 : -1, drift: false };
  }
  const layout = race.layout;
  const speed = Math.max(0, kart.speed);
  const lookahead = (72 + speed * 0.19) / layout.length;

  // Aim at a point up the road, offset by personality; when the gate is
  // open and the entry is near, aim through the causeway instead.
  let targetFrac = kart.progress + lookahead;
  let lateral = ai.line * (TRACK_HALF_WIDTH - 34) + Math.sin(race.time * 0.5 + ai.wobble) * 14;
  if (Math.abs(kart.lateral) > TRACK_HALF_WIDTH - 10) lateral = 0; // rejoin first
  const gate = layout.gate;
  const toGate = ((gate.enterFrac - kart.progress) % 1 + 1) % 1;
  const inGateZone = kart.progress > gate.enterFrac - 0.06 && kart.progress < gate.exitFrac;
  if (layout.gateOpen && inGateZone && (kart.onGate || ai.gateBias > Math.sin(ai.wobble) * 0.5)) {
    // Follow the causeway point by point until the exit rejoins the road.
    let nearest = 0, bestD = Infinity;
    gate.points.forEach((pt, i) => {
      const d = (pt.x - kart.x) ** 2 + (pt.y - kart.y) ** 2;
      if (d < bestD) { bestD = d; nearest = i; }
    });
    const aim = gate.points[Math.min(nearest + 7, gate.points.length - 1)];
    const input = steerToward(kart, aim.x, aim.y, 1);
    input.drift = false;
    return input;
  }
  const target = roadPoint(layout, targetFrac, lateral);

  // Corner speed from curvature ahead; nerve decides how brave the brake is.
  let worstCurve = 0;
  const samples = layout.samples;
  const spacing = layout.length / samples.length;
  let cornerSpeed = 560;
  for (let k = 6; k < 96; k += 6) {
    const curve = samples[(kart.sampleIndex + k) % samples.length].curve;
    worstCurve = Math.max(worstCurve, curve);
    // Radius from curvature, speed from lateral grip, then allow braking
    // distance so the kart slows before the apex, not at it.
    const apexSpeed = Math.sqrt(43000 / Math.max(curve, 0.08)) * (0.86 + ai.nerve * 0.22);
    const allowed = Math.sqrt(apexSpeed * apexSpeed + 2 * 400 * k * spacing);
    cornerSpeed = Math.min(cornerSpeed, allowed);
  }
  cornerSpeed = clamp(cornerSpeed, 165, 560);
  // Rubber-band: a touch of pace when far behind the player, none when ahead.
  const gap = race.player.raceDist - kart.raceDist;
  const band = clamp(gap / 4200, -0.09, 0.10);
  const gripHere = kart.surface.grip * race.weather.gripMul;
  const wanted = cornerSpeed * (0.92 + ai.skill * 0.14 + band) * (0.78 + gripHere * 0.24);

  // Traffic sense: veer away from karts close ahead and lift off in a jam
  // so the pack flows instead of locking nose-to-tail.
  let avoidX = 0, avoidY = 0, jammed = false;
  for (const other of race.karts) {
    if (other === kart) continue;
    const dx = kart.x - other.x, dy = kart.y - other.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < 110 * 110 && d2 > 1) {
      const d = Math.sqrt(d2);
      const push = (110 - d) / 110;
      avoidX += (dx / d) * push * 90;
      avoidY += (dy / d) * push * 90;
      if (d < 58) jammed = true;
    }
  }
  // Stanley steering: aim along the road tangent ahead, corrected for
  // lateral error — stable through hairpins where point-chasing orbits.
  const lookSamples = Math.max(6, Math.round((72 + speed * 0.19) / (layout.length / layout.samples.length)));
  const aheadSample = layout.samples[(kart.sampleIndex + lookSamples) % layout.samples.length];
  const tangentAngle = Math.atan2(aheadSample.uy, aheadSample.ux);
  const lateralError = kart.lateral - lateral;
  const desiredHeading = tangentAngle - Math.atan2(lateralError, 130)
    + Math.atan2(avoidY, 400) * 0.4;
  let headingDiffSigned = (desiredHeading - kart.heading) % (Math.PI * 2);
  if (headingDiffSigned > Math.PI) headingDiffSigned -= Math.PI * 2;
  if (headingDiffSigned < -Math.PI) headingDiffSigned += Math.PI * 2;
  const headingDiff = Math.abs(headingDiffSigned);
  const input = {
    throttle: jammed && speed > 230 ? -0.4 : speed < wanted ? 1 : -0.55,
    steer: clamp(headingDiffSigned * 2.1, -1, 1),
    drift: false,
  };
  if (headingDiff > 1.25 && speed > 260) input.throttle = -0.45;
  if (headingDiff > 1.6) input.throttle = speed > 150 ? -0.85 : 0.4;
  // Drift the sharp ones to charge the bank, release on the straight.
  input.drift = worstCurve > 0.33 && speed > 230 && Math.abs(input.steer) > 0.30;
  if (kart.spinT > 0) { input.throttle = 0; input.drift = false; }

  // Spend items: fireflies at the kart ahead, tar when chased, boost on straights.
  ai.itemTimer -= dt;
  if (kart.item && ai.itemTimer <= 0 && race.phase === 'race') {
    const ahead = race.karts.some((o) => o !== kart && !o.finished &&
      o.raceDist > kart.raceDist && o.raceDist - kart.raceDist < 700);
    const behind = race.karts.some((o) => o !== kart && !o.finished &&
      kart.raceDist - o.raceDist > 0 && kart.raceDist - o.raceDist < 500);
    const use =
      (kart.item === 'firefly' && ahead) ||
      (kart.item === 'tar' && behind) ||
      (kart.item === 'ember' && worstCurve < 0.25) ||
      kart.item === 'bubble' || kart.item === 'spring' || kart.item === 'bell';
    if (use && Math.random() < 0.35 + ai.spite * 0.6) {
      race.useItem(kart);
      ai.itemTimer = 3 + Math.random() * 5;
    } else {
      ai.itemTimer = 0.6;
    }
  }
  return input;
}

function steerToward(kart, x, y, throttle) {
  const want = Math.atan2(y - kart.y, x - kart.x);
  let diff = (want - kart.heading) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return {
    throttle,
    steer: clamp(diff * 1.9, -1, 1),
    drift: false,
  };
}
