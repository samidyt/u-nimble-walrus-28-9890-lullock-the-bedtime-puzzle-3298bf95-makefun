// Lullock's puzzle: one ring, eight crescent shards, eight home notches.
// The ring turns slowly; a shard settles the moment it meets its notch,
// stays glowing there, and the room dims a little more. There is no score,
// no timer and no fail state — a shard can only settle, never miss.
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

function normDeg(a) {
  let v = a % 360;
  if (v < 0) v += 360;
  return v;
}

function angleDistance(a, b) {
  let d = Math.abs(normDeg(a) - normDeg(b));
  return d > 180 ? 360 - d : d;
}

/** A fresh puzzle. Shard homes sit evenly around the dial; each shard
 *  starts offset from its home by its configured amount. */
export function createPuzzle() {
  const shards = [];
  for (let i = 0; i < CONFIG.shardCount; i += 1) {
    shards.push({
      home: i * (360 / CONFIG.shardCount),
      offset: CONFIG.startOffsetsDeg[i],
      settled: false,
      settleGlow: 0,
      // How long this shard has lingered on its notch, in seconds. A shard
      // settles only after resting there a while — a fast spin past the
      // notch settles nothing, so the session can never be rushed.
      dwell: 0,
    });
  }
  return { angle: 0, drift: CONFIG.driftDegPerSecond, shards, settledCount: 0 };
}

/** Where shard `i` sits on the dial right now, in degrees. */
export function shardAngle(puzzle, i) {
  const s = puzzle.shards[i];
  return s.settled ? s.home : normDeg(s.home + s.offset + puzzle.angle);
}

/** How far the session has wound down: settled shards over all shards. */
export function progress(puzzle) {
  return puzzle.settledCount / CONFIG.shardCount;
}

/** Turn the ring by `deltaDeg` over `dt` seconds and settle any shard that
 *  has lingered on its home notch. A shard settles only when the ring is
 *  moving slowly (under 12 degrees a second) and the shard has rested
 *  within tolerance of its notch for 2 seconds — so a quick spin settles
 *  nothing, and the session stays unhurried. Returns the indices of shards
 *  that settled on this step, so the caller can chime. */
export function turnRing(puzzle, deltaDeg, dt = 0.016) {
  puzzle.angle = normDeg(puzzle.angle + deltaDeg);
  const speed = dt > 0 ? Math.abs(deltaDeg) / dt : 0;
  const newly = [];
  for (let i = 0; i < puzzle.shards.length; i += 1) {
    const s = puzzle.shards[i];
    if (s.settled) continue;
    const at = normDeg(s.home + s.offset + puzzle.angle);
    if (angleDistance(at, s.home) <= CONFIG.settleToleranceDeg && speed < 12) {
      s.dwell += dt;
      if (s.dwell >= 2) {
        s.settled = true;
        s.settleGlow = 1;
        puzzle.settledCount += 1;
        newly.push(i);
      }
    } else {
      s.dwell = Math.max(0, s.dwell - dt);
    }
  }
  return newly;
}

/** Advance the puzzle one frame: the ring keeps its gentle drift, and a
 *  settled shard's glow softens slowly toward a steady light. */
export function stepPuzzle(puzzle, dt, turning) {
  if (!turning) turnRing(puzzle, puzzle.drift * dt, dt);
  for (const s of puzzle.shards) {
    if (s.settled && s.settleGlow > 0.35) s.settleGlow = Math.max(0.35, s.settleGlow - dt * 0.2);
  }
  return puzzle.settledCount >= CONFIG.shardCount;
}

export { normDeg, angleDistance, TAU, DEG };
