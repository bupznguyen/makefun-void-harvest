// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a pilot, so the frame
// is what a short game really looks like and the same seed always gives the same frame.
//
// The pilots are the game's three tempers, and they exist to show the twist honestly:
//   harvest — banks first, shoots second: dives on every mote before it fades.
//   play    — the balanced game: orbits its target shard at range, banks when it is safe.
//   doomed  — never fires and charges the nearest shard: three hull hits, game over.

import { BULLET, FIELD, STEP } from './config.js';
import { idleControl } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
// Timings chosen by scanning staged frames headlessly: at these lengths the pilot is
// mid-field (never clipped by a wall), the mote field is dense, and the combo is lit.
const PLAY_SECONDS = 30;
const HARVEST_SECONDS = 20;
const END_LIMIT_SECONDS = 300;

function nearest(list, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const item of list) {
    const d = Math.hypot(item.x - x, item.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return best;
}

/** Steer toward a point with a little arrival softening, writing into the control. */
function steer(control, p, tx, ty, strength = 55) {
  control.mx = Math.max(-1, Math.min(1, (tx - p.x) / strength));
  control.my = Math.max(-1, Math.min(1, (ty - p.y) / strength));
}

/** One pilot step: fill a control for `state` in the temper of `mode`. */
export function pilotControl(state, mode) {
  const p = state.player;
  const control = idleControl();
  const shard = nearest(state.shards, p.x, p.y);
  const mote = nearest(state.motes, p.x, p.y);

  if (mode === 'doomed') {
    if (shard) {
      steer(control, p, shard.x, shard.y, 30);
      control.ax = shard.x;
      control.ay = shard.y;
    }
    return control;
  }

  // Aim with lead at the nearest shard, so the bolts land where it will be.
  if (shard) {
    const dist = Math.hypot(shard.x - p.x, shard.y - p.y);
    const lead = dist / BULLET.speed;
    control.ax = shard.x + shard.vx * lead;
    control.ay = shard.y + shard.vy * lead;
    control.fire = dist < 640;
  } else {
    control.ax = p.x;
    control.ay = p.y - 100;
  }

  const bankFirst = mode === 'harvest'
    ? mote !== null
    : mote !== null && (shard === null || Math.hypot(shard.x - p.x, shard.y - p.y) > 250);
  if (bankFirst) {
    steer(control, p, mote.x, mote.y, 40);
  } else if (shard) {
    // Orbit the target at range: hold a ring around it, drifting sideways along the ring.
    const dx = p.x - shard.x;
    const dy = p.y - shard.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const ring = 250;
    const tx = shard.x + (dx / dist) * ring + (-dy / dist) * 60;
    const ty = shard.y + (dy / dist) * ring + (dx / dist) * 60;
    steer(control, p, tx, ty, 70);
  } else {
    steer(control, p, FIELD.width / 2, FIELD.height / 2, 90);
  }

  // Last word: never end a step flying into a shard that is already close.
  for (const s of state.shards) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < 120) {
      control.mx += ((p.x - s.x) / d) * 1.4;
      control.my += ((p.y - s.y) / d) * 1.4;
    }
  }
  control.mx = Math.max(-1, Math.min(1, control.mx));
  control.my = Math.max(-1, Math.min(1, control.my));
  return control;
}

/**
 * Set `world` to the named scene (start, play, harvest or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'harvest' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, pilotControl(world.state, 'play'), true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      world.step(STEP, pilotControl(world.state, 'doomed'), false);
      if (world.state.over) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  const seconds = name === 'harvest' ? HARVEST_SECONDS : PLAY_SECONDS;
  const mode = name === 'harvest' ? 'harvest' : 'play';
  for (let i = 0; i < seconds / STEP; i += 1) {
    world.step(STEP, pilotControl(world.state, mode), false);
    if (world.state.over) break;
  }
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
