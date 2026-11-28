// Lullock tuning: every number here is chosen to keep the session slow.
// Nothing in the game moves fast, flashes, or startles; the whole session
// is one gentle turn toward sleep.
export const CONFIG = {
  // The puzzle: eight crescent shards ride one slow ring. Each shard has a
  // home notch on the fixed outer dial; turning the ring until a shard
  // meets its notch settles it there, glowing, for the rest of the night.
  shardCount: 8,
  // Shards 0-3 share one starting offset, shards 4-6 another, shard 7 a
  // third, so a slow turn settles them in small groups, never all at once.
  startOffsetsDeg: [30, 30, 30, 30, -25, -25, -25, -70],
  settleToleranceDeg: 8,
  // The ring drifts on its own at this pace (degrees per second) so the
  // piece is always turning, gently, even while the player only watches.
  driftDegPerSecond: 1.0,
  // Dragging turns the ring 1:1 with the pointer, smoothed so it can never
  // jerk; the arrow keys nudge it at this pace instead — slow enough that
  // crossing a notch's tolerance window takes longer than the 2-second
  // dwell a shard needs to settle, so keys can settle shards too.
  keyTurnDegPerSecond: 5,
  dragSmoothing: 0.12,
  // Dimming: the veil deepens with settled shards, from a dusky evening
  // toward a near-dark room. Sound fades on the same curve.
  dimStart: 0.12,
  dimEnd: 0.86,
  dimEasePerSecond: 0.25,
  volumeStart: 0.5,
  volumeEnd: 0.08,
  // The closing breath: three slow breaths, in for four seconds, out for
  // six, then a quiet goodnight.
  breaths: 3,
  breathInSeconds: 4,
  breathOutSeconds: 6,
  // Canvas layout (logical pixels; the renderer scales to the window).
  width: 1280,
  height: 720,
  ringRadius: 210,
  dialRadius: 268,
};
