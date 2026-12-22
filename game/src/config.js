// Neon Harbor Drift: shared tuning, palette and the starting grid roster.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TOTAL_LAPS = 3;
export const TRACK_WIDTH = 150;
export const WORLD = { w: 2400, h: 1600 };

export const PALETTE = {
  ink: '#07111f', deep: '#0a1a2e', water: '#06283d', waterHi: '#0b4a63',
  asphalt: '#232b3a', asphaltHi: '#2e3850', line: '#e8f6ff',
  cyan: '#22e6ff', magenta: '#ff3ea5', amber: '#ffc233', lime: '#8dff57',
  coral: '#ff6b4a', violet: '#9b6bff', white: '#f4fbff', muted: '#9fc3d9',
};

// Eight racers: the player plus seven harbour rivals, each a distinct colour.
export const RACERS = [
  { name: 'YOU', body: '#22e6ff', trim: '#ff3ea5', skill: 1.0, player: true },
  { name: 'MARINA', body: '#ff3ea5', trim: '#ffe45e', skill: 0.985 },
  { name: 'CAPTAIN RUE', body: '#ffc233', trim: '#17324f', skill: 0.972 },
  { name: 'PIER NINE', body: '#8dff57', trim: '#0b3b2e', skill: 0.958 },
  { name: 'VELVET TIDE', body: '#9b6bff', trim: '#22e6ff', skill: 0.947 },
  { name: 'DOCK RAT', body: '#ff6b4a', trim: '#fff3d6', skill: 0.936 },
  { name: 'LANTERN', body: '#fff3d6', trim: '#ff3ea5', skill: 0.925 },
  { name: 'LOW FOG', body: '#7dd7ff', trim: '#23304d', skill: 0.912 },
];

// Pickup items: name shown in the HUD, colour of its icon, one-line effect.
export const ITEMS = {
  boost: { label: 'NEON BOOST', color: '#22e6ff', hint: 'instant turbo surge' },
  magnet: { label: 'HARBOR MAGNET', color: '#ffc233', hint: 'pulls you toward the kart ahead' },
  oil: { label: 'OIL BARREL', color: '#3a3f4d', hint: 'drops a slick behind you' },
  shield: { label: 'BUBBLE SHIELD', color: '#8dff57', hint: 'blocks one hit or slick' },
  gull: { label: 'SEAGULL DRONE', color: '#f4fbff', hint: 'dives at the racer ahead, spins them once' },
};
export const ITEM_KEYS = Object.keys(ITEMS);

export const CONTROLS_TEXT = [
  'W / Up  accelerate        S / Down  brake + reverse',
  'A D / Arrows  steer       SHIFT  drift (charge, release = boost)',
  'SPACE / E  use item       Mouse hold left/right  steer',
  'P / Esc  pause            R  restart race        M  mute',
];
