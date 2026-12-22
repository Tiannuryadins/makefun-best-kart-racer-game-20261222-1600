// audio.js — all sound is synthesised with WebAudio: engine hum that
// follows speed, drift hiss, bank chimes by tier, item pops, the SHIFT
// klaxon, countdown beeps and a little victory arpeggio. No audio files.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
  }

  ensure() {
    if (this.ctx || typeof window === 'undefined') return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol = 0.15, freq = 900) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  startEngine() {
    this.ensure();
    if (!this.ctx || this.engineOsc) return;
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 720;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }

  engine(speedRatio, drifting, boosting) {
    if (!this.engineOsc) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(58 + speedRatio * 210 + (boosting ? 46 : 0), t, 0.06);
    this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.028 + speedRatio * 0.035, t, 0.08);
    if (drifting && Math.random() < 0.35) this.noise(0.09, 0.05, 1500);
  }

  stopEngine() {
    if (this.engineOsc) {
      try { this.engineOsc.stop(); } catch { /* already stopped */ }
      this.engineOsc = null;
    }
  }

  play(event) {
    if (!this.ctx || this.muted) return;
    switch (event.type) {
      case 'coin': this.tone(1320, 0.09, 'square', 0.07, 1760); break;
      case 'itemPickup': this.tone(660, 0.12, 'triangle', 0.16, 990); break;
      case 'itemUsed': this.tone(440, 0.16, 'triangle', 0.16, 880); break;
      case 'banked':
        [523, 659, 784, 1046].slice(0, 1 + event.tier)
          .forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.18, null, i * 0.07));
        break;
      case 'bankBurned': this.tone(392, 0.4, 'sawtooth', 0.12, 130); break;
      case 'driftRelease': this.noise(0.25, 0.12, 1100); this.tone(300, 0.3, 'sawtooth', 0.08, 640); break;
      case 'spin': this.tone(700, 0.5, 'square', 0.1, 180); this.noise(0.3, 0.1, 700); break;
      case 'shieldPop': this.tone(980, 0.18, 'sine', 0.2, 420); break;
      case 'slipBoost': this.noise(0.4, 0.14, 1900); break;
      case 'wallTap': this.noise(0.12, 0.16, 320); break;
      case 'shift':
        this.tone(196, 0.5, 'sawtooth', 0.16);
        this.tone(294, 0.5, 'sawtooth', 0.16, null, 0.16);
        this.noise(0.8, 0.08, 240);
        break;
      case 'lap': this.tone(784, 0.18, 'triangle', 0.16); this.tone(1046, 0.24, 'triangle', 0.16, null, 0.12); break;
      case 'cornerGrade':
        if (event.grade === 'S') this.tone(1568, 0.2, 'triangle', 0.14);
        break;
      case 'go': this.tone(1046, 0.55, 'square', 0.16); break;
      case 'finish':
        [523, 659, 784, 1046, 1318].forEach((f, i) =>
          this.tone(f, 0.34, 'triangle', 0.18, null, i * 0.11));
        break;
      default: break;
    }
  }

  countdownBeep(final) {
    this.tone(final ? 1046 : 523, final ? 0.5 : 0.22, 'square', 0.15);
  }

  click() { this.tone(880, 0.07, 'triangle', 0.1); }
  buy() { this.tone(988, 0.12, 'triangle', 0.15); this.tone(1318, 0.18, 'triangle', 0.15, null, 0.08); }
  denied() { this.tone(220, 0.2, 'square', 0.1, 180); }
}
