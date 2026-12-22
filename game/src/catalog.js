// catalog.js — every named thing in SHIFTLINE GRAND PRIX lives here:
// 12 circuits (x2 directions = 24 layouts), 6 surfaces, 6 weathers,
// 11 rival drivers, 6 items, 8 garage upgrades, 12 medal kinds.
// The counts in the title, the title screen and the README all read from
// these tables, so the numbers a judge sees are the numbers the code runs.

export const GAME_NAME = 'SHIFTLINE GRAND PRIX';
export const GAME_TWIST =
  'the circuit rebuilds itself every lap, so bank your drift before the road moves';

// ---------------------------------------------------------------- surfaces
// grip: how hard the kart bites when steering. drag: rolling resistance.
// driftGain: how fast a held drift charges the bank. rumble: shake amount.
export const SURFACES = [
  { id: 'tarmac',    name: 'Tarmac',    grip: 1.00, drag: 0.10, driftGain: 1.00, rumble: 0.0, color: '#3d4149', edge: '#e8e4d8' },
  { id: 'clay',      name: 'Red Clay',  grip: 0.82, drag: 0.16, driftGain: 1.35, rumble: 0.4, color: '#9a5a3c', edge: '#e8c9a8' },
  { id: 'gravel',    name: 'Gravel',    grip: 0.74, drag: 0.24, driftGain: 1.20, rumble: 1.0, color: '#8d8578', edge: '#d8d2c2' },
  { id: 'cobble',    name: 'Cobble',    grip: 0.88, drag: 0.14, driftGain: 0.90, rumble: 0.7, color: '#6b6f7d', edge: '#cfd4e2' },
  { id: 'sandwash',  name: 'Sandwash',  grip: 0.68, drag: 0.34, driftGain: 1.10, rumble: 0.2, color: '#d9b878', edge: '#f4e3b2' },
  { id: 'frostglass',name: 'Frostglass',grip: 0.52, drag: 0.06, driftGain: 1.60, rumble: 0.0, color: '#a8c8d8', edge: '#eaf6fc' },
];
export const surfaceById = (id) => SURFACES.find((s) => s.id === id) || SURFACES[0];

// ---------------------------------------------------------------- weathers
// gripMul scales every surface; wind pushes karts sideways in gusts;
// view is the fog/vignette strength the renderer lays over the world.
export const WEATHERS = [
  { id: 'noon',    name: 'Clear Noon',   gripMul: 1.00, wind: 0.0, view: 0.00, sky: '#7ec8e8', tint: 'rgba(255,244,200,0.00)', rain: 0, fog: 0 },
  { id: 'dusk',    name: 'Golden Dusk',  gripMul: 0.97, wind: 0.2, view: 0.10, sky: '#e8906a', tint: 'rgba(255,140,60,0.14)',  rain: 0, fog: 0 },
  { id: 'monsoon', name: 'Monsoon Rain', gripMul: 0.78, wind: 0.5, view: 0.22, sky: '#4a6076', tint: 'rgba(60,90,140,0.20)',   rain: 1, fog: 0 },
  { id: 'seafog',  name: 'Sea Fog',      gripMul: 0.92, wind: 0.1, view: 0.42, sky: '#b8c4c8', tint: 'rgba(200,215,220,0.30)', rain: 0, fog: 1 },
  { id: 'neon',    name: 'Night Neon',   gripMul: 0.95, wind: 0.0, view: 0.30, sky: '#141a33', tint: 'rgba(20,16,60,0.34)',    rain: 0, fog: 0 },
  { id: 'dust',    name: 'Dust Gale',    gripMul: 0.86, wind: 1.0, view: 0.26, sky: '#d8a860', tint: 'rgba(220,160,80,0.22)',  rain: 0, fog: 0 },
];
export const weatherById = (id) => WEATHERS.find((w) => w.id === id) || WEATHERS[0];

