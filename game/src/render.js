// All drawing: the neon harbour backdrop, wet asphalt circuit, karts with
// drivers, item boxes, HUD, minimap, menu, pause and results screens.
import { VIEW_W, VIEW_H, WORLD, PALETTE, ITEMS, TOTAL_LAPS, CONTROLS_TEXT, TRACK_WIDTH } from './config.js';
import { CENTERLINE, pointAt, ITEM_BOX_SPOTS, BOOST_PADS, shortcutGeometry } from './track.js';

const CONTAINER_COLORS = ['#ff3ea5', '#22e6ff', '#ffc233', '#8dff57', '#ff6b4a', '#9b6bff', '#2e7fd9', '#e84a6f'];
let seed = 7;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawContainer(ctx, x, y, w, h, color, angle = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-w / 2 + 6, -h / 2 + 8, w, h);
  ctx.fillStyle = color; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(-w / 2, -h / 2, w, 7);
  ctx.strokeStyle = 'rgba(4,16,28,0.55)'; ctx.lineWidth = 2;
  for (let i = 1; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + (w / 7) * i, -h / 2 + 3);
    ctx.lineTo(-w / 2 + (w / 7) * i, h / 2 - 3);
    ctx.stroke();
  }
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

// Top-down gantry crane: two ground rails, one cross beam, a trolley and
// the container it carries, all axis-aligned so it sits on the dock grid.
function drawCrane(ctx, x, y, flip, color) {
  if (!clearOfTrack(x, y, 300, 200, -30)) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  ctx.strokeStyle = 'rgba(217,244,255,0.5)'; ctx.lineWidth = 6;
  for (const ry of [-86, 86]) {
    ctx.beginPath(); ctx.moveTo(-150, ry); ctx.lineTo(150, ry); ctx.stroke();
  }
  ctx.strokeStyle = color; ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.shadowColor = color; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(-40, -96); ctx.lineTo(-40, 96); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#12263f';
  for (const ry of [-86, 86]) { roundRect(ctx, -58, ry - 16, 36, 32, 6); ctx.fill(); }
  ctx.fillStyle = '#fff6c9'; ctx.shadowColor = '#fff6c9'; ctx.shadowBlur = 12;
  for (const ly of [-86, 0, 86]) { ctx.beginPath(); ctx.arc(-40, ly, 6, 0, 7); ctx.fill(); }
  ctx.shadowBlur = 0;
  drawContainer(ctx, 52, 0, 150, 46, '#ffc233');
  ctx.restore();
}

// True when an axis-aligned rect (centre x,y) stays clear of the circuit,
// so no building or container is ever cut by the road drawn over it.
function clearOfTrack(x, y, w, h, pad = 26) {
  for (let s = 0; s < CENTERLINE.length; s += 4) {
    const p = CENTERLINE[s];
    if (Math.abs(p.x - x) < w / 2 + TRACK_WIDTH / 2 + pad &&
        Math.abs(p.y - y) < h / 2 + TRACK_WIDTH / 2 + pad) return false;
  }
  return true;
}

function drawBoat(ctx, x, y, angle, hull, trim) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(120,230,255,0.14)';
  ctx.beginPath(); ctx.ellipse(0, 16, 150, 34, 0, 0, 7); ctx.fill();
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-130, -26); ctx.lineTo(80, -26); ctx.lineTo(140, 0); ctx.lineTo(80, 26); ctx.lineTo(-130, 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d3d5c'; ctx.fillRect(-118, -19, 196, 38);
  ctx.strokeStyle = trim; ctx.lineWidth = 4; ctx.strokeRect(-118, -19, 196, 38);
  // Deck containers aligned with the hull, cabin at the stern.
  drawContainer(ctx, 34, 0, 104, 34, trim);
  ctx.fillStyle = '#eaf7ff'; ctx.fillRect(-112, -15, 40, 30);
  ctx.fillStyle = '#123a5c'; ctx.fillRect(-104, -9, 24, 18);
  ctx.fillStyle = '#ffd76a';
  for (let i = 0; i < 3; i++) ctx.fillRect(-100 + i * 12, -4, 7, 8);
  ctx.restore();
}

function trackPath(ctx, width, style, dash = null) {
  ctx.strokeStyle = style; ctx.lineWidth = width;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash); else ctx.setLineDash([]);
  ctx.beginPath();
  CENTERLINE.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.closePath(); ctx.stroke();
  ctx.setLineDash([]);
}

