window.BUNKER_AUDIO = (() => {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume();
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', volume = 0.12, delay = 0) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + delay);
    gain.gain.setValueAtTime(volume, c.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(c.currentTime + delay);
    osc.stop(c.currentTime + delay + duration);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    ding() {
      playTone(880, 0.18, 'triangle', 0.14, 0);
      playTone(1320, 0.28, 'sine', 0.1, 0.08);
    },
    clink() {
      playTone(1750, 0.09, 'sine', 0.1, 0);
      playTone(2200, 0.08, 'sine', 0.07, 0.05);
    },
    pour() {
      playTone(320 + Math.random() * 90, 0.07, 'sine', 0.05, 0);
    },
    shake() {
      playTone(220 + Math.random() * 140, 0.06, 'square', 0.04, 0);
    },
    fryReady() {
      playTone(660, 0.12, 'triangle', 0.12, 0);
      playTone(880, 0.18, 'triangle', 0.12, 0.11);
    },
    cash() {
      playTone(1046, 0.1, 'sine', 0.12, 0);
      playTone(1318, 0.12, 'sine', 0.12, 0.08);
      playTone(1568, 0.24, 'triangle', 0.14, 0.16);
    },
    trash() {
      playTone(180, 0.16, 'sawtooth', 0.09, 0);
      playTone(130, 0.2, 'sawtooth', 0.09, 0.1);
    }
  };
})();
