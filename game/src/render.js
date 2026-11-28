// Lullock's look: a dusky indigo sky that deepens toward night as the
// puzzle settles, a soft crescent moon at the centre, one slow ring of
// crescent shards turning around it, and a dark veil that settles over
// everything as the session winds down. All art is drawn on the canvas —
// no images, no fonts from the network. The palette stays low-contrast and
// readable even at its darkest.
import { CONFIG } from './config.js';
import { shardAngle, progress } from './puzzle.js';
import { breathRadius, breathLabel, BREATH_DONE } from './breath.js';
import { DEG } from './puzzle.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261129);
const STARS = [];
for (let i = 0; i < 90; i += 1) {
  STARS.push({
    x: rand() * CONFIG.width,
    y: rand() * CONFIG.height * 0.85,
    r: 0.6 + rand() * 1.6,
    twinkle: rand() * Math.PI * 2,
    speed: 0.2 + rand() * 0.5,
  });
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}

// The sky drifts from a soft dusk indigo toward deep night as `dim` grows.
const SKY_TOP_DUSK = [78, 88, 140];
const SKY_TOP_NIGHT = [13, 16, 38];
const SKY_BOTTOM_DUSK = [56, 64, 108];
const SKY_BOTTOM_NIGHT = [8, 10, 26];

function drawCrescent(ctx, x, y, r, color, alpha) {
  // A crescent as one even-odd path: the moon disc minus an offset disc.
  // (No destination-out: that would punch a transparent hole through the sky.)
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.arc(x + r * 0.3, y - r * 0.15, r * 0.95, 0, Math.PI * 2);
  ctx.fill('evenodd');
  ctx.restore();
}

function drawShard(ctx, x, y, angleDeg, size, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleDeg * DEG);
  ctx.globalAlpha = 0.55 + 0.45 * glow;
  ctx.fillStyle = glow > 0.4 ? '#f6dd9e' : '#c9d2f2';
  ctx.shadowColor = '#f6dd9e';
  ctx.shadowBlur = 6 + 26 * glow;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.arc(size * 0.3, -size * 0.15, size * 0.95, 0, Math.PI * 2);
  ctx.fill('evenodd');
  ctx.restore();
}

function drawText(ctx, text, x, y, size, color, alpha, weight = 300) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Draw one frame. `view` carries the puzzle, the dim level, the phase
 *  ('title' | 'play' | 'breath' | 'done'), the breath state, and the
 *  elapsed seconds for the stars' slow twinkle. */
