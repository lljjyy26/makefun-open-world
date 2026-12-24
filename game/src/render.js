// Canvas renderer: layered terrain, landmarks, characters, HUD, minimap and the full map.
import { WORLD, LANDMARKS, ROADS, HOUSES, TREES, PINES, ROCKS, FLOWERS, CACTI, CRYSTALS, biomeAt } from './world.js';

const TAU = Math.PI * 2;

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}
function circle(ctx, x, y, r, color) { ellipse(ctx, x, y, r, r, color); }
function roundRect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}
function label(ctx, text, x, y, size = 22, color = '#ffffff', align = 'center') {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (color !== '#3d2b00') {
    ctx.lineWidth = Math.max(4, size / 5); ctx.strokeStyle = 'rgba(13,34,24,.88)';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}
function labelPill(ctx, text, x, y, size = 21, color = '#fff3b0') {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 30;
  roundRect(ctx, x - w / 2, y - size * 0.82, w, size * 1.64, size * 0.82, 'rgba(13,34,24,.82)');
  ctx.strokeStyle = 'rgba(255,209,102,.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.82, w, size * 1.64, size * 0.82); ctx.stroke();
  label(ctx, text, x, y + 1, size, color);
}
function shadow(ctx, x, y, rx, ry = rx * 0.32) { ellipse(ctx, x, y, rx, ry, 'rgba(23,43,28,.28)'); }

function drawTerrain(ctx, view, time) {
  const g = ctx.createLinearGradient(0, 0, WORLD.width, WORLD.height);
  g.addColorStop(0, '#4da85e'); g.addColorStop(0.45, '#79c356');
  g.addColorStop(0.72, '#a8cf58'); g.addColorStop(1, '#e3bd63');
  ctx.fillStyle = g; ctx.fillRect(view.x - 80, view.y - 80, view.w + 160, view.h + 160);

  ellipse(ctx, 620, 620, 900, 620, 'rgba(35,105,61,.42)');          // Whisperwood
  ellipse(ctx, 940, 1430, 560, 430, 'rgba(244,211,94,.34)');        // town meadow
  ellipse(ctx, 2180, 620, 760, 520, 'rgba(116,180,105,.48)');       // highlands
  ellipse(ctx, 3220, 430, 900, 560, '#eaf7ff');                     // snowfield
  ellipse(ctx, 3300, 1900, 980, 760, '#f2c063');                    // desert
  ellipse(ctx, 3300, 1900, 760, 560, 'rgba(255,214,130,.65)');
  ellipse(ctx, 650, 2100, 760, 480, 'rgba(126,200,80,.5)');

  // Mown / wild grass patches on a deterministic grid, only inside the camera.
  const step = 150;
  for (let gy = Math.floor(view.y / step) * step; gy < view.y + view.h + step; gy += step) {
    for (let gx = Math.floor(view.x / step) * step; gx < view.x + view.w + step; gx += step) {
      const n = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
      const f = n - Math.floor(n);
      if (f > 0.42) ellipse(ctx, gx + f * 90, gy + f * 60, 72 + f * 55, 30 + f * 24,
        f > 0.72 ? 'rgba(255,255,190,.13)' : 'rgba(31,105,52,.13)');
    }
  }

  // Desert dunes and snow sparkle.
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(184,111,43,.28)';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(2820 + i * 115, 1500 + (i % 4) * 210, 150, 0.15, Math.PI * 0.82); ctx.stroke();
  }
  for (let i = 0; i < 70; i++) {
    const x = 2650 + ((i * 173) % 1080), y = 90 + ((i * 211) % 720);
    circle(ctx, x, y, 3 + (i % 3), 'rgba(255,255,255,.9)');
  }

  drawWater(ctx, time);
  drawRoads(ctx);

  for (const f of FLOWERS) {
    if (!inView(f, view, 30)) continue;
    const colors = ['#ffffff', '#ffd166', '#ff8fa3', '#cdb4ff'];
    circle(ctx, f.x, f.y, 5 * f.s, colors[Math.floor(f.tone * 4) % 4]);
    circle(ctx, f.x + 9, f.y + 5, 3.5 * f.s, colors[Math.floor(f.tone * 7) % 4]);
  }
}

function drawWater(ctx, time) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const river = () => {
    ctx.beginPath();
    for (let y = -60; y <= 2240; y += 70) {
      const x = 1740 + Math.sin(y / 420) * 130;
      if (y === -60) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
  };
  ctx.strokeStyle = '#d9bd7a'; ctx.lineWidth = 218; river(); ctx.stroke();
  const g = ctx.createLinearGradient(1500, 0, 2050, 2300);
  g.addColorStop(0, '#48cae4'); g.addColorStop(0.55, '#00b4d8'); g.addColorStop(1, '#0077b6');
  ctx.strokeStyle = g; ctx.lineWidth = 188; river(); ctx.stroke();
  ellipse(ctx, 2050, 2400, 820, 330, '#d9bd7a');
  ellipse(ctx, 2050, 2390, 780, 300, '#0096c7');
  ellipse(ctx, 1900, 2330, 520, 190, 'rgba(72,202,228,.75)');

  ctx.strokeStyle = 'rgba(255,255,255,.62)'; ctx.lineWidth = 5;
  for (let i = 0; i < 34; i++) {
    const y = 40 + i * 68, x = 1740 + Math.sin(y / 420) * 130 + Math.sin(time * 1.6 + i) * 34;
    ctx.beginPath(); ctx.arc(x, y, 26 + (i % 4) * 7, 0.25, Math.PI * 0.8); ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const x = 1450 + i * 78, y = 2310 + Math.sin(time + i * 1.7) * 16 + (i % 3) * 42;
    ctx.beginPath(); ctx.arc(x, y, 34, 0.2, Math.PI * 0.85); ctx.stroke();
  }
}

