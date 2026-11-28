// Lullock — the bedtime puzzle that dims you to sleep.
//
// One session: a slow ring of crescent shards turns around a moon. Drag
// the ring (or nudge it with the arrow keys) until each shard meets its
// home notch and settles, glowing. As shards settle, the room dims and the
// night hum quiets. When the last shard settles, the puzzle rests and a
// short breathing cue closes the night. No score, no timer, no fail state.
//
// Opens from game/index.html in desktop Chrome, static files only, no
// network. ?shot=start|mid|late|breath stages a scene for screenshots.
import { CONFIG } from './config.js';
import { createPuzzle, turnRing, stepPuzzle, progress, normDeg } from './puzzle.js';
import { createNightSound } from './audio.js';
import { createInput, inputTurn } from './input.js';
import { drawFrame } from './render.js';
import { createBreath, stepBreath, BREATH_DONE } from './breath.js';
import { stagedState } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

let puzzle = createPuzzle();
let breath = createBreath();
let breathState = { breath: 1, phase: 'in', through: 0, done: false };
let phase = 'title';
let dim = CONFIG.dimStart;
let time = 0;
let lastStatus = '';

const sound = createNightSound();
const input = createInput(canvas);

// When the tab is hidden the hum hushes itself; it returns, softly, when
// the player comes back — a night app should never drone into an empty room.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.setVolume(0);
  else if (phase !== 'title') sound.setVolume(targetVolume());
});

if (shot) {
  const staged = stagedState(shot);
  puzzle = staged.puzzle;
  breath = staged.breath;
  breathState = staged.breathState;
  phase = staged.phase;
  dim = staged.dim;
  time = staged.time;
}

function fitCanvas() {
  // One uniform scale, centred, so the scene never stretches: on a window
  // wider or taller than 16:9 the spare edges show the page's dark ground.
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const scale = Math.min(canvas.width / CONFIG.width, canvas.height / CONFIG.height);
  const ox = (canvas.width - CONFIG.width * scale) / 2;
  const oy = (canvas.height - CONFIG.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function setStatus(text) {
  if (text === lastStatus) return;
  lastStatus = text;
  statusEl.textContent = text;
}

function targetDim() {
  if (phase === 'breath' || phase === 'done') return CONFIG.dimEnd;
  return CONFIG.dimStart + (CONFIG.dimEnd - CONFIG.dimStart) * progress(puzzle);
}

function targetVolume() {
  if (phase === 'breath' || phase === 'done') return CONFIG.volumeEnd;
  return CONFIG.volumeStart - (CONFIG.volumeStart - CONFIG.volumeEnd) * progress(puzzle);
}

function describePhase() {
  if (phase === 'title') return 'Lullock. Drag the ring slowly to settle the crescent shards. Click or press Space to begin.';
  if (phase === 'play') {
    const left = CONFIG.shardCount - puzzle.settledCount;
    return left === 0
      ? 'All shards settled. The room is dark and quiet.'
      : `${puzzle.settledCount} of ${CONFIG.shardCount} shards settled, ${left} still turning. The room dims as they settle.`;
  }
  if (phase === 'breath') return `Breathing cue, breath ${breathState.breath} of ${CONFIG.breaths}. ${breathState.phase === 'in' ? 'Breathe in.' : 'Breathe out.'}`;
  return 'Goodnight. The puzzle is done. Press R to begin another slow night.';
}

function restartNight() {
  puzzle = createPuzzle();
  breath = createBreath();
  breathState = { breath: 1, phase: 'in', through: 0, done: false };
  phase = 'play';
  dim = CONFIG.dimStart;
  lastStatus = '';
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0);
  frame.last = now;
  time += dt;

  if (phase === 'title') {
    // The ring already turns, gently, behind the title — but nothing can
    // settle before the session begins, so the night starts whole.
    puzzle.angle = normDeg(puzzle.angle + puzzle.drift * dt);
    if (input.started) {
      phase = 'play';
      input.started = false;
      sound.wake();
      sound.setVolume(targetVolume());
    }
  } else if (phase === 'play') {
    const turn = inputTurn(input, dt);
    const newly = turnRing(puzzle, turn, dt);
    for (const i of newly) sound.chime(i);
    const done = stepPuzzle(puzzle, dt, turn !== 0);
    sound.setVolume(targetVolume());
    if (done) {
      phase = 'breath';
      sound.chime(CONFIG.shardCount);
    }
  } else if (phase === 'breath') {
    breathState = stepBreath(breath, dt);
    sound.setVolume(targetVolume());
    if (breathState.done) phase = 'done';
  }

  if (input.pressed.has('KeyM')) {
    const muted = sound.toggleMute();
    setStatus(muted ? 'The hum is hushed.' : 'The hum returns, softly.');
  }
  if (input.pressed.has('KeyR') && (phase === 'done' || phase === 'breath')) {
    restartNight();
  }
  // A click or Space begins another night — but only one made while the
  // goodnight screen is showing: clicks from play and breath are consumed
  // below, so the goodnight screen never restarts itself the instant it
  // appears from a click made mid-session.
  if (phase === 'done') {
    if (input.started) restartNight();
    input.started = false;
  } else if (phase === 'play' || phase === 'breath') {
    input.started = false;
  }

  // The dimming never jumps: it eases toward its target every frame.
  const target = targetDim();
  dim += (target - dim) * Math.min(1, CONFIG.dimEasePerSecond * dt * 4);
  if (Math.abs(target - dim) < 0.001) dim = target;

  setStatus(describePhase());
  ctx.clearRect(0, 0, CONFIG.width, CONFIG.height);
  drawFrame(ctx, { puzzle, breath: breathState, phase, dim, time });
  // Presses are consumed once per frame, so a tap is never seen twice.
  input.pressed.clear();

  if (shot && !frame.shotReady) {
    frame.shotReady = true;
    document.documentElement.setAttribute('data-shot-ready', 'true');
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
