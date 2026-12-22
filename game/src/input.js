// Keyboard and mouse input: WASD/arrows drive, SHIFT drifts, SPACE fires
// the item, holding the mouse on either side of the kart steers toward it.
export const keys = new Set();
export const mouse = { down: false, x: 0, y: 0, clicked: false };
let itemQueued = false;

export function attachInput(canvas, onKey) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat) {
      if (k === ' ' || k === 'e') itemQueued = true;
      onKey(k);
    }
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => {
    mouse.down = true; mouse.clicked = true;
    mouse.x = e.offsetX; mouse.y = e.offsetY;
  });
  canvas.addEventListener('pointermove', (e) => { mouse.x = e.offsetX; mouse.y = e.offsetY; });
  window.addEventListener('pointerup', () => { mouse.down = false; });
}

const down = (...names) => names.some((n) => keys.has(n));

export function playerInput(viewW) {
  let steer = (down('a', 'arrowleft') ? -1 : 0) + (down('d', 'arrowright') ? 1 : 0);
  if (mouse.down) {
    const rel = (mouse.x / viewW - 0.5) * 2;
    if (Math.abs(rel) > 0.12) steer = Math.max(-1, Math.min(1, rel * 1.5));
  }
  return {
    steer,
    throttle: down('w', 'arrowup') || (mouse.down && mouse.y < 180) ? 1 : 0,
    brake: down('s', 'arrowdown'),
    drift: down('shift'),
    pace: 1,
  };
}

export function takeItemPress() {
  const was = itemQueued;
  itemQueued = false;
  return was;
}

export function takeClick() {
  const was = mouse.clicked;
  mouse.clicked = false;
  return was;
}
