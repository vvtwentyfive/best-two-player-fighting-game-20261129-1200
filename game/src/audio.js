// audio.js — all sound is generated with WebAudio at runtime; there are no audio files.
// Short oscillator and noise bursts: a thud for a clean hit, a metallic tick for a block,
// a whoosh for the Kiai Wave, a low boom for the K.O. Sound starts on the first user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
  }

  ensureStarted() {
    if (this.ctx !== null) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
  }

  tone(freq, seconds, type, volume, slideTo) {
    if (this.ctx === null) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + seconds);
  }

  noise(seconds, volume, filterFreq) {
    if (this.ctx === null) return;
    const t = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    source.connect(filter).connect(gain).connect(this.ctx.destination);
    source.start(t);
  }

  play(event) {
    this.ensureStarted();
    if (this.ctx === null) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (event === 'hit') {
      this.noise(0.12, 0.5, 900);
      this.tone(140, 0.12, 'triangle', 0.4, 60);
    } else if (event === 'block') {
      this.tone(880, 0.07, 'square', 0.16, 660);
      this.noise(0.05, 0.18, 3200);
    } else if (event === 'wave') {
      this.tone(300, 0.25, 'sawtooth', 0.12, 720);
    } else if (event === 'ko') {
      this.tone(90, 0.6, 'sine', 0.6, 40);
      this.noise(0.4, 0.4, 500);
    } else if (event === 'select') {
      this.tone(660, 0.08, 'square', 0.14, 990);
    }
  }
}