function drawRoads(ctx) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const pass of [[54, 'rgba(126,86,45,.55)'], [42, '#d9b878'], [30, '#ecd29a']]) {
    ctx.lineWidth = pass[0]; ctx.strokeStyle = pass[1];
    for (const road of ROADS) {
      ctx.beginPath();
      road.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.stroke();
    }
  }
  // Stepping stones along every route.
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++) {
    const [ax, ay] = road[i], [bx, by] = road[i + 1];
    const steps = Math.floor(Math.hypot(bx - ax, by - ay) / 92);
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      ellipse(ctx, ax + (bx - ax) * t, ay + (by - ay) * t, 15, 8, 'rgba(150,118,74,.5)');
    }
  }
}

function inView(p, view, pad = 180) {
  return p.x > view.x - pad && p.x < view.x + view.w + pad && p.y > view.y - pad && p.y < view.y + view.h + pad;
}

function drawTree(ctx, rawTree, pine = false) {
  const t = { ...rawTree, s: rawTree.s * 0.82 };
  shadow(ctx, t.x + 12, t.y + 8, 48 * t.s);
  ctx.fillStyle = '#6f4518';
  ctx.fillRect(t.x - 7 * t.s, t.y - 34 * t.s, 14 * t.s, 42 * t.s);
  if (pine) {
    const greens = ['#14532d', '#166534', '#15803d'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      const w = (62 - i * 14) * t.s, top = t.y - (128 - i * 34) * t.s, base = t.y - (34 + i * 28) * t.s;
      ctx.moveTo(t.x - w, base); ctx.lineTo(t.x, top); ctx.lineTo(t.x + w, base); ctx.closePath(); ctx.fill();
    }
    circle(ctx, t.x, t.y - 128 * t.s, 7 * t.s, '#ffffff');
    return;
  }
  const greens = t.tone > 0.82 ? ['#d95d39', '#f08a3c', '#ffb703'] : ['#14663a', '#218a47', '#4fc45a'];
  circle(ctx, t.x - 34 * t.s, t.y - 58 * t.s, 42 * t.s, greens[0]);
  circle(ctx, t.x + 34 * t.s, t.y - 58 * t.s, 44 * t.s, greens[0]);
  circle(ctx, t.x, t.y - 92 * t.s, 56 * t.s, greens[1]);
  ctx.strokeStyle = 'rgba(10,61,34,.5)'; ctx.lineWidth = 4 * t.s;
  ctx.beginPath(); ctx.arc(t.x, t.y - 92 * t.s, 56 * t.s, Math.PI * 0.15, Math.PI * 0.9); ctx.stroke();
  circle(ctx, t.x - 18 * t.s, t.y - 108 * t.s, 34 * t.s, greens[2]);
  circle(ctx, t.x + 24 * t.s, t.y - 76 * t.s, 10 * t.s, 'rgba(255,255,255,.28)');
  if (t.tone > 0.55) for (let i = 0; i < 5; i++)
    circle(ctx, t.x + Math.sin(i * 2.4 + t.tone * 9) * 42 * t.s, t.y - 78 * t.s + Math.cos(i * 1.9) * 28 * t.s, 6 * t.s, '#ff5964');
}

function drawHouse(ctx, h) {
  shadow(ctx, h.x, h.y + 54, 96, 24);
  roundRect(ctx, h.x - 78, h.y - 42, 156, 96, 10, h.wall);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(h.x - 78, h.y - 42, 156, 14);
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - 98, h.y - 34); ctx.lineTo(h.x, h.y - 122); ctx.lineTo(h.x + 98, h.y - 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.28)';
  ctx.beginPath();
  ctx.moveTo(h.x, h.y - 122); ctx.lineTo(h.x + 98, h.y - 34); ctx.lineTo(h.x + 30, h.y - 34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,40,20,.45)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(h.x - 98, h.y - 34); ctx.lineTo(h.x + 98, h.y - 34); ctx.stroke();
  roundRect(ctx, h.x - 20, h.y + 2, 40, 52, 16, '#5e3a1e');
  circle(ctx, h.x + 11, h.y + 28, 4, '#ffd166');
  for (const dx of [-52, 52]) {
    roundRect(ctx, h.x + dx - 17, h.y - 18, 34, 34, 5, '#bde0fe');
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.strokeRect(h.x + dx - 17, h.y - 18, 34, 34);
    ctx.beginPath(); ctx.moveTo(h.x + dx, h.y - 18); ctx.lineTo(h.x + dx, h.y + 16); ctx.stroke();
    roundRect(ctx, h.x + dx - 22, h.y + 18, 44, 12, 5, '#e63946');
  }
  ctx.fillStyle = '#8d6e63'; ctx.fillRect(h.x + 42, h.y - 108, 24, 42);
}

