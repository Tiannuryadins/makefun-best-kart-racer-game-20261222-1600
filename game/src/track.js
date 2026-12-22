// track.js — builds a drivable circuit from a catalog card: a closed
// Catmull-Rom centreline sampled into segments, surface zones painted along
// it, named corners graded by curvature, item crates and coin lines laid
// out, and the SHIFT: a second, rebuilt centreline whose apexes have moved.
// Every lap the road morphs to the other variant and the shortcut gate
// opens or closes — the twist the whole game is named for.

import { CIRCUITS, CORNER_NAMES, surfaceById } from './catalog.js';

export const TRACK_HALF_WIDTH = 96;
export const WORLD_SCALE = 1.55;
export const WORLD_W = 2600 * WORLD_SCALE;
export const WORLD_H = 2000 * WORLD_SCALE;
const SAMPLES = 720;

// Small deterministic RNG so a circuit always decorates the same way.
export function seededRandom(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// Chaikin corner-cutting: rounds the sharpest spikes in a circuit card so
// every hairpin is drivable at kart steering lock, twice over.
function chaikin(points, iterations = 2) {
  let pts = points;
  for (let it = 0; it < iterations; it++) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    pts = out;
  }
  return pts;
}

function catmullRom(points, samples) {
  const n = points.length;
  const out = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * n;
    const k = Math.floor(t);
    const f = t - k;
    const p0 = points[(k - 1 + n) % n], p1 = points[k % n];
    const p2 = points[(k + 1) % n], p3 = points[(k + 2) % n];
    const f2 = f * f, f3 = f2 * f;
    const cr = (a, b, c, d) =>
      0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f2 + (-a + 3 * b - 3 * c + d) * f3);
    out.push({ x: cr(p0[0], p1[0], p2[0], p3[0]), y: cr(p0[1], p1[1], p2[1], p3[1]) });
  }
  return out;
}

// The shifted variant: every second control point is pushed along its
// outward normal by the circuit's shift amount, alternating in and out,
// so corners tighten, open and swap character between laps.
function shiftedPoints(card) {
  const pts = card.points;
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return pts.map((p, i) => {
    const dx = p[0] - cx, dy = p[1] - cy;
    const len = Math.hypot(dx, dy) || 1;
    const dir = i % 2 === 0 ? 1 : -0.72;
    const amt = card.shift * dir;
    return [p[0] + (dx / len) * amt, p[1] + (dy / len) * amt];
  });
}

function annotate(samples) {
  const n = samples.length;
  let length = 0;
  for (let i = 0; i < n; i++) {
    const a = samples[i], b = samples[(i + 1) % n];
    a.dx = b.x - a.x; a.dy = b.y - a.y;
    a.seg = Math.hypot(a.dx, a.dy) || 0.0001;
    a.ux = a.dx / a.seg; a.uy = a.dy / a.seg;
    a.nx = -a.uy; a.ny = a.ux;
    a.dist = length;
    length += a.seg;
  }
  for (let i = 0; i < n; i++) {
    const prev = samples[(i - 6 + n) % n], next = samples[(i + 6) % n];
    const dot = Math.max(-1, Math.min(1, prev.ux * next.ux + prev.uy * next.uy));
    samples[i].curve = Math.acos(dot); // radians of heading change nearby
    samples[i].frac = samples[i].dist / length;
  }
  return length;
}

function surfaceAt(card, frac) {
  for (const [id, from, to] of card.zones) {
    if (frac >= from && frac <= to) return surfaceById(id);
  }
  return surfaceById(card.base);
}

