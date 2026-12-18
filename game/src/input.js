// Mouse and keyboard input, translated into logical 1280x720 table coordinates and
// hitbox ids from the renderer's last frame. The game logic lives in main.js.

import { VIEW_H, VIEW_W } from './render.js';

export function toTableCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

export function hitAt(view, point) {
  // Later hitboxes are drawn on top, so search back to front.
  for (let i = view.hits.length - 1; i >= 0; i--) {
    const h = view.hits[i];
    if (point.x >= h.x && point.x <= h.x + h.w && point.y >= h.y && point.y <= h.y + h.h) return h;
  }
  return null;
}

export function attachInput(canvas, view, handlers) {
  canvas.addEventListener('mousemove', (event) => {
    view.hover = toTableCoords(canvas, event);
    canvas.style.cursor = hitAt(view, view.hover) ? 'pointer' : 'default';
  });
  canvas.addEventListener('mouseleave', () => { view.hover = null; });
  canvas.addEventListener('click', (event) => {
    const point = toTableCoords(canvas, event);
    const hit = hitAt(view, point);
    handlers.onClick(hit, point);
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    handlers.onCancel();
  });
  window.addEventListener('keydown', (event) => {
    // Tab/arrows/space drive target cycling and end-turn, not page focus.
    if (['Tab', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    handlers.onKey(event.key);
  });
}
