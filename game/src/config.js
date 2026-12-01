// Every tuning number and colour for EMBERWILD in one place. The world is a fixed
// 2200x1500 autumnal taiga clearing; the camera follows the player and the renderer
// scales the 1280x800 view to the window, so no rule below depends on the screen size.

export const WORLD = { width: 2200, height: 1500 };
export const VIEW = { width: 1280, height: 800 };
export const STEP = 1 / 60;

/** One full day + night lasts 90 seconds; night is the second half of the cycle. */
export const DAY_LENGTH = 90;
export const NIGHT_START = 0.52;
export const NIGHTS_TO_WIN = 5;

export const PLAYER = {
  radius: 20,
  speed: 240,
  reach: 96,
  swingSeconds: 0.32,
  maxHealth: 100,
  maxHunger: 100,
  hungerPerSecond: 0.32,
  coldPerSecond: 1.6,
  warmRadius: 300,
  regenPerSecond: 1.1,
};

export const NODE = {
  treeHits: 3,
  treeWood: 3,
  rockHits: 3,
  rockStone: 3,
  bushFiber: 2,
  bushBerry: 2,
};

export const WOLF = {
  radius: 17,
  speed: 150,
  nightSpeed: 182,
  damagePerSecond: 9,
  maxHealth: 30,
  axeDamage: 12,
  meatDrop: 2,
  spawnPerNight: 3,
};

/** Mire-Boar: a horned daytime guardian that charges anyone near its rich grove. */
export const BOAR = {
  radius: 20,
  wanderSpeed: 55,
  chargeSpeed: 330,
  telegraphSeconds: 0.7,
  triggerRadius: 175,
  damage: 12,
  maxHealth: 45,
  axeDamage: 12,
  meatDrop: 3,
  fiberDrop: 2,
};

/** Campfire fuel: wood is spent on fire, torches and walls alike — the scarcity triangle. */
export const FIRE = {
  maxFuel: 100,
  drainPerSecond: 1.0,
  nightDrainPerSecond: 1.5,
  rainMultiplier: 1.8,
  stokeWood: 2,
  stokeFuel: 40,
  stokeRadius: 230,
};

export const RECIPES = [
  { id: 'campfire', name: 'CAMPFIRE', key: '1', wood: 5, stone: 3, fiber: 0, blurb: 'Light + warmth. Burns wood.' },
  { id: 'wall', name: 'WOOD WALL', key: '2', wood: 4, stone: 0, fiber: 0, blurb: 'Blocks wolves. 40 HP.' },
  { id: 'spike', name: 'SPIKE TRAP', key: '3', wood: 3, stone: 2, fiber: 0, blurb: 'Bleeds wolves. Breaks.' },
  { id: 'torch', name: 'TORCH', key: '4', wood: 2, stone: 0, fiber: 1, blurb: 'Carried light. Keeps you warm.' },
];

/** Ash-Pine Autumnal Taiga: moss-ochre ground, slate rock, blue-slate river, amber fire. */
export const PALETTE = {
  grassDay: '#7d7a38',
  grassDusk: '#6b5a2e',
  grassNight: '#232b1e',
  dirt: '#8a6a42',
  river: '#4a6a8a',
  riverNight: '#22384e',
  birchTrunk: '#ddd6c4',
  birchLeaf: '#d98a2e',
  birchLeaf2: '#e8b23e',
  pineLeaf: '#2e5230',
  pineLeaf2: '#3c6b38',
  treeTrunk: '#5a3d24',
  rock: '#7d838e',
  rockDark: '#54585f',
  berryBush: '#4a5a28',
  berry: '#d93a4e',
  fireCore: '#ffd23e',
  fireMid: '#ff7b1c',
  fireEdge: '#e23b12',
  playerCloak: '#c96a2e',
  playerSkin: '#e8b98a',
  wolf: '#3a3a44',
  wolfDark: '#23232c',
  wolfEye: '#ffd23e',
  boar: '#4a3428',
  boarDark: '#261914',
  boarHi: '#6f4f3d',
  boarSnout: '#9e6b5b',
  boarTusk: '#f7ebd2',
  outline: '#18100c',
  hudPanel: 'rgba(14, 18, 12, 0.86)',
  hudBorder: '#e8c96a',
  text: '#f4ecd8',
  muted: '#c9bd9a',
  danger: '#ff5a4e',
  good: '#7ddc6a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'emberwild.best-nights';
