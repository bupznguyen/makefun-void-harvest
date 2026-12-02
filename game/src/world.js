// The whole VOID HARVEST simulation: no drawing, no DOM, only state and the fixed-step
// update. The renderer paints whatever is here; the screenshot scenes steer it with pilots
// that produce the same control objects the keyboard and mouse produce.
//
// Scoring, once more, because it is the game: shards are worth nothing dead. A burst shard
// spills light-motes (MOTE counts per size in config.js); a mote banks MOTE.points times the
// current combo when the harvester touches it, and the combo climbs by one per bank made
// within COMBO.window of the last, up to COMBO.max. A mote that fades unbanked resets the
// combo to one. Kills are tracked for the game-over tally but never scored.

import {
  BULLET, COMBO, FIELD, HULL, MOTE, PLAYER, SHARD, WAVE,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;

/** The control object every pilot and the real input both produce, each step. */
export function idleControl() {
  return { mx: 0, my: 0, ax: FIELD.width / 2, ay: 0, fire: false };
}

const TAU = Math.PI * 2;

export function createWorld(random) {
  const state = {
    time: 0,
    score: 0,
    hull: HULL,
    wave: 0,
    phase: 'announce', // announce -> active -> clear -> announce ...
    phaseTimer: WAVE.announceSeconds,
    spawnQueue: 0,
    spawnTimer: 0,
    combo: 1,
    maxCombo: 1,
    comboTimer: 0,
    banked: 0,
    kills: 0,
    shake: 0,
    over: false,
    player: {
      x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0,
      angle: -Math.PI / 2, radius: PLAYER.radius, invuln: 0, fireCd: 0, thrusting: false,
    },
    bullets: [],
    shards: [],
    motes: [],
    particles: [],
    floaters: [],
  };

  function burst(x, y, count, color, speed, size) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length > 420) return;
      const a = random() * TAU;
      const v = speed * (0.25 + random() * 0.95);
      state.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        age: 0, life: 0.35 + random() * 0.55, size: size * (0.6 + random() * 0.8), color,
      });
    }
  }

  function floater(x, y, text, color, size) {
    state.floaters.push({ x, y, text, color, size: size ?? 17, age: 0, life: 1.05 });
  }

  function spawnShard(size, x, y) {
    // Spawn at an edge, far from the harvester, drifting inward with a random lean.
    let sx = x;
    let sy = y;
    if (sx === undefined) {
      const edge = Math.floor(random() * 4);
      sx = edge === 0 ? -50 : edge === 1 ? FIELD.width + 50 : random() * FIELD.width;
      sy = edge === 2 ? -50 : edge === 3 ? FIELD.height + 50 : random() * FIELD.height;
      if (Math.hypot(sx - state.player.x, sy - state.player.y) < 300) {
        sx = FIELD.width - sx;
        sy = FIELD.height - sy;
      }
    }
    const inward = Math.atan2(FIELD.height / 2 - sy, FIELD.width / 2 - sx) + (random() - 0.5) * 1.1;
    const speed = size === 0
      ? SHARD.dartSpeed
      : (SHARD.baseSpeed + random() * SHARD.speedJitter) * (1 + (state.wave - 1) * SHARD.speedPerWave);
    const verts = [];
    const points = size === 0 ? 5 : 8 + Math.floor(random() * 3);
    for (let i = 0; i < points; i += 1) verts.push(0.72 + random() * 0.42);
    state.shards.push({
      x: sx, y: sy,
      vx: Math.cos(inward) * speed, vy: Math.sin(inward) * speed,
      r: SHARD.radius[size], size, hp: SHARD.hits[size],
      rot: random() * TAU, vr: (random() - 0.5) * 1.6, verts,
    });
  }

  function spillMotes(shard) {
    const count = SHARD.motes[shard.size];
    for (let i = 0; i < count; i += 1) {
      const a = random() * TAU;
      const v = 26 + random() * 66;
      state.motes.push({
        x: shard.x + (random() - 0.5) * shard.r,
        y: shard.y + (random() - 0.5) * shard.r,
        vx: Math.cos(a) * v + shard.vx * 0.3, vy: Math.sin(a) * v + shard.vy * 0.3,
        age: 0, seed: random() * TAU,
      });
    }
  }

  function breakShard(index, events) {
    const shard = state.shards[index];
    state.shards.splice(index, 1);
    state.kills += 1;
    burst(shard.x, shard.y, shard.size === 3 ? 26 : shard.size === 2 ? 18 : 12,
      shard.size === 0 ? '#ff7847' : '#e5488f', 260, 3.2);
    spillMotes(shard);
    if (shard.size > 1) {
      for (let k = 0; k < 2; k += 1) {
        spawnShard(shard.size - 1, shard.x + (random() - 0.5) * 22, shard.y + (random() - 0.5) * 22);
        const child = state.shards[state.shards.length - 1];
        const a = random() * TAU;
        child.vx = Math.cos(a) * 74;
        child.vy = Math.sin(a) * 74;
      }
    }
    return events;
  }

  function startWave(n) {
    state.wave = n;
    state.phase = 'announce';
    state.phaseTimer = WAVE.announceSeconds;
    state.spawnQueue = WAVE.baseShards + n;
    state.spawnTimer = 0.4;
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.hull = HULL;
    state.combo = 1;
    state.maxCombo = 1;
    state.comboTimer = 0;
    state.banked = 0;
    state.kills = 0;
    state.shake = 0;
    state.over = false;
    state.bullets.length = 0;
    state.shards.length = 0;
    state.motes.length = 0;
    state.particles.length = 0;
    state.floaters.length = 0;
    const p = state.player;
    p.x = FIELD.width / 2;
    p.y = FIELD.height / 2;
    p.vx = 0;
    p.vy = 0;
    p.angle = -Math.PI / 2;
    p.invuln = 0;
    p.fireCd = 0;
    startWave(1);
  }

  /** Advance one fixed step under `control`; `demo` makes hull hits harmless (title attract). */
  function step(dt, control, demo) {
    let events = 0;
    state.time += dt;
    const p = state.player;

    // --- wave flow -----------------------------------------------------------
    state.phaseTimer -= dt;
    if (state.phase === 'announce' && state.phaseTimer <= 0) {
      state.phase = 'active';
      events |= EVENT_WAVE;
    } else if (state.phase === 'active') {
      if (state.spawnQueue > 0) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          state.spawnTimer = WAVE.spawnInterval;
          state.spawnQueue -= 1;
          const dart = state.wave >= WAVE.dartFromWave && random() < WAVE.dartChance;
          spawnShard(dart ? 0 : 3);
        }
      } else if (state.shards.length === 0) {
        state.phase = 'clear';
        state.phaseTimer = WAVE.clearSeconds;
        floater(FIELD.width / 2, FIELD.height / 2 - 90, `WAVE ${state.wave} HARVESTED`, '#7dfcd4', 26);
      }
    } else if (state.phase === 'clear' && state.phaseTimer <= 0) {
      startWave(state.wave + 1);
    }

    // --- harvester -----------------------------------------------------------
    const mag = Math.hypot(control.mx, control.my);
    const nx = mag > 1 ? control.mx / mag : control.mx;
    const ny = mag > 1 ? control.my / mag : control.my;
    p.thrusting = mag > 0.05;
    p.vx += nx * PLAYER.accel * dt;
    p.vy += ny * PLAYER.accel * dt;
    const damp = Math.max(0, 1 - PLAYER.damping * dt);
    p.vx *= damp;
    p.vy *= damp;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER.maxSpeed) {
      p.vx = (p.vx / speed) * PLAYER.maxSpeed;
      p.vy = (p.vy / speed) * PLAYER.maxSpeed;
    }
    p.x = Math.min(FIELD.width - p.radius, Math.max(p.radius, p.x + p.vx * dt));
    p.y = Math.min(FIELD.height - p.radius, Math.max(p.radius, p.y + p.vy * dt));
    p.angle = Math.atan2(control.ay - p.y, control.ax - p.x);
    if (p.invuln > 0) p.invuln -= dt;
    if (p.thrusting && random() < 0.55) {
      state.particles.push({
        x: p.x - Math.cos(p.angle) * 4, y: p.y - Math.sin(p.angle) * 4,
        vx: -p.vx * 0.25 + (random() - 0.5) * 26, vy: -p.vy * 0.25 + (random() - 0.5) * 26,
        age: 0, life: 0.3 + random() * 0.25, size: 2.4, color: '#ffb340',
      });
    }

    // --- firing ---------------------------------------------------------------
    p.fireCd -= dt;
    if (control.fire && p.fireCd <= 0 && !state.over) {
      p.fireCd = PLAYER.fireInterval;
      const a = p.angle;
      state.bullets.push({
        x: p.x + Math.cos(a) * (p.radius + 6),
        y: p.y + Math.sin(a) * (p.radius + 6),
        vx: Math.cos(a) * BULLET.speed + p.vx * 0.3,
        vy: Math.sin(a) * BULLET.speed + p.vy * 0.3,
        age: 0,
      });
    }
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.age > BULLET.life || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
        state.bullets.splice(i, 1);
      }
    }

    // --- shards ----------------------------------------------------------------
    for (const s of state.shards) {
      if (s.size === 0) {
        // Darts hunt: lean their drift toward the harvester, capped so they can be dodged.
        const want = Math.atan2(p.y - s.y, p.x - s.x);
        let turn = want - Math.atan2(s.vy, s.vx);
        while (turn > Math.PI) turn -= TAU;
        while (turn < -Math.PI) turn += TAU;
        const lean = Math.max(-0.85 * dt, Math.min(0.85 * dt, turn));
        const cs = Math.cos(lean);
        const sn = Math.sin(lean);
        const vx = s.vx * cs - s.vy * sn;
        s.vy = s.vx * sn + s.vy * cs;
        s.vx = vx;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vr * dt;
      // Bounce off the walls so the arena keeps its pressure on.
      if (s.x < s.r) { s.x = s.r; s.vx = Math.abs(s.vx); }
      if (s.x > FIELD.width - s.r) { s.x = FIELD.width - s.r; s.vx = -Math.abs(s.vx); }
      if (s.y < s.r) { s.y = s.r; s.vy = Math.abs(s.vy); }
      if (s.y > FIELD.height - s.r) { s.y = FIELD.height - s.r; s.vy = -Math.abs(s.vy); }
    }

    // --- bullets against shards --------------------------------------------------
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      for (let j = state.shards.length - 1; j >= 0; j -= 1) {
        const s = state.shards[j];
        if (Math.hypot(b.x - s.x, b.y - s.y) < s.r + BULLET.radius) {
          state.bullets.splice(i, 1);
          s.hp -= 1;
          burst(b.x, b.y, 3, '#8ef6ff', 150, 2);
          if (s.hp <= 0) breakShard(j, events);
          break;
        }
      }
    }

    // --- motes: drift, magnet, fade, bank -----------------------------------------
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    for (let i = state.motes.length - 1; i >= 0; i -= 1) {
      const m = state.motes[i];
      m.age += dt;
      const dx = p.x - m.x;
      const dy = p.y - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist < MOTE.magnetRadius && dist > 1) {
        m.vx += (dx / dist) * MOTE.magnetAccel * dt;
        m.vy += (dy / dist) * MOTE.magnetAccel * dt;
      }
      const ms = Math.hypot(m.vx, m.vy);
      if (ms > MOTE.maxSpeed) {
        m.vx = (m.vx / ms) * MOTE.maxSpeed;
        m.vy = (m.vy / ms) * MOTE.maxSpeed;
      }
      m.vx *= 0.995;
      m.vy *= 0.995;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (dist < p.radius + MOTE.radius + 4) {
        state.motes.splice(i, 1);
        const points = MOTE.points * state.combo;
        state.score += points;
        state.banked += 1;
        floater(m.x, m.y - 14, `+${points}`, '#7dfcd4', state.combo >= 4 ? 21 : 16);
        burst(m.x, m.y, 6, '#7dfcd4', 130, 2.2);
        state.combo = Math.min(COMBO.max, state.combo + 1);
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        state.comboTimer = COMBO.window;
      } else if (m.age > MOTE.life) {
        state.motes.splice(i, 1);
        if (state.combo > 1) floater(m.x, m.y, 'COMBO LOST', '#8b96b8', 14);
        state.combo = 1;
        state.comboTimer = 0;
      }
    }

    // --- shards against the harvester ----------------------------------------------
    if (!state.over) {
      for (let j = state.shards.length - 1; j >= 0; j -= 1) {
        const s = state.shards[j];
        if (Math.hypot(p.x - s.x, p.y - s.y) < s.r + p.radius - 3) {
          breakShard(j, events);
          if (!demo && p.invuln <= 0) {
            state.hull -= 1;
            state.shake = 15;
            p.invuln = PLAYER.invulnerable;
            burst(p.x, p.y, 30, '#ffb340', 320, 3.4);
            events |= EVENT_HIT;
            if (state.hull <= 0) {
              state.over = true;
              state.shake = 24;
              burst(p.x, p.y, 70, '#e5488f', 420, 4);
              burst(p.x, p.y, 50, '#fff3d6', 300, 3);
              events |= EVENT_OVER;
            }
          }
          break;
        }
      }
    }

    // --- cosmetic state ---------------------------------------------------------
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      if (pt.age > pt.life) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.age += dt;
      f.y -= 34 * dt;
      if (f.age > f.life) state.floaters.splice(i, 1);
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 60 * dt);

    return events;
  }

  reset();
  return { state, step, reset };
}