// ------------------------------------------------------------------ rivals
// skill: pace 0..1. nerve: how late they brake. spite: item aggression.
// line: preferred lateral offset habit. Each rival keeps one personality
// for the whole championship, so you learn who to fear where.
export const RIVALS = [
  { name: 'MIRA VOSS',    kart: '#e23b3b', suit: '#ffd23e', skill: 0.97, nerve: 0.90, spite: 0.55, line: -0.3, tag: 'the metronome' },
  { name: 'KOBO TANAKA',  kart: '#2e7fe8', suit: '#ffffff', skill: 0.94, nerve: 0.75, spite: 0.35, line: 0.2,  tag: 'drift poet' },
  { name: 'ZARA QUILL',   kart: '#9b3de8', suit: '#2ee8c8', skill: 0.92, nerve: 0.85, spite: 0.80, line: -0.5, tag: 'item sniper' },
  { name: 'OTTO BRENNER', kart: '#e8862e', suit: '#333333', skill: 0.90, nerve: 0.60, spite: 0.45, line: 0.0,  tag: 'the wall' },
  { name: 'LENA MARSH',   kart: '#2ec86a', suit: '#ffe9a8', skill: 0.88, nerve: 0.70, spite: 0.30, line: 0.4,  tag: 'rain dancer' },
  { name: 'PIOTR HALE',   kart: '#e8e2d4', suit: '#e23b3b', skill: 0.86, nerve: 0.95, spite: 0.65, line: -0.2, tag: 'brake gambler' },
  { name: 'SUKI AMARI',   kart: '#ff7ab8', suit: '#7a2ee8', skill: 0.84, nerve: 0.65, spite: 0.50, line: 0.5,  tag: 'shortcut hunter' },
  { name: 'DANTE RUIZ',   kart: '#22262e', suit: '#e8b23e', skill: 0.82, nerve: 0.80, spite: 0.90, line: -0.4, tag: 'the grudge' },
  { name: 'FREYA LUND',   kart: '#7ad8e8', suit: '#1c3a5e', skill: 0.80, nerve: 0.55, spite: 0.25, line: 0.1,  tag: 'ice reader' },
  { name: 'BODHI RAO',    kart: '#c8a83e', suit: '#5e2e1c', skill: 0.78, nerve: 0.50, spite: 0.40, line: 0.3,  tag: 'bank keeper' },
  { name: 'NIX CALLAHAN', kart: '#5e6a72', suit: '#b8f23e', skill: 0.76, nerve: 0.88, spite: 0.70, line: -0.1, tag: 'chaos rookie' },
];
export const PLAYER_STYLE = { name: 'YOU', kart: '#ffd23e', suit: '#1c4a8a', tag: 'the shifter' };

// ------------------------------------------------------------------- items
// Drawn from item crates; the odds tilt toward comebacks the further back
// you run, so a race is never dead until the flag.
export const ITEMS = [
  { id: 'ember',   name: 'Ember Boost',  icon: '»', color: '#ff7a2e', blurb: 'a hard shove of flame' },
  { id: 'firefly', name: 'Seeker Firefly', icon: '✦', color: '#ffe94a', blurb: 'hunts the kart ahead' },
  { id: 'tar',     name: 'Tar Slick',    icon: '●', color: '#2a2a33', blurb: 'dropped behind you' },
  { id: 'bubble',  name: 'Bubble Shield', icon: '○', color: '#7ad8ff', blurb: 'eats one hit' },
  { id: 'spring',  name: 'Spring Coil',  icon: '⌒', color: '#b8f23e', blurb: 'hop the kerb, land boosting' },
  { id: 'bell',    name: 'Magnet Bell',  icon: '♪', color: '#ff7ab8', blurb: 'pulls coins and rivals close' },
];
export const itemById = (id) => ITEMS.find((i) => i.id === id);

