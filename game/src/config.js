// Every tuning number and colour for VOID HARVEST in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size.
//
// The game's one rule, the twist everything hangs on: bursting a void shard scores NOTHING.
// A burst shard spills light-motes that fade within seconds, and the only way to score is to
// fly through the motes and bank them before they wink out. Banks chained in quick
// succession raise a combo multiplier, so the greedy dive and the safe orbit are always in
// tension — the shards you must dodge drift exactly where the motes fall.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 14,
  accel: 2500,
  damping: 2.6,
  maxSpeed: 360,
  fireInterval: 0.14,
  invulnerable: 2.0,
};

/** Hull hits the harvester can take before the void takes it. */
export const HULL = 3;

export const BULLET = { speed: 920, radius: 3, life: 0.85 };

/** Shard sizes: 3 is a boulder that splits twice, 0 is a dart that never splits. */
export const SHARD = {
  radius: { 3: 36, 2: 24, 1: 15, 0: 10 },
  hits: { 3: 3, 2: 2, 1: 1, 0: 1 },
  motes: { 3: 4, 2: 3, 1: 2, 0: 1 },
  baseSpeed: 46,
  speedJitter: 42,
  /** Wave scaling: each wave adds this fraction of the base drift speed. */
  speedPerWave: 0.07,
  dartSpeed: 150,
};

export const MOTE = {
  radius: 7,
  life: 5.0,
  /** Seconds of warning blink before a mote winks out. */
  blinkAt: 1.2,
  points: 10,
  /** Within this distance a mote streams toward the harvester on its own. */
  magnetRadius: 118,
  magnetAccel: 1500,
  maxSpeed: 430,
};

/** Banks within this many seconds of the last one keep the combo climbing. */
export const COMBO = { window: 2.5, max: 8 };

export const WAVE = {
  /** Large shards in wave n: base + n, trickled in while the wave runs. */
  baseShards: 3,
  spawnInterval: 0.8,
  announceSeconds: 1.7,
  clearSeconds: 1.9,
  /** From this wave on, some spawns are darts instead of boulders. */
  dartFromWave: 4,
  dartChance: 0.3,
};

export const PALETTE = {
  backdrop: '#070a18',
  nebulaA: '#1b2a6b',
  nebulaB: '#4b1650',
  star: '#cdd8ff',
  player: '#ffb340',
  playerCore: '#fff3d6',
  bullet: '#8ef6ff',
  shard: '#e5488f',
  shardDark: '#8e2356',
  shardDart: '#ff7847',
  mote: '#7dfcd4',
  moteCore: '#eafffa',
  panel: '#101830',
  panelEdge: '#33477e',
  text: '#eef2ff',
  muted: '#8b96b8',
  danger: '#ff5d5d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'void-harvest.best';
