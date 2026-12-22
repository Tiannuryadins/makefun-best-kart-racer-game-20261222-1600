// main.js — boot and state machine for SHIFTLINE GRAND PRIX:
// title -> calendar / garage -> race -> results -> garage, with pause,
// quick race, event toasts, particles and sound wired to race events.
// Also hosts the screenshot staging (?shot=grid|drift|garage|results),
// which fast-forwards real races with an autopilot so every screenshot
// is a true render of the game's own simulation.

import { CIRCUITS, UPGRADES } from './catalog.js';
import { Race, Championship } from './race.js';
import { attachDriver, driveRival } from './ai.js';
import { drawRaceWorld, cameraFor, spawnParticles, VIEW_W, VIEW_H } from './render.js';
import { drawHud } from './hud.js';
import {
  buttons, drawTitle, drawGarage, drawResults, drawCalendar, drawHelp, drawPause,
} from './screens.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sound = new SoundBank();

const game = {
  screen: 'title', // title | calendar | garage | help | race | results
  paused: false,
  mode: 'championship',
  champ: new Championship(),
  race: null,
  results: null,
  time: 0,
  ui: { toast: null, cornerPopup: null, goFlash: 0 },
  lastCountdownBeep: 9,
  autopilot: false,
};

function toast(text, color = '#ffffff') {
  game.ui.toast = { text, color, t: 2.6 };
}

function startRace(circuitId, reverse, weatherId, laps, mode, gridOverride = null) {
  game.mode = mode;
  game.race = new Race({
    circuitId, reverse, weatherId, laps,
    upgrades: mode === 'championship' ? game.champ.upgrades : { engine: 1, tyres: 1, vanes: 1 },
    playerGrid: gridOverride ?? (mode === 'championship' ? Math.min(10, 4 + game.champ.round) : 8),
  });
  game.results = null;
  game.paused = false;
  game.screen = 'race';
  game.lastCountdownBeep = 9;
  sound.ensure();
  sound.startEngine();
}

function startChampionshipRace() {
  const card = game.champ.card;
  startRace(card.circuitId, card.reverse, card.weather, card.laps, 'championship');
}

function startQuickRace() {
  const circuit = CIRCUITS[Math.floor(Math.random() * CIRCUITS.length)];
  startRace(circuit.id, Math.random() < 0.5, circuit.weather, circuit.laps, 'quick');
}

function finishRace() {
  game.results = game.race.results();
  if (game.mode === 'championship') game.champ.recordRace(game.results);
  game.screen = 'results';
  sound.stopEngine();
}

function handleButton(id) {
  sound.ensure();
  sound.click();
  if (id === 'championship') game.screen = 'calendar';
  else if (id === 'quickrace') startQuickRace();
  else if (id === 'garage') game.screen = 'garage';
  else if (id === 'help') game.screen = 'help';
  else if (id === 'back') game.screen = 'title';
  else if (id === 'race-next') startChampionshipRace();
  else if (id === 'resume') game.paused = false;
  else if (id === 'restart') {
    const r = game.race;
    startRace(r.layout.card.id, r.layout.reverse, r.weather.id, r.lapsTotal, game.mode);
  } else if (id === 'quit') {
    game.paused = false;
    game.screen = 'title';
    sound.stopEngine();
  } else if (id.startsWith('buy:')) {
    const up = UPGRADES.find((u) => u.id === id.slice(4));
    const level = game.champ.upgrades[up.id] || 0;
    if (level < 3 && game.champ.coins >= up.costs[level]) {
      game.champ.coins -= up.costs[level];
      game.champ.upgrades[up.id] = level + 1;
      sound.buy();
    } else {
      sound.denied();
    }
  }
}

