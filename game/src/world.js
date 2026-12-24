// Embervale world data: one continuous, hand-placed open world with seeded decoration.
// The map is crossed on foot or on horseback; every landmark below is reachable in play.

export const WORLD = { width: 3840, height: 2560, name: 'Embervale' };

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export const LANDMARKS = [
  { id: 'town', name: 'Willow Town', x: 940, y: 1430, icon: '⌂', color: '#ffd166' },
  { id: 'shrine', name: 'Forest Shrine', x: 520, y: 560, icon: '✦', color: '#8ef6c5' },
  { id: 'castle', name: 'Aurora Castle', x: 2180, y: 560, icon: '♜', color: '#cdb4ff' },
  { id: 'peaks', name: 'Frost Peaks', x: 3150, y: 430, icon: '▲', color: '#dff6ff' },
  { id: 'windmill', name: 'Sunmill Hill', x: 650, y: 2070, icon: '✿', color: '#ffb703' },
  { id: 'lighthouse', name: 'Beacon Shore', x: 2480, y: 2220, icon: '☀', color: '#ff8fa3' },
  { id: 'ruins', name: 'Ember Ruins', x: 3260, y: 1780, icon: '◆', color: '#ff9e5e' },
  { id: 'bridge', name: 'Moon Bridge', x: 1740, y: 1390, icon: '≈', color: '#7ee8fa' },
];

export const ROADS = [
  [[940, 1430], [1250, 1410], [1520, 1400], [1740, 1390], [1980, 1220], [2100, 900], [2180, 640]],
  [[940, 1430], [760, 1120], [620, 820], [520, 620]],
  [[940, 1430], [800, 1780], [650, 2030], [1050, 2210], [1600, 2260], [2140, 2240], [2480, 2220]],
  [[2180, 640], [2580, 560], [2920, 500], [3150, 470]],
  [[2480, 2220], [2860, 2050], [3180, 1860], [3260, 1780]],
  [[2180, 900], [2550, 1180], [2960, 1500], [3260, 1740]],
];

export const QUESTS = [
  { title: 'A Town in Need', text: 'Speak with Mayor Mira by the fountain', x: 1010, y: 1360, place: 'Willow Town' },
  { title: 'Shards of Dawn', text: 'Follow the gold route to the Forest Shrine', x: 520, y: 560, place: 'Forest Shrine' },
  { title: 'Cross Moon Bridge', text: 'Cross the river toward Aurora Castle', x: 2180, y: 660, place: 'Aurora Castle' },
  { title: 'Light the Beacon', text: 'Take the south road to Beacon Shore', x: 2480, y: 2220, place: 'Beacon Shore' },
  { title: 'Ember of the Ruins', text: 'Claim the Ember Heart in the desert ruins', x: 3260, y: 1780, place: 'Ember Ruins' },
  { title: 'Hero of Embervale', text: 'Return to Willow Town — the vale is safe!', x: 940, y: 1430, place: 'Willow Town' },
];

export const NPCS = [
  { name: 'Mayor Mira', role: 'Quest giver', x: 1010, y: 1360, coat: '#7b2cbf', hair: '#2b2118', skin: '#c68642' },
  { name: 'Bram', role: 'Blacksmith', x: 790, y: 1510, coat: '#9d4edd', hair: '#111111', skin: '#8d5524' },
  { name: 'Pip', role: 'Stablehand', x: 1130, y: 1540, coat: '#2a9d8f', hair: '#6a3410', skin: '#f1c27d' },
  { name: 'Sage Luma', role: 'Shrine keeper', x: 610, y: 650, coat: '#147d64', hair: '#e9edc9', skin: '#e0ac69' },
  { name: 'Captain Vale', role: 'Castle guard', x: 2080, y: 720, coat: '#4361ee', hair: '#201510', skin: '#c68642' },
  { name: 'Noor', role: 'Beacon keeper', x: 2380, y: 2140, coat: '#e63946', hair: '#161616', skin: '#a0663a' },
];

