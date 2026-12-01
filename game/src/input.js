// Sunpatch Hollow — keyboard and mouse input.
// Mouse: hover highlights a bed, click applies the held tool (or refills
// the can at the well). Keyboard: tools, seed choice, walking, day end.

import { CROPS } from './config.js';
import { plotFromPoint, pointInWell } from './render.js';
import { moveGardener } from './state.js';

export function attachInput(canvas, hooks) {
  const toCanvas = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  canvas.addEventListener('mousemove', (ev) => {
    const p = toCanvas(ev);
    hooks.onHover(plotFromPoint(p.x, p.y));
  });

  canvas.addEventListener('mouseleave', () => hooks.onHover(null));

  canvas.addEventListener('click', (ev) => {
    const p = toCanvas(ev);
    if (pointInWell(p.x, p.y)) {
      hooks.onWell();
      return;
    }
    const plot = plotFromPoint(p.x, p.y);
    if (plot) hooks.onPlot(plot.col, plot.row);
  });

  window.addEventListener('keydown', (ev) => {
    const state = hooks.getState();
    const key = ev.key.toLowerCase();
    if (key === '1') hooks.onTool('plant');
    else if (key === '2') hooks.onTool('water');
    else if (key === '3') hooks.onTool('harvest');
    else if (key === '4') hooks.onTool('clear');
    else if (key === 'q' || key === 'e') {
      const ids = CROPS.map((c) => c.id);
      const at = ids.indexOf(state.selectedSeed);
      const next = ids[(at + (key === 'e' ? 1 : ids.length - 1)) % ids.length];
      hooks.onSeed(next);
    } else if (key === 'w' || key === 'arrowup') { moveGardener(state, 0, -1); hooks.onMove(); }
    else if (key === 's' || key === 'arrowdown') { moveGardener(state, 0, 1); hooks.onMove(); }
    else if (key === 'a' || key === 'arrowleft') { moveGardener(state, -1, 0); hooks.onMove(); }
    else if (key === 'd' || key === 'arrowright') { moveGardener(state, 1, 0); hooks.onMove(); }
    else if (key === ' ') { ev.preventDefault(); hooks.onPlot(state.gardener.col, state.gardener.row); }
    else if (key === 'n') hooks.onEndDay();
    else if (key === 'p') hooks.onPause();
    else if (key === 'm') hooks.onMute();
    else if (key === 'enter') hooks.onConfirm();
  });
}
