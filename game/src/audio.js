// Procedural sound: every effect is a few WebAudio oscillators, no audio
// files, no network. Audio starts only after the first user gesture
// (browser autoplay rule) and the M key mutes everything.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 800;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      tone(280, 0.16, 'sine', 0.1, 620);
    },
    doubleJump() {
      tone(420, 0.14, 'sine', 0.1, 880);
    },
    dash() {
      noiseBurst(0.14, 0.12, 2400);
    },
    pickup() {
      tone(880, 0.09, 'triangle', 0.11);
      setTimeout(() => tone(1320, 0.12, 'triangle', 0.11), 60);
    },
    feather() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.1), i * 70));
    },
    hit() {
      noiseBurst(0.22, 0.25, 500);
      tone(140, 0.25, 'sawtooth', 0.14, 60);
    },
    grab() {
      tone(220, 0.4, 'sawtooth', 0.16, 55);
      noiseBurst(0.3, 0.2, 400);
    },
    gobble() {
      // The turkey's own call: four fast descending blips.
      [620, 520, 430, 340].forEach((f, i) => setTimeout(() => tone(f, 0.09, 'square', 0.07), i * 90));
    },
    alarm() {
      tone(196, 0.18, 'square', 0.06);
      setTimeout(() => tone(185, 0.18, 'square', 0.06), 200);
    },
    win() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 110));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.11), i * 150));
    },
  };
}
