// Gobble Run — tiny synthesized sound effects from one oscillator, no audio files. A short
// envelope per blip keeps it cheerful and quiet; everything is wrapped so a browser that
// refuses audio (autoplay rules) simply plays the game in silence.

export class SoundKit {
  constructor() {
    this.context = null;
    this.enabled = true;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.context = new AudioCtor();
    } catch {
      this.context = null;
    }
  }

  blip(startHz, endHz, seconds, type = 'square', volume = 0.05) {
    if (!this.enabled || !this.context) return;
    try {
      const now = this.context.currentTime;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startHz, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endHz), now + seconds);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(gain).connect(this.context.destination);
      osc.start(now);
      osc.stop(now + seconds);
    } catch {
      // Silence is always an acceptable sound effect.
    }
  }

  jump() {
    this.blip(320, 640, 0.14, 'square', 0.04);
  }

  flap() {
    this.blip(520, 880, 0.12, 'triangle', 0.05);
  }

  corn() {
    this.blip(880, 1320, 0.09, 'sine', 0.06);
  }

  thud() {
    this.blip(180, 60, 0.22, 'sawtooth', 0.07);
  }

  caught() {
    this.blip(440, 110, 0.5, 'triangle', 0.06);
  }

  escaped() {
    this.blip(523, 1046, 0.32, 'sine', 0.06);
  }
}
