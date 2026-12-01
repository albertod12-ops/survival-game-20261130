// Keyboard and pointer input. Held keys steer; one-shot presses (eat, build, craft
// panel, pause, confirm) are queued as bit flags and taken once by the loop.

export const ACTION_EAT = 1;
export const ACTION_BUILD = 2;
export const ACTION_CRAFT = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_EAT_MEAT = 32;
export const ACTION_STOKE = 64;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);

export function createInput(canvas) {
  const keys = { up: false, down: false, left: false, right: false };
  let actions = 0;
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let mouseClicked = false;
  let hotbar = -1;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) keys.up = true;
    else if (DOWN.has(event.code)) keys.down = true;
    else if (LEFT.has(event.code)) keys.left = true;
    else if (RIGHT.has(event.code)) keys.right = true;
    else if (event.code === 'KeyE' && !event.repeat) actions |= ACTION_EAT;
    else if (event.code === 'KeyG' && !event.repeat) actions |= ACTION_EAT_MEAT;
    else if (event.code === 'KeyF' && !event.repeat) actions |= ACTION_STOKE;
    else if (event.code === 'KeyQ' && !event.repeat) actions |= ACTION_BUILD;
    else if (event.code === 'KeyC' && !event.repeat) actions |= ACTION_CRAFT;
    else if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) actions |= ACTION_CONFIRM;
    else if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) actions |= ACTION_PAUSE;
    else if (event.code === 'Digit1') hotbar = 0;
    else if (event.code === 'Digit2') hotbar = 1;
    else if (event.code === 'Digit3') hotbar = 2;
    else if (event.code === 'Digit4') hotbar = 3;
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) keys.up = false;
    else if (DOWN.has(event.code)) keys.down = false;
    else if (LEFT.has(event.code)) keys.left = false;
    else if (RIGHT.has(event.code)) keys.right = false;
  });
  window.addEventListener('blur', () => {
    keys.up = keys.down = keys.left = keys.right = false;
    mouseDown = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
    mouseDown = true;
    mouseClicked = true;
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    moveVector() {
      const x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    mouse() { return { x: mouseX, y: mouseY, down: mouseDown }; },
    takeClick() {
      const clicked = mouseClicked;
      mouseClicked = false;
      return clicked;
    },
    takeHotbar() {
      const slot = hotbar;
      hotbar = -1;
      return slot;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
