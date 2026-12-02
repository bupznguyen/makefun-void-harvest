// Keyboard and pointer input. Held keys give a thrust vector and the pointer gives the aim
// point and the trigger; one-shot presses (start or restart, pause) are queued as bit flags
// and taken once by the loop, so a press between two frames is never lost or counted twice.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const KEYS = {
  left: new Set(['ArrowLeft', 'KeyA']),
  right: new Set(['ArrowRight', 'KeyD']),
  up: new Set(['ArrowUp', 'KeyW']),
  down: new Set(['ArrowDown', 'KeyS']),
  confirm: new Set(['Space', 'Enter']),
  pause: new Set(['KeyP', 'Escape']),
};

export function createInput(canvas) {
  const held = { left: false, right: false, up: false, down: false };
  let actions = 0;
  let mouseDown = false;
  let spaceDown = false;
  // Aim starts at the top-centre of the field, where the harvester already faces.
  const aim = { x: FIELD.width / 2, y: 0 };

  function directionOf(code) {
    for (const name of Object.keys(KEYS)) if (KEYS[name].has(code)) return name;
    return null;
  }

  window.addEventListener('keydown', (event) => {
    const name = directionOf(event.code);
    if (name === null) return;
    if (name === 'confirm') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      spaceDown = true;
    } else if (name === 'pause') {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else held[name] = true;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const name = directionOf(event.code);
    if (name === null) return;
    if (name === 'confirm') spaceDown = false;
    else if (name !== 'pause') held[name] = false;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.left = held.right = held.up = held.down = false;
    mouseDown = false;
    spaceDown = false;
  });

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    aim.x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    aim.y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
  }
  canvas.addEventListener('pointermove', toField);
  canvas.addEventListener('pointerdown', (event) => {
    toField(event);
    mouseDown = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => {
    mouseDown = false;
  });

  return {
    /** The control object the world steps on: thrust vector, aim point, trigger. */
    control() {
      return {
        mx: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        my: (held.down ? 1 : 0) - (held.up ? 1 : 0),
        ax: aim.x,
        ay: aim.y,
        fire: mouseDown || spaceDown,
      };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