// Named corners: the sharpest well-separated bends get names and a par
// speed; the HUD grades every pass S/A/B/C against that par.
function nameCorners(card, samples, rng) {
  const ranked = samples
    .map((s, i) => ({ i, curve: s.curve }))
    .filter((c) => c.curve > 0.20)
    .sort((a, b) => b.curve - a.curve);
  const picked = [];
  for (const c of ranked) {
    if (picked.length >= 6) break;
    if (picked.every((p) => Math.min(Math.abs(p.i - c.i), SAMPLES - Math.abs(p.i - c.i)) > 70)) {
      picked.push(c);
    }
  }
  picked.sort((a, b) => a.i - b.i);
  const nameOffset = Math.floor(rng() * CORNER_NAMES.length);
  return picked.map((c, k) => ({
    index: c.i,
    frac: samples[c.i].frac,
    name: CORNER_NAMES[(nameOffset + k * 4) % CORNER_NAMES.length],
    parSpeed: Math.max(150, 400 - c.curve * 320),
    curve: c.curve,
  }));
}

// Item crates sit in rows across the road; coin lines arc through corners
// so the fast line pays. Both respawn on timers during the race.
function layPickups(samples) {
  const crates = [];
  for (const frac of [0.14, 0.36, 0.58, 0.80]) {
    const s = samples[Math.floor(frac * SAMPLES) % SAMPLES];
    for (const lat of [-52, 0, 52]) {
      crates.push({ x: s.x + s.nx * lat, y: s.y + s.ny * lat, taken: 0, spin: lat });
    }
  }
  const coins = [];
  for (let k = 0; k < 9; k++) {
    const start = Math.floor(((k + 0.5) / 9) * SAMPLES);
    const lat = (k % 3 - 1) * 44;
    for (let j = 0; j < 6; j++) {
      const s = samples[(start + j * 4) % SAMPLES];
      coins.push({ x: s.x + s.nx * lat, y: s.y + s.ny * lat, taken: false, phase: j * 0.6 });
    }
  }
  return { crates, coins };
}

// The shortcut gate: a chord cutting one loop of the circuit. It is a
// gravel causeway that only exists on shifted laps; taking it saves road
// but costs grip, and the gate banner tells you when it is open.
function gatePath(samples, card) {
  const a = samples[Math.floor(card.gate[0] * SAMPLES) % SAMPLES];
  const b = samples[Math.floor(card.gate[1] * SAMPLES) % SAMPLES];
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const bow = Math.sin(t * Math.PI) * 60;
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    pts.push({
      x: a.x + dx * t + (-dy / len) * bow,
      y: a.y + dy * t + (dx / len) * bow,
      mx, my,
    });
  }
  return { points: pts, enterFrac: card.gate[0], exitFrac: card.gate[1] };
}

// Decorations are seeded per circuit: trees, stands, lamps, rocks placed
// clear of the road so screenshots read as a place, not a diagram.
function scatterDecor(card, samples, rng) {
  const decor = [];
  let guard = 0;
  while (decor.length < 240 && guard++ < 4000) {
    const x = 120 + rng() * (WORLD_W - 240), y = 120 + rng() * (WORLD_H - 240);
    let clear = true;
    for (let i = 0; i < SAMPLES; i += 12) {
      const s = samples[i];
      if ((s.x - x) ** 2 + (s.y - y) ** 2 < (TRACK_HALF_WIDTH + 70) ** 2) { clear = false; break; }
    }
    if (!clear) continue;
    const roll = rng();
    decor.push({
      x, y,
      kind: roll < 0.55 ? 'tree' : roll < 0.72 ? 'rock' : roll < 0.86 ? 'lamp' : 'stand',
      size: 14 + rng() * 26,
      hue: rng(),
    });
  }
  return decor;
}

