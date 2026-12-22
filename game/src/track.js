// The harbour circuit: a closed spline past container stacks, cranes and
// the ferry pier, with a narrow container-alley shortcut across the hairpin.
import { TRACK_WIDTH } from './config.js';

// Control points of the racing loop (world units, y down).
const CONTROL = [
  [420, 1180], [360, 860], [470, 560], [760, 430], [1080, 500],
  [1280, 330], [1620, 300], [1930, 430], [2050, 720], [1900, 980],
  [2020, 1240], [1720, 1390], [1320, 1300], [1010, 1420], [700, 1330],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Dense centreline samples with tangent, normal and cumulative distance.
export const CENTERLINE = (() => {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let s = 0; s < 28; s++) pts.push(catmullRom(p0, p1, p2, p3, s / 28));
  }
  let dist = 0;
  return pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    const [px, py] = pts[(i - 1 + pts.length) % pts.length];
    let tx = nx - px, ty = ny - py;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len; ty /= len;
    if (i > 0) dist += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
    return { x, y, tx, ty, nx: -ty, ny: tx, dist };
  });
})();
export const TRACK_LENGTH = CENTERLINE[CENTERLINE.length - 1].dist +
  Math.hypot(CENTERLINE[0].x - CENTERLINE[CENTERLINE.length - 1].x,
             CENTERLINE[0].y - CENTERLINE[CENTERLINE.length - 1].y);

// The start/finish gantry sits at sample 0; the grid forms behind it.
export const START_INDEX = 0;

export function pointAt(indexFloat, lateral = 0) {
  const n = CENTERLINE.length;
  const i = ((Math.floor(indexFloat) % n) + n) % n;
  const j = (i + 1) % n;
  const f = indexFloat - Math.floor(indexFloat);
  const a = CENTERLINE[i], b = CENTERLINE[j];
  return {
    x: a.x + (b.x - a.x) * f + a.nx * lateral,
    y: a.y + (b.y - a.y) * f + a.ny * lateral,
    tx: a.tx, ty: a.ty, nx: a.nx, ny: a.ny,
    angle: Math.atan2(a.ty, a.tx),
  };
}

// Nearest centreline sample near a hint index (karts only search locally).
export function nearestOnTrack(x, y, hint) {
  const n = CENTERLINE.length;
  let best = hint, bestD = Infinity;
  for (let k = -26; k <= 46; k++) {
    const i = ((hint + k) % n + n) % n;
    const p = CENTERLINE[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  const p = CENTERLINE[best];
  const lateral = (x - p.x) * p.nx + (y - p.y) * p.ny;
  return { index: best, lateral, dist: Math.sqrt(bestD), point: p };
}

export function isOnRoad(lateral) {
  return Math.abs(lateral) <= TRACK_WIDTH / 2;
}

// Item boxes in two rows on the straights, respawning after a few seconds.
export const ITEM_BOX_SPOTS = [34, 96, 158, 214, 276, 338].flatMap((idx) => [
  { index: idx, lateral: -52 }, { index: idx, lateral: 0 }, { index: idx, lateral: 52 },
]);

// Boost pads on the pier straight and at the shortcut exit.
export const BOOST_PADS = [
  { index: 118, lateral: 0 }, { index: 252, lateral: -20 }, { index: 356, lateral: 18 },
];

// Container-alley shortcut: a chord cutting the south-east hairpin.
// Karts inside the corridor count as on-road and keep their lap progress.
export const SHORTCUT = { fromIndex: 252, toIndex: 300, halfWidth: 46 };
export function shortcutGeometry() {
  const a = pointAt(SHORTCUT.fromIndex, 0);
  const b = pointAt(SHORTCUT.toIndex, 0);
  return { ax: a.x, ay: a.y, bx: b.x, by: b.y };
}
export function inShortcut(x, y) {
  const { ax, ay, bx, by } = shortcutGeometry();
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  const px = ax + dx * t, py = ay + dy * t;
  return Math.hypot(x - px, y - py) <= SHORTCUT.halfWidth ? t : -1;
}