function drawCastle(ctx, x, y, time) {
  shadow(ctx, x, y + 118, 250, 42);
  roundRect(ctx, x - 190, y - 40, 380, 160, 16, '#cfd8e3');
  roundRect(ctx, x - 190, y - 40, 380, 34, 16, '#eef4fb');
  for (const dx of [-205, 205]) {
    roundRect(ctx, x + dx - 58, y - 190, 116, 310, 18, '#b8c6db');
    ctx.fillStyle = '#4361ee';
    ctx.beginPath(); ctx.moveTo(x + dx - 76, y - 184); ctx.lineTo(x + dx, y - 300); ctx.lineTo(x + dx + 76, y - 184); ctx.closePath(); ctx.fill();
    const wave = Math.sin(time * 4 + dx) * 7;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(x + dx, y - 300); ctx.lineTo(x + dx + 58, y - 282 + wave); ctx.lineTo(x + dx, y - 262); ctx.closePath(); ctx.fill();
    roundRect(ctx, x + dx - 17, y - 128, 34, 52, 16, '#26355d');
  }
  roundRect(ctx, x - 82, y - 230, 164, 350, 20, '#dbe7f5');
  ctx.fillStyle = '#7209b7';
  ctx.beginPath(); ctx.moveTo(x - 104, y - 222); ctx.lineTo(x, y - 366); ctx.lineTo(x + 104, y - 222); ctx.closePath(); ctx.fill();
  circle(ctx, x, y - 372, 13, '#ffd166');
  roundRect(ctx, x - 24, y - 176, 48, 76, 24, '#3a0ca3');
  roundRect(ctx, x - 48, y + 24, 96, 96, 44, '#46351f');
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 6; ctx.strokeRect(x - 48, y + 24, 96, 96);
  for (let i = -3; i <= 3; i++) roundRect(ctx, x + i * 52 - 17, y - 72, 34, 36, 5, '#aebfd6');
  label(ctx, '♜ AURORA CASTLE', x, y + 158, 27, '#ffffff');
}

function drawLighthouse(ctx, x, y, time, lit) {
  shadow(ctx, x, y + 92, 110, 28);
  ellipse(ctx, x, y + 74, 150, 46, '#c9b18c');
  for (let i = 0; i < 5; i++) {
    const w = 96 - i * 10;
    ctx.fillStyle = i % 2 ? '#ffffff' : '#e63946';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + 78 - i * 58); ctx.lineTo(x + w / 2, y + 78 - i * 58);
    ctx.lineTo(x + (w - 10) / 2, y + 20 - i * 58); ctx.lineTo(x - (w - 10) / 2, y + 20 - i * 58);
    ctx.closePath(); ctx.fill();
  }
  roundRect(ctx, x - 42, y - 258, 84, 52, 10, '#263238');
  circle(ctx, x, y - 232, 25, lit ? '#fff3b0' : '#90caf9');
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.moveTo(x - 58, y - 256); ctx.lineTo(x, y - 318); ctx.lineTo(x + 58, y - 256); ctx.closePath(); ctx.fill();
  if (lit || Math.sin(time) > -0.2) {
    const a = Math.sin(time * 0.7) * 0.35;
    const g = ctx.createLinearGradient(x, y - 232, x + Math.cos(a) * 520, y - 232 + Math.sin(a) * 520);
    g.addColorStop(0, 'rgba(255,243,176,.75)'); g.addColorStop(1, 'rgba(255,243,176,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x, y - 232);
    ctx.lineTo(x + Math.cos(a - 0.13) * 540, y - 232 + Math.sin(a - 0.13) * 540);
    ctx.lineTo(x + Math.cos(a + 0.13) * 540, y - 232 + Math.sin(a + 0.13) * 540);
    ctx.closePath(); ctx.fill();
  }
  label(ctx, '☀ BEACON SHORE', x, y + 138, 26);
}

function drawWindmill(ctx, x, y, time) {
  shadow(ctx, x, y + 96, 110, 28);
  ctx.fillStyle = '#f1fa8c';
  ctx.beginPath(); ctx.moveTo(x - 66, y + 92); ctx.lineTo(x - 38, y - 150); ctx.lineTo(x + 38, y - 150); ctx.lineTo(x + 66, y + 92); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bc6c25';
  ctx.beginPath(); ctx.moveTo(x - 58, y - 146); ctx.lineTo(x, y - 224); ctx.lineTo(x + 58, y - 146); ctx.closePath(); ctx.fill();
  roundRect(ctx, x - 22, y + 28, 44, 64, 18, '#6f4518');
  ctx.save(); ctx.translate(x, y - 142); ctx.rotate(time * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#7f5539'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -150); ctx.stroke();
    roundRect(ctx, 4, -150, 42, 104, 8, 'rgba(255,255,255,.92)');
  }
  ctx.restore(); circle(ctx, x, y - 142, 15, '#bc6c25');
  label(ctx, '✿ SUNMILL', x, y + 132, 25);
}

function drawShrine(ctx, x, y, time) {
  shadow(ctx, x, y + 62, 150, 34);
  ellipse(ctx, x, y + 42, 170, 58, '#cdbb96');
  for (const dx of [-112, 112]) {
    roundRect(ctx, x + dx - 24, y - 150, 48, 205, 12, '#8d99ae');
    circle(ctx, x + dx, y - 166, 30, '#a8dadc');
  }
  ctx.strokeStyle = '#6d6875'; ctx.lineWidth = 28;
  ctx.beginPath(); ctx.arc(x, y - 118, 116, Math.PI, TAU); ctx.stroke();
  const pulse = 1 + Math.sin(time * 3) * 0.08;
  ctx.save(); ctx.translate(x, y - 54); ctx.scale(pulse, pulse); ctx.rotate(Math.PI / 4);
  roundRect(ctx, -34, -34, 68, 68, 10, '#00f5d4');
  roundRect(ctx, -20, -20, 40, 40, 7, '#caffbf');
  ctx.restore();
  for (let i = 0; i < 10; i++) {
    const a = time * 1.4 + i * TAU / 10;
    circle(ctx, x + Math.cos(a) * 92, y - 54 + Math.sin(a) * 46, 6, '#fefae0');
  }
  label(ctx, '✦ FOREST SHRINE', x, y + 112, 26, '#caffbf');
}

