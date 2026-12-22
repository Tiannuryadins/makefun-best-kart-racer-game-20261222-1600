// kart.js — one kart's body and the rules that move it: arcade physics
// with per-surface grip, the drift bank (charge a drift, then BANK it by
// crossing the next timing beam clean — spin or wall-tap and the bank
// burns), slipstream tow, item effects, spins and boosts.

import { TRACK_HALF_WIDTH, nearestSample, onGate } from './track.js';
import { surfaceById } from './catalog.js';

export const BANK_BEAMS = 8; // timing beams per lap; crossing one banks drift

let kartSeq = 0;
export function makeKart(style, isPlayer, upgrades = {}) {
  return {
    id: kartSeq++,
    name: style.name, tag: style.tag || '',
    kartColor: style.kart, suitColor: style.suit,
    isPlayer,
    x: 0, y: 0, vx: 0, vy: 0, heading: 0, steerVis: 0,
    speed: 0, sampleIndex: 0, lateral: 0, surface: surfaceById('tarmac'),
    offRoad: false, onGate: false,
    lap: 1, progress: 0, raceDist: 0, position: 12, finished: false, finishTime: 0,
    drift: 0, drifting: false, driftDir: 0, bank: 0, bankTier: 0,
    boostT: 0, boostPower: 0, spinT: 0, hopT: 0, shield: false, magnetT: 0,
    item: null, itemCooldown: 0,
    coins: 0, spins: 0, banked: 0, itemHits: 0, slipSeconds: 0,
    shortcuts: 0, sCorners: 0, bestGain: 0, startPosition: 12,
    slipT: 0, slipTarget: null, rumble: 0, smoke: 0,
    cornerGrades: [], lastBeam: -1, lastCorner: -1,
    upgrades,
    ai: null,
  };
}

