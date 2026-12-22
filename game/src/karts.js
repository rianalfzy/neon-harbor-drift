// Kart physics, rival AI, drift-boost and item effects.
import { RACERS, ITEM_KEYS, TOTAL_LAPS } from './config.js';
import { pointAt, nearestOnTrack, isOnRoad, inShortcut, CENTERLINE, SHORTCUT } from './track.js';

const N = CENTERLINE.length;
export const wrapIndex = (i) => ((i % N) + N) % N;
// Signed shortest distance between two centreline indices.
export const indexDelta = (a, b) => {
  let d = wrapIndex(a - b);
  if (d > N / 2) d -= N;
  return d;
};

export function makeKarts() {
  return RACERS.map((r, slot) => {
    // Two-column grid behind the gantry, player starts 4th for comebacks.
    const order = [3, 0, 1, 2, 4, 5, 6, 7][slot];
    const row = Math.floor(order / 2), col = order % 2;
    const p = pointAt(-14 - row * 11, col === 0 ? -34 : 34);
    return {
      ...r, slot, x: p.x, y: p.y, angle: p.angle, vx: 0, vy: 0, speed: 0,
      index: wrapIndex(-14 - row * 11), lateral: col === 0 ? -34 : 34,
      lap: 1, progress: -14 - row * 11, finished: false, finishTime: 0,
      item: null, shield: 0, spin: 0, boost: 0, magnet: 0,
      drifting: false, driftCharge: 0, driftDir: 0, offRoad: false,
      aiOffset: (slot % 3 - 1) * 30, aiWobble: slot * 1.7, rank: order + 1,
      bestLap: 0, lapStart: 0, wheelSpin: 0,
    };
  });
}

// Total race progress in centreline samples, unwrapped across the gantry:
// negative on the grid, N at the end of lap 1, 3N at the finish.
export function raceProgress(k) {
  return k.progress;
}

export function updateRanks(karts) {
  const sorted = [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return raceProgress(b) - raceProgress(a);
  });
  sorted.forEach((k, i) => { k.rank = i + 1; });
  return sorted;
}

// Rival steering: aim at a point ahead on the racing line, ease off for
// sharp bends, rubber-band gently so the pack stays a race, not a parade.
export function aiInput(k, race, dt) {
  const look = 16 + Math.abs(k.speed) * 0.055;
  const wobble = Math.sin(race.time * 0.35 + k.aiWobble) * 16;
  const target = pointAt(k.index + look, k.aiOffset + wobble);
  const want = Math.atan2(target.y - k.y, target.x - k.x);
  let diff = want - k.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const player = race.karts[0];
  const gap = raceProgress(player) - raceProgress(k); // >0: rival behind
  const band = Math.max(-0.045, Math.min(0.06, gap * 0.00045));
  return {
    steer: Math.max(-1, Math.min(1, diff * 2.4)),
    throttle: Math.abs(diff) > 1.15 ? 0.25 : 1,
    brake: Math.abs(diff) > 1.5 && k.speed > 210,
    drift: Math.abs(diff) > 0.55 && k.speed > 240,
    pace: k.skill + band,
    dt,
  };
}