function drawRuins(ctx, x, y, time) {
  shadow(ctx, x, y + 96, 260, 42);
  ellipse(ctx, x, y + 70, 300, 86, '#d9a05b');
  for (const [dx, h, tilt] of [[-210, 190, -0.05], [-120, 260, 0.03], [120, 230, -0.02], [215, 160, 0.07]]) {
    ctx.save(); ctx.translate(x + dx, y + 72); ctx.rotate(tilt);
    roundRect(ctx, -34, -h, 68, h, 10, '#e9c46a');
    ctx.fillStyle = 'rgba(146,84,32,.35)';
    for (let yy = -h + 34; yy < -20; yy += 42) ctx.fillRect(-34, yy, 68, 7);
    roundRect(ctx, -48, -h - 24, 96, 28, 8, '#f4d58d');
    ctx.restore();
  }
  ctx.fillStyle = '#bc6c25';
  ctx.beginPath(); ctx.moveTo(x - 150, y - 178); ctx.lineTo(x + 150, y - 178); ctx.lineTo(x + 118, y - 132); ctx.lineTo(x - 118, y - 132); ctx.closePath(); ctx.fill();
  const pulse = 1 + Math.sin(time * 2.6) * 0.1;
  ctx.save(); ctx.translate(x, y - 38); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff5400';
  ctx.beginPath(); ctx.moveTo(0, -72); ctx.lineTo(42, 0); ctx.lineTo(0, 72); ctx.lineTo(-42, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffea00';
  ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(22, 0); ctx.lineTo(0, 40); ctx.lineTo(-22, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
  label(ctx, '◆ EMBER RUINS', x, y + 142, 27, '#ffe5b4');
}

function drawBridgeAndTown(ctx, state, time) {
  // Moon Bridge over the river.
  shadow(ctx, 1740, 1452, 260, 34);
  roundRect(ctx, 1510, 1348, 460, 86, 28, '#a9744f');
  roundRect(ctx, 1510, 1348, 460, 22, 12, '#d6a15f');
  for (let x = 1540; x < 1960; x += 52) { ctx.fillStyle = 'rgba(90,55,25,.35)'; ctx.fillRect(x, 1352, 8, 78); }
  for (const x of [1545, 1740, 1935]) {
    ctx.fillStyle = '#6f4518'; ctx.fillRect(x - 8, 1278, 16, 82);
    circle(ctx, x, 1264, 22, '#fff3b0'); circle(ctx, x, 1264, 34, 'rgba(255,243,176,.25)');
  }
  label(ctx, '≈ MOON BRIDGE', 1740, 1492, 25, '#caf0f8');

  // Willow Town fountain, market stalls and bunting.
  const x = 940, y = 1430;
  ellipse(ctx, x, y + 34, 190, 74, '#d9c29a');
  ellipse(ctx, x, y + 22, 128, 52, '#48cae4');
  ellipse(ctx, x, y + 16, 104, 40, '#90e0ef');
  ctx.fillStyle = '#8d99ae'; ctx.fillRect(x - 12, y - 92, 24, 104);
  circle(ctx, x, y - 104, 24, '#ffd166');
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 6;
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(x, y - 92);
    ctx.quadraticCurveTo(x + dir * 72, y - 128 + Math.sin(time * 5) * 5, x + dir * 104, y - 18); ctx.stroke();
  }
  for (const [sx, color] of [[690, '#e63946'], [1190, '#4361ee']]) {
    shadow(ctx, sx, 1438, 92, 22);
    roundRect(ctx, sx - 76, 1372, 152, 62, 10, '#a9744f');
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : color;
      ctx.beginPath(); ctx.moveTo(sx - 88 + i * 30, 1374); ctx.lineTo(sx - 73 + i * 30, 1328); ctx.lineTo(sx - 58 + i * 30, 1374); ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 7; i++) circle(ctx, sx - 54 + i * 18, 1398, 10, ['#ff5964', '#ffd166', '#8ac926'][i % 3]);
  }
  ctx.strokeStyle = 'rgba(70,50,30,.65)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(700, 1240); ctx.quadraticCurveTo(940, 1330, 1180, 1240); ctx.stroke();
  for (let i = 0; i < 13; i++) {
    const t = i / 12, bx = 700 + 480 * t, by = 1240 + Math.sin(t * Math.PI) * 48;
    ctx.fillStyle = ['#ff5964', '#ffd166', '#06d6a0', '#4cc9f0'][i % 4];
    ctx.beginPath(); ctx.moveTo(bx - 13, by); ctx.lineTo(bx + 13, by); ctx.lineTo(bx, by + 30); ctx.closePath(); ctx.fill();
  }
  label(ctx, '⌂ WILLOW TOWN', x, y + 132, 28, '#fff3b0');
}

