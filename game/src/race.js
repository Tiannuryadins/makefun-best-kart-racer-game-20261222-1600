// race.js — the race director: grid, countdown, laps, timing beams that
// bank drift, corner grades, item crates with comeback odds, projectiles,
// the lap SHIFT that rebuilds the circuit, positions, finish order,
// championship points and the medal wall.

import {
  CHAMPIONSHIP, ITEMS, MEDALS, POINTS_TABLE, RIVALS, PLAYER_STYLE,
  CIRCUITS, weatherById,
} from './catalog.js';
import { buildLayout, beginShift, updateShift, roadPoint } from './track.js';
import {
  BANK_BEAMS, makeKart, stepKart, bankAtBeam, hitKart,
  updateSlipstream, collideKarts,
} from './kart.js';
import { attachDriver, driveRival } from './ai.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Comeback-weighted item draw: the further back, the heavier the help.
export function drawItem(position, fieldSize) {
  const back = (position - 1) / Math.max(1, fieldSize - 1); // 0 leader .. 1 last
  const weights = {
    ember: 2 + back * 5,
    firefly: 0.6 + back * 4.2,
    tar: 2.4 - back * 1.2,
    bubble: 2.2 - back * 0.6,
    spring: 1.4 + back * 1.6,
    bell: 1.2 + back * 2.0,
  };
  let total = 0;
  for (const item of ITEMS) total += weights[item.id];
  let roll = Math.random() * total;
  for (const item of ITEMS) {
    roll -= weights[item.id];
    if (roll <= 0) return item.id;
  }
  return 'ember';
}

export class Race {
  constructor({ circuitId, reverse, weatherId, laps, upgrades, playerGrid = 8 }) {
    this.layout = buildLayout(circuitId, reverse);
    this.weather = weatherById(weatherId);
    this.lapsTotal = laps;
    this.phase = 'countdown'; // countdown | race | finished
    this.countdown = 3.6;
    this.time = 0;
    this.events = [];
    this.projectiles = [];
    this.slicks = [];
    this.banner = null;
    this.shiftCount = 0;
    this.finishOrder = [];

    this.player = makeKart(PLAYER_STYLE, true, upgrades);
    this.karts = [this.player];
    for (const rival of RIVALS) {
      const kart = makeKart(rival, false, {});
      attachDriver(kart, rival);
      this.karts.push(kart);
    }
    // Grid: two columns behind the line, player in their slot.
    const order = [...this.karts.filter((k) => !k.isPlayer)];
    order.splice(playerGrid - 1, 0, this.player);
    order.forEach((kart, i) => {
      const row = Math.floor(i / 2);
      const col = i % 2 === 0 ? -46 : 46;
      const slot = roadPoint(this.layout, 1 - (row + 1) * 0.0105, col);
      kart.x = slot.x; kart.y = slot.y; kart.heading = slot.heading;
      kart.sampleIndex = slot.index;
      kart.progress = slot.sample.frac;
      kart.position = i + 1;
      kart.startPosition = i + 1;
      kart.lap = 1;
      kart.raceDist = -row * 60;
      kart.prevFrac = kart.progress;
    });
    this.player.startPosition = playerGrid;
  }

  get world() {
    return { layout: this.layout, weather: this.weather, time: this.time, events: this.events };
  }

  useItem(kart) {
    if (!kart.item || kart.itemCooldown > 0 || this.phase !== 'race') return;
    const id = kart.item;
    kart.item = null;
    kart.itemCooldown = 0.8;
    const fx = Math.cos(kart.heading), fy = Math.sin(kart.heading);
    if (id === 'ember') {
      kart.boostT = Math.max(kart.boostT, 1.5);
      kart.boostPower = Math.max(kart.boostPower, 300);
    } else if (id === 'bubble') {
      kart.shield = true;
    } else if (id === 'spring') {
      kart.hopT = 0.55;
      kart.boostT = Math.max(kart.boostT, 0.7);
      kart.boostPower = Math.max(kart.boostPower, 210);
    } else if (id === 'bell') {
      kart.magnetT = 5;
      for (const coin of this.layout.coins) {
        if (!coin.taken && Math.hypot(coin.x - kart.x, coin.y - kart.y) < 340) {
          coin.taken = true; kart.coins += 1;
        }
      }
    } else if (id === 'tar') {
      this.slicks.push({ x: kart.x - fx * 44, y: kart.y - fy * 44, life: 14, owner: kart });
    } else if (id === 'firefly') {
      const target = this.karts
        .filter((o) => o !== kart && !o.finished && o.raceDist > kart.raceDist)
        .sort((a, b) => a.raceDist - b.raceDist)[0] || null;
      this.projectiles.push({
        x: kart.x + fx * 30, y: kart.y + fy * 30,
        vx: fx * 620, vy: fy * 620, life: 5, owner: kart, target,
      });
    }
    this.events.push({ type: 'itemUsed', kart, item: id });
  }