const MAX_SPEED = 355;
export function stepKart(k, input, race, dt) {
  const fx = Math.cos(k.angle), fy = Math.sin(k.angle);
  k.speed = k.vx * fx + k.vy * fy;
  const sideSpeed = -k.vx * fy + k.vy * fx;

  if (k.spin > 0) {
    k.spin -= dt;
    k.angle += dt * 11 * (k.spin > 0.35 ? 1 : 0.4);
    input = { steer: 0, throttle: 0, brake: true, drift: false, pace: 1 };
  }

  // Drift: hold steer + drift at speed to charge, release for a boost.
  const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && k.speed > 185 && k.spin <= 0;
  if (wantDrift && !k.drifting) { k.drifting = true; k.driftDir = Math.sign(input.steer); k.driftCharge = 0; }
  if (k.drifting) {
    if (wantDrift && Math.sign(input.steer) === k.driftDir) {
      k.driftCharge = Math.min(1.6, k.driftCharge + dt);
    } else {
      if (k.driftCharge > 0.45) {
        k.boost = Math.max(k.boost, 0.55 + k.driftCharge * 0.75);
        race.events.push({ type: 'driftBoost', kart: k, big: k.driftCharge > 1.1 });
      }
      k.drifting = false; k.driftCharge = 0;
    }
  }

  const steerRate = (k.drifting ? 2.55 : 1.95) * Math.min(1, Math.abs(k.speed) / 130 + 0.18);
  k.angle += input.steer * steerRate * dt * (k.speed < -5 ? -1 : 1);

  const near = nearestOnTrack(k.x, k.y, k.index);
  const cutT = inShortcut(k.x, k.y);
  k.offRoad = !isOnRoad(near.lateral) && cutT < 0;
  k.index = near.index; k.lateral = near.lateral;

  // Lap progress follows the centreline, unwrapped so it keeps counting
  // past the gantry; the shortcut interpolates its stretch of the loop.
  let prog = k.index;
  if (cutT >= 0) prog = SHORTCUT.fromIndex + cutT * (SHORTCUT.toIndex - SHORTCUT.fromIndex);
  const delta = indexDelta(prog, wrapIndex(Math.round(k.progress)));
  if (Math.abs(delta) < 60) k.progress += delta;
  if (!k.finished && race.state === 'racing' && k.progress >= k.lap * N) {
    const lapTime = race.time - k.lapStart;
    if (lapTime > 8) k.bestLap = k.bestLap ? Math.min(k.bestLap, lapTime) : lapTime;
    k.lap += 1; k.lapStart = race.time;
    race.events.push({ type: 'lap', kart: k, lap: k.lap });
    if (k.lap > TOTAL_LAPS) {
      k.finished = true; k.finishTime = race.time;
      race.events.push({ type: 'finish', kart: k });
    }
  }

  const pace = input.pace ?? 1;
  let top = MAX_SPEED * pace * (k.offRoad ? 0.52 : 1);
  if (k.boost > 0) { k.boost -= dt; top = MAX_SPEED * 1.38; }
  if (k.magnet > 0) { k.magnet -= dt; top = Math.max(top, MAX_SPEED * 1.22); }

  let accel = 0;
  if (input.throttle > 0 && k.speed < top) accel = 265 * input.throttle * (1 - Math.max(0, k.speed) / (top * 1.25));
  if (k.boost > 0) accel += 340;
  if (input.brake) accel = k.speed > 25 ? -430 : -150;
  k.vx += fx * accel * dt;
  k.vy += fy * accel * dt;

  // Grip: kill sideways velocity, less while drifting so the kart slides.
  const grip = k.drifting ? 2.1 : 7.5;
  const kill = Math.min(1, grip * dt);
  k.vx -= -fy * sideSpeed * kill;
  k.vy -= fx * sideSpeed * kill;
  const drag = k.offRoad ? 0.9 : 0.22;
  k.vx *= Math.max(0, 1 - drag * dt);
  k.vy *= Math.max(0, 1 - drag * dt);
  if (!input.throttle && !input.brake) { k.vx *= Math.max(0, 1 - 0.55 * dt); k.vy *= Math.max(0, 1 - 0.55 * dt); }

  k.x += k.vx * dt;
  k.y += k.vy * dt;
  k.wheelSpin += k.speed * dt * 0.06;
  if (k.shield > 0) k.shield -= dt;
}

// Kart-to-kart bumps: soft separation plus a speed exchange.
export function collideKarts(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0.01 && d2 < 42 * 42) {
        const d = Math.sqrt(d2), push = (42 - d) / 2;
        const ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
        if (rel < 0) {
          a.vx += ux * rel * 0.55; a.vy += uy * rel * 0.55;
          b.vx -= ux * rel * 0.55; b.vy -= uy * rel * 0.55;
        }
      }
    }
  }
}

// Item roulette favours racers who are behind: comeback items at the back.
export function rollItem(k) {
  const r = Math.random();
  if (k.rank >= 6) return r < 0.34 ? 'gull' : r < 0.62 ? 'boost' : r < 0.82 ? 'magnet' : 'shield';
  if (k.rank >= 3) return r < 0.3 ? 'boost' : r < 0.52 ? 'magnet' : r < 0.72 ? 'oil' : r < 0.88 ? 'shield' : 'gull';
  return ITEM_KEYS[Math.floor(Math.random() * ITEM_KEYS.length)];
}

export function useItem(k, race) {
  if (!k.item || k.finished) return null;
  const item = k.item;
  k.item = null;
  if (item === 'boost') k.boost = Math.max(k.boost, 1.5);
  if (item === 'shield') k.shield = 9;
  if (item === 'magnet') k.magnet = 2.6;
  if (item === 'oil') {
    race.slicks.push({
      x: k.x - Math.cos(k.angle) * 46, y: k.y - Math.sin(k.angle) * 46,
      born: race.time, owner: k,
    });
  }
  if (item === 'gull') {
    const ahead = race.karts
      .filter((o) => o !== k && !o.finished && raceProgress(o) > raceProgress(k))
      .sort((a, b) => raceProgress(a) - raceProgress(b))[0];
    if (ahead) race.gulls.push({ x: k.x, y: k.y, target: ahead, owner: k, t: 0 });
    else k.boost = Math.max(k.boost, 1.1);
  }
  race.events.push({ type: 'item', kart: k, item });
  return item;
}

// A hit spins the kart exactly once, unless a bubble shield absorbs it.
export function hitKart(k, race, cause) {
  if (k.spin > 0 || k.finished) return false;
  if (k.shield > 0) {
    k.shield = 0;
    race.events.push({ type: 'shieldBlock', kart: k, cause });
    return false;
  }
  k.spin = 0.95;
  k.drifting = false; k.driftCharge = 0;
  race.events.push({ type: 'spin', kart: k, cause });
  return true;
}