function drawPerson(ctx, p, time, isHero = false) {
  const bob = Math.sin(time * (p.moving ? 11 : 2.2) + (p.phase || 0)) * (p.moving ? 4 : 1.5);
  const y = p.y + bob;
  shadow(ctx, p.x, p.y + 42, 34, 12);
  if (isHero) {
    ctx.fillStyle = '#d90429';
    ctx.beginPath();
    ctx.moveTo(p.x - 8, y - 42); ctx.quadraticCurveTo(p.x - 58 - (p.face || 1) * 18, y + 4, p.x - 34, y + 42);
    ctx.lineTo(p.x + 12, y + 28); ctx.closePath(); ctx.fill();
  }
  const step = p.moving ? Math.sin(time * 11 + (p.phase || 0)) * 13 : 0;
  ctx.strokeStyle = '#263238'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x - 10, y + 12); ctx.lineTo(p.x - 12 + step, y + 42); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 10, y + 12); ctx.lineTo(p.x + 12 - step, y + 42); ctx.stroke();
  roundRect(ctx, p.x - 27, y - 46, 54, 66, 20, p.coat);
  roundRect(ctx, p.x - 27, y - 8, 54, 13, 6, '#5e3a1e');
  circle(ctx, p.x, y - 2, 7, '#ffd166');
  ctx.strokeStyle = p.coat; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(p.x - 24, y - 32); ctx.lineTo(p.x - 40, y + 8 - step * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 24, y - 32); ctx.lineTo(p.x + 40, y + 8 + step * 0.5); ctx.stroke();
  circle(ctx, p.x - 41, y + 10 - step * 0.5, 9, p.skin);
  circle(ctx, p.x + 41, y + 10 + step * 0.5, 9, p.skin);
  if (isHero) {
    ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(p.x + 42, y + 8); ctx.lineTo(p.x + 76, y - 28); ctx.stroke();
    circle(ctx, p.x + 42, y + 8, 7, '#ffd166');
    roundRect(ctx, p.x - 48, y - 38, 20, 48, 9, '#4361ee');
    circle(ctx, p.x - 38, y - 14, 11, '#ffd166');
  }
  circle(ctx, p.x, y - 72, 27, p.skin);
  ctx.fillStyle = p.hair;
  ctx.beginPath(); ctx.arc(p.x, y - 80, 28, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(p.x - 28, y - 84, 12, isHero ? 34 : 24);
  ctx.fillRect(p.x + 16, y - 84, 12, isHero ? 34 : 24);
  circle(ctx, p.x - 9, y - 70, 3.5, '#17202a'); circle(ctx, p.x + 9, y - 70, 3.5, '#17202a');
  ctx.strokeStyle = '#7c3f21'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, y - 61, 8, 0.15, Math.PI - 0.15); ctx.stroke();
  circle(ctx, p.x - 18, y - 61, 6, 'rgba(255,120,140,.55)');
  circle(ctx, p.x + 18, y - 61, 6, 'rgba(255,120,140,.55)');
  if (isHero) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(p.x - 24, y - 98); ctx.lineTo(p.x, y - 124); ctx.lineTo(p.x + 24, y - 98); ctx.lineTo(p.x + 12, y - 88); ctx.lineTo(p.x - 12, y - 88); ctx.closePath(); ctx.fill();
  }
  if (p.name) labelPill(ctx, p.name, p.x, y - 138, 20, '#ffffff');
}

function drawHorse(ctx, horse, time, rider = null) {
  const dir = horse.face || 1;
  const gallop = horse.moving ? Math.sin(time * 13) : 0;
  const y = horse.y + Math.abs(gallop) * (horse.moving ? -7 : 0);
  shadow(ctx, horse.x, horse.y + 58, 92, 20);
  ctx.strokeStyle = '#5e3a1e'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  for (const [dx, ph] of [[-58, 0], [-34, Math.PI], [48, Math.PI], [72, 0]]) {
    const swing = horse.moving ? Math.sin(time * 13 + ph) * 24 : 0;
    ctx.beginPath(); ctx.moveTo(horse.x + dx * dir, y + 22);
    ctx.lineTo(horse.x + (dx + swing) * dir, y + 62); ctx.stroke();
  }
  ctx.strokeStyle = '#3d2612'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(horse.x - 88 * dir, y - 22);
  ctx.quadraticCurveTo(horse.x - 132 * dir, y + 8 + gallop * 8, horse.x - 116 * dir, y + 52); ctx.stroke();
  ellipse(ctx, horse.x, y, 96, 47, '#8a5a33');
  ellipse(ctx, horse.x - 8 * dir, y - 12, 78, 34, '#a9744f');
  ctx.save(); ctx.translate(horse.x + 78 * dir, y - 34); ctx.rotate(dir * -0.62);
  roundRect(ctx, -22, -58, 44, 92, 20, '#8a5a33');
  ctx.restore();
  ctx.save(); ctx.translate(horse.x + 126 * dir, y - 82); ctx.rotate(dir * 0.42);
  ellipse(ctx, 0, 0, 48, 25, '#a9744f');
  ellipse(ctx, 34 * dir, 5, 24, 17, '#c08a5a');
  circle(ctx, 12 * dir, -9, 5, '#17202a');
  ctx.fillStyle = '#5e3a1e';
  ctx.beginPath(); ctx.moveTo(-18 * dir, -18); ctx.lineTo(-6 * dir, -48); ctx.lineTo(8 * dir, -18); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#3d2612'; ctx.lineWidth = 18;
  ctx.beginPath(); ctx.moveTo(horse.x + 58 * dir, y - 58);
  ctx.quadraticCurveTo(horse.x + 92 * dir, y - 96, horse.x + 116 * dir, y - 104); ctx.stroke();
  roundRect(ctx, horse.x - 42, y - 58, 84, 34, 13, '#d90429');
  roundRect(ctx, horse.x - 30, y - 68, 60, 24, 10, '#6f4518');
  circle(ctx, horse.x, y - 34, 12, '#ffd166');
  if (rider) drawPerson(ctx, { ...rider, x: horse.x, y: y - 66, moving: false, name: '' }, time, true);
  else label(ctx, '★ Comet — press E to ride', horse.x, y - 142, 21, '#fff3b0');
}