  step(playerInput, dt) {
    this.events.length = 0;
    if (this.phase === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.phase = 'race';
        this.events.push({ type: 'go' });
      }
      return;
    }
    if (this.phase === 'finished') return;
    this.time += dt;
    const world = this.world;

    updateShift(this.layout, dt);

    for (const kart of this.karts) {
      kart.ghostT = Math.max(0, (kart.ghostT || 0) - dt);
      if (kart.finished) {
        stepKart(kart, { throttle: 0.35, steer: 0, drift: false }, dt, world);
        continue;
      }
      const input = kart.isPlayer ? playerInput : driveRival(kart, this, dt);
      // Reset-to-track: a kart buried nose-first for 2.5s while its driver
      // is on the throttle is placed back on the racing surface.
      if (Math.abs(kart.speed) < 32 && input.throttle > 0 && kart.spinT <= 0) {
        kart.stuckT = (kart.stuckT || 0) + dt;
        if (kart.stuckT > 2.5) {
          const s = this.layout.samples[kart.sampleIndex];
          kart.x = s.x; kart.y = s.y;
          kart.heading = Math.atan2(s.uy, s.ux);
          kart.vx = s.ux * 120; kart.vy = s.uy * 120;
          kart.stuckT = 0;
          this.events.push({ type: 'reset', kart });
        }
      } else {
        kart.stuckT = 0;
      }
      // Progress watchdog for AI drivers: creeping along a barrier at
      // walking pace never trips the standstill reset, so watch distance.
      if (kart.ai && !kart.finished) {
        kart.watchT = (kart.watchT || 0) + dt;
        if (kart.watchT > 5) {
          if (kart.raceDist - (kart.watchDist ?? kart.raceDist) < 380 && this.time > 6) {
            const s = this.layout.samples[kart.sampleIndex];
            const offset = ((kart.id % 5) - 2) * 34;
            kart.x = s.x + s.nx * offset; kart.y = s.y + s.ny * offset;
            kart.heading = Math.atan2(s.uy, s.ux);
            kart.vx = s.ux * 70; kart.vy = s.uy * 70;
            kart.ghostT = 2.5;
            this.events.push({ type: 'reset', kart });
          }
          kart.watchT = 0;
          kart.watchDist = kart.raceDist;
        }
      }
      if (kart.isPlayer && playerInput.useItem) this.useItem(kart);
      const before = kart.progress;
      stepKart(kart, input, dt, world);
      this.trackProgress(kart, before);
    }
    collideKarts(this.karts);
    for (const kart of this.karts) updateSlipstream(kart, this.karts, dt, world);
    this.stepPickups(dt);
    this.stepProjectiles(dt);
    this.rankKarts();
  }

  // Lap counting, beams, corner grades and the SHIFT trigger all hang off
  // how far around the lap each kart has travelled.
  trackProgress(kart, before) {
    let delta = kart.progress - before;
    if (delta < -0.5) delta += 1;
    if (delta > 0.5) delta -= 1;
    // Clamp to physically plausible travel so a nearest-sample jump near
    // a parallel branch cannot inflate race distance (and the gap readout).
    const maxDelta = (Math.abs(kart.speed) * 1.18 + 40) / 60 / this.layout.length + 0.0008;
    delta = clamp(delta, -maxDelta, maxDelta);
    kart.raceDist += delta * this.layout.length;

    const beam = Math.floor(kart.progress * BANK_BEAMS) % BANK_BEAMS;
    if (beam !== kart.lastBeam && kart.lastBeam !== -1 && delta > 0) {
      bankAtBeam(kart, this.world);
    }
    kart.lastBeam = beam;

    // Corner grades for the player: speed through the named apex vs par.
    if (kart.isPlayer) {
      for (let i = 0; i < this.layout.corners.length; i++) {
        const corner = this.layout.corners[i];
        const near = Math.abs(kart.progress - corner.frac);
        if (near < 0.004 && kart.lastCorner !== i) {
          kart.lastCorner = i;
          const ratio = Math.max(0, kart.speed) / corner.parSpeed;
          const grade = ratio >= 1.06 ? 'S' : ratio >= 0.92 ? 'A' : ratio >= 0.76 ? 'B' : 'C';
          if (grade === 'S') kart.sCorners += 1;
          kart.cornerGrades.push({ corner: corner.name, grade, lap: kart.lap });
          this.events.push({ type: 'cornerGrade', kart, corner, grade });
        }
      }
    }

    if (kart.onGate && !kart.wasOnGate) kart.shortcuts += 1;
    kart.wasOnGate = kart.onGate;

    // Crossing the line. The first crossing is the start itself (the grid
    // sits behind the line); only later crossings complete a lap.
    if (before > 0.9 && kart.progress < 0.1 && delta > 0) {
      if (!kart.crossedStart) {
        kart.crossedStart = true;
        return;
      }
      kart.lap += 1;
      if (kart.lap > this.lapsTotal && !kart.finished) {
        kart.finished = true;
        kart.finishTime = this.time;
        this.finishOrder.push(kart);
        this.events.push({ type: 'finish', kart, place: this.finishOrder.length });
        if (kart.isPlayer) this.phase = 'finished';
      } else if (kart.isPlayer && kart.lap <= this.lapsTotal) {
        // THE SHIFT: the circuit rebuilds itself under the whole field.
        const gateOpen = beginShift(this.layout);
        this.shiftCount += 1;
        this.banner = {
          text: gateOpen ? 'CIRCUIT SHIFTED — GATE OPEN' : 'CIRCUIT SHIFTED — GATE CLOSED',
          sub: `Lap ${kart.lap} of ${this.lapsTotal} · the road you learned is gone`,
          t: 3.2,
        };
        this.events.push({ type: 'shift', gateOpen, lap: kart.lap });
        for (const crate of this.layout.crates) crate.taken = 0;
      }
      if (kart.isPlayer) this.events.push({ type: 'lap', kart, lap: kart.lap });
    }
    if (this.banner) {
      this.banner.t -= 1 / 60;
      if (this.banner.t <= 0) this.banner = null;
    }
  }

  stepPickups(dt) {
    const world = this.world;
    for (const crate of this.layout.crates) {
      if (crate.taken > 0) crate.taken = Math.max(0, crate.taken - dt);
    }
    for (const kart of this.karts) {
      if (kart.finished) continue;
      if (!kart.item) {
        for (const crate of this.layout.crates) {
          if (crate.taken > 0) continue;
          if (Math.hypot(crate.x - kart.x, crate.y - kart.y) < 40) {
            crate.taken = 6;
            kart.item = drawItem(kart.position, this.karts.length);
            this.events.push({ type: 'itemPickup', kart, item: kart.item });
            break;
          }
        }
      }
      const magnetR = kart.magnetT > 0 ? 150 : (kart.isPlayer ? 46 + (kart.upgrades.magnet || 0) * 30 : 40);
      for (const coin of this.layout.coins) {
        if (coin.taken) continue;
        if (Math.hypot(coin.x - kart.x, coin.y - kart.y) < magnetR) {
          coin.taken = true;
          kart.coins += 1;
          if (kart.isPlayer) this.events.push({ type: 'coin', kart });
        }
      }
    }
    // Tar slicks.
    for (const slick of this.slicks) slick.life -= dt;
    this.slicks = this.slicks.filter((s) => s.life > 0);
    for (const kart of this.karts) {
      for (const slick of this.slicks) {
        if (slick.owner === kart) continue;
        if (Math.hypot(slick.x - kart.x, slick.y - kart.y) < 34) {
          if (hitKart(kart, world, slick.owner)) slick.life = 0;
        }
      }
    }
  }

  stepProjectiles(dt) {
    const world = this.world;
    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.target && !p.target.finished) {
        const want = Math.atan2(p.target.y - p.y, p.target.x - p.x);
        const cur = Math.atan2(p.vy, p.vx);
        let diff = (want - cur) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        const turn = clamp(diff, -3.4 * dt, 3.4 * dt);
        const speed = Math.min(760, Math.hypot(p.vx, p.vy) + 500 * dt);
        p.vx = Math.cos(cur + turn) * speed;
        p.vy = Math.sin(cur + turn) * speed;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      for (const kart of this.karts) {
        if (kart === p.owner || kart.finished) continue;
        if (Math.hypot(kart.x - p.x, kart.y - p.y) < 36) {
          hitKart(kart, world, p.owner);
          p.life = 0;
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0);
  }

  rankKarts() {
    const sorted = [...this.karts].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.raceDist - a.raceDist;
    });
    sorted.forEach((kart, i) => {
      kart.position = i + 1;
      if (kart.isPlayer) {
        kart.bestGain = Math.max(kart.bestGain, kart.startPosition - kart.position);
      }
    });
    this.standings = sorted;
  }

  // Final classification once the player crosses: unfinished rivals are
  // placed by distance, photo-finish flagged inside 1.2 seconds.
  results() {
    this.rankKarts();
    const rows = this.standings.map((kart, i) => ({
      position: i + 1,
      name: kart.name,
      isPlayer: kart.isPlayer,
      time: kart.finished ? kart.finishTime : null,
      gap: kart.finished && this.finishOrder[0]
        ? kart.finishTime - this.finishOrder[0].finishTime : null,
      points: POINTS_TABLE[i] || 0,
      coins: kart.coins,
    }));
    const p = this.player;
    const ahead = rows[p.position - 2];
    const record = {
      position: p.position,
      spins: p.spins, banked: p.banked, bestGain: p.bestGain,
      itemHits: p.itemHits, slipSeconds: p.slipSeconds,
      shortcuts: p.shortcuts, sCorners: p.sCorners, coins: p.coins,
      photoFinish: !!(ahead && ahead.gap !== null && p.finished &&
        Math.abs((p.finishTime - (this.finishOrder[0]?.finishTime || 0)) - ahead.gap) < 1.2),
    };
    const medals = MEDALS.filter((m) => m.test(record));
    return { rows, record, medals, cornerGrades: p.cornerGrades };
  }
}