// Stat block after garage upgrades (player) or personality (rivals).
export function kartStats(kart) {
  const u = kart.upgrades || {};
  const skill = kart.ai ? kart.ai.skill : 1;
  return {
    topSpeed: (470 + (u.engine || 0) * 22) * (kart.isPlayer ? 1 : 0.90 + skill * 0.13),
    accel: 330 + (u.engine || 0) * 26,
    grip: 1 + (u.tyres || 0) * 0.09,
    driftRate: 1 + (u.vanes || 0) * 0.28,
    boostTime: 1 + (u.tank || 0) * 0.35,
    spinRecover: 1 - (u.armour || 0) * 0.18,
    magnetR: 46 + (u.magnet || 0) * 30,
    slipPower: 1 + (u.fin || 0) * 0.4,
    weatherResist: (u.rainkit || 0) * 0.3,
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function angleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// input: {throttle -1..1, steer -1..1, drift bool}
// world: {layout, weather, time, events[]}
export function stepKart(kart, input, dt, world) {
  const stats = kartStats(kart);
  const near = nearestSample(world.layout, kart.x, kart.y, kart.sampleIndex);
  kart.sampleIndex = near.index;
  kart.lateral = near.lateral;
  kart.onGate = onGate(world.layout, kart.x, kart.y);
  kart.offRoad = Math.abs(near.lateral) > TRACK_HALF_WIDTH && !kart.onGate;
  kart.surface = kart.onGate ? surfaceById('gravel') : near.sample.surface;

  const weatherGrip = 1 - (1 - world.weather.gripMul) * (1 - stats.weatherResist);
  const grip = kart.surface.grip * weatherGrip * stats.grip;

  kart.boostT = Math.max(0, kart.boostT - dt);
  kart.spinT = Math.max(0, kart.spinT - dt);
  kart.hopT = Math.max(0, kart.hopT - dt);
  kart.magnetT = Math.max(0, kart.magnetT - dt);
  kart.itemCooldown = Math.max(0, kart.itemCooldown - dt);

  const fx = Math.cos(kart.heading), fy = Math.sin(kart.heading);
  let fSpeed = kart.vx * fx + kart.vy * fy;
  let lSpeed = -kart.vx * fy + kart.vy * fx;
  kart.speed = fSpeed;

  if (kart.spinT > 0) {
    kart.heading += dt * 11 * kart.spinDir;
    fSpeed *= Math.pow(0.12, dt);
    lSpeed *= Math.pow(0.12, dt);
    kart.drifting = false;
  } else {
    // Steering bites harder with grip and at mid speed; drift loosens it.
    const speedFactor = clamp(Math.abs(fSpeed) / 240, 0, 1);
    const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && fSpeed > 190;
    if (wantDrift && !kart.drifting) {
      kart.drifting = true;
      kart.driftDir = Math.sign(input.steer);
    }
    if (!input.drift || fSpeed < 130) {
      if (kart.drifting && kart.drift > 0.25) {
        // Releasing a charged drift spends a slice as mini-boost; the rest
        // stays in the bank until the next beam — or burns if you spin.
        kart.boostT = Math.max(kart.boostT, 0.35 + kart.drift * 0.4);
        kart.boostPower = Math.max(kart.boostPower, 150 + kart.drift * 120);
        world.events.push({ type: 'driftRelease', kart, amount: kart.drift });
      }
      kart.drifting = false;
      kart.drift = Math.max(0, kart.drift - dt * 2.2);
    }
    const turnRate = (kart.drifting ? 2.55 : 2.05) * (0.55 + grip * 0.55);
    kart.heading += input.steer * turnRate * speedFactor * dt * (fSpeed < 0 ? -1 : 1);
    kart.steerVis = angleLerp(kart.steerVis, input.steer, dt * 10);

    if (kart.drifting) {
      const charge = dt * 0.9 * kart.surface.driftGain * stats.driftRate *
        clamp(Math.abs(lSpeed) / 160, 0.4, 1.6);
      kart.drift = clamp(kart.drift + charge, 0, 2);
      kart.bank = clamp(kart.bank + charge, 0, 2);
      kart.bankTier = kart.bank >= 1.3 ? 3 : kart.bank >= 0.75 ? 2 : kart.bank >= 0.3 ? 1 : 0;
      kart.smoke = 1;
    } else {
      kart.smoke = Math.max(0, kart.smoke - dt * 3);
    }

    // Engine, brake, reverse.
    const top = stats.topSpeed + (kart.boostT > 0 ? kart.boostPower : 0) +
      (kart.slipT > 0.4 ? 46 * stats.slipPower : 0);
    if (input.throttle > 0) {
      fSpeed += stats.accel * input.throttle * dt * clamp(1 - fSpeed / (top * 1.25), 0, 1);
      if (kart.boostT > 0) fSpeed += 420 * dt;
    } else if (input.throttle < 0) {
      fSpeed += (fSpeed > 30 ? -620 : -240) * dt;
    }
    fSpeed = clamp(fSpeed, -150, top + 130);
  }

  // Lateral grip kills sideways slide; low grip (frost, monsoon) lets it run.
  const lateralKill = kart.drifting ? 1.7 : 7.5 * grip;
  lSpeed *= Math.exp(-lateralKill * dt);
  // Rolling drag from the surface, plus heavy drag off-road.
  const drag = kart.surface.drag + (kart.offRoad ? 1.15 : 0) + (kart.drifting ? 0.12 : 0);
  fSpeed *= Math.exp(-drag * dt);
  if (kart.offRoad && fSpeed > 215) fSpeed = Math.max(215, fSpeed - 520 * dt);

  // Dust Gale shoves everyone sideways in gusts.
  if (world.weather.wind > 0) {
    const gust = Math.sin(world.time * 0.7 + kart.id) * world.weather.wind * 26;
    kart.vx += -fy * gust * dt;
    kart.vy += fx * gust * dt;
  }

  const nfx = Math.cos(kart.heading), nfy = Math.sin(kart.heading);
  kart.vx = nfx * fSpeed - nfy * lSpeed;
  kart.vy = nfy * fSpeed + nfx * lSpeed;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.rumble = kart.offRoad ? 1 : kart.surface.rumble * clamp(Math.abs(fSpeed) / 420, 0, 1);

  // Soft barrier: the verge pushes back before the scenery does.
  const after = nearestSample(world.layout, kart.x, kart.y, kart.sampleIndex);
  if (Math.abs(after.lateral) > TRACK_HALF_WIDTH + 170 && !onGate(world.layout, kart.x, kart.y)) {
    const s = after.sample;
    const sign = Math.sign(after.lateral);
    kart.x = s.x + s.nx * sign * (TRACK_HALF_WIDTH + 170);
    kart.y = s.y + s.ny * sign * (TRACK_HALF_WIDTH + 170);
    if (Math.abs(fSpeed) > 300 && kart.bank > 0.1) burnBank(kart, world, 'wall');
    // Slide along the barrier: kill only the outward velocity component.
    const vn = (kart.vx * s.nx + kart.vy * s.ny) * sign;
    if (vn > 0) {
      kart.vx -= s.nx * sign * vn * 1.15;
      kart.vy -= s.ny * sign * vn * 1.15;
    }
    kart.vx *= 0.82; kart.vy *= 0.82;
    if (world.time - (kart.lastWallTap || -9) > 0.8) {
      kart.lastWallTap = world.time;
      world.events.push({ type: 'wallTap', kart });
    }
  }
  kart.sampleIndex = after.index;
  kart.progress = after.sample.frac;
  return after;
}

// The bank burns: spin, hard wall tap. This is the risk half of the twist.
export function burnBank(kart, world, why) {
  if (kart.bank <= 0.05) return;
  world.events.push({ type: 'bankBurned', kart, amount: kart.bank, why });
  kart.bank = 0;
  kart.bankTier = 0;
}

// Crossing a timing beam clean banks the drift: tiered boost + coins.
export function bankAtBeam(kart, world) {
  if (kart.bankTier === 0) { kart.bank = 0; return; }
  const tier = kart.bankTier;
  const stats = kartStats(kart);
  kart.boostT = Math.max(kart.boostT, (0.7 + tier * 0.55) * stats.boostTime);
  kart.boostPower = Math.max(kart.boostPower, 170 + tier * 85);
  kart.coins += tier * 2;
  kart.banked += 1;
  world.events.push({ type: 'banked', kart, tier });
  kart.bank = 0;
  kart.bankTier = 0;
  kart.drift = 0;
}

// A hit spins you exactly once — unless the bubble eats it.
export function hitKart(kart, world, source) {
  if (kart.finished || kart.spinT > 0 || kart.hopT > 0.12) return false;
  if (kart.shield) {
    kart.shield = false;
    world.events.push({ type: 'shieldPop', kart });
    return false;
  }
  const stats = kartStats(kart);
  kart.spinT = 1.15 * stats.spinRecover;
  kart.spinDir = kart.id % 2 === 0 ? 1 : -1;
  kart.spins += 1;
  burnBank(kart, world, 'spin');
  if (source) source.itemHits += 1;
  world.events.push({ type: 'spin', kart, source });
  return true;
}

// Slipstream: sit in the tow cone behind a rival and the fin pays you.
export function updateSlipstream(kart, karts, dt, world) {
  kart.slipTarget = null;
  kart.slipCooldown = Math.max(0, (kart.slipCooldown || 0) - dt);
  if (kart.spinT > 0) { kart.slipT = 0; return; }
  const fx = Math.cos(kart.heading), fy = Math.sin(kart.heading);
  for (const other of karts) {
    if (other === kart || other.finished) continue;
    const dx = other.x - kart.x, dy = other.y - kart.y;
    const ahead = dx * fx + dy * fy;
    const side = Math.abs(-dx * fy + dy * fx);
    if (ahead > 46 && ahead < 190 && side < 40 && kart.speed > 240) {
      kart.slipTarget = other;
      break;
    }
  }
  if (kart.slipTarget) {
    const before = kart.slipT;
    kart.slipT += dt;
    kart.slipSeconds += dt;
    if (before < 1.2 && kart.slipT >= 1.2 && kart.slipCooldown <= 0) {
      kart.slipT = 0;
      kart.slipCooldown = 4;
      kart.boostT = Math.max(kart.boostT, 0.8);
      kart.boostPower = Math.max(kart.boostPower, 190);
      world.events.push({ type: 'slipBoost', kart });
    }
  } else {
    kart.slipT = Math.max(0, kart.slipT - dt * 2);
  }
}

// Kart-on-kart: gentle shoving, no physics explosions.
export function collideKarts(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      if (a.ghostT > 0 || b.ghostT > 0) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 34 * 34 || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = (34 - d) / 2;
      const ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push;
      b.x += ux * push; b.y += uy * push;
      const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (rel < 0) {
        a.vx += ux * rel * 0.4; a.vy += uy * rel * 0.4;
        b.vx -= ux * rel * 0.4; b.vy -= uy * rel * 0.4;
      }
    }
  }
}
