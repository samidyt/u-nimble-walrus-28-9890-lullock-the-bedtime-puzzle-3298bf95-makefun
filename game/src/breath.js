// The closing breathing cue: three slow breaths that end the session.
// Breathe in for four seconds as the circle grows, breathe out for six as
// it shrinks, then the room rests on a quiet goodnight. Nothing here can be
// failed or hurried — the cue simply plays, and the player follows it or
// only watches it.
import { CONFIG } from './config.js';

export const BREATH_IN = 'in';
export const BREATH_OUT = 'out';
export const BREATH_DONE = 'done';

export function createBreath() {
  return { breath: 0, phase: BREATH_IN, phaseTime: 0 };
}

/** Advance the cue by `dt` seconds. Returns the cue's state: which breath
 *  (1-based), whether breathing in or out, how far through the breath
 *  (0..1), and whether the cue has finished. */
export function stepBreath(cue, dt) {
  cue.phaseTime += dt;
  const length = cue.phase === BREATH_IN ? CONFIG.breathInSeconds : CONFIG.breathOutSeconds;
  let through = Math.min(1, cue.phaseTime / length);
  if (cue.phaseTime >= length) {
    if (cue.phase === BREATH_IN) {
      cue.phase = BREATH_OUT;
      cue.phaseTime = 0;
      through = 0;
    } else {
      cue.breath += 1;
      cue.phaseTime = 0;
      through = 0;
      if (cue.breath >= CONFIG.breaths) {
        return { breath: cue.breath, phase: BREATH_DONE, through: 1, done: true };
      }
      cue.phase = BREATH_IN;
    }
  }
  return { breath: cue.breath + 1, phase: cue.phase, through, done: false };
}

/** The circle's radius as a fraction of its full size: it grows while
 *  breathing in and shrinks while breathing out, eased so it never jumps. */
export function breathRadius(phase, through) {
  const eased = through * through * (3 - 2 * through);
  return phase === BREATH_IN ? 0.45 + 0.55 * eased : 1 - 0.55 * eased;
}

export function breathLabel(phase) {
  if (phase === BREATH_IN) return 'Breathe in…';
  if (phase === BREATH_OUT) return '…and out…';
  return 'Goodnight.';
}
