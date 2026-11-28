// Lullock's input: drag the ring with the mouse (or a finger), nudge it
// with the arrow keys, start with a click or Space, begin again with R,
// hush the hum with M. Dragging never spins the ring fast — the pointer's
// angle is followed through a heavy smoothing, so even a quick flick only
// eases the ring along.
import { CONFIG } from './config.js';

export function createInput(canvas) {
  const state = {
    dragging: false,
    dragAngle: 0,
    targetAngle: 0,
    keys: new Set(),
    // Edge-triggered presses: a quick tap between two frames is still
    // seen, where holding `keys` alone would miss it.
    pressed: new Set(),
    started: false,
  };

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    return Math.atan2(y, x);
  }

  canvas.addEventListener('pointerdown', (event) => {
    state.dragging = true;
    state.dragAngle = pointerAngle(event);
    state.targetAngle = state.dragAngle;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!state.dragging) return;
    state.targetAngle = pointerAngle(event);
  });
  function endDrag() {
    state.dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    state.keys.add(event.code);
    state.pressed.add(event.code);
    if (event.code === 'Space') {
      state.started = true;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => state.keys.delete(event.code));
  canvas.addEventListener('click', () => {
    state.started = true;
  });

  return state;
}

/** How far the ring should turn this frame, in degrees, from the drag and
 *  the arrow keys. The drag follows the pointer through a slow lerp, so the
 *  ring can never whip around; the keys nudge it at the configured pace. */
export function inputTurn(input, dt) {
  let turn = 0;
  if (input.dragging) {
    let diff = input.targetAngle - input.dragAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const step = diff * CONFIG.dragSmoothing;
    input.dragAngle += step;
    turn += (step * 180) / Math.PI;
  }
  if (input.keys.has('ArrowLeft')) turn -= CONFIG.keyTurnDegPerSecond * dt;
  if (input.keys.has('ArrowRight')) turn += CONFIG.keyTurnDegPerSecond * dt;
  return turn;
}