function handleRaceEvents(events) {
  for (const event of events) {
    sound.play(event);
    const p = game.race.player;
    if (event.kart && event.kart.isPlayer) {
      if (event.type === 'banked') toast(`▣ BANKED TIER ${['', 'I', 'II', 'III'][event.tier]} — boost + ¢${event.tier * 2}`, '#2ee8c8');
      if (event.type === 'bankBurned') toast('bank burned!', '#ff7a6a');
      if (event.type === 'itemPickup') toast(`item: ${event.item}`, '#8cdcff');
      if (event.type === 'spin') toast('spun out!', '#ff7a6a');
      if (event.type === 'slipBoost') toast('≋ slipstream boost!', '#8cdcff');
      if (event.type === 'lap' && event.lap <= game.race.lapsTotal) {
        toast(event.lap === game.race.lapsTotal ? '⚑ FINAL LAP' : `lap ${event.lap}`, '#ffd23e');
      }
      if (event.type === 'cornerGrade') {
        game.ui.cornerPopup = { corner: event.corner, grade: event.grade, t: 2.2 };
      }
      if (event.type === 'coin') spawnParticles(p.x, p.y, 'spark', 3);
    }
    if (event.type === 'shift') spawnParticles(p.x, p.y, 'spark', 26);
    if (event.type === 'go') game.ui.goFlash = 0.9;
    if (event.type === 'spin' && event.kart) {
      spawnParticles(event.kart.x, event.kart.y, 'smoke', 14);
    }
  }
}

function stepRace(dt) {
  const race = game.race;
  let playerInput;
  if (game.autopilot) {
    if (!race.player.ai) {
      attachDriver(race.player, { skill: 0.93, nerve: 0.8, spite: 0.5, line: 0, name: 'YOU' });
    }
    playerInput = race.phase === 'race'
      ? driveRival(race.player, race, dt)
      : { throttle: 0, steer: 0, drift: false };
    if (race.player.item && !game.holdItem && Math.random() < 0.01) playerInput.useItem = true;
    if (game.forceDrift && race.player.speed > 225 && Math.abs(playerInput.steer) > 0.2) {
      playerInput.drift = true;
    }
  } else {
    const cam = cameraFor(race.player);
    playerInput = input.drive(
      { x: race.player.x - cam.x, y: race.player.y - cam.y },
      race.player.heading,
    );
  }
  race.step(playerInput, dt);
  handleRaceEvents(race.events);
  if (race.phase === 'countdown') {
    const n = Math.ceil(race.countdown - 0.6);
    if (n !== game.lastCountdownBeep && n >= 0) {
      game.lastCountdownBeep = n;
      sound.countdownBeep(n === 0);
    }
  }
  if (race.phase === 'finished' && game.screen === 'race') finishRace();
}

