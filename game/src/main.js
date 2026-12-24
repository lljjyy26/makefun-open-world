// Embervale game loop: keyboard + mouse exploration, horseback travel, quests and collecting.
import { WORLD, QUESTS, NPCS, SHARDS, isWater } from './world.js';
import { drawWorld, drawHud } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  player: {
    x: 940, y: 1500, face: 1, moving: false, phase: 0,
    coat: '#008f7a', hair: '#3b2314', skin: '#f1c27d', name: '',
  },
  horse: { x: 1065, y: 1515, face: -1, moving: false },
  npcs: NPCS.map((n, i) => ({ ...n, moving: false, phase: i * 1.7 })),
  shards: SHARDS.map((s) => ({ ...s })),
  shardCount: 0,
  questIndex: 0,
  quest: QUESTS[0],
  mounted: false,
  mapOpen: false,
  beaconLit: false,
  won: false,
  stamina: 1,
  waypoint: null,
  toast: 'Welcome to Embervale! Follow the gold route ★',
  toastUntil: 6,
  zoom: 1,
};

const keys = new Set();
let mouse = { x: 0, y: 0, down: false };
let last = performance.now();
let elapsed = 0;

function toast(text, seconds = 4) {
  state.toast = text;
  state.toastUntil = elapsed + seconds;
  status.textContent = text;
}

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

function camera() {
  const base = Math.max(0.44, Math.min(1.02, Math.min(innerWidth / 1680, innerHeight / 980)));
  const scale = base * state.zoom;
  const w = innerWidth / scale, h = innerHeight / scale;
  return {
    scale, w, h,
    x: Math.max(-80, Math.min(WORLD.width - w + 80, state.player.x - w / 2)),
    y: Math.max(-80, Math.min(WORLD.height - h + 80, state.player.y - h / 2)),
  };
}

function advanceQuest() {
  state.questIndex += 1;
  state.quest = QUESTS[state.questIndex] || null;
  if (state.questIndex === 4) state.beaconLit = true;
  if (!state.quest) {
    state.won = true;
    toast('★ Hero of Embervale! The whole world is open to explore.', 8);
  } else {
    toast(`Quest complete! Next: ${state.quest.title} ★`, 5);
  }
}

function interact() {
  const q = state.quest;
  const nearNpc = state.npcs.find((n) => Math.hypot(n.x - state.player.x, n.y - state.player.y) < 130);
  if (q && Math.hypot(q.x - state.player.x, q.y - state.player.y) < 190) {
    advanceQuest();
    return;
  }
  if (nearNpc) toast(`${nearNpc.name} (${nearNpc.role}): “Follow the gold stars, hero!”`, 4);
  else if (Math.hypot(state.horse.x - state.player.x, state.horse.y - state.player.y) < 180) toggleMount();
  else toast('Nothing here — follow the gold route to the ★ marker.', 3);
}

function toggleMount() {
  state.mounted = !state.mounted;
  if (state.mounted) {
    state.horse.x = state.player.x;
    state.horse.y = state.player.y;
    toast('Riding Comet! SHIFT to gallop across Embervale 🐎', 4);
  } else {
    state.horse.x = state.player.x + 105;
    state.horse.y = state.player.y + 18;
    state.horse.face = -state.player.face;
    toast('Dismounted. Comet will wait here — press E to ride again.', 4);
  }
}

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (key === 'e') toggleMount();
  if (key === 'f' || key === 'enter') interact();
  if (key === 'm') state.mapOpen = !state.mapOpen;
  if (key === 'escape') state.mapOpen = false;
});
addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

canvas.addEventListener('pointermove', (event) => { mouse.x = event.clientX; mouse.y = event.clientY; });
canvas.addEventListener('pointerdown', (event) => {
  mouse.down = true;
  const cam = camera();
  const wx = cam.x + event.clientX / cam.scale;
  const wy = cam.y + event.clientY / cam.scale;
  state.waypoint = {
    x: Math.max(50, Math.min(WORLD.width - 50, wx)),
    y: Math.max(50, Math.min(WORLD.height - 50, wy)),
  };
  toast('Route set ◎ — your hero is on the way. WASD takes control.', 2.5);
});
addEventListener('pointerup', () => { mouse.down = false; });
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  state.zoom = Math.max(0.72, Math.min(1.45, state.zoom * (event.deltaY < 0 ? 1.09 : 0.92)));
}, { passive: false });

