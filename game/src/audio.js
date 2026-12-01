// Procedural WebAudio: every sound is synthesized, no audio files. The context is
// created lazily on the first user gesture so browsers never block it.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol || 0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch { /* sound is decoration, never fatal */ }
  }

  function noise(dur, vol, lowpass) {
    if (!ensure() || muted) return;
    try {
      const t = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass || 1200;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t);
    } catch { /* sound is decoration, never fatal */ }
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    chop() { noise(0.09, 0.5, 900); tone(160, 0.08, 'square', 0.18, 90); },
    mine() { tone(1400, 0.05, 'square', 0.12, 700); noise(0.06, 0.3, 2500); },
    pickup() { tone(660, 0.07, 'sine', 0.25, 990); },
    eat() { tone(300, 0.12, 'triangle', 0.3, 180); tone(420, 0.1, 'triangle', 0.2, 240); },
    build() { noise(0.15, 0.4, 700); tone(220, 0.12, 'triangle', 0.25, 330); },
    fire() { noise(0.4, 0.12, 500); },
    hurt() { tone(180, 0.25, 'sawtooth', 0.3, 70); },
    wolfHit() { noise(0.12, 0.4, 1500); tone(220, 0.1, 'square', 0.2, 110); },
    howl() { tone(520, 1.1, 'sine', 0.16, 780); tone(780, 0.9, 'sine', 0.1, 520); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.3), i * 140)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.25), i * 160)); },
    toggleMute() { muted = !muted; return muted; },
  };
}
