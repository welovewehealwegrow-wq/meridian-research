class AudioEngine {
  constructor() {
    this.ctx = null;
    this.analyser = null;
    this.dataArray = null;
    this.bufferLength = 0;
    this.source = null;
    this.isRunning = false;
    this.mode = 'idle'; // 'idle' | 'analyzing' | 'generating'

    // Frequency bands
    this.bands = { bass: 0, mid: 0, high: 0, energy: 0 };
    this.smoothed = { bass: 0, mid: 0, high: 0, energy: 0 };

    // Beat detection
    this.beat = false;
    this.beatTimer = 0;
    this.bassHistory = [];
    this.beatThreshold = 1.5;

    // Generated music state
    this.oscillators = [];
    this.gainNode = null;
    this.bpm = 174;
    this.phase = 0;
  }

  async init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;
      this.bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(this.bufferLength);

      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = 0.3;

      console.log('[AUDIO] Engine initialized');
      return true;
    } catch (e) {
      console.warn('[AUDIO] Init failed:', e.message);
      return false;
    }
  }

  async startMicInput() {
    if (!this.ctx) await this.init();
    if (this.ctx.state === 'suspended') await this.ctx.resume();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.source = this.ctx.createMediaStreamSource(stream);
      this.source.connect(this.analyser);
      this.isRunning = true;
      this.mode = 'analyzing';
      console.log('[AUDIO] Mic input active');
      return true;
    } catch (e) {
      console.warn('[AUDIO] Mic access denied:', e.message);
      return false;
    }
  }

  startAmbientDnB() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    this.mode = 'generating';

    // Sub bass - the sine wave foundation
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = this.bpm / 60 / 2; // 1.45 Hz pulse
    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.15;
    sub.connect(subGain);
    subGain.connect(this.gainNode);
    sub.start();
    this.oscillators.push(sub);

    // Bass drone
    const drone = this.ctx.createOscillator();
    drone.type = 'sawtooth';
    drone.frequency.value = 55;
    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.05;
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 200;
    drone.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this.gainNode);
    drone.start();
    this.oscillators.push(drone);

    // Pad
    const padL = this.ctx.createOscillator();
    padL.type = 'sine';
    padL.frequency.value = 220;
    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.03;
    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 400;
    padL.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(this.gainNode);
    padL.start();
    this.oscillators.push(padL);

    // Second pad - detuned for warmth
    const padR = this.ctx.createOscillator();
    padR.type = 'sine';
    padR.frequency.value = 221.5;
    padR.connect(padFilter);
    padR.start();
    this.oscillators.push(padR);

    // Connect output
    this.gainNode.connect(this.ctx.destination);
    this.isRunning = true;

    console.log('[AUDIO] Ambient D&B started');
  }

  stop() {
    for (const osc of this.oscillators) {
      try { osc.stop(); } catch {}
    }
    this.oscillators = [];
    if (this.source) {
      try { this.source.disconnect(); } catch {}
      this.source = null;
    }
    this.isRunning = false;
    this.mode = 'idle';
  }

  analyze() {
    if (!this.analyser || !this.isRunning) {
      this.smoothed.bass *= 0.95;
      this.smoothed.mid *= 0.95;
      this.smoothed.high *= 0.95;
      this.smoothed.energy *= 0.95;
      this.beat = false;
      return this.smoothed;
    }

    this.analyser.getByteFrequencyData(this.dataArray);

    const len = this.dataArray.length;
    let bass = 0, mid = 0, high = 0;
    const bassEnd = Math.floor(len * 0.1);
    const midEnd = Math.floor(len * 0.4);

    for (let i = 0; i < bassEnd; i++) bass += this.dataArray[i];
    for (let i = bassEnd; i < midEnd; i++) mid += this.dataArray[i];
    for (let i = midEnd; i < len; i++) high += this.dataArray[i];

    const norm = 256;
    this.bands.bass = bass / (bassEnd * norm);
    this.bands.mid = mid / ((midEnd - bassEnd) * norm);
    this.bands.high = high / ((len - midEnd) * norm);
    this.bands.energy = (bass + mid + high) / (len * norm);

    // Smooth
    const s = 0.7;
    this.smoothed.bass = this.smoothed.bass * s + this.bands.bass * (1 - s);
    this.smoothed.mid = this.smoothed.mid * s + this.bands.mid * (1 - s);
    this.smoothed.high = this.smoothed.high * s + this.bands.high * (1 - s);
    this.smoothed.energy = this.smoothed.energy * s + this.bands.energy * (1 - s);

    // Beat detection on bass
    this.bassHistory.push(this.bands.bass);
    if (this.bassHistory.length > 43) this.bassHistory.shift();

    const avg = this.bassHistory.reduce((a, b) => a + b, 0) / this.bassHistory.length;
    this.beat = this.bands.bass > avg * this.beatThreshold && this.bands.bass > 0.15;
    if (this.beat) this.beatTimer = 0.15;

    this.beatTimer = Math.max(0, this.beatTimer - 1 / 60);

    // Modulate generated audio
    if (this.mode === 'generating') {
      this.modulateGenerators();
    }

    return this.smoothed;
  }

  modulateGenerators() {
    if (this.oscillators.length < 3) return;
    const bass = this.smoothed.bass;
    const energy = this.smoothed.energy;

    // Drone filter opens with energy
    const filter = this.oscillators[1].context?.destination;
    // Modulate drone oscillator frequency slightly with bass
    try {
      this.oscillators[1].frequency.value = 55 + bass * 30;
    } catch {}
  }

  getEnergy() {
    return this.smoothed.energy;
  }

  getBass() {
    return this.smoothed.bass;
  }

  getMid() {
    return this.smoothed.mid;
  }

  getHigh() {
    return this.smoothed.high;
  }

  hasBeat() {
    return this.beat && this.beatTimer > 0;
  }

  toggle() {
    if (this.isRunning) {
      this.stop();
      return false;
    }
    this.startAmbientDnB();
    return true;
  }

  async toggleMic() {
    if (this.isRunning && this.mode === 'analyzing') {
      this.stop();
      return false;
    }
    const ok = await this.startMicInput();
    return ok;
  }
}

export const audio = new AudioEngine();