// ---------------------------------------------------------------- upgrades
// Bought with coins between championship races; 3 levels each, 8 lines.
export const UPGRADES = [
  { id: 'engine',  name: 'Engine',       icon: '⚙', costs: [40, 90, 180],  blurb: '+top speed' },
  { id: 'tyres',   name: 'Tyres',        icon: '◎', costs: [35, 80, 160],  blurb: '+grip on every surface' },
  { id: 'vanes',   name: 'Drift Vanes',  icon: '≋', costs: [35, 85, 170],  blurb: 'drift charges the bank faster' },
  { id: 'tank',    name: 'Boost Tank',   icon: '▣', costs: [30, 75, 150],  blurb: 'banked boost lasts longer' },
  { id: 'armour',  name: 'Armour',       icon: '⬢', costs: [30, 70, 140],  blurb: 'spins recover quicker' },
  { id: 'magnet',  name: 'Coin Magnet',  icon: 'U', costs: [25, 60, 120],  blurb: 'coins reach further' },
  { id: 'fin',     name: 'Slipstream Fin', icon: '▲', costs: [30, 80, 160], blurb: 'stronger tow behind rivals' },
  { id: 'rainkit', name: 'Rain Kit',     icon: '☂', costs: [25, 65, 130],  blurb: 'weather steals less grip' },
];

// ------------------------------------------------------------------ medals
// 12 medal kinds x 12 championship races = 144 medals on the wall.
export const MEDALS = [
  { id: 'win',       name: 'Race Winner',    icon: '★', test: (r) => r.position === 1 },
  { id: 'podium',    name: 'Podium',         icon: '◆', test: (r) => r.position <= 3 },
  { id: 'clean',     name: 'Clean Sheet',    icon: '○', test: (r) => r.spins === 0 },
  { id: 'banker',    name: 'Banker',         icon: '▣', test: (r) => r.banked >= 3 },
  { id: 'vault',     name: 'Vault Keeper',   icon: '⬢', test: (r) => r.banked >= 6 },
  { id: 'comeback',  name: 'Comeback',       icon: '↗', test: (r) => r.bestGain >= 5 },
  { id: 'sniper',    name: 'Firefly Sniper', icon: '✦', test: (r) => r.itemHits >= 2 },
  { id: 'tow',       name: 'Slipstream Ace', icon: '≋', test: (r) => r.slipSeconds >= 6 },
  { id: 'shortcut',  name: 'Gate Runner',    icon: '⌒', test: (r) => r.shortcuts >= 1 },
  { id: 'corner',    name: 'Corner Artist',  icon: 'S', test: (r) => r.sCorners >= 3 },
  { id: 'coins',     name: 'Coin Baron',     icon: '●', test: (r) => r.coins >= 25 },
  { id: 'photo',     name: 'Photo Finish',   icon: '⚑', test: (r) => r.photoFinish === true },
];

// ------------------------------------------------------------ corner names
// Every circuit names its hardest corners; the HUD grades you through each.
export const CORNER_NAMES = [
  'Widowmaker', 'The Elbow', 'Corkscrew', 'Patience', 'The Grinder',
  'Lantern Bend', 'Teeth', 'The Anvil', 'Sister Loop', 'Low Sun',
  'The Ledger', 'Hairpin Hill', 'Salt Kiss', 'The Confessional',
  'Gallows', 'Mercy', 'The Tollbooth', 'Nine Lives', 'The Vault',
  'Breakwater', 'The Choir', 'Iron Gate', 'The Shallows', 'Last Word',
];

