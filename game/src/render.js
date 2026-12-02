// All drawing for VOID HARVEST: the void itself (starfield and nebulae, pre-rendered once
// from a fixed seed so every load — and every screenshot — shows the same sky), the shards,
// motes, bullets and harvester, the HUD the bounty asks for (score at the top, hull counted
// in the corner, the wave number), and the title, pause and game-over screens.

import { COMBO, FIELD, FONT, HULL, MOTE, PALETTE } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  // The sky: two star layers and three soft nebula washes, painted once onto an offscreen
  // canvas from a fixed seed. The game never pays for it again per frame.
  const sky = document.createElement('canvas');
  sky.width = FIELD.width;
  sky.height = FIELD.height;
  {
    const s = sky.getContext('2d');
    const rnd = createRandom(20261201);
    s.fillStyle = PALETTE.backdrop;
    s.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const [x, y, r, color] of [
      [300, 180, 330, PALETTE.nebulaA],
      [1010, 540, 380, PALETTE.nebulaB],
      [760, 120, 240, PALETTE.nebulaA],
    ]) {
      const g = s.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color + '55');
      g.addColorStop(1, color + '00');
      s.fillStyle = g;
      s.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let layer = 0; layer < 2; layer += 1) {
      const count = layer === 0 ? 150 : 70;
      for (let i = 0; i < count; i += 1) {
        const x = rnd() * FIELD.width;
        const y = rnd() * FIELD.height;
        const r = layer === 0 ? 1 : 1.8;
        s.globalAlpha = 0.25 + rnd() * 0.6;
        s.fillStyle = PALETTE.star;
        s.beginPath();
        s.arc(x, y, r, 0, TAU);
        s.fill();
      }
    }
    s.globalAlpha = 1;
  }

  function text(str, x, y, size, color, align = 'center', weight = 700) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function glowText(str, x, y, size, color, glow) {
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 26;
    text(str, x, y, size, color);
    ctx.restore();
  }

  function drawShard(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.beginPath();
    for (let i = 0; i < s.verts.length; i += 1) {
      const a = (i / s.verts.length) * TAU;
      const r = s.r * s.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = s.size === 0 ? PALETTE.shardDart : PALETTE.shard;
    ctx.fill();
    ctx.strokeStyle = s.size === 0 ? '#ffc4a3' : '#ff9ec4';
    ctx.lineWidth = 2;
    ctx.stroke();
    // A darker heart, so a shard reads as a rock with something inside, not a flat blob.
    ctx.beginPath();
    ctx.arc(0, 0, s.r * 0.38, 0, TAU);
    ctx.fillStyle = s.size === 0 ? '#a83c14' : PALETTE.shardDark;
    ctx.fill();
    ctx.restore();
  }

  function drawMote(m, now) {
    const remaining = MOTE.life - m.age;
    // Blink out in the last stretch of its life: the warning is the game's central tension.
    if (remaining < MOTE.blinkAt && Math.sin(now * 16 + m.seed) > 0.25) return;
    const pulse = 1 + Math.sin(now * 5 + m.seed) * 0.16;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.shadowColor = PALETTE.mote;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, MOTE.radius * pulse, 0, TAU);
    ctx.fillStyle = PALETTE.mote;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, MOTE.radius * 0.45 * pulse, 0, TAU);
    ctx.fillStyle = PALETTE.moteCore;
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer(p, now) {
    ctx.save();
    ctx.translate(p.x, p.y);
    // Invulnerability blink after a hit.
    if (p.invuln > 0 && Math.sin(now * 22) > 0.3) ctx.globalAlpha = 0.35;
    ctx.rotate(p.angle);
    // The harvester: an amber saucer with a bright core and a nose fin toward the aim.
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, TAU);
    ctx.fillStyle = PALETTE.player;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(p.radius + 9, 0);
    ctx.lineTo(p.radius - 4, -6.5);
    ctx.lineTo(p.radius - 4, 6.5);
    ctx.closePath();
    ctx.fillStyle = PALETTE.playerCore;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.45, 0, TAU);
    ctx.fillStyle = PALETTE.playerCore;
    ctx.fill();
    ctx.restore();
  }

  function drawWorld(state, now) {
    ctx.drawImage(sky, 0, 0);
    for (const m of state.motes) drawMote(m, now);
    for (const s of state.shards) drawShard(s);
    ctx.save();
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.bullet;
    for (const b of state.bullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, 3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (!state.over) drawPlayer(state.player, now);
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
      text(f.text, f.x, f.y, f.size, f.color);
    }
    ctx.globalAlpha = 1;
  }

  function drawHull(state) {
    text('HULL', 30, 30, 15, PALETTE.muted, 'left', 800);
    for (let i = 0; i < HULL; i += 1) {
      const x = 44 + i * 34;
      const y = 58;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, TAU);
      if (i < state.hull) {
        ctx.fillStyle = PALETTE.player;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, TAU);
        ctx.fillStyle = PALETTE.playerCore;
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.danger;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 6, y - 6);
        ctx.lineTo(x + 6, y + 6);
        ctx.moveTo(x + 6, y - 6);
        ctx.lineTo(x - 6, y + 6);
        ctx.strokeStyle = PALETTE.danger;
        ctx.stroke();
      }
    }
  }

  function drawHud(state) {
    text('SCORE', FIELD.width / 2, 24, 15, PALETTE.muted, 'center', 800);
    glowText(String(state.score), FIELD.width / 2, 54, 34, PALETTE.text, '#4d6fff');
    drawHull(state);
    text(`WAVE ${Math.max(1, state.wave)}`, FIELD.width - 30, 30, 20, PALETTE.text, 'right', 800);
    text(`SHARDS ${state.shards.length + state.spawnQueue}`, FIELD.width - 30, 58, 13, PALETTE.muted, 'right', 700);
    if (state.combo > 1) {
      glowText(`COMBO x${state.combo}`, FIELD.width / 2, 92, 20, PALETTE.mote, PALETTE.mote);
      const w = 130;
      ctx.fillStyle = '#22305a';
      ctx.fillRect(FIELD.width / 2 - w / 2, 106, w, 5);
      ctx.fillStyle = PALETTE.mote;
      ctx.fillRect(FIELD.width / 2 - w / 2, 106, w * Math.max(0, state.comboTimer / COMBO.window), 5);
    }
    if (state.wave === 1 && state.time < 9 && state.phase !== 'announce') {
      text('WASD thrust - mouse aim - hold to fire - bank the motes before they fade',
        FIELD.width / 2, FIELD.height - 22, 15, PALETTE.muted);
    }
    if (state.phase === 'announce') {
      const a = Math.min(1, state.phaseTimer / 0.5);
      ctx.globalAlpha = a;
      glowText(`WAVE ${state.wave}`, FIELD.width / 2, 250, 54, PALETTE.text, '#e5488f');
      ctx.globalAlpha = 1;
    }
  }

  function panel(width, height) {
    const x = FIELD.width / 2 - width / 2;
    const y = FIELD.height / 2 - height / 2;
    ctx.fillStyle = 'rgba(5,8,20,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 18);
    ctx.fill();
    ctx.stroke();
    return { x, y };
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(5,8,20,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    glowText('VOID HARVEST', FIELD.width / 2, 168, 92, PALETTE.text, '#e5488f');
    text('BLAST THE SHARDS. BANK THE LIGHT.', FIELD.width / 2, 238, 25, PALETTE.mote, 'center', 800);
    text('Burst shards score nothing. They spill light-motes that fade in seconds —', FIELD.width / 2, 322, 20, PALETTE.text, 'center', 500);
    text('fly through the motes to bank them, chain banks to raise your combo to x8,', FIELD.width / 2, 350, 20, PALETTE.text, 'center', 500);
    text('and never let the shards touch your hull. Three hits and the void takes you.', FIELD.width / 2, 378, 20, PALETTE.text, 'center', 500);
    text('WASD / ARROWS thrust - MOUSE aim - HOLD CLICK or SPACE to fire - P pauses', FIELD.width / 2, 452, 17, PALETTE.muted, 'center', 600);
    glowText('CLICK OR PRESS ENTER TO LAUNCH', FIELD.width / 2, 516, 24, PALETTE.player, PALETTE.player);
    if (best > 0) text(`BEST ${best}`, FIELD.width / 2, 566, 18, PALETTE.muted, 'center', 700);
  }

  function drawOver(state, best) {
    panel(560, 470);
    glowText('HARVEST ENDED', FIELD.width / 2, 218, 46, PALETTE.danger, PALETTE.danger);
    text('FINAL SCORE', FIELD.width / 2, 282, 16, PALETTE.muted, 'center', 800);
    glowText(String(state.score), FIELD.width / 2, 326, 56, PALETTE.text, '#4d6fff');
    const rows = [
      ['WAVES SURVIVED', String(Math.max(1, state.wave - (state.phase === 'announce' ? 1 : 0)))],
      ['MOTES BANKED', String(state.banked)],
      ['SHARDS BURST', String(state.kills)],
      ['BEST COMBO', `x${state.maxCombo}`],
      ['BEST SCORE', String(Math.max(best, state.score))],
    ];
    rows.forEach(([label, value], i) => {
      const y = 386 + i * 34;
      text(label, FIELD.width / 2 - 150, y, 17, PALETTE.muted, 'left', 700);
      text(value, FIELD.width / 2 + 150, y, 19, PALETTE.text, 'right', 800);
    });
    glowText('CLICK OR PRESS ENTER TO FLY AGAIN', FIELD.width / 2, 386 + rows.length * 34 + 22, 19, PALETTE.player, PALETTE.player);
  }

  /** Paint one frame: the world, then the HUD, then whichever screen sits over it. */
  function draw(state, screen, best) {
    const now = state.time;
    ctx.save();
    if (state.shake > 0) {
      // A deterministic tremble (a function of the clock, never Math.random), so a staged
      // screenshot scene is the same frame on every load.
      ctx.translate(Math.sin(now * 91) * state.shake * 0.5, Math.cos(now * 113) * state.shake * 0.5);
    }
    drawWorld(state, now);
    ctx.restore();
    if (screen !== SCREEN_TITLE) drawHud(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(5,8,20,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      glowText('PAUSED', FIELD.width / 2, FIELD.height / 2, 52, PALETTE.text, '#4d6fff');
      text('P or click to resume', FIELD.width / 2, FIELD.height / 2 + 52, 18, PALETTE.muted);
    }
  }

  return { draw };
}