function drawRace(dt) {
  const race = game.race;
  let cam;
  if (race.phase === 'countdown') {
    // Pull back so the whole grid reads in one frame.
    const mid = race.karts.reduce(
      (a, k) => ({ x: a.x + k.x / race.karts.length, y: a.y + k.y / race.karts.length }),
      { x: 0, y: 0 },
    );
    cam = { x: mid.x - VIEW_W / 2, y: mid.y - VIEW_H / 2, cx: mid.x, cy: mid.y, zoom: 1 };
  } else {
    cam = cameraFor(race.player);
    const p = race.player;
    if (p.rumble > 0.3) {
      cam.x += (Math.random() - 0.5) * p.rumble * 5;
      cam.y += (Math.random() - 0.5) * p.rumble * 5;
    }
  }
  drawRaceWorld(ctx, race, cam, dt);
  drawHud(ctx, race, game.ui);
  if (game.paused) drawPause(ctx, input.mouse);
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  if (game.ui.toast) game.ui.toast.t -= dt;
  if (game.ui.cornerPopup) game.ui.cornerPopup.t -= dt;
  game.ui.goFlash = Math.max(0, game.ui.goFlash - dt);

  // Buttons: screens rebuild the registry every draw; clicks land here.
  if (input.mouse.clicked && game.screen !== 'race') {
    const hit = buttons.find((b) =>
      input.mouse.x >= b.x && input.mouse.x <= b.x + b.w &&
      input.mouse.y >= b.y && input.mouse.y <= b.y + b.h);
    if (hit) handleButton(hit.id);
  }
  if (input.mouse.clicked && game.screen === 'race' && game.paused) {
    const hit = buttons.find((b) =>
      input.mouse.x >= b.x && input.mouse.x <= b.x + b.w &&
      input.mouse.y >= b.y && input.mouse.y <= b.y + b.h);
    if (hit) handleButton(hit.id);
  }

  if (input.wasPressed('m')) {
    sound.muted = !sound.muted;
    toast(sound.muted ? 'muted' : 'sound on');
  }
  if (game.screen === 'title' && input.wasPressed('enter')) game.screen = 'calendar';
  if (game.screen === 'race') {
    if (input.wasPressed('p') || input.wasPressed('escape')) game.paused = !game.paused;
    if (input.wasPressed('r') && !game.paused) handleButton('restart');
    if (!game.paused) {
      accumulator += dt;
      const step = 1 / 60;
      let guard = 0;
      while (accumulator >= step && guard++ < 5) {
        stepRace(step);
        accumulator -= step;
        if (game.screen !== 'race') break;
      }
      const p = game.race.player;
      sound.engine(Math.abs(p.speed) / 620, p.drifting, p.boostT > 0);
    }
  }

  switch (game.screen) {
    case 'title': drawTitle(ctx, game.time, input.mouse, game.champ); break;
    case 'calendar': drawCalendar(ctx, game.time, input.mouse, game.champ); break;
    case 'garage': drawGarage(ctx, game.time, input.mouse, game.champ); break;
    case 'help': drawHelp(ctx, game.time, input.mouse); break;
    case 'race': drawRace(dt); break;
    case 'results':
      drawResults(ctx, game.time, input.mouse, game.race, game.results, game.champ, game.mode);
      break;
    default: break;
  }
  input.endFrame();
}