// Pre-rendered harbour: water, dock apron, container yards, cranes, boats,
// warehouses, lighthouse and the full circuit with wet neon reflections.
export function buildHarborBackdrop() {
  seed = 7;
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const ctx = c.getContext('2d');
  const water = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  water.addColorStop(0, '#0d4a6e'); water.addColorStop(0.55, '#0a3d5e'); water.addColorStop(1, '#07304e');
  ctx.fillStyle = water; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  ctx.strokeStyle = 'rgba(140,240,255,0.32)'; ctx.lineWidth = 3;
  for (let i = 0; i < 420; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h, w = 26 + rand() * 110;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + (rand() - 0.5) * 8); ctx.stroke();
  }
  // Channel buoys in two straight lines in the water either side of the dock.
  for (let i = 0; i < 9; i++) {
    for (const x of [64, WORLD.w - 64]) {
      const y = 180 + i * 155;
      const col = CONTAINER_COLORS[i % CONTAINER_COLORS.length];
      ctx.strokeStyle = 'rgba(140,240,255,0.5)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.stroke();
      ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  // Dock apron island the circuit sits on, bright enough to read shrunk.
  ctx.fillStyle = '#21405f';
  roundRect(ctx, 130, 110, WORLD.w - 260, WORLD.h - 220, 90); ctx.fill();
  ctx.strokeStyle = 'rgba(34,230,255,0.9)'; ctx.lineWidth = 7;
  ctx.shadowColor = '#22e6ff'; ctx.shadowBlur = 18; ctx.stroke(); ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  for (let x = 170; x < WORLD.w - 170; x += 92) ctx.fillRect(x, 130, 3, WORLD.h - 260);
  for (let y = 150; y < WORLD.h - 150; y += 92) ctx.fillRect(150, y, WORLD.w - 300, 3);

  drawBoat(ctx, 420, 58, 0, '#123a5c', '#ff3ea5');
  drawBoat(ctx, 1980, 1542, Math.PI, '#17324f', '#22e6ff');
  drawBoat(ctx, 62, 830, Math.PI / 2, '#123a5c', '#ffc233');
  drawBoat(ctx, 2338, 760, -Math.PI / 2, '#17324f', '#8dff57');

  // Warehouses with lit windows and neon signs.
  const warehouses = [
    [880, 190, 430, 130, 'NEON HARBOR', '#22e6ff'], [1500, 1300, 460, 140, 'PIER NINE GP', '#ff3ea5'],
    [250, 300, 300, 120, 'DRIFT DOCKS', '#ffc233'], [1850, 240, 360, 120, 'TURBO FREIGHT', '#8dff57'],
    [1050, 1180, 380, 120, 'BOOST BAY', '#ff6b4a'], [620, 180, 300, 110, 'KART CO.', '#9b6bff'],
    [180, 620, 250, 110, 'FERRY', '#22e6ff'], [1980, 1020, 300, 110, 'OIL & CO', '#ffc233'],
  ];
  for (const [x, y, w, h, label, neon] of warehouses) {
    if (!clearOfTrack(x + w / 2, y + h / 2, w, h, 6)) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; roundRect(ctx, x + 10, y + 12, w, h, 10); ctx.fill();
    ctx.fillStyle = '#2b4a6e'; roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.fillStyle = '#38608c'; ctx.fillRect(x, y, w, 26);
    ctx.strokeStyle = neon; ctx.lineWidth = 3; ctx.shadowColor = neon; ctx.shadowBlur = 14;
    roundRect(ctx, x, y, w, h, 10); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe98a'; ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 10;
    for (let i = 0; i < Math.floor(w / 46); i++) ctx.fillRect(x + 22 + i * 46, y + h - 42, 26, 22);
    ctx.shadowBlur = 0;
    ctx.font = '900 36px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.shadowColor = neon; ctx.shadowBlur = 26; ctx.fillStyle = neon;
    ctx.fillText(label, x + w / 2, y + 60);
    ctx.shadowBlur = 0;
  }

  // Container yards on the dock grid: axis-aligned rows inside painted
  // yard bays, every bay checked clear of the circuit before it is drawn,
  // so nothing is ever cut in half by the road painted over it.
  const yards = [
    [620, 760], [1120, 900], [1500, 700], [900, 1120],
    [1760, 1120], [700, 1020], [1620, 520], [980, 640],
    [1420, 960], [1660, 860], [1240, 620], [1020, 820],
    [820, 560], [1540, 1140], [660, 640], [1960, 1320],
  ];
  for (const [x, y] of yards) {
    const rows = 3;
    const bayW = 226, bayH = rows * 54 + 22;
    if (!clearOfTrack(x, y + bayH / 2 - 27, bayW, bayH, 2)) continue;
    ctx.fillStyle = 'rgba(10,28,48,0.55)';
    roundRect(ctx, x - bayW / 2, y - 38, bayW, bayH, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,138,0.65)'; ctx.lineWidth = 3;
    ctx.setLineDash([16, 12]); ctx.stroke(); ctx.setLineDash([]);
    for (let r = 0; r < rows; r++) {
      const col = CONTAINER_COLORS[Math.floor(rand() * CONTAINER_COLORS.length)];
      drawContainer(ctx, x, y + r * 54, 190, 48, col);
    }
    // Yard floodlights: top-down lamp heads on the four bay corners.
    for (const [lx, ly] of [[x - bayW / 2, y - 38], [x + bayW / 2, y - 38],
                            [x - bayW / 2, y - 38 + bayH], [x + bayW / 2, y - 38 + bayH]]) {
      ctx.fillStyle = '#12263f'; ctx.beginPath(); ctx.arc(lx, ly, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff6c9'; ctx.shadowColor = '#fff6c9'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(lx, ly, 5, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    }
  }
  drawCrane(ctx, 1080, 250, 1, '#22e6ff');
  drawCrane(ctx, 2050, 560, -1, '#ff3ea5');
  drawCrane(ctx, 330, 1080, 1, '#ffc233');
  drawCrane(ctx, 1560, 1230, -1, '#8dff57');
  drawCrane(ctx, 760, 1330, 1, '#9b6bff');

  // Lighthouse from above on the south-west point: striped round tower
  // on a concrete pad, beam wedge sweeping out over the water.
  ctx.save(); ctx.translate(215, 1445);
  ctx.fillStyle = 'rgba(255,240,170,0.13)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-190, 130); ctx.lineTo(-40, 190); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b4a6e'; ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(34,230,255,0.8)'; ctx.lineWidth = 3; ctx.stroke();
  for (const [r, col] of [[42, '#ff4a5e'], [33, '#f4fbff'], [24, '#ff4a5e'], [15, '#f4fbff']]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#ffe98a'; ctx.shadowColor = '#ffe98a'; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
  ctx.restore();

  // Shortcut alley first (under the main road edges at both mouths).
  const sc = shortcutGeometry();
  ctx.strokeStyle = '#1b2436'; ctx.lineWidth = 96; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sc.ax, sc.ay); ctx.lineTo(sc.bx, sc.by); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,194,51,0.85)'; ctx.lineWidth = 5; ctx.setLineDash([26, 20]);
  ctx.beginPath(); ctx.moveTo(sc.ax, sc.ay); ctx.lineTo(sc.bx, sc.by); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffc233'; ctx.shadowColor = '#ffc233'; ctx.shadowBlur = 14;
  ctx.fillText('SHORTCUT', (sc.ax + sc.bx) / 2, (sc.ay + sc.by) / 2 - 58);
  ctx.shadowBlur = 0;
  const alleyAngle = Math.atan2(sc.by - sc.ay, sc.bx - sc.ax);
  const alleyNx = -Math.sin(alleyAngle), alleyNy = Math.cos(alleyAngle);
  for (let i = 0; i < 5; i++) {
    const t = 0.14 + i * 0.18;
    const x = sc.ax + (sc.bx - sc.ax) * t, y = sc.ay + (sc.by - sc.ay) * t;
    drawContainer(ctx, x + alleyNx * 92, y + alleyNy * 92, 130, 42, CONTAINER_COLORS[i % 8], alleyAngle);
    drawContainer(ctx, x - alleyNx * 92, y - alleyNy * 92, 130, 42, CONTAINER_COLORS[(i + 3) % 8], alleyAngle);
  }

  // Circuit: glowing neon kerbs, bright wet asphalt, centre dashes.
  ctx.shadowColor = '#ff3ea5'; ctx.shadowBlur = 26;
  trackPath(ctx, TRACK_WIDTH + 36, '#ff3ea5');
  ctx.shadowBlur = 0;
  trackPath(ctx, TRACK_WIDTH + 22, '#22e6ff');
  trackPath(ctx, TRACK_WIDTH + 12, '#ffffff');
  trackPath(ctx, TRACK_WIDTH, '#35466a');
  trackPath(ctx, TRACK_WIDTH - 26, '#41567e');
  trackPath(ctx, 6, 'rgba(255,255,255,0.95)', [34, 30]);
  // Floodlights from above, alternating along both edges: a round base
  // pad with a glowing lamp head, clear of the kerb, no floating poles.
  for (let i = 0; i < CENTERLINE.length; i += 28) {
    const p = CENTERLINE[i];
    const side = (i / 28) % 2 === 0 ? 1 : -1;
    const lx = p.x + p.nx * side * (TRACK_WIDTH / 2 + 54);
    const ly = p.y + p.ny * side * (TRACK_WIDTH / 2 + 54);
    const col = side > 0 ? '#22e6ff' : '#ffc233';
    ctx.fillStyle = 'rgba(255,244,190,0.10)';
    ctx.beginPath(); ctx.arc(lx, ly, 40, 0, 7); ctx.fill();
    ctx.fillStyle = '#12263f'; ctx.beginPath(); ctx.arc(lx, ly, 14, 0, 7); ctx.fill();
    ctx.strokeStyle = '#d9f4ff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.arc(lx, ly, 8, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  }
  // Wet reflections: bright neon streaks hugging both edges.
  for (let i = 0; i < CENTERLINE.length; i += 5) {
    const p = CENTERLINE[i];
    ctx.strokeStyle = i % 10 === 0 ? 'rgba(255,62,165,0.5)' : 'rgba(34,230,255,0.45)';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(p.x + p.nx * (TRACK_WIDTH / 2 - 14), p.y + p.ny * (TRACK_WIDTH / 2 - 14));
    ctx.lineTo(p.x + p.tx * 44 + p.nx * (TRACK_WIDTH / 2 - 14), p.y + p.ty * 44 + p.ny * (TRACK_WIDTH / 2 - 14));
    ctx.stroke();
  }
  const s = pointAt(0, 0);
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  for (let r = 0; r < 3; r++) for (let col = 0; col < 10; col++) {
    ctx.fillStyle = (r + col) % 2 ? '#0a1420' : '#f4fbff';
    ctx.fillRect(-18 + r * 13, -TRACK_WIDTH / 2 + col * (TRACK_WIDTH / 10), 13, TRACK_WIDTH / 10);
  }
  ctx.restore();
  // Start gantry posts and banner.
  for (const side of [-1, 1]) {
    const g = pointAt(2, side * (TRACK_WIDTH / 2 + 26));
    ctx.fillStyle = '#12263f'; ctx.fillRect(g.x - 13, g.y - 13, 26, 26);
    ctx.fillStyle = side < 0 ? '#22e6ff' : '#ff3ea5';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(g.x, g.y, 11, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  }
  ctx.font = '900 44px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#f4fbff'; ctx.shadowColor = '#22e6ff'; ctx.shadowBlur = 20;
  ctx.fillText('START · FINISH', s.x, s.y - TRACK_WIDTH / 2 - 42);
  ctx.shadowBlur = 0;

  // Boost pads painted on the road.
  for (const pad of BOOST_PADS) {
    const p = pointAt(pad.index, pad.lateral);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.fillStyle = 'rgba(34,230,255,0.3)'; roundRect(ctx, -34, -30, 68, 60, 10); ctx.fill();
    ctx.strokeStyle = '#22e6ff'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#bffbff';
    for (const off of [-16, 4]) {
      ctx.beginPath(); ctx.moveTo(off, -18); ctx.lineTo(off + 18, 0); ctx.lineTo(off, 18);
      ctx.lineTo(off + 8, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  return c;
}

export function drawKart(ctx, k, time) {
  ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.angle); ctx.scale(1.14, 1.14);
  // Boost flames and drift sparks read at a glance in screenshots.
  if (k.boost > 0) {
    const flick = 26 + Math.sin(time * 40 + k.slot) * 9;
    const grad = ctx.createLinearGradient(-24, 0, -24 - flick - 34, 0);
    grad.addColorStop(0, '#bffbff'); grad.addColorStop(0.45, '#22e6ff'); grad.addColorStop(1, 'rgba(255,62,165,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-22, -11); ctx.lineTo(-58 - flick, 0); ctx.lineTo(-22, 11); ctx.closePath(); ctx.fill();
  }
  if (k.drifting || k.boost > 0) {
    // Tyre smoke trailing the rear wheels, denser the harder the drift.
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      const puff = ((time * 7 + i / 6 + k.slot * 0.37) % 1);
      ctx.fillStyle = `rgba(220,238,250,${0.5 * (1 - puff)})`;
      ctx.beginPath();
      ctx.arc(-24 - puff * 52, side * (18 + puff * 13), 5 + puff * 13, 0, 7);
      ctx.fill();
    }
  }
  if (k.drifting) {
    ctx.fillStyle = k.driftCharge > 1.1 ? '#ff3ea5' : k.driftCharge > 0.45 ? '#ffc233' : '#22e6ff';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-20 - i * 10, side * (17 + i * 3), 3.8 - i * 0.5, 0, 7); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(3, 7, 30, 19, 0, 0, 7); ctx.fill();
  // Wheels with spinning hubs.
  ctx.fillStyle = '#0a0f18';
  for (const [wx, wy] of [[16, -19], [16, 19], [-17, -20], [-17, 20]]) {
    roundRect(ctx, wx - 9, wy - 6, 18, 12, 4); ctx.fill();
    ctx.fillStyle = '#d9f4ff';
    ctx.beginPath(); ctx.arc(wx + Math.cos(k.wheelSpin) * 3, wy, 3, 0, 7); ctx.fill();
    ctx.fillStyle = '#0a0f18';
  }
  // Body, nose, spoiler, seat and driver with a striped helmet.
  ctx.fillStyle = k.body; ctx.shadowColor = k.body; ctx.shadowBlur = 24;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  roundRect(ctx, -26, -17, 54, 34, 12); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = k.trim;
  ctx.beginPath(); ctx.moveTo(28, -12); ctx.lineTo(44, 0); ctx.lineTo(28, 12); ctx.closePath(); ctx.fill();
  ctx.fillRect(-32, -21, 9, 42);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(8, -13, 18, 5); ctx.fillRect(8, 8, 18, 5);
  ctx.fillStyle = '#14243a'; roundRect(ctx, -19, -13, 26, 26, 8); ctx.fill();
  // Driver from above: one round helmet in the seat, centre stripe
  // running front-to-back and a short dark visor at the front edge.
  ctx.fillStyle = k.trim;
  ctx.beginPath(); ctx.arc(-6, 0, 12, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(4,16,28,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f4fbff'; ctx.fillRect(-17, -3, 20, 6);
  ctx.fillStyle = '#0a1420'; roundRect(ctx, 2, -7, 5, 14, 2); ctx.fill();
  if (k.shield > 0) {
    ctx.strokeStyle = 'rgba(141,255,87,0.9)'; ctx.lineWidth = 4;
    ctx.shadowColor = '#8dff57'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(2, 0, 40 + Math.sin(time * 6) * 3, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  // Name plate so rivals read as a field, not coloured blobs.
  ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4,14,24,0.82)';
  const w = ctx.measureText(k.name).width + 18;
  roundRect(ctx, k.x - w / 2, k.y - 58, w, 24, 9); ctx.fill();
  ctx.strokeStyle = k.body; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = k.player ? '#22e6ff' : '#ffffff';
  ctx.fillText(k.name, k.x, k.y - 41);
}

function drawItemBox(ctx, x, y, time, i) {
  const bob = Math.sin(time * 3.4 + i) * 4;
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.sin(time * 2 + i) * 0.16);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 26 - bob, 20, 7, 0, 0, 7); ctx.fill();
  ctx.shadowColor = '#ffc233'; ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffd23e';
  roundRect(ctx, -21, -21, 42, 42, 10); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#5c3800'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.fillText('?', 0, 11);
  ctx.restore();
}

export function drawWorld(ctx, race, backdrop) {
  const cam = race.camera;
  ctx.fillStyle = PALETTE.ink; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  ctx.drawImage(backdrop, 0, 0);
  // Oil slicks glisten on the wet road.
  for (const s of race.slicks) {
    ctx.fillStyle = 'rgba(6,8,14,0.92)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 32, 20, 0.4, 0, 7);
    ctx.ellipse(s.x + 18, s.y + 9, 17, 11, 0.4, 0, 7);
    ctx.ellipse(s.x - 20, s.y - 7, 14, 9, 0.4, 0, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(155,107,255,0.4)';
    ctx.beginPath(); ctx.ellipse(s.x - 6, s.y - 4, 15, 6, 0.4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(34,230,255,0.45)';
    ctx.beginPath(); ctx.ellipse(s.x + 9, s.y + 5, 10, 4, 0.4, 0, 7); ctx.fill();
  }
  race.boxes.forEach((box, i) => {
    if (box.active) { const p = pointAt(box.index, box.lateral); drawItemBox(ctx, p.x, p.y, race.time, i); }
  });
  const sorted = [...race.karts].sort((a, b) => a.y - b.y);
  for (const k of sorted) drawKart(ctx, k, race.time);
  // Speed lines streaking past the player while a boost is lit.
  const player = race.karts[0];
  if (player.boost > 0) {
    ctx.strokeStyle = 'rgba(191,251,255,0.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const along = -260 + ((i * 173 + race.time * 1400) % 560);
      const off = side * (86 + (i * 53) % 150);
      const x = player.x + Math.cos(player.angle) * along - Math.sin(player.angle) * off;
      const y = player.y + Math.sin(player.angle) * along + Math.cos(player.angle) * off;
      ctx.moveTo(x, y);
      ctx.lineTo(x - Math.cos(player.angle) * 74, y - Math.sin(player.angle) * 74);
    }
    ctx.stroke();
  }
  // Seagull drones swoop toward their target.
  for (const g of race.gulls) {
    ctx.save(); ctx.translate(g.x, g.y); ctx.scale(1.55, 1.55);
    ctx.rotate(Math.atan2(g.target.y - g.y, g.target.x - g.x));
    ctx.strokeStyle = 'rgba(255,194,51,0.8)'; ctx.lineWidth = 4; ctx.setLineDash([10, 9]);
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-96, 0); ctx.stroke(); ctx.setLineDash([]);
    const flap = Math.sin(race.time * 26) * 13;
    ctx.fillStyle = '#f4fbff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 8, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-24, -12 - flap); ctx.lineTo(4, -4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-24, 12 + flap); ctx.lineTo(4, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffc233';
    ctx.beginPath(); ctx.moveTo(16, -3); ctx.lineTo(29, 0); ctx.lineTo(16, 3); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Rain streaks over the wet harbour.
  ctx.strokeStyle = 'rgba(170,230,255,0.28)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const x = cam.x - 760 + ((i * 197 + race.time * 620) % 1520);
    const y = cam.y - 470 + ((i * 131 + race.time * 880) % 940);
    ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
  }
  ctx.stroke();
  ctx.restore();
}

function panel(ctx, x, y, w, h, alpha = 0.85) {
  ctx.fillStyle = `rgba(7,24,42,${alpha})`;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(34,230,255,0.95)'; ctx.lineWidth = 3;
  ctx.shadowColor = '#22e6ff'; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0;
}

const fmtTime = (t) => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
};

export function drawHUD(ctx, race) {
  const p = race.karts[0];
  // Position + lap, top-left, big enough to read shrunk in a contact sheet.
  panel(ctx, 22, 20, 252, 118);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc3d9'; ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('POSITION', 42, 50);
  ctx.fillStyle = '#f4fbff'; ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText(`${p.rank}`, 40, 108);
  ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#22e6ff';
  ctx.fillText(`/ 8`, 92, 108);
  ctx.fillStyle = '#ffc233'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(p.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 150, 82);
  ctx.fillStyle = '#eaf7ff'; ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(fmtTime(race.time), 150, 112);

  // Live standings, top-right.
  panel(ctx, VIEW_W - 238, 20, 216, 252, 0.72);
  ctx.fillStyle = '#9fc3d9'; ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('HARBOR CUP · 3 LAPS', VIEW_W - 218, 48);
  race.standings.forEach((k, i) => {
    const y = 78 + i * 24;
    ctx.fillStyle = k.body; ctx.beginPath(); ctx.arc(VIEW_W - 206, y - 5, 7, 0, 7); ctx.fill();
    ctx.fillStyle = k.player ? '#22e6ff' : '#eaf7ff';
    ctx.font = `${k.player ? '900' : '700'} 17px system-ui, sans-serif`;
    ctx.fillText(`${i + 1}. ${k.name}${k.finished ? ' ✓' : ''}`, VIEW_W - 190, y);
  });

  // Item slot + drift meter + speed, bottom edge.
  panel(ctx, 22, VIEW_H - 128, 300, 106);
  ctx.fillStyle = '#9fc3d9'; ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('ITEM  [SPACE]', 42, VIEW_H - 98);
  if (p.item) {
    const item = ITEMS[p.item];
    ctx.fillStyle = item.color; ctx.shadowColor = item.color; ctx.shadowBlur = 16;
    roundRect(ctx, 42, VIEW_H - 88, 54, 54, 12); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#07111f'; ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('!', 69, VIEW_H - 50); ctx.textAlign = 'left';
    ctx.fillStyle = '#f4fbff'; ctx.font = '900 23px system-ui, sans-serif';
    ctx.fillText(item.label, 110, VIEW_H - 62);
    ctx.fillStyle = '#9fc3d9'; ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(item.hint, 110, VIEW_H - 38);
  } else {
    ctx.strokeStyle = 'rgba(159,195,217,0.6)'; ctx.lineWidth = 3;
    roundRect(ctx, 42, VIEW_H - 88, 54, 54, 12); ctx.stroke();
    ctx.fillStyle = '#9fc3d9'; ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText('grab a ? box', 110, VIEW_H - 54);
  }
  panel(ctx, VIEW_W / 2 - 190, VIEW_H - 74, 380, 52, 0.72);
  ctx.fillStyle = '#9fc3d9'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(p.drifting ? 'DRIFT CHARGE — RELEASE FOR BOOST' : 'DRIFT  [SHIFT + STEER]', VIEW_W / 2 - 168, VIEW_H - 50);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, VIEW_W / 2 - 168, VIEW_H - 42, 336, 12, 6); ctx.fill();
  const charge = Math.min(1, p.driftCharge / 1.6);
  ctx.fillStyle = charge > 0.68 ? '#ff3ea5' : charge > 0.28 ? '#ffc233' : '#22e6ff';
  if (charge > 0) { roundRect(ctx, VIEW_W / 2 - 168, VIEW_H - 42, 336 * charge, 12, 6); ctx.fill(); }

  panel(ctx, VIEW_W - 252, VIEW_H - 128, 230, 106);
  ctx.fillStyle = '#f4fbff'; ctx.font = '900 50px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(Math.abs(p.speed) * 0.42)}`, VIEW_W - 104, VIEW_H - 58);
  ctx.fillStyle = '#22e6ff'; ctx.font = '900 20px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('km/h', VIEW_W - 96, VIEW_H - 58);
  ctx.textAlign = 'left'; ctx.fillStyle = '#9fc3d9'; ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(p.offRoad ? 'OFF ROAD — SLOW!' : p.boost > 0 ? 'BOOST!' : 'wet asphalt', VIEW_W - 232, VIEW_H - 34);

  drawMinimap(ctx, race);
  if (race.message && race.time < race.messageUntil) {
    ctx.textAlign = 'center';
    ctx.font = '900 46px system-ui, sans-serif';
    ctx.fillStyle = '#f4fbff'; ctx.shadowColor = '#ff3ea5'; ctx.shadowBlur = 24;
    ctx.fillText(race.message, VIEW_W / 2, 118);
    ctx.shadowBlur = 0; ctx.textAlign = 'left';
  }
}

export function drawMinimap(ctx, race) {
  const x = VIEW_W - 252, y = 292, w = 230, h = 164;
  panel(ctx, x, y, w, h, 0.72);
  const sx = (wx) => x + 14 + (wx / WORLD.w) * (w - 28);
  const sy = (wy) => y + 12 + (wy / WORLD.h) * (h - 24);
  ctx.strokeStyle = '#3d5878'; ctx.lineWidth = 9; ctx.lineJoin = 'round';
  ctx.beginPath();
  CENTERLINE.forEach((p, i) => { if (i === 0) ctx.moveTo(sx(p.x), sy(p.y)); else ctx.lineTo(sx(p.x), sy(p.y)); });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#ffc233'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
  const sc = shortcutGeometry();
  ctx.beginPath(); ctx.moveTo(sx(sc.ax), sy(sc.ay)); ctx.lineTo(sx(sc.bx), sy(sc.by)); ctx.stroke();
  ctx.setLineDash([]);
  for (const k of race.karts) {
    ctx.fillStyle = k.body;
    ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), k.player ? 7 : 5, 0, 7); ctx.fill();
    if (k.player) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
  }
  ctx.fillStyle = '#9fc3d9'; ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText('TRACK MAP', x + 14, y + h - 8);
}

export function drawMenu(ctx, race) {
  ctx.fillStyle = 'rgba(3,10,20,0.42)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 430, 54, 860, 470, 0.86);
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillStyle = '#22e6ff'; ctx.shadowColor = '#22e6ff'; ctx.shadowBlur = 30;
  ctx.fillText('NEON HARBOR', VIEW_W / 2, 152);
  ctx.fillStyle = '#ff3ea5'; ctx.shadowColor = '#ff3ea5';
  ctx.fillText('DRIFT', VIEW_W / 2, 238);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#eaf7ff'; ctx.font = '700 25px system-ui, sans-serif';
  ctx.fillText('8 karts · 3 laps · container-alley shortcut · items that flip the race', VIEW_W / 2, 288);
  ctx.font = '600 21px system-ui, sans-serif'; ctx.fillStyle = '#cfe9f7';
  CONTROLS_TEXT.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 336 + i * 32));
  const pulse = 0.75 + Math.sin(race.time * 5) * 0.25;
  ctx.fillStyle = `rgba(255,194,51,${pulse})`;
  roundRect(ctx, VIEW_W / 2 - 210, 606, 420, 66, 18); ctx.fill();
  ctx.fillStyle = '#231300'; ctx.font = '900 32px system-ui, sans-serif';
  ctx.fillText('▶  START RACE  [ENTER]', VIEW_W / 2, 650);
  ctx.textAlign = 'left';
}

export function drawCountdown(ctx, race) {
  const n = Math.ceil(race.countdown);
  ctx.textAlign = 'center';
  // Dark disc behind the number so it never collides with track text.
  ctx.fillStyle = 'rgba(5,17,30,0.72)';
  ctx.beginPath(); ctx.arc(VIEW_W / 2, VIEW_H / 2 - 16, 104, 0, 7); ctx.fill();
  ctx.strokeStyle = n > 0 ? '#ffc233' : '#8dff57'; ctx.lineWidth = 5; ctx.stroke();
  ctx.font = '900 128px system-ui, sans-serif';
  ctx.fillStyle = n > 0 ? '#ffc233' : '#8dff57';
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 36;
  ctx.fillText(n > 0 ? `${n}` : 'GO!', VIEW_W / 2, VIEW_H / 2 + 30);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(5,17,30,0.78)';
  roundRect(ctx, VIEW_W / 2 - 262, VIEW_H / 2 + 104, 524, 44, 12); ctx.fill();
  ctx.font = '800 25px system-ui, sans-serif'; ctx.fillStyle = '#eaf7ff';
  ctx.fillText('ON THE GRID — LAP 1/3 · FINISH FIRST', VIEW_W / 2, VIEW_H / 2 + 134);
  ctx.textAlign = 'left';
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(3,10,20,0.62)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 300, 190, 600, 330, 0.92);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4fbff'; ctx.font = '900 62px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 282);
  ctx.font = '700 24px system-ui, sans-serif'; ctx.fillStyle = '#cfe9f7';
  ctx.fillText('P / Esc  resume', VIEW_W / 2, 350);
  ctx.fillText('R  restart race', VIEW_W / 2, 396);
  ctx.fillText('M  mute sound', VIEW_W / 2, 442);
  ctx.textAlign = 'left';
}