function drawShard(ctx, s, time) {
  const y = s.y + Math.sin(time * 3 + s.id) * 9;
  circle(ctx, s.x, y, 34 + Math.sin(time * 4 + s.id) * 5, 'rgba(255,209,102,.28)');
  ctx.save(); ctx.translate(s.x, y); ctx.rotate(Math.PI / 4 + Math.sin(time * 2 + s.id) * 0.15);
  roundRect(ctx, -17, -17, 34, 34, 7, '#ffd166');
  roundRect(ctx, -9, -9, 18, 18, 5, '#fff3b0');
  ctx.restore();
}

function drawQuestRoute(ctx, state, time) {
  const q = state.quest;
  if (!q) return;
  const pts = [[state.player.x, state.player.y]];
  // Route through the nearest road landmark so the gold trail reads as a journey, not a laser.
  const mid = LANDMARKS.reduce((best, l) => {
    const d = Math.hypot(l.x - (state.player.x + q.x) / 2, l.y - (state.player.y + q.y) / 2);
    return d < best.d ? { l, d } : best;
  }, { l: LANDMARKS[0], d: Infinity }).l;
  if (Math.hypot(mid.x - q.x, mid.y - q.y) > 260) pts.push([mid.x, mid.y]);
  pts.push([q.x, q.y]);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.setLineDash([2, 40]); ctx.lineDashOffset = -time * 84;
  ctx.strokeStyle = 'rgba(90,55,0,.6)'; ctx.lineWidth = 21;
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 14;
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 1 + Math.sin(time * 4) * 0.12;
  circle(ctx, q.x, q.y, 58 * pulse, 'rgba(255,214,10,.3)');
  label(ctx, '★', q.x, q.y - 72, 64, '#ffd60a');
}