export function drawFrame(ctx, view) {
  const { width, height } = CONFIG;
  const cx = width / 2;
  const cy = height / 2 + 10;
  const dim = view.dim;
  const time = view.time;

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, mixColor(SKY_TOP_DUSK, SKY_TOP_NIGHT, dim));
  sky.addColorStop(1, mixColor(SKY_BOTTOM_DUSK, SKY_BOTTOM_NIGHT, dim));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Stars: they fade a little as the room darkens, and twinkle slowly.
  for (const s of STARS) {
    const a = (0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * s.speed + s.twinkle))) * (1 - dim * 0.55);
    ctx.globalAlpha = Math.max(0.05, a);
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The moon at the centre, softly glowing, dimming with the room.
  const moonGlow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 190);
  moonGlow.addColorStop(0, `rgba(242, 216, 160, ${0.22 * (1 - dim * 0.5)})`);
  moonGlow.addColorStop(1, 'rgba(242, 216, 160, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(cx - 200, cy - 200, 400, 400);
  drawCrescent(ctx, cx, cy, 62, '#f2d8a0', 0.95 - dim * 0.35);

  // The fixed outer dial: faint home notches, one for each shard.
  ctx.save();
  ctx.strokeStyle = `rgba(201, 210, 242, ${0.5 - dim * 0.2})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, CONFIG.dialRadius, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < CONFIG.shardCount; i += 1) {
    const a = (i * (360 / CONFIG.shardCount) - 90) * DEG;
    const settled = view.puzzle.shards[i].settled;
    ctx.strokeStyle = settled
      ? `rgba(246, 221, 158, ${0.9 - dim * 0.25})`
      : `rgba(201, 210, 242, ${0.4 - dim * 0.15})`;
    ctx.lineWidth = settled ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (CONFIG.dialRadius - 12), cy + Math.sin(a) * (CONFIG.dialRadius - 12));
    ctx.lineTo(cx + Math.cos(a) * (CONFIG.dialRadius + 12), cy + Math.sin(a) * (CONFIG.dialRadius + 12));
    ctx.stroke();
  }
  ctx.restore();

  // The turning ring and its shards.
  ctx.save();
  ctx.strokeStyle = `rgba(201, 210, 242, ${0.55 - dim * 0.2})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, CONFIG.ringRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < CONFIG.shardCount; i += 1) {
    const s = view.puzzle.shards[i];
    const a = (shardAngle(view.puzzle, i) - 90) * DEG;
    const x = cx + Math.cos(a) * CONFIG.ringRadius;
    const y = cy + Math.sin(a) * CONFIG.ringRadius;
    // A shard lingering on its notch brightens as its dwell grows, so the
    // player can see it about to settle before the chime.
    const dwellGlow = s.settled ? Math.max(0.5, s.settleGlow) : 0.15 + 0.45 * Math.min(1, s.dwell / 2);
    drawShard(ctx, x, y, shardAngle(view.puzzle, i), 15, dwellGlow);
  }

  // The dimming veil: it deepens with the session, never in a jump.
  ctx.fillStyle = `rgba(6, 8, 22, ${dim * 0.55})`;
  ctx.fillRect(0, 0, width, height);

  const soft = `rgba(232, 236, 255, ${0.85 - dim * 0.3})`;
  const faint = `rgba(232, 236, 255, ${0.55 - dim * 0.2})`;

  if (view.phase === 'title') {
    drawText(ctx, 'Lullock', cx, 84, 54, '#f2d8a0', 0.95, 400);
    drawText(ctx, 'the bedtime puzzle that dims you to sleep', cx, 128, 20, soft, 0.9);
    drawText(ctx, 'Drag the ring — slowly. Shards settle onto their notches.', cx, height - 108, 19, soft, 0.9);
    drawText(ctx, 'No score. No timer. Nothing to win. Click or press Space to begin.', cx, height - 76, 17, faint, 0.85);
  } else if (view.phase === 'play') {
    const p = progress(view.puzzle);
    const settled = view.puzzle.settledCount;
    drawText(ctx, 'Lullock', cx, 52, 30, '#f2d8a0', 0.8, 400);
    // Eight small dots, one per shard — a quiet measure of the night, not a score.
    for (let i = 0; i < CONFIG.shardCount; i += 1) {
      ctx.save();
      ctx.globalAlpha = i < settled ? 0.95 : 0.3;
      ctx.fillStyle = i < settled ? '#f6dd9e' : '#c9d2f2';
      ctx.beginPath();
      ctx.arc(cx - 70 + i * 20, 88, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (p < 0.25) drawText(ctx, 'Turn the ring, gently…', cx, height - 72, 19, soft, 0.9);
    else if (p < 0.75) drawText(ctx, 'The room is dimming. The hum is quieting.', cx, height - 72, 19, soft, 0.9);
    else drawText(ctx, 'Almost asleep… one shard left to settle.', cx, height - 72, 19, soft, 0.9);
    drawText(ctx, '← → nudge · M hushes the hum', cx, height - 42, 14, faint, 0.7);
  } else {
    // Breathing cue and goodnight: a circle that grows and shrinks with
    // the breath, over a room now almost dark.
    const b = view.breath;
    if (view.phase === 'breath' && b.phase !== BREATH_DONE) {
      const r = 46 + 74 * breathRadius(b.phase, b.through);
      ctx.save();
      ctx.strokeStyle = `rgba(246, 221, 158, ${0.75})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(246, 221, 158, 0.10)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawText(ctx, breathLabel(b.phase), cx, cy, 26, '#f2d8a0', 0.95, 400);
      drawText(ctx, `breath ${b.breath} of ${CONFIG.breaths}`, cx, cy + 130, 16, faint, 0.8);
      drawText(ctx, 'Lullock', cx, 52, 30, '#f2d8a0', 0.7, 400);
    } else {
      drawText(ctx, 'Goodnight.', cx, cy - 30, 46, '#f2d8a0', 0.95, 400);
      drawText(ctx, 'The puzzle is done. The room is dark. Sleep well.', cx, cy + 26, 20, soft, 0.9);
      drawText(ctx, 'Press R to begin another slow night.', cx, height - 72, 16, faint, 0.8);
    }
  }
}