export const SHARDS = [
  [520, 470], [390, 760], [760, 420], [1320, 760], [1740, 1120], [2180, 430],
  [2760, 700], [3150, 330], [650, 1940], [1550, 2260], [2480, 2080], [3260, 1640],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

export const HOUSES = [
  [700, 1280, '#ff8fa3', '#7f5539'], [850, 1210, '#ffd166', '#9c6644'],
  [1080, 1240, '#90e0a8', '#7f5539'], [1210, 1360, '#8ecae6', '#6f4518'],
  [720, 1580, '#f4a261', '#7f5539'], [1180, 1610, '#cdb4ff', '#5e503f'],
  [560, 1430, '#ffe5b4', '#9c6644'], [1320, 1540, '#ffb4a2', '#7f5539'],
  [1940, 880, '#a2d2ff', '#5e503f'], [2420, 880, '#ffc8dd', '#7f5539'],
].map(([x, y, wall, roof], i) => ({ x, y, wall, roof, flip: i % 2 === 0 }));

function scatter(count, seed, accept) {
  const random = seededRandom(seed);
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 30) {
    const x = 80 + random() * (WORLD.width - 160);
    const y = 90 + random() * (WORLD.height - 180);
    const item = { x, y, s: 0.75 + random() * 0.65, tone: random() };
    if (accept(item)) out.push(item);
  }
  return out;
}

const nearTown = (x, y) => Math.hypot(x - 940, y - 1430) < 430;
const inRiver = (x, y) => Math.abs(x - (1740 + Math.sin(y / 420) * 130)) < 105 && y < 2180;
const inLake = (x, y) => ((x - 2050) / 760) ** 2 + ((y - 2380) / 300) ** 2 < 1;
const inDesert = (x, y) => x > 2720 && y > 1320;
const inSnow = (x, y) => x > 2620 && y < 820;

function roadClearance(x, y) {
  let best = Infinity;
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++) {
    const [ax, ay] = road[i], [bx, by] = road[i + 1];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), y - (ay + (by - ay) * t)));
  }
  return best;
}
const landmarkClear = (x, y, pad = 300) => LANDMARKS.every((l) => Math.hypot(x - l.x, y - l.y) > pad);

export const TREES = scatter(300, 1207, ({ x, y }) =>
  !nearTown(x, y) && !inRiver(x, y) && !inLake(x, y) && !inDesert(x, y) && roadClearance(x, y) > 105 &&
  landmarkClear(x, y, 260) && !(x > 1950 && x < 2420 && y > 360 && y < 900));
export const PINES = scatter(130, 991, ({ x, y }) =>
  (inSnow(x, y) || (x < 1250 && y < 1050 && !nearTown(x, y))) && roadClearance(x, y) > 100 && landmarkClear(x, y, 240));
export const ROCKS = scatter(110, 733, ({ x, y }) =>
  !nearTown(x, y) && !inRiver(x, y) && !inLake(x, y) && roadClearance(x, y) > 85 && landmarkClear(x, y, 220));
export const FLOWERS = scatter(420, 4242, ({ x, y }) => !inRiver(x, y) && !inLake(x, y) && !inDesert(x, y) && !inSnow(x, y));
export const CACTI = scatter(48, 5150, ({ x, y }) => inDesert(x, y) && roadClearance(x, y) > 110 && landmarkClear(x, y, 340));
export const CRYSTALS = scatter(46, 8080, ({ x, y }) => inDesert(x, y) || inSnow(x, y) || (x < 900 && y < 900));

export function biomeAt(x, y) {
  if (nearTown(x, y)) return 'Willow Town';
  if (inSnow(x, y)) return 'Frost Peaks';
  if (inDesert(x, y)) return 'Ember Desert';
  if (x < 1250 && y < 1080) return 'Whisperwood';
  if (y > 2050 && x > 1450) return 'Beacon Shore';
  if (x > 1900 && y < 980) return 'Aurora Highlands';
  if (Math.abs(x - 1740) < 260) return 'Moon River';
  return 'Sunmeadow';
}

export function isWater(x, y) {
  const onBridge = Math.abs(y - 1390) < 62 && x > 1540 && x < 1950;
  return !onBridge && (inRiver(x, y) || inLake(x, y));
}