// ------------------------------------------------------------ championship
export class Championship {
  constructor() {
    this.round = 0;               // next race index
    this.points = new Map();      // name -> points
    this.wins = new Map();
    this.coins = 120;             // starting purse for the garage
    this.upgrades = {};
    this.medalsWon = new Set();   // "round:medalId"
    this.history = [];
    for (const rival of RIVALS) { this.points.set(rival.name, 0); this.wins.set(rival.name, 0); }
    this.points.set(PLAYER_STYLE.name, 0);
    this.wins.set(PLAYER_STYLE.name, 0);
  }

  get card() { return CHAMPIONSHIP[this.round]; }
  get circuit() { return CIRCUITS.find((c) => c.id === this.card.circuitId); }
  get done() { return this.round >= CHAMPIONSHIP.length; }

  recordRace(results) {
    for (const row of results.rows) {
      this.points.set(row.name, (this.points.get(row.name) || 0) + row.points);
      if (row.position === 1) this.wins.set(row.name, (this.wins.get(row.name) || 0) + 1);
    }
    for (const medal of results.medals) this.medalsWon.add(`${this.round}:${medal.id}`);
    this.coins += results.record.coins + (results.rows.find((r) => r.isPlayer)?.points || 0) * 2;
    this.history.push({ round: this.round, position: results.record.position });
    this.round += 1;
  }

  table() {
    return [...this.points.entries()]
      .map(([name, points]) => ({ name, points, wins: this.wins.get(name) || 0, isPlayer: name === PLAYER_STYLE.name }))
      .sort((a, b) => b.points - a.points || b.wins - a.wins);
  }

  playerRank() {
    return this.table().findIndex((r) => r.isPlayer) + 1;
  }
}