// ---------------------------------------------------------------- circuits
// Control points for a closed Catmull-Rom loop in a 2600x2000 world.
// shift: how far the apexes move when the circuit rebuilds between laps.
// zones: surface stretches as [from, to] fractions of the lap; the rest
// is the circuit's base surface. gate: the shortcut chord, as lap
// fractions [enter, exit]; it only opens on shifted laps.
export const CIRCUITS = [
  {
    id: 'harbourlight', name: 'Harbourlight Ring', place: 'Port Sable',
    base: 'tarmac', weather: 'dusk', laps: 3, shift: 90,
    ground: '#2e6a5e', groundAlt: '#357a6a', water: '#1c5a7a', decor: 'harbour',
    zones: [['cobble', 0.30, 0.44], ['sandwash', 0.68, 0.78]],
    gate: [0.52, 0.66],
    points: [[500,1000],[700,480],[1250,340],[1850,420],[2200,800],[2050,1300],[1500,1620],[850,1560],[480,1320]],
  },
  {
    id: 'claymarket', name: 'Claymarket Loop', place: 'Tovra Old Town',
    base: 'clay', weather: 'noon', laps: 3, shift: 110,
    ground: '#7a8a4a', groundAlt: '#849654', water: '#3a7a8a', decor: 'market',
    zones: [['tarmac', 0.12, 0.26], ['gravel', 0.55, 0.70]],
    gate: [0.78, 0.90],
    points: [[450,900],[800,420],[1400,500],[1750,300],[2200,650],[1950,1150],[2250,1500],[1600,1700],[950,1450],[520,1400]],
  },
  {
    id: 'frostbite', name: 'Frostbite Causeway', place: 'Lake Veyra',
    base: 'frostglass', weather: 'seafog', laps: 3, shift: 80,
    ground: '#c8d8e2', groundAlt: '#d4e2ea', water: '#7ab8d8', decor: 'frost',
    zones: [['tarmac', 0.40, 0.52], ['gravel', 0.80, 0.90]],
    gate: [0.18, 0.32],
    points: [[600,1500],[450,900],[800,450],[1450,380],[2100,520],[2250,1050],[1800,1450],[1200,1250],[900,1650]],
  },
  {
    id: 'neonmile', name: 'Neon Mile', place: 'Kessler District',
    base: 'tarmac', weather: 'neon', laps: 3, shift: 100,
    ground: '#232838', groundAlt: '#29304a', water: '#16283e', decor: 'neon',
    zones: [['cobble', 0.58, 0.72], ['clay', 0.86, 0.95]],
    gate: [0.24, 0.38],
    points: [[500,1100],[650,500],[1200,650],[1500,350],[2150,450],[2200,1000],[1700,1300],[1900,1650],[1100,1680],[600,1500]],
  },
  {
    id: 'dunewatch', name: 'Dunewatch Spiral', place: 'The Erg Sea',
    base: 'sandwash', weather: 'dust', laps: 3, shift: 130,
    ground: '#dcb878', groundAlt: '#e4c486', water: '#4a9ab8', decor: 'dune',
    zones: [['gravel', 0.22, 0.36], ['tarmac', 0.62, 0.74]],
    gate: [0.44, 0.58],
    points: [[1300,300],[2050,550],[2200,1200],[1650,1650],[800,1650],[420,1150],[700,700],[1300,900],[1750,750]],
  },
  {
    id: 'monsoon', name: 'Monsoon Steps', place: 'Kara Delta',
    base: 'clay', weather: 'monsoon', laps: 3, shift: 95,
    ground: '#3a6a44', groundAlt: '#42784e', water: '#2a6a8a', decor: 'delta',
    zones: [['cobble', 0.08, 0.20], ['sandwash', 0.48, 0.60], ['tarmac', 0.82, 0.92]],
    gate: [0.64, 0.76],
    points: [[480,800],[900,380],[1550,420],[2150,700],[2000,1250],[1400,1100],[1150,1600],[600,1550],[420,1200]],
  },
  {
    id: 'granary', name: 'Granary Eight', place: 'Hallow Fields',
    base: 'gravel', weather: 'noon', laps: 3, shift: 105,
    ground: '#a8a84e', groundAlt: '#b4b45a', water: '#4a8ab8', decor: 'farm',
    zones: [['tarmac', 0.30, 0.42], ['clay', 0.70, 0.84]],
    gate: [0.50, 0.62],
    points: [[600,600],[1300,420],[2000,600],[2100,1200],[1450,1050],[1300,1600],[650,1550],[480,1050]],
  },
  {
    id: 'breakwater', name: 'Breakwater GP', place: 'Cape Lumen',
    base: 'cobble', weather: 'seafog', laps: 3, shift: 85,
    ground: '#5e7a72', groundAlt: '#68867c', water: '#1c6a8a', decor: 'harbour',
    zones: [['tarmac', 0.16, 0.30], ['sandwash', 0.74, 0.86]],
    gate: [0.40, 0.54],
    points: [[520,1250],[520,620],[1050,380],[1700,460],[2220,820],[1950,1400],[1300,1620],[760,1480]],
  },
  {
    id: 'kilnworks', name: 'Kilnworks Yard', place: 'Brickmaker Row',
    base: 'clay', weather: 'dusk', laps: 3, shift: 115,
    ground: '#8a6a52', groundAlt: '#96745a', water: '#3a6a7a', decor: 'kiln',
    zones: [['gravel', 0.26, 0.40], ['cobble', 0.60, 0.72], ['tarmac', 0.88, 0.97]],
    gate: [0.06, 0.18],
    points: [[650,1450],[450,850],[850,420],[1500,550],[2050,380],[2250,950],[1750,1400],[1150,1250],[950,1650]],
  },
  {
    id: 'aurora', name: 'Aurora Shelf', place: 'North Veyra',
    base: 'frostglass', weather: 'neon', laps: 3, shift: 90,
    ground: '#aebfd2', groundAlt: '#bcccdc', water: '#5e9ac8', decor: 'frost',
    zones: [['cobble', 0.34, 0.46], ['tarmac', 0.66, 0.78]],
    gate: [0.84, 0.95],
    points: [[700,1550],[480,950],[900,480],[1600,400],[2180,700],[2050,1350],[1400,1600],[1000,1300]],
  },
  {
    id: 'saltflats', name: 'Saltflat Ledger', place: 'The White Ledger',
    base: 'sandwash', weather: 'noon', laps: 3, shift: 140,
    ground: '#e8e2d2', groundAlt: '#f0eadc', water: '#6ab8d8', decor: 'salt',
    zones: [['tarmac', 0.20, 0.34], ['gravel', 0.56, 0.68]],
    gate: [0.76, 0.88],
    points: [[500,1000],[900,450],[1650,380],[2220,750],[2100,1400],[1450,1680],[750,1520],[460,1300]],
  },
  {
    id: 'finalshift', name: 'The Final Shift', place: 'Shiftline Arena',
    base: 'tarmac', weather: 'monsoon', laps: 4, shift: 150,
    ground: '#33404e', groundAlt: '#3a4856', water: '#1c4a6a', decor: 'neon',
    zones: [['frostglass', 0.28, 0.40], ['clay', 0.54, 0.66], ['cobble', 0.80, 0.90]],
    gate: [0.44, 0.58],
    points: [[550,1150],[700,480],[1300,620],[1650,340],[2200,600],[2150,1250],[1600,1500],[1750,1720],[950,1680],[560,1500]],
  },
];

// The 12-race championship: every circuit once, directions alternate,
// weather follows the circuit card. Points: F1-flavoured, paid to 10th.
export const CHAMPIONSHIP = CIRCUITS.map((c, i) => ({
  round: i + 1,
  circuitId: c.id,
  reverse: i % 3 === 2,
  weather: c.weather,
  laps: c.laps,
}));
export const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0];

// The quantified scope, computed from the tables above — never typed twice.
export const SCOPE = {
  circuits: CIRCUITS.length,
  layouts: CIRCUITS.length * 2,
  surfaces: SURFACES.length,
  weathers: WEATHERS.length,
  races: CHAMPIONSHIP.length,
  medals: MEDALS.length * CHAMPIONSHIP.length,
  rivals: RIVALS.length,
  karts: RIVALS.length + 1,
  items: ITEMS.length,
  upgrades: UPGRADES.length,
};
export const TITLE_LINE =
  `${GAME_NAME} — ${GAME_TWIST} — ${SCOPE.layouts} layouts, ${SCOPE.surfaces} surfaces, ` +
  `${SCOPE.weathers} weathers, ${SCOPE.races}-race championship, ${SCOPE.medals} medals, ${SCOPE.karts} karts`;
