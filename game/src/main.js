// Neon Harbor Drift: race state, game loop, item boxes, boost pads,
// oil slicks, seagull drones, camera and screenshot staging.
import { VIEW_W, VIEW_H } from './config.js';
import { ITEM_BOX_SPOTS, BOOST_PADS, pointAt } from './track.js';
import {
  makeKarts, stepKart, aiInput, collideKarts, updateRanks,
  rollItem, useItem, hitKart, raceProgress,
} from './karts.js';
import {
  buildHarborBackdrop, drawWorld, drawHUD, drawMenu,
  drawCountdown, drawPause, drawResults,
} from './render.js';
import { attachInput, playerInput, takeItemPress, takeClick } from './input.js';
import { initAudio, sfx, updateAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusEl = document.getElementById('status');
const backdrop = buildHarborBackdrop();
const params = new URLSearchParams(location.search);

function freshRace() {
  return {
    state: 'menu', time: 0, countdown: 3.2, karts: makeKarts(),
    boxes: ITEM_BOX_SPOTS.map((b) => ({ ...b, active: true, respawn: 0 })),
    slicks: [], gulls: [], events: [], standings: [],
    message: '', messageUntil: 0,
    camera: { x: 500, y: 1050, zoom: 0.92 },
    aiItemTimers: new Map(),
  };
}
let race = freshRace();
race.standings = updateRanks(race.karts);

function say(text, seconds = 2.2) {
  race.message = text;
  race.messageUntil = race.time + seconds;
  statusEl.textContent = text;
}

function startRace() {
  const keepTime = race.time;
  race = freshRace();
  race.time = keepTime;
  race.state = 'countdown';
  race.standings = updateRanks(race.karts);
  initAudio();
  say('ON THE GRID', 3);
}

function handleEvents() {
  for (const e of race.events.splice(0)) {
    const p = race.karts[0];
    if (e.type === 'lap' && e.kart === p) {
      if (e.lap === 3) { say('FINAL LAP!', 2.6); sfx.lap(); }
      else if (e.lap === 2) { say('LAP 2 / 3', 2); sfx.lap(); }
    }
    if (e.type === 'finish' && e.kart === p) {
      race.state = 'results';
      say(p.rank === 1 ? 'YOU WIN!' : 'FINISH!', 4);
      sfx.finish();
    }
    if (e.type === 'driftBoost' && e.kart === p) { sfx.boost(); if (e.big) say('DRIFT BOOST!', 1.2); }
    if (e.type === 'spin' && e.kart === p) { say('SPUN OUT!', 1.6); sfx.spin(); }
    if (e.type === 'shieldBlock' && e.kart === p) { say('SHIELD BLOCKED IT!', 1.6); sfx.shield(); }
    if (e.type === 'item' && e.kart === p) {
      if (e.item === 'boost') sfx.boost();
      else if (e.item === 'gull') sfx.gull();
      else if (e.item === 'shield') sfx.shield();
      else sfx.pickup();
    }
  }
}

function stepRace(dt) {
  race.time += dt;
  if (race.state === 'countdown') {
    const before = Math.ceil(race.countdown);
    race.countdown -= dt;
    const after = Math.ceil(race.countdown);
    if (after !== before && after >= 0) sfx.countBeep(after === 0);
    if (race.countdown <= -0.55) { race.state = 'racing'; race.time = 0; say('GO!', 1.4); }
    updateCamera(dt);
    return;
  }
  if (race.state !== 'racing' && race.state !== 'results') { updateCamera(dt); return; }

  const player = race.karts[0];
  if (takeItemPress() && race.state === 'racing') useItem(player, race);

  for (const k of race.karts) {
    const input = k.player && race.state === 'racing'
      ? playerInput(VIEW_W)
      : aiInput(k, race, dt);
    if (k.finished) { input.throttle = 0.55; input.drift = false; }
    stepKart(k, input, race, dt);
    // Rivals fire items on a timer so the pack fights back.
    if (!k.player && k.item && race.state === 'racing') {
      const t = (race.aiItemTimers.get(k) ?? 2.5) - dt;
      if (t <= 0) { useItem(k, race); race.aiItemTimers.delete(k); }
      else race.aiItemTimers.set(k, t);
    }
  }
  collideKarts(race.karts);
  race.standings = updateRanks(race.karts);

  // Item boxes: drive through to roll an item, then the box respawns.
  for (const box of race.boxes) {
    if (!box.active) {
      box.respawn -= dt;
      if (box.respawn <= 0) box.active = true;
      continue;
    }
    const p = pointAt(box.index, box.lateral);
    for (const k of race.karts) {
      if (!k.item && !k.finished && Math.hypot(k.x - p.x, k.y - p.y) < 42) {
        k.item = rollItem(k);
        box.active = false; box.respawn = 6;
        if (k.player) { say('ITEM: ' + k.item.toUpperCase(), 1.5); sfx.pickup(); }
        break;
      }
    }
  }
  // Boost pads launch any kart crossing them.
  for (const pad of BOOST_PADS) {
    const p = pointAt(pad.index, pad.lateral);
    for (const k of race.karts) {
      if (Math.hypot(k.x - p.x, k.y - p.y) < 52 && k.boost <= 0.2) {
        k.boost = 1.15;
        if (k.player) { say('BOOST PAD!', 1.1); sfx.boost(); }
      }
    }
  }
  // Oil slicks spin whoever crosses them (the owner gets a grace window).
  race.slicks = race.slicks.filter((s) => race.time - s.born < 26);
  for (const s of race.slicks) {
    for (const k of race.karts) {
      if (k === s.owner && race.time - s.born < 2.5) continue;
      if (Math.hypot(k.x - s.x, k.y - s.y) < 38) hitKart(k, race, 'oil');
    }
  }
  // Seagull drones home in and spin their target exactly once.
  race.gulls = race.gulls.filter((g) => {
    g.t += dt;
    const dx = g.target.x - g.x, dy = g.target.y - g.y;
    const d = Math.hypot(dx, dy) || 1;
    g.x += (dx / d) * 560 * dt;
    g.y += (dy / d) * 560 * dt;
    if (d < 44) { hitKart(g.target, race, 'gull'); return false; }
    return g.t < 6;
  });

  handleEvents();
  updateCamera(dt);
  updateAudio(player, race.state === 'racing', dt);
}

function updateCamera(dt) {
  const p = race.karts[0];
  const menuLike = race.state === 'menu';
  const tx = menuLike ? 470 : p.x + Math.cos(p.angle) * 90;
  const ty = menuLike ? 1080 : p.y + Math.sin(p.angle) * 70;
  const zoom = menuLike ? 0.86 : race.state === 'countdown' ? 0.95 : 1.04;
  const ease = Math.min(1, dt * (menuLike ? 1.6 : 4.2));
  race.camera.x += (tx - race.camera.x) * ease;
  race.camera.y += (ty - race.camera.y) * ease;
  race.camera.zoom += (zoom - race.camera.zoom) * Math.min(1, dt * 2.4);
}

function draw() {
  drawWorld(ctx, race, backdrop);
  if (race.state === 'menu') drawMenu(ctx, race);
  else {
    drawHUD(ctx, race);
    if (race.state === 'countdown') drawCountdown(ctx, race);
    if (race.state === 'paused') drawPause(ctx);
    if (race.state === 'results') drawResults(ctx, race);
  }
}

attachInput(canvas, (key) => {
  initAudio();
  if ((key === 'enter' || key === ' ') && (race.state === 'menu' || race.state === 'results')) startRace();
  else if (key === 'r' && race.state !== 'menu') startRace();
  else if ((key === 'p' || key === 'escape') && (race.state === 'racing' || race.state === 'paused')) {
    race.state = race.state === 'paused' ? 'racing' : 'paused';
  } else if (key === 'm') say(toggleMute() ? 'SOUND OFF' : 'SOUND ON', 1.2);
});

// Screenshot staging: real game states posed for the entry's screenshots,
// the same ?shot= route the kit starter uses. Nothing is composited.
function stageShot(kind) {
  startRace();
  race.events.length = 0;
  if (kind === 'grid') {
    race.state = 'countdown'; race.countdown = 2.4; race.time = 1.2;
    race.camera = { x: 455, y: 1095, zoom: 0.98 };
    race.message = ''; race.messageUntil = 0;
  } else if (kind === 'race' || kind === 'items') {
    race.state = 'racing'; race.time = 31.6;
    const spots = kind === 'race'
      ? [[132, 24], [126, -32], [120, 10], [114, -40], [139, -15], [108, 35], [101, -10], [94, 29]]
      : [[214, 0], [206, -40], [198, 34], [190, -14], [224, 22], [182, 44], [174, -36], [166, 6]];
    race.karts.forEach((k, i) => {
      const [idx, lat] = spots[i];
      const p = pointAt(idx, lat);
      k.x = p.x; k.y = p.y; k.angle = p.angle; k.index = idx; k.lateral = lat;
      k.progress = 420 + idx; k.lap = 2; k.lapStart = 16.2;
      k.vx = Math.cos(p.angle) * 300; k.vy = Math.sin(p.angle) * 300; k.speed = 300;
    });
    const p = race.karts[0];
    p.item = kind === 'race' ? 'gull' : 'boost';
    p.boost = kind === 'race' ? 0.9 : 0;
    p.drifting = true;
    p.driftCharge = kind === 'items' ? 1.25 : 0.8;
    p.angle += kind === 'race' ? 0.22 : 0.3; // mid-drift yaw, smoke trailing
    race.karts[kind === 'race' ? 1 : 2].shield = 6;
    race.karts[1].drifting = true; race.karts[1].driftCharge = 0.6;
    race.karts[4].boost = 0.8;
    race.slicks.push({ x: p.x - 150, y: p.y + 60, born: race.time - 4, owner: race.karts[2] });
    if (kind === 'items') {
      // The mechanic caught working: a seagull drone mid-dive on the
      // leader ahead, drift charge full, boost item still in hand.
      const leader = race.karts[1];
      race.gulls.push({
        x: (p.x + leader.x) / 2, y: (p.y + leader.y) / 2 - 26,
        target: leader, owner: p, t: 0.4,
      });
    }
    race.standings = updateRanks(race.karts);
    race.camera = kind === 'race'
      ? { x: p.x + 52, y: p.y - 8, zoom: 1.1 }
      : { x: p.x - 70, y: p.y - 24, zoom: 1.0 };
    say(kind === 'race' ? 'LAP 2 / 3 — ITEM READY!' : 'SEAGULL DRONE AWAY!', 9);
  } else if (kind === 'finish') {
    race.state = 'results'; race.time = 47.42;
    race.karts.forEach((k, i) => {
      const p = pointAt(6 - i * 7, i % 2 ? 34 : -34);
      k.x = p.x; k.y = p.y; k.angle = p.angle; k.index = 6 - i * 7; k.progress = 1260 + 6 - i * 7;
      k.lap = 4; k.finished = i < 5; k.finishTime = 47.42 + i * 1.37;
      k.bestLap = 14.18 + i * 0.4;
      if (i >= 5) { k.lap = 3; k.finished = false; }
    });
    race.karts[0].finishTime = 47.42;
    race.standings = updateRanks(race.karts);
    race.camera = { x: 455, y: 1095, zoom: 0.9 };
    say('FINISH!', 9);
  }
  draw();
}
if (params.get('shot')) stageShot(params.get('shot'));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (takeClick()) {
    initAudio(); sfx.click();
    if (race.state === 'menu' || race.state === 'results') startRace();
  }
  if (!params.get('shot') && race.state !== 'paused') {
    const steps = 2;
    for (let i = 0; i < steps; i++) stepRace(dt / steps);
  } else if (params.get('shot')) {
    race.time += dt * 0.25; // gentle idle motion behind staged screenshots
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small handle for automated play-testing in a desktop browser.
window.neonHarborDrift = { get race() { return race; }, startRace, stepRace, raceProgress };
