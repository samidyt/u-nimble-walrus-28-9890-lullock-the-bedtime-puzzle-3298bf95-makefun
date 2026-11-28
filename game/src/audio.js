// Lullock's sound: one soft night hum that slowly quiets as the room dims,
// and a single low chime each time a shard settles. Everything is
// synthesised with WebAudio — no audio files, no network. Sound starts only
// after the player's first gesture, as browsers require, and never jumps in
// volume: every change glides.
export function createNightSound() {
  let ctx = null;
  let master = null;
  let humGain = null;
  let muted = false;
  let targetVolume = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      // The hum: two low sines a fifth apart, breathing very slowly.
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      humGain = ctx.createGain();
      humGain.gain.value = 0.6;
      filter.connect(humGain);
      humGain.connect(master);
      for (const [freq, gain] of [[110, 0.5], [164.81, 0.28], [220, 0.12]]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = gain;
        osc.connect(g);
        g.connect(filter);
        osc.start();
      }
      // A slow swell on the hum, one rise and fall every ~24 seconds.
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 1 / 24;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.18;
      lfo.connect(lfoGain);
      lfoGain.connect(humGain.gain);
      lfo.start();
      return true;
    } catch {
      return false;
    }
  }

  function wake() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') void ctx.resume();
  }

  // Glide the master volume toward `level` (0..1) over about two seconds.
  function setVolume(level) {
    targetVolume = muted ? 0 : level;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(Math.max(0, targetVolume), now + 2);
  }

  // One soft chime when a shard settles: a high sine that fades away.
  function chime(step) {
    if (!ctx || !master || muted) return;
    const now = ctx.currentTime;
    const base = 660 * Math.pow(1.059463, step);
    for (const [mult, gain] of [[1, 0.22], [2, 0.08]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = base * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 2.5);
    }
  }

  function toggleMute() {
    muted = !muted;
    setVolume(muted ? 0 : targetVolume || 0.4);
    return muted;
  }

  return { wake, setVolume, chime, toggleMute, isMuted: () => muted };
}