// ------------------------------------------------------- screenshot staging
// ?shot=grid|drift|garage|results — deterministic scenes from real sims.
function stageShot(name) {
  game.autopilot = true;
  // Deterministic staging: same seed, same race, same capture every time.
  let seed = 1234567;
  Math.random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  if (name === 'grid') {
    startChampionshipRace();
    game.race.countdown = 2.4;
    game.race.rankKarts();
  } else if (name === 'drift') {
    // Monsoon circuit, fast-forward into lap 2 so the SHIFT has rebuilt
    // the road and the gate is open; stop mid-drift in traffic.
    startRace('monsoon', false, 'monsoon', 3, 'quick');
    game.race.countdown = 0;
    game.forceDrift = true;
    let steps = 0;
    while (steps++ < 60 * 160) {
      // Staging driver drifts every real corner so the bank is charging
      // when the capture lands — still the game's own physics.
      stepRace(1 / 60);
      const p = game.race.player;
      if (game.race.shiftCount >= 1 && p.drifting && p.bank > 0.18 && p.speed > 240 &&
          game.race.karts.some((k) => !k.isPlayer && Math.hypot(k.x - p.x, k.y - p.y) < 430)) {
        break;
      }
      if (game.screen !== 'race') break;
    }
    game.ui.toast = { text: '▣ bank charging — cross the beam clean!', color: '#2ee8c8', t: 99 };
  } else if (name === 'action') {
    // Cover shot: lap 2 after the SHIFT, gate open, player drifting in
    // the front pack with an item in hand and the bank charging.
    game.forceDrift = true;
    game.holdItem = true;
    // A few attempts: item draws and spins are random, the moment we want
    // (front pack, item in hand, bank charging) is not in every running.
    for (let attempt = 0; attempt < 10 && game.screen !== 'race'; attempt++) {
      startRace('harbourlight', false, 'dusk', 3, 'quick', 3);
      game.race.player.upgrades = { engine: 3, tyres: 2, vanes: 3, tank: 2, fin: 2, armour: 1 };
      game.race.countdown = 0;
      let steps = 0;
      let captured = false;
      while (steps++ < 60 * 170) {
        stepRace(1 / 60);
        const p = game.race.player;
        const rivalNear = game.race.karts.some((k) => !k.isPlayer &&
          Math.hypot(k.x - p.x, k.y - p.y) < 470);
        const leaderGap = (game.race.standings?.[0]?.raceDist ?? p.raceDist) - p.raceDist;
        if (game.race.shiftCount >= 1 && game.race.layout.gateOpen && p.position <= 7 && p.item &&
            p.drifting && p.bank > 0.05 && p.speed > 220 && rivalNear &&
            leaderGap < 2200) {
          captured = true;
          break;
        }
        if (game.screen !== 'race') break;
      }
      if (captured) break;
      game.screen = 'title'; // loop again with a fresh running
    }
    game.ui.toast = { text: '⚑ GATE OPEN — bank charging, cross the beam clean!', color: '#2ee8c8', t: 99 };
  } else if (name === 'garage') {
    const champ = game.champ;
    champ.round = 5;
    champ.coins = 486;
    champ.upgrades = { engine: 2, tyres: 2, vanes: 3, tank: 1, armour: 1, magnet: 2, fin: 1 };
    for (let r = 0; r < 5; r++) {
      for (const m of ['win', 'podium', 'banker', 'comeback', 'corner', 'coins', 'clean', 'tow']) {
        if ((r + m.length) % 2 === 0) champ.medalsWon.add(`${r}:${m}`);
      }
      champ.history.push({ round: r, position: [2, 1, 3, 1, 2][r] });
    }
    champ.points.set('YOU', 96);
    champ.points.set('MIRA VOSS', 91);
    champ.points.set('KOBO TANAKA', 84);
    champ.wins.set('YOU', 2);
    game.screen = 'garage';
  } else if (name === 'results') {
    game.champ.upgrades = { engine: 3, tyres: 3, vanes: 3, tank: 2, fin: 2, armour: 2, magnet: 2 };
    startRace('neonmile', false, 'neon', 3, 'championship', 2);
    game.race.countdown = 0;
    game.forceDrift = true;
    let steps = 0;
    while (game.screen === 'race' && steps++ < 60 * 420) stepRace(1 / 60);
  } else if (name === 'title') {
    game.screen = 'title';
  }
  game.autopilot = false;
  game.forceDrift = false;
  game.holdItem = false;
  game.ui.goFlash = 0;
  if (name !== 'drift' && name !== 'action') game.ui.toast = null;
  game.ui.cornerPopup = null;
  // One frozen frame at a fixed clock so captures are stable.
  game.time = 12.5;
  drawFrozen();
}

function drawFrozen() {
  switch (game.screen) {
    case 'title': drawTitle(ctx, game.time, input.mouse, game.champ); break;
    case 'garage': drawGarage(ctx, game.time, input.mouse, game.champ); break;
    case 'results':
      drawResults(ctx, game.time, input.mouse, game.race, game.results, game.champ, game.mode);
      break;
    case 'race': drawRace(1 / 60); break;
    default: break;
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(shot);
} else {
  requestAnimationFrame(frame);
}

// Playtest handle: lets a headless harness drive full races and read state.
window.__shiftline = {
  game,
  startQuickRace,
  startChampionshipRace,
  setAutopilot(v) { game.autopilot = v; },
  stepFrames(n) {
    for (let i = 0; i < n; i++) {
      if (game.screen === 'race' && !game.paused) stepRace(1 / 60);
    }
    drawFrozen();
  },
  summary() {
    const r = game.race;
    if (!r) return { screen: game.screen };
    const p = r.player;
    return {
      screen: game.screen, phase: r.phase, time: r.time,
      lap: p.lap, position: p.position, coins: p.coins,
      banked: p.banked, spins: p.spins, sCorners: p.sCorners,
      shortcuts: p.shortcuts, itemHits: p.itemHits,
      slipSeconds: p.slipSeconds, shifts: r.shiftCount,
      finished: r.finishOrder.length,
      results: game.results ? {
        position: game.results.record.position,
        medals: game.results.medals.map((m) => m.id),
      } : null,
    };
  },
};