export function drawResults(ctx, race) {
  ctx.fillStyle = 'rgba(3,10,20,0.5)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Neon confetti raining over the whole screen.
  for (let i = 0; i < 130; i++) {
    const x = (i * 197 + 60) % VIEW_W;
    const y = (i * 131 + race.time * (120 + (i % 5) * 36)) % (VIEW_H + 40) - 20;
    ctx.save(); ctx.translate(x, y); ctx.rotate(i * 1.7 + race.time * 3);
    ctx.fillStyle = CONTAINER_COLORS[i % CONTAINER_COLORS.length];
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
    ctx.fillRect(-7, -3, 14, 6);
    ctx.restore();
  }
  panel(ctx, VIEW_W / 2 - 400, 52, 800, 554, 0.95);
  const p = race.karts[0];
  ctx.textAlign = 'center';
  ctx.font = '900 47px system-ui, sans-serif';
  ctx.fillStyle = p.rank === 1 ? '#ffc233' : '#22e6ff';
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 26;
  ctx.fillText(p.rank === 1 ? 'YOU WIN THE HARBOR CUP!' : `FINISHED ${p.rank} / 8`, VIEW_W / 2, 126);
  ctx.shadowBlur = 0;
  // Big payoff numbers: total time and best lap.
  ctx.fillStyle = '#ffffff'; ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText(fmtTime(p.finishTime || race.time), VIEW_W / 2 - 170, 196);
  ctx.fillStyle = '#22e6ff';
  ctx.fillText(p.bestLap ? fmtTime(p.bestLap) : '—', VIEW_W / 2 + 190, 196);
  ctx.font = '800 19px system-ui, sans-serif'; ctx.fillStyle = '#9fd8ef';
  ctx.fillText('YOUR TIME', VIEW_W / 2 - 170, 224);
  ctx.fillText('BEST LAP', VIEW_W / 2 + 190, 224);
  // Podium: 2nd, 1st, 3rd blocks with the trophy over the winner.
  const podium = [
    { k: race.standings[1], x: VIEW_W / 2 - 238, h: 74, label: '2' },
    { k: race.standings[0], x: VIEW_W / 2, h: 112, label: '1' },
    { k: race.standings[2], x: VIEW_W / 2 + 238, h: 52, label: '3' },
  ];
  const baseY = 408;
  for (const step of podium) {
    if (!step.k) continue;
    ctx.fillStyle = step.k.body;
    roundRect(ctx, step.x - 92, baseY - step.h, 184, step.h, 10); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(4,16,28,0.85)';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(step.label, step.x, baseY - step.h / 2 + 16);
    if (step.label !== '1') {
      ctx.fillStyle = step.k.player ? '#22e6ff' : '#ffffff';
      ctx.font = '900 23px system-ui, sans-serif';
      ctx.fillText(step.k.name, step.x, baseY - step.h - 14);
    }
  }
  // Trophy cup drawn over the winner's block.
  ctx.save(); ctx.translate(VIEW_W / 2, baseY - 196);
  ctx.fillStyle = '#ffc233'; ctx.shadowColor = '#ffc233'; ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.moveTo(-34, -30); ctx.lineTo(34, -30); ctx.lineTo(26, 12);
  ctx.quadraticCurveTo(0, 34, -26, 12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffc233'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(-40, -12, 17, Math.PI * 0.5, Math.PI * 1.6); ctx.stroke();
  ctx.beginPath(); ctx.arc(40, -12, 17, Math.PI * 1.4, Math.PI * 0.5); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillRect(-7, 26, 14, 20); ctx.fillRect(-26, 46, 52, 10);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(0, -8, 11, 0, 7); ctx.fill();
  ctx.restore();
  // Full standings in two compact columns under the podium.
  race.standings.forEach((k, i) => {
    const col = i < 4 ? 0 : 1;
    const y = 452 + (i % 4) * 36;
    const x = VIEW_W / 2 - 330 + col * 370;
    ctx.fillStyle = k.body; ctx.beginPath(); ctx.arc(x, y - 8, 10, 0, 7); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = k.player ? '#22e6ff' : '#eaf7ff';
    ctx.font = `${k.player ? '900' : '700'} 23px system-ui, sans-serif`;
    ctx.fillText(`${i + 1}. ${k.name}`, x + 22, y);
    ctx.textAlign = 'right';
    ctx.fillText(k.finished ? fmtTime(k.finishTime) : `lap ${Math.min(k.lap, TOTAL_LAPS)}/3`, x + 320, y);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#ffc233'; roundRect(ctx, VIEW_W / 2 - 220, 622, 440, 62, 18); ctx.fill();
  ctx.fillStyle = '#231300'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('↻  RACE AGAIN  [ENTER]', VIEW_W / 2, 663);
  ctx.textAlign = 'left';
}
