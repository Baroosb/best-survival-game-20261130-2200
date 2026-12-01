// audio.js - every sound in Emberfall Wilds is synthesized live with
// oscillators; there are no audio assets to load or license.
export function makeSfx() {
  let audioCtx = null;

  function ensureContext() {
    if (audioCtx === null) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctor();
    }
    return audioCtx;
  }

  function tone(startFreq, seconds, waveType, volume, glideBy) {
    try {
      const ctx = ensureContext();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const startAt = ctx.currentTime;
      osc.type = waveType || 'square';
      osc.frequency.setValueAtTime(startFreq, startAt);
      if (glideBy) {
        const endFreq = Math.max(30, startFreq + glideBy);
        osc.frequency.exponentialRampToValueAtTime(endFreq, startAt + seconds);
      }
      gainNode.gain.setValueAtTime(volume || 0.05, startAt);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startAt + seconds);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + seconds);
    } catch (err) {
      // Sound is garnish only - a silent game is still a playable game.
    }
  }

  function chopSound() { tone(140, 0.09, 'square', 0.07, -70); }
  function pickupSound() { tone(660, 0.1, 'sine', 0.06, 240); }
  function hurtSound() { tone(110, 0.2, 'sawtooth', 0.08, -50); }
  function buildSound() {
    tone(220, 0.12, 'triangle', 0.08, 0);
    setTimeout(() => tone(330, 0.14, 'triangle', 0.08, 0), 90);
  }

  return { chop: chopSound, pickup: pickupSound, build: buildSound, hurt: hurtSound };
}