// Build one layout: a circuit card, a direction, and both road variants.
export function buildLayout(circuitId, reverse = false) {
  const card = CIRCUITS.find((c) => c.id === circuitId) || CIRCUITS[0];
  const rng = seededRandom(card.id.split('').reduce((a, ch) => a + ch.charCodeAt(0), 7));
  const scaled = card.points.map(([x, y]) => [x * WORLD_SCALE, y * WORLD_SCALE]);
  const basePts = reverse ? [...scaled].reverse() : scaled;
  const shiftCard = { ...card, points: basePts };
  const variantA = catmullRom(chaikin(basePts), SAMPLES);
  const variantB = catmullRom(chaikin(shiftedPoints(shiftCard)), SAMPLES);
  const lengthA = annotate(variantA);
  annotate(variantB);
  for (const s of variantA) s.surface = surfaceAt(card, s.frac);
  for (const s of variantB) s.surface = surfaceAt(card, s.frac);
  const { crates, coins } = layPickups(variantA);
  return {
    card,
    reverse,
    name: card.name + (reverse ? ' Reverse' : ''),
    variants: [variantA, variantB],
    samples: variantA,          // live centreline; morphs on shift
    length: lengthA,
    corners: nameCorners(card, variantA, rng),
    crates,
    coins,
    gate: gatePath(variantA, card),
    gateOpen: false,
    decor: scatterDecor(card, variantA, rng),
    shiftT: 1,                  // 1 = settled on current variant
    variantIndex: 0,
  };
}

// Start the rebuild: morph the live centreline toward the other variant
// over ~1.6 seconds while the race keeps running on it.
export function beginShift(layout) {
  layout.variantIndex = 1 - layout.variantIndex;
  layout.shiftFrom = layout.samples.map((s) => ({ x: s.x, y: s.y }));
  layout.shiftT = 0;
  layout.gateOpen = layout.variantIndex === 1;
  return layout.gateOpen;
}

export function updateShift(layout, dt) {
  if (layout.shiftT >= 1) return false;
  layout.shiftT = Math.min(1, layout.shiftT + dt / 1.6);
  const t = layout.shiftT;
  const ease = t * t * (3 - 2 * t);
  const target = layout.variants[layout.variantIndex];
  for (let i = 0; i < SAMPLES; i++) {
    const s = layout.samples[i];
    s.x = layout.shiftFrom[i].x + (target[i].x - layout.shiftFrom[i].x) * ease;
    s.y = layout.shiftFrom[i].y + (target[i].y - layout.shiftFrom[i].y) * ease;
  }
  annotate(layout.samples);
  for (const s of layout.samples) s.surface = surfaceAt(layout.card, s.frac);
  return layout.shiftT >= 1;
}

// Nearest centreline sample near a hint index (karts move smoothly, so a
// window search is exact and cheap); falls back to a full scan.
export function nearestSample(layout, x, y, hint = -1) {
  const samples = layout.samples;
  let best = -1, bestD = Infinity;
  const scan = (from, to) => {
    for (let k = from; k <= to; k++) {
      const i = ((k % SAMPLES) + SAMPLES) % SAMPLES;
      const s = samples[i];
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
  };
  if (hint >= 0) scan(hint - 28, hint + 40);
  if (bestD > 260 * 260) { best = -1; bestD = Infinity; scan(0, SAMPLES - 1); }
  const s = samples[best];
  const lateral = (x - s.x) * s.nx + (y - s.y) * s.ny;
  return { index: best, sample: s, lateral, dist: Math.sqrt(bestD) };
}

// A point on the road at a lap fraction and lateral offset — grid slots,
// AI lookahead targets and crate rows all come from here.
export function roadPoint(layout, frac, lateral = 0) {
  const i = ((Math.floor(frac * SAMPLES) % SAMPLES) + SAMPLES) % SAMPLES;
  const s = layout.samples[i];
  return { x: s.x + s.nx * lateral, y: s.y + s.ny * lateral, heading: Math.atan2(s.uy, s.ux), sample: s, index: i };
}

// Is a kart on the shortcut causeway right now?
export function onGate(layout, x, y) {
  if (!layout.gateOpen) return false;
  for (const p of layout.gate.points) {
    if ((p.x - x) ** 2 + (p.y - y) ** 2 < 98 * 98) return true;
  }
  return false;
}