export function drawWorld(ctx, state, view, time) {
  drawTerrain(ctx, view, time);
  drawBridgeAndTown(ctx, state, time);
  ctx.save(); ctx.translate(2180, 690); ctx.scale(1.14, 1.14); ctx.translate(-2180, -690);
  drawCastle(ctx, 2180, 560, time);
  ctx.restore();
  drawLighthouse(ctx, 2480, 2220, time, state.beaconLit);
  drawWindmill(ctx, 650, 2070, time);
  drawShrine(ctx, 520, 560, time);
  drawRuins(ctx, 3260, 1780, time);

  // Frost Peaks: a readable mountain range across the north-east.
  for (let i = 0; i < 7; i++) {
    const x = 2700 + i * 165, y = 430 - (i % 3) * 52, h = 300 + (i % 4) * 54;
    shadow(ctx, x, y + 112, 150, 30);
    ctx.fillStyle = i % 2 ? '#7d8ca3' : '#93a5bd';
    ctx.beginPath(); ctx.moveTo(x - 165, y + 116); ctx.lineTo(x, y - h); ctx.lineTo(x + 165, y + 116); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(x - 58, y - h + 104); ctx.lineTo(x, y - h); ctx.lineTo(x + 58, y - h + 104);
    ctx.lineTo(x + 24, y - h + 78); ctx.lineTo(x, y - h + 112); ctx.lineTo(x - 28, y - h + 76); ctx.closePath(); ctx.fill();
  }
  label(ctx, '▲ FROST PEAKS', 3180, 650, 27, '#ffffff');

  const objects = [];
  for (const t of TREES) if (inView(t, view)) objects.push({ y: t.y, draw: () => drawTree(ctx, t) });
  for (const t of PINES) if (inView(t, view)) objects.push({ y: t.y, draw: () => drawTree(ctx, t, true) });
  for (const r of ROCKS) if (inView(r, view)) objects.push({ y: r.y, draw: () => {
    shadow(ctx, r.x, r.y + 14, 42 * r.s, 13 * r.s);
    ellipse(ctx, r.x, r.y, 42 * r.s, 30 * r.s, r.tone > 0.5 ? '#9aa5b1' : '#7d8597');
    ellipse(ctx, r.x - 12 * r.s, r.y - 11 * r.s, 24 * r.s, 16 * r.s, '#cbd5e1');
  }});
  for (const c of CACTI) if (inView(c, view)) objects.push({ y: c.y, draw: () => {
    shadow(ctx, c.x, c.y + 34, 34 * c.s, 10 * c.s);
    ctx.strokeStyle = '#1b7a43'; ctx.lineWidth = 24 * c.s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(c.x, c.y + 34 * c.s); ctx.lineTo(c.x, c.y - 72 * c.s); ctx.stroke();
    ctx.lineWidth = 17 * c.s;
    ctx.beginPath(); ctx.moveTo(c.x, c.y - 28 * c.s); ctx.lineTo(c.x - 38 * c.s, c.y - 28 * c.s); ctx.lineTo(c.x - 38 * c.s, c.y - 62 * c.s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c.x, c.y - 8 * c.s); ctx.lineTo(c.x + 38 * c.s, c.y - 8 * c.s); ctx.lineTo(c.x + 38 * c.s, c.y - 46 * c.s); ctx.stroke();
    circle(ctx, c.x, c.y - 82 * c.s, 9 * c.s, '#ff8fa3');
  }});
  for (const c of CRYSTALS) if (inView(c, view)) objects.push({ y: c.y, draw: () => {
    const color = c.tone > 0.5 ? '#00f5d4' : '#c77dff';
    ctx.fillStyle = color;
    for (const [dx, h] of [[-24, 58], [0, 92], [25, 66]]) {
      ctx.beginPath(); ctx.moveTo(c.x + dx - 17 * c.s, c.y + 24);
      ctx.lineTo(c.x + dx, c.y - h * c.s); ctx.lineTo(c.x + dx + 17 * c.s, c.y + 24); ctx.closePath(); ctx.fill();
    }
  }});
  for (const h of HOUSES) if (inView(h, view, 260)) objects.push({ y: h.y + 54, draw: () => drawHouse(ctx, h) });
  for (const s of state.shards) if (!s.taken && inView(s, view)) objects.push({ y: s.y, draw: () => drawShard(ctx, s, time) });
  for (const n of state.npcs) if (inView(n, view)) objects.push({ y: n.y + 42, draw: () => drawPerson(ctx, n, time) });
  if (!state.mounted) objects.push({ y: state.horse.y + 58, draw: () => drawHorse(ctx, state.horse, time) });
  objects.push({ y: state.player.y + 60, draw: () => {
    if (state.mounted) drawHorse(ctx, { ...state.horse, x: state.player.x, y: state.player.y, face: state.player.face, moving: state.player.moving }, time, state.player);
    else drawPerson(ctx, state.player, time, true);
    labelPill(ctx, state.mounted ? 'YOU ★ COMET' : 'YOU', state.player.x, state.player.y - (state.mounted ? 246 : 158), 22);
  }});
  objects.sort((a, b) => a.y - b.y).forEach((o) => o.draw());

  drawQuestRoute(ctx, state, time);
  if (state.waypoint) {
    circle(ctx, state.waypoint.x, state.waypoint.y, 26 + Math.sin(time * 6) * 5, 'rgba(76,201,240,.35)');
    label(ctx, '◎', state.waypoint.x, state.waypoint.y, 42, '#caf0f8');
  }

  // Drifting cloud shadows and fireflies give the stills depth without hiding the route.
  for (let i = 0; i < 7; i++) {
    const x = ((i * 620 + time * 24) % (WORLD.width + 600)) - 300;
    const y = 260 + (i * 331) % 2050;
    ellipse(ctx, x, y, 230, 58, 'rgba(38,70,83,.13)');
    ellipse(ctx, x + 120, y - 24, 160, 44, 'rgba(38,70,83,.10)');
  }
  for (let i = 0; i < 46; i++) {
    const x = view.x + ((i * 197 + Math.sin(time + i) * 24) % Math.max(1, view.w));
    const y = view.y + ((i * 149 + Math.cos(time * 0.8 + i) * 18) % Math.max(1, view.h));
    circle(ctx, x, y, 3.2, 'rgba(255,243,176,.75)');
  }
}

function drawMinimap(ctx, state, x, y, w, h, big = false) {
  const sx = (wx) => x + (wx / WORLD.width) * w;
  const sy = (wy) => y + (wy / WORLD.height) * h;
  roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 18, 'rgba(20,34,28,.88)');
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#3f9d63'); g.addColorStop(0.55, '#8fce62'); g.addColorStop(1, '#e9c46a');
  roundRect(ctx, x, y, w, h, 13, g);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 13); ctx.clip();
  ellipse(ctx, sx(3340), sy(380), w * 0.145, h * 0.18, 'rgba(234,247,255,.88)');
  ellipse(ctx, sx(3400), sy(1980), w * 0.155, h * 0.22, 'rgba(242,192,99,.88)');
  ellipse(ctx, sx(560), sy(560), w * 0.17, h * 0.21, 'rgba(20,83,45,.5)');
  ctx.strokeStyle = '#00b4d8'; ctx.lineWidth = big ? 15 : 8; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let wy = 0; wy <= 2240; wy += 120) {
    const wx = 1740 + Math.sin(wy / 420) * 130;
    if (!wy) ctx.moveTo(sx(wx), sy(wy)); else ctx.lineTo(sx(wx), sy(wy));
  }
  ctx.stroke();
  ellipse(ctx, sx(2050), sy(2390), w * 0.2, h * 0.12, '#0096c7');
  ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = big ? 5 : 3;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([wx, wy], i) => i ? ctx.lineTo(sx(wx), sy(wy)) : ctx.moveTo(sx(wx), sy(wy)));
    ctx.stroke();
  }
  if (state.quest) {
    ctx.setLineDash([7, 7]); ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = big ? 6 : 4;
    ctx.beginPath(); ctx.moveTo(sx(state.player.x), sy(state.player.y));
    ctx.lineTo(sx(state.quest.x), sy(state.quest.y)); ctx.stroke(); ctx.setLineDash([]);
  }
  const labelOffsets = {
    town: [-8, -28], shrine: [0, -28], castle: [-34, -30], peaks: [6, -28],
    windmill: [0, -28], lighthouse: [0, -28], ruins: [0, -28], bridge: [42, -24],
  };
  for (const l of LANDMARKS) {
    circle(ctx, sx(l.x), sy(l.y), big ? 13 : 8, l.color);
    label(ctx, l.icon, sx(l.x), sy(l.y) + 1, big ? 17 : 12, '#17301f');
    if (big) {
      const [dx, dy] = labelOffsets[l.id] || [0, -27];
      label(ctx, l.name, sx(l.x) + dx, sy(l.y) + dy, 17, '#ffffff');
    }
  }
  if (state.quest) label(ctx, '★', sx(state.quest.x) + (big ? 27 : 0), sy(state.quest.y) - (big ? 20 : 20), big ? 34 : 26, '#ffd60a');
  circle(ctx, sx(state.player.x), sy(state.player.y), big ? 14 : 10, '#ffffff');
  circle(ctx, sx(state.player.x), sy(state.player.y), big ? 9 : 6, '#d90429');
  label(ctx, 'YOU', sx(state.player.x), sy(state.player.y) - (big ? 28 : 19), big ? 17 : 13, '#ffffff');
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 13); ctx.stroke();
}

