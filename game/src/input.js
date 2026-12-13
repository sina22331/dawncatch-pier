// input.js — mouse and keyboard, translated into plain game verbs.
// The game asks "is the reel held?" and "where is the pointer?", nothing more.

export const pointer = { x: 640, y: 360, down: false, pressedAt: 0 };
export const keys = new Set();
const pressQueue = [];

export function attachInput(canvas, toLogical) {
  const move = (event) => {
    const p = toLogical(event.clientX, event.clientY);
    pointer.x = p.x; pointer.y = p.y;
  };
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerdown', (event) => {
    move(event);
    pointer.down = true;
    pointer.pressedAt = performance.now();
    pressQueue.push({ kind: 'pointer', x: pointer.x, y: pointer.y });
  });
  window.addEventListener('pointerup', () => { pointer.down = false; });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    pressQueue.push({ kind: 'key', key: event.key.toLowerCase() });
    if ([' ', 'arrowup', 'arrowdown'].includes(event.key.toLowerCase())) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
}

// One-shot presses since the last frame (clicks and key taps).
export function drainPresses() {
  const out = pressQueue.slice();
  pressQueue.length = 0;
  return out;
}

// Held state for charging a cast and winding the reel.
export function actionHeld() {
  return pointer.down || keys.has(' ') || keys.has('arrowup');
}

export function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
