// Procedural Web Audio API Sound Synthesizer + Haptics (zero external assets)
const SoundFX = (() => {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function vibrate(pattern) {
    if (muted) return;
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (_) {}
    }
  }

  function playTone(freq, duration, type = 'sine', gainVal = 0.12, delay = 0, endFreq = null) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function tick(speedRatio = 0.5) {
    // Crisp CS:GO-like metallic click as each slot passes center
    const baseFreq = 520 + speedRatio * 340;
    playTone(baseFreq, 0.028, 'triangle', 0.09, 0, baseFreq * 0.55);
    playTone(baseFreq * 2.4, 0.014, 'square', 0.025, 0, baseFreq);
  }

  function keyUnlock() {
    playTone(280, 0.08, 'sawtooth', 0.07, 0, 460);
    playTone(620, 0.09, 'triangle', 0.08, 0.06, 880);
    vibrate(15);
  }

  function reveal(rarity, isSpecial = false) {
    if (rarity === 'blue') {
      playTone(240, 0.14, 'triangle', 0.1, 0, 180);
    } else if (rarity === 'purple') {
      playTone(392, 0.18, 'triangle', 0.12, 0);
      playTone(523.25, 0.25, 'sine', 0.12, 0.08);
      vibrate(20);
    } else if (rarity === 'pink') {
      playTone(440, 0.18, 'triangle', 0.12, 0);
      playTone(554.37, 0.2, 'triangle', 0.12, 0.07);
      playTone(659.25, 0.35, 'sine', 0.14, 0.14);
      vibrate([25, 30, 35]);
    } else if (rarity === 'red') {
      // Heavy bass drop + dramatic chord
      playTone(110, 0.45, 'sawtooth', 0.16, 0, 55);
      playTone(523.25, 0.25, 'triangle', 0.13, 0.06);
      playTone(659.25, 0.28, 'triangle', 0.13, 0.14);
      playTone(783.99, 0.45, 'sine', 0.15, 0.22);
      vibrate([40, 30, 60]);
    } else if (rarity === 'gold') {
      // Legendary fanfare
      playTone(90, 0.65, 'sawtooth', 0.18, 0, 48);
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, i) => {
        playTone(n, 0.42, 'triangle', 0.14, i * 0.08);
        playTone(n * 1.5, 0.35, 'sine', 0.06, i * 0.08 + 0.03);
      });
      vibrate([60, 40, 60, 40, 120]);
    }
    if (isSpecial) {
      // Extra shimmer for Blue Gem / Sapphire / Ruby / 0.00x Float
      playTone(1567.98, 0.35, 'sine', 0.1, 0.28, 2093);
      playTone(2093, 0.45, 'sine', 0.09, 0.38);
    }
  }

  function cash() {
    playTone(880, 0.09, 'sine', 0.1, 0);
    playTone(1318.5, 0.16, 'sine', 0.11, 0.07);
    vibrate(12);
  }

  function snipe() {
    playTone(660, 0.07, 'square', 0.08, 0);
    playTone(990, 0.09, 'square', 0.08, 0.06);
    playTone(1480, 0.22, 'triangle', 0.12, 0.12);
    vibrate([20, 20, 40]);
  }

  function fail() {
    playTone(210, 0.22, 'sawtooth', 0.12, 0, 110);
    playTone(150, 0.32, 'sawtooth', 0.12, 0.15, 75);
    vibrate([50, 40, 50]);
  }

  function upgradeWin() {
    playTone(440, 0.14, 'triangle', 0.13, 0);
    playTone(587.33, 0.14, 'triangle', 0.13, 0.08);
    playTone(880, 0.35, 'sine', 0.16, 0.16);
    vibrate([30, 30, 80]);
  }

  function setMuted(val) {
    muted = !!val;
  }

  function isMuted() {
    return muted;
  }

  return { tick, keyUnlock, reveal, cash, snipe, fail, upgradeWin, setMuted, isMuted };
})();
