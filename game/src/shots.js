// Lullock's screenshot scenes, behind ?shot=start|mid|late|breath&seed=1.
// Each scene plays the puzzle forward along a real path of gentle turns,
// each held until its shards settle — the same turns a player would make,
// at the same slow pace. Nothing here edits the rules.
import { CONFIG } from './config.js';
import { createPuzzle, turnRing, shardAngle } from './puzzle.js';
import { createBreath, stepBreath } from './breath.js';

/** Build the staged state for a shot: a fresh puzzle played forward along
 *  a real path of gentle turns, each held until its shards settle — the
 *  same turns a player would make, at the same slow pace. Waypoints are
 *  [ring angle, seconds to linger there]: -30 settles shards 0-3, +25
 *  settles 4-6, +70 settles the last shard. */
export function stagedState(shot) {
  const puzzle = createPuzzle();
  const breath = createBreath();
  let waypoints = [];
  let phase = 'play';
  if (shot === 'start') {
    waypoints = [[-40, 0]];
  } else if (shot === 'mid') {
    waypoints = [[-30, 3]];
  } else if (shot === 'late') {
    waypoints = [[-30, 3], [25, 3]];
  } else if (shot === 'breath') {
    waypoints = [[-30, 3], [25, 3], [70, 3]];
    phase = 'breath';
  }
  // The first waypoint sets the ring directly (no turn, no dwell); every
  // later one is reached by small slow steps through the real settle
  // check, then lingered on until its shards settle.
  for (let w = 0; w < waypoints.length; w += 1) {
    const [target, holdSeconds] = waypoints[w];
    if (w === 0) {
      puzzle.angle = ((target % 360) + 360) % 360;
    } else {
      const from = puzzle.angle;
      let delta = target - from;
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;
      const steps = Math.max(1, Math.ceil(Math.abs(delta) / 0.5));
      for (let i = 1; i <= steps; i += 1) {
        turnRing(puzzle, (delta * i) / steps - (delta * (i - 1)) / steps, 0.1);
      }
    }
    const holdSteps = Math.round(holdSeconds / 0.1);
    for (let i = 0; i < holdSteps; i += 1) {
      turnRing(puzzle, CONFIG.driftDegPerSecond * 0.1, 0.1);
    }
  }
  const p = puzzle.settledCount / CONFIG.shardCount;
  const dim = CONFIG.dimStart + (CONFIG.dimEnd - CONFIG.dimStart) * p;
  // The breathing shot shows the cue mid-inhale, the circle half grown,
  // advanced through the cue's own step function.
  const breathState = phase === 'breath'
    ? stepBreath(breath, CONFIG.breathInSeconds / 2)
    : { breath: 1, phase: 'in', through: 0, done: false };
  return { puzzle, breath, breathState, phase, dim, time: shot === 'start' ? 2 : 12, shardAngles: puzzle.shards.map((_, i) => shardAngle(puzzle, i)) };
}