function update(dt) {
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  if (dx || dy) state.waypoint = null;
  else if (state.waypoint) {
    const vx = state.waypoint.x - state.player.x;
    const vy = state.waypoint.y - state.player.y;
    const dist = Math.hypot(vx, vy);
    if (dist < 28) state.waypoint = null;
    else { dx = vx / dist; dy = vy / dist; }
  }
  const length = Math.hypot(dx, dy) || 1;
  dx /= length; dy /= length;
  const sprinting = (keys.has('shift') || keys.has(' ')) && state.stamina > 0.02;
  state.stamina = Math.max(0, Math.min(1, state.stamina + (sprinting && (dx || dy) ? -dt * 0.24 : dt * 0.16)));
  let speed = state.mounted ? (sprinting ? 620 : 405) : (sprinting ? 385 : 248);
  if (isWater(state.player.x, state.player.y) && !state.mounted) speed *= 0.52; // wading the Moon River
  state.player.moving = Boolean(dx || dy);
  if (dx) state.player.face = dx > 0 ? 1 : -1;
  state.player.x = Math.max(45, Math.min(WORLD.width - 45, state.player.x + dx * speed * dt));
  state.player.y = Math.max(55, Math.min(WORLD.height - 45, state.player.y + dy * speed * dt));
  state.horse.moving = state.mounted && state.player.moving;
  if (state.mounted) {
    state.horse.x = state.player.x;
    state.horse.y = state.player.y;
    state.horse.face = state.player.face;
  }

  for (const shard of state.shards) {
    if (!shard.taken && Math.hypot(shard.x - state.player.x, shard.y - state.player.y) < 72) {
      shard.taken = true;
      state.shardCount += 1;
      toast(`✦ Star shard ${state.shardCount}/12 collected!`, 3);
    }
  }
  const q = state.quest;
  if (q && state.questIndex > 0 && Math.hypot(q.x - state.player.x, q.y - state.player.y) < 165) advanceQuest();
}

// Deterministic screenshot scenes: real gameplay states, reached with ?shot=1..4.
function applyShot(name) {
  const scenes = {
    1: { x: 980, y: 1630, quest: 0, mounted: true, shards: 2, zoom: 1.05, toast: 'Welcome to Willow Town!' },
    2: { x: 1740, y: 1392, quest: 2, mounted: true, shards: 5, zoom: 1.18, toast: 'Riding Comet across Moon Bridge' },
    3: { x: 2020, y: 860, quest: 2, mounted: true, shards: 7, zoom: 0.72, toast: 'Aurora Castle & the Frost Peaks ♜' },
    4: { x: 2020, y: 940, quest: 2, mounted: false, horse: [2145, 960], shards: 7, map: true, toast: 'One connected world: town, forest, river, castle, desert & shore' },
  };
  const scene = scenes[name];
  if (!scene) return;
  state.player.x = scene.x; state.player.y = scene.y;
  state.player.face = 1; state.player.moving = Boolean(scene.mounted);
  state.questIndex = scene.quest; state.quest = QUESTS[scene.quest];
  state.mounted = Boolean(scene.mounted);
  state.mapOpen = Boolean(scene.map);
  state.beaconLit = Boolean(scene.beacon);
  state.shardCount = scene.shards;
  state.shards.forEach((s, i) => { s.taken = i < scene.shards; });
  if (scene.horse) [state.horse.x, state.horse.y] = scene.horse;
  else { state.horse.x = scene.x; state.horse.y = scene.y; }
  state.horse.face = scene.mounted ? 1 : -1;
  state.horse.moving = Boolean(scene.mounted);
  state.zoom = scene.zoom || 1;
  toast(scene.toast, 999);
}
applyShot(shot);

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  if (!shot) update(dt);
  else elapsed = 2.4; // fixed animation phase: screenshots are reproducible renders

  const cam = camera();
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.save();
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x, -cam.y);
  drawWorld(ctx, state, cam, elapsed);
  ctx.restore();

  // Soft vignette + warm light, kept off the HUD.
  const vg = ctx.createRadialGradient(innerWidth / 2, innerHeight / 2, innerHeight * 0.35, innerWidth / 2, innerHeight / 2, innerWidth * 0.72);
  vg.addColorStop(0, 'rgba(255,240,190,0)');
  vg.addColorStop(1, 'rgba(20,40,35,.22)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, innerWidth, innerHeight);

  drawHud(ctx, state, innerWidth, innerHeight, elapsed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