export function drawHud(ctx, state, width, height, time) {
  if (state.mapOpen) {
    ctx.fillStyle = 'rgba(8,22,18,.84)'; ctx.fillRect(0, 0, width, height);
    const mh = Math.min(height - 108, (width - 80) * (WORLD.height / WORLD.width));
    const mw = mh * (WORLD.width / WORLD.height);
    const mx = (width - mw) / 2, my = 60;
    label(ctx, 'EMBERVALE — WORLD MAP', width / 2, 32, 30, '#ffd166');
    drawMinimap(ctx, state, mx, my, mw, mh, true);
    label(ctx, 'Gold route = quest · Roads link every landmark · M / ESC closes', width / 2, my + mh + 26, 17, '#ffffff');
    return;
  }
  // Title + quest card.
  roundRect(ctx, 18, 16, 414, 118, 20, 'rgba(18,35,29,.88)');
  ctx.strokeStyle = 'rgba(255,209,102,.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(18, 16, 414, 118, 20); ctx.stroke();
  label(ctx, 'EMBERVALE', 42, 43, 30, '#ffd166', 'left');
  label(ctx, `◆ ${biomeAt(state.player.x, state.player.y)} · N`, 406, 43, 14, '#caffbf', 'right');
  if (state.quest) {
    label(ctx, `★ QUEST ${state.questIndex + 1}/6 — ${state.quest.title}`, 42, 78, 18, '#ffffff', 'left');
    ctx.font = '600 15px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#d8f3dc';
    ctx.fillText(state.quest.text, 42, 106);
    const dist = Math.round(Math.hypot(state.quest.x - state.player.x, state.quest.y - state.player.y) / 10);
    label(ctx, `${dist}m`, 408, 106, 17, '#ffd60a', 'right');
  } else {
    label(ctx, '★ ALL QUESTS COMPLETE — FREE ROAM!', 42, 82, 19, '#caffbf', 'left');
  }

  drawMinimap(ctx, state, width - 292, 16, 274, 183);
  roundRect(ctx, width - 292, 172, 86, 27, 13, 'rgba(18,35,29,.88)');
  label(ctx, 'MAP · M', width - 249, 186, 14, '#ffffff');

  // Vitals / collection.
  roundRect(ctx, 18, height - 76, 306, 58, 18, 'rgba(18,35,29,.88)');
  label(ctx, '♥♥♥♥♥', 36, height - 47, 26, '#ff5964', 'left');
  roundRect(ctx, 142, height - 58, 88, 13, 7, 'rgba(255,255,255,.25)');
  roundRect(ctx, 142, height - 58, 88 * state.stamina, 13, 7, '#06d6a0');
  label(ctx, `✦ ${state.shardCount}/12`, 302, height - 47, 21, '#ffd166', 'right');

  // Controls.
  const controls = state.mounted
    ? 'WASD ride · SHIFT gallop · E dismount · CLICK route · M map'
    : 'WASD move · SHIFT sprint · E ride · F talk · CLICK route · M map';
  ctx.font = '700 15px system-ui, sans-serif';
  const cw = ctx.measureText(controls).width + 42;
  roundRect(ctx, width / 2 - cw / 2, height - 62, cw, 42, 21, 'rgba(18,35,29,.86)');
  label(ctx, controls, width / 2, height - 40, 15, '#ffffff');

  if (state.toast && time < state.toastUntil) {
    ctx.font = '800 18px system-ui, sans-serif';
    const tw = ctx.measureText(state.toast).width + 44;
    roundRect(ctx, width / 2 - tw / 2, height - 116, tw, 42, 21, 'rgba(255,209,102,.96)');
    ctx.strokeStyle = 'rgba(90,55,0,.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(width / 2 - tw / 2, height - 116, tw, 42, 21); ctx.stroke();
    label(ctx, state.toast, width / 2, height - 94, 18, '#3d2b00');
  }
  if (state.won) {
    roundRect(ctx, width / 2 - 330, height / 2 - 92, 660, 150, 28, 'rgba(18,35,29,.93)');
    label(ctx, '★ HERO OF EMBERVALE ★', width / 2, height / 2 - 42, 38, '#ffd166');
    label(ctx, 'Every landmark visited. Keep exploring — the world is yours.', width / 2, height / 2 + 12, 20, '#ffffff');
  }
}
