// audio.js — synthesized sound effects with the Web Audio API.
// No audio files: every sound is an oscillator or filtered noise burst.
// The AudioContext starts on the first user gesture (autoplay policy).

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, vol, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, filterFreq, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  play(name) {
    if (!this.ctx) return;
    switch (name) {
      case 'hit':
        this.noise(0.08, 0.5, 1800);
        this.tone(160, 0.1, 'sine', 0.5, 60);
        break;
      case 'heavy':
        this.noise(0.14, 0.65, 900);
        this.tone(110, 0.18, 'sine', 0.7, 40);
        break;
      case 'block':
        this.tone(2400, 0.05, 'square', 0.18, 1800);
        this.noise(0.05, 0.25, 4200);
        break;
      case 'special':
        this.tone(300, 0.25, 'sawtooth', 0.3, 1400);
        this.noise(0.2, 0.3, 2600);
        break;
      case 'throw':
        this.noise(0.12, 0.5, 500);
        this.tone(90, 0.2, 'sine', 0.6, 35);
        break;
      case 'ko':
        this.tone(70, 0.6, 'sine', 0.8, 28);
        this.noise(0.5, 0.6, 300);
        this.tone(440, 0.4, 'triangle', 0.25, 110, 0.1);
        break;
      case 'bell':
        this.tone(880, 0.5, 'triangle', 0.4);
        this.tone(1320, 0.4, 'triangle', 0.2, null, 0.02);
        break;
      case 'select':
        this.tone(660, 0.07, 'square', 0.2, 990);
        break;
      default:
        break;
    }
  }
}
