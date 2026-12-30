/**
 * Procedural Web Audio synthesizer for Pinecrest Plow.
 * Warm diesel engine chug, multi-layer ASMR snow plowing & crunch, turbo spool/release,
 * subtle stereo spatial imaging, and punchy one-shot SFX with zero external audio assets.
 */
export class PlowAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  // Multi-layer diesel engine rig
  private engineSubOsc: OscillatorNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineChugOsc: OscillatorNode | null = null;
  private engineChugGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  // Turbo spool whine
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;
  private prevTurboActive = false;

  // Multi-layer continuous snow & weather beds
  private scrapeSource: AudioBufferSourceNode | null = null;
  private scrapeFilter: BiquadFilterNode | null = null;
  private scrapeGain: GainNode | null = null;

  private crunchSource: AudioBufferSourceNode | null = null;
  private crunchFilter: BiquadFilterNode | null = null;
  private crunchGain: GainNode | null = null;

  private plowRumbleSource: AudioBufferSourceNode | null = null;
  private plowRumbleFilter: BiquadFilterNode | null = null;
  private plowRumbleGain: GainNode | null = null;

  private driftSource: AudioBufferSourceNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;
  private driftPanner: StereoPannerNode | null = null;

  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windLfo: OscillatorNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private snowCrunchBuffer: AudioBuffer | null = null;

  private muted = false;
  private masterVolume = 0.9;
  private sfxVolume = 1.0;
  private initialized = false;
  private lastTickTime = 0;
  private lastPreviewTime = 0;
  private onUnlockCallback: ((ctx: AudioContext, dest: AudioNode) => void) | null = null;

  // Pentatonic scale (C major pentatonic) for playful combo chimes
  private readonly scaleHz = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];

  private effectiveMasterGain(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.masterVolume)) * 0.96;
  }

  private effectiveSfxGain(): number {
    return Math.max(0, Math.min(1, this.sfxVolume));
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.effectiveMasterGain(), now, 0.035);
    }
  }

  public setVolumes(masterVolume: number, sfxVolume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, masterVolume));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.effectiveMasterGain(), now, 0.035);
    }
    if (this.sfxBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.sfxBus.gain.cancelScheduledValues(now);
      this.sfxBus.gain.setTargetAtTime(this.effectiveSfxGain(), now, 0.035);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getMusicRoute(): { ctx: AudioContext; destination: AudioNode } | null {
    if (!this.initialized || !this.ctx || !this.masterGain) return null;
    return { ctx: this.ctx, destination: this.masterGain };
  }

  public setOnUnlock(cb: (ctx: AudioContext, dest: AudioNode) => void): void {
    this.onUnlockCallback = cb;
    if (this.initialized && this.ctx && this.masterGain) {
      cb(this.ctx, this.masterGain);
    }
  }

  private createWarmSaturationCurve(amount = 2.6): Float32Array<ArrayBuffer> {
    const samples = 256;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
    }
    return curve;
  }

  private makeSeamlessCrossfade(data: Float32Array, fadeSamples: number): void {
    const len = data.length;
    const f = Math.min(fadeSamples, Math.floor(len * 0.1));
    for (let i = 0; i < f; i++) {
      const t = i / f;
      const tailIdx = len - f + i;
      const blended = data[i] * t + data[tailIdx] * (1 - t);
      data[i] = blended;
      data[tailIdx] = blended;
    }
  }

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.ctx && this.masterGain && this.onUnlockCallback) {
        this.onUnlockCallback(this.ctx, this.masterGain);
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 16;
      this.compressor.ratio.value = 4.5;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.16;
      this.compressor.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.effectiveMasterGain();
      this.masterGain.connect(this.compressor);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.effectiveSfxGain();
      this.sfxBus.connect(this.masterGain);

      const sr = this.ctx.sampleRate;
      const loopLen = sr * 3; // 3s seamless loops avoid audible repetition

      // 1. Seamless warm pink+brown noise buffer (wind, plow mass, drift)
      this.noiseBuffer = this.ctx.createBuffer(1, loopLen, sr);
      const pink = this.noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < loopLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        pink[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.17) * 1.48));
      }
      this.makeSeamlessCrossfade(pink, Math.floor(sr * 0.08));

      // 2. Seamless crisp granular snow-crystal crunch buffer (real ASMR bite)
      this.snowCrunchBuffer = this.ctx.createBuffer(1, loopLen, sr);
      const crunch = this.snowCrunchBuffer.getChannelData(0);
      let grain = 0;
      for (let i = 0; i < loopLen; i++) {
        const white = Math.random() * 2 - 1;
        // Occasional crisp ice-grain bursts over soft sandy snow bed
        if (Math.random() < 0.042) {
          grain = (Math.random() * 2 - 1) * (0.45 + Math.random() * 0.55);
        } else {
          grain *= 0.82;
        }
        crunch[i] = Math.max(-1, Math.min(1, white * 0.26 + grain * 0.88));
      }
      this.makeSeamlessCrossfade(crunch, Math.floor(sr * 0.06));

      // 3. Cozy diesel snowplow truck engine (sub rumble + sawtooth + harmonic + cylinder chug + warm saturation)
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 230;
      this.engineFilter.Q.value = 1.9;

      const engineShaper = this.ctx.createWaveShaper();
      engineShaper.curve = this.createWarmSaturationCurve(2.2);
      engineShaper.oversample = 'none';

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      // Subtle diesel cylinder-firing chug AM modulation (purrs warmly at idle!)
      this.engineChugOsc = this.ctx.createOscillator();
      this.engineChugOsc.type = 'sine';
      this.engineChugOsc.frequency.value = 9.5;
      this.engineChugGain = this.ctx.createGain();
      this.engineChugGain.gain.value = 0.032;

      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubOsc.type = 'sine';
      this.engineSubOsc.frequency.value = 27;
      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.62;

      this.engineOsc1 = this.ctx.createOscillator();
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc1.frequency.value = 54;
      const osc1Gain = this.ctx.createGain();
      osc1Gain.gain.value = 0.56;

      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.value = 107.5;
      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.value = 0.42;

      this.engineSubOsc.connect(subGain);
      subGain.connect(this.engineFilter);
      this.engineOsc1.connect(osc1Gain);
      osc1Gain.connect(this.engineFilter);
      this.engineOsc2.connect(osc2Gain);
      osc2Gain.connect(this.engineFilter);

      this.engineFilter.connect(engineShaper);
      engineShaper.connect(this.engineGain);
      this.engineChugOsc.connect(this.engineChugGain);
      this.engineChugGain.connect(this.engineGain.gain);
      this.engineGain.connect(this.sfxBus);

      this.engineSubOsc.start();
      this.engineOsc1.start();
      this.engineOsc2.start();
      this.engineChugOsc.start();

      // Subtle turbo spool whine (high soft whistle only when boosting)
      this.turboOsc = this.ctx.createOscillator();
      this.turboOsc.type = 'sine';
      this.turboOsc.frequency.value = 820;
      const turboFilt = this.ctx.createBiquadFilter();
      turboFilt.type = 'bandpass';
      turboFilt.frequency.value = 1400;
      turboFilt.Q.value = 1.8;
      this.turboGain = this.ctx.createGain();
      this.turboGain.gain.value = 0;
      this.turboOsc.connect(turboFilt);
      turboFilt.connect(this.turboGain);
      this.turboGain.connect(this.sfxBus);
      this.turboOsc.start();

      // 4. Multi-layer snow plowing bed
      // Layer A: Deep heavy plow blade mass rumble
      this.plowRumbleSource = this.ctx.createBufferSource();
      this.plowRumbleSource.buffer = this.noiseBuffer;
      this.plowRumbleSource.loop = true;
      this.plowRumbleFilter = this.ctx.createBiquadFilter();
      this.plowRumbleFilter.type = 'lowpass';
      this.plowRumbleFilter.frequency.value = 190;
      this.plowRumbleFilter.Q.value = 1.1;
      this.plowRumbleGain = this.ctx.createGain();
      this.plowRumbleGain.gain.value = 0;
      this.plowRumbleSource.connect(this.plowRumbleFilter);
      this.plowRumbleFilter.connect(this.plowRumbleGain);
      this.plowRumbleGain.connect(this.sfxBus);
      this.plowRumbleSource.start();

      // Layer B: Core snow scraping swoosh
      this.scrapeSource = this.ctx.createBufferSource();
      this.scrapeSource.buffer = this.noiseBuffer;
      this.scrapeSource.loop = true;
      this.scrapeFilter = this.ctx.createBiquadFilter();
      this.scrapeFilter.type = 'bandpass';
      this.scrapeFilter.frequency.value = 760;
      this.scrapeFilter.Q.value = 0.85;
      this.scrapeGain = this.ctx.createGain();
      this.scrapeGain.gain.value = 0;
      this.scrapeSource.connect(this.scrapeFilter);
      this.scrapeFilter.connect(this.scrapeGain);
      this.scrapeGain.connect(this.sfxBus);
      this.scrapeSource.start();

      // Layer C: Crisp granular icy crystal crunch (ASMR texture)
      this.crunchSource = this.ctx.createBufferSource();
      this.crunchSource.buffer = this.snowCrunchBuffer;
      this.crunchSource.loop = true;
      this.crunchFilter = this.ctx.createBiquadFilter();
      this.crunchFilter.type = 'bandpass';
      this.crunchFilter.frequency.value = 2850;
      this.crunchFilter.Q.value = 0.72;
      this.crunchGain = this.ctx.createGain();
      this.crunchGain.gain.value = 0;
      this.crunchSource.connect(this.crunchFilter);
      this.crunchFilter.connect(this.crunchGain);
      this.crunchGain.connect(this.sfxBus);
      this.crunchSource.start();

      // 5. Stereo drift swoosh bed (pans lightly opposite turning!)
      this.driftSource = this.ctx.createBufferSource();
      this.driftSource.buffer = this.snowCrunchBuffer;
      this.driftSource.loop = true;
      this.driftFilter = this.ctx.createBiquadFilter();
      this.driftFilter.type = 'bandpass';
      this.driftFilter.frequency.value = 1520;
      this.driftFilter.Q.value = 1.45;
      this.driftGain = this.ctx.createGain();
      this.driftGain.gain.value = 0;
      this.driftSource.connect(this.driftFilter);
      this.driftFilter.connect(this.driftGain);
      if (typeof this.ctx.createStereoPanner === 'function') {
        this.driftPanner = this.ctx.createStereoPanner();
        this.driftPanner.pan.value = 0;
        this.driftGain.connect(this.driftPanner);
        this.driftPanner.connect(this.sfxBus);
      } else {
        this.driftGain.connect(this.sfxBus);
      }
      this.driftSource.start();

      // 6. Stereo drifting winter wind howling bed
      this.windSource = this.ctx.createBufferSource();
      this.windSource.buffer = this.noiseBuffer;
      this.windSource.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 320;
      this.windFilter.Q.value = 2.8;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      this.windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      if (typeof this.ctx.createStereoPanner === 'function') {
        const windPanner = this.ctx.createStereoPanner();
        this.windLfo = this.ctx.createOscillator();
        this.windLfo.type = 'sine';
        this.windLfo.frequency.value = 0.085;
        const windPanDepth = this.ctx.createGain();
        windPanDepth.gain.value = 0.36;
        this.windLfo.connect(windPanDepth);
        windPanDepth.connect(windPanner.pan);
        this.windGain.connect(windPanner);
        windPanner.connect(this.sfxBus);
        this.windLfo.start();
      } else {
        this.windGain.connect(this.sfxBus);
      }
      this.windSource.start();

      this.initialized = true;
      if (this.onUnlockCallback && this.ctx && this.masterGain) {
        this.onUnlockCallback(this.ctx, this.masterGain);
      }
    } catch {
      // gracefully ignore audio initialization errors
    }
  }

  public setStormWind(intensity: number, gustActive: boolean): void {
    if (!this.initialized || !this.ctx || !this.windGain || !this.windFilter) return;
    const now = this.ctx.currentTime;
    const targetGain = Math.min(0.4, intensity * 0.23 + (gustActive ? 0.15 : 0));
    this.windGain.gain.setTargetAtTime(targetGain, now, 0.22);
    const targetFreq = 250 + intensity * 400 + (gustActive ? 190 : 0);
    this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.18);
  }

  public playWeatherAlertChime(): void {
    if (!this.initialized || !this.ctx || !this.sfxBus) return;
    try {
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(880, now);
      osc1.frequency.setValueAtTime(1174.66, now + 0.14);
      osc2.frequency.setValueAtTime(440, now);
      osc2.frequency.setValueAtTime(587.33, now + 0.14);

      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.4, now + 0.02);
      g.gain.setValueAtTime(0.4, now + 0.24);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

      osc1.connect(g);
      osc2.connect(g);
      g.connect(this.sfxBus);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.64);
      osc2.stop(now + 0.64);
    } catch {
      // ignore
    }
  }

  public updateContinuous(
    active: boolean,
    speedNorm: number,
    snowIntensity: number,
    driftIntensity: number,
    turboActive: boolean,
    steerInput = 0,
  ): void {
    if (
      !this.initialized ||
      !this.ctx ||
      !this.engineGain ||
      !this.engineSubOsc ||
      !this.engineOsc1 ||
      !this.engineOsc2 ||
      !this.engineChugOsc ||
      !this.engineChugGain ||
      !this.engineFilter ||
      !this.turboOsc ||
      !this.turboGain ||
      !this.scrapeGain ||
      !this.scrapeFilter ||
      !this.crunchGain ||
      !this.crunchFilter ||
      !this.plowRumbleGain ||
      !this.plowRumbleFilter ||
      !this.driftGain ||
      !this.driftFilter
    ) {
      return;
    }

    const now = this.ctx.currentTime;

    // Gentle snow-shovel crunch still works when parked / on-foot!
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.12);
      this.engineChugGain.gain.setTargetAtTime(0, now, 0.08);
      this.turboGain.gain.setTargetAtTime(0, now, 0.08);
      this.driftGain.gain.setTargetAtTime(0, now, 0.08);
      this.plowRumbleGain.gain.setTargetAtTime(0, now, 0.08);
      if (snowIntensity > 0.01) {
        this.scrapeFilter.frequency.setTargetAtTime(920 + snowIntensity * 420, now, 0.04);
        this.scrapeGain.gain.setTargetAtTime(Math.min(0.24, snowIntensity * 0.28), now, 0.04);
        this.crunchFilter.frequency.setTargetAtTime(3050 + snowIntensity * 650, now, 0.04);
        this.crunchGain.gain.setTargetAtTime(Math.min(0.26, snowIntensity * 0.34), now, 0.04);
      } else {
        this.scrapeGain.gain.setTargetAtTime(0, now, 0.08);
        this.crunchGain.gain.setTargetAtTime(0, now, 0.08);
      }
      this.prevTurboActive = false;
      return;
    }

    // Subtle diesel lugging when blade bites thick snow
    const plowLoad = Math.min(1, snowIntensity * 0.85);
    const baseFreq = 44 + speedNorm * 62 + (turboActive ? 26 : 0) - plowLoad * 4.5;

    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.055);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.985, now, 0.05);
    this.engineChugOsc.frequency.setTargetAtTime(8.5 + speedNorm * 16 + (turboActive ? 5 : 0), now, 0.08);
    // Noticeable warm diesel pulse at idle, smoothing out at high RPM
    const chugAmt = (0.044 - speedNorm * 0.022) + plowLoad * 0.012;
    this.engineChugGain.gain.setTargetAtTime(Math.max(0.014, chugAmt), now, 0.06);

    const filtHz = 185 + speedNorm * 310 + plowLoad * 95 + (turboActive ? 290 : 0);
    this.engineFilter.frequency.setTargetAtTime(filtHz, now, 0.06);
    const engVol = 0.14 + speedNorm * 0.14 + plowLoad * 0.035 + (turboActive ? 0.065 : 0);
    this.engineGain.gain.setTargetAtTime(engVol, now, 0.065);

    // Turbo spool whine + pneumatic blow-off release hiss
    const turboTarget = turboActive ? 0.042 + speedNorm * 0.026 : 0;
    this.turboOsc.frequency.setTargetAtTime(780 + speedNorm * 1280 + (turboActive ? 240 : 0), now, 0.09);
    this.turboGain.gain.setTargetAtTime(turboTarget, now, 0.08);
    if (this.prevTurboActive && !turboActive && speedNorm > 0.28) {
      this.playTurboRelease();
    }
    this.prevTurboActive = turboActive;

    // Multi-layered snow plowing soundscape
    // 1. Heavy low push mass rumble
    const rumbleVol = Math.min(0.32, snowIntensity * (0.14 + speedNorm * 0.26));
    this.plowRumbleFilter.frequency.setTargetAtTime(145 + speedNorm * 95 + snowIntensity * 65, now, 0.05);
    this.plowRumbleGain.gain.setTargetAtTime(rumbleVol, now, 0.05);

    // 2. Core snow scrape swoosh
    const scrapeVol = Math.min(0.38, snowIntensity * (0.13 + speedNorm * 0.30));
    this.scrapeFilter.frequency.setTargetAtTime(540 + speedNorm * 680 + snowIntensity * 280, now, 0.04);
    this.scrapeGain.gain.setTargetAtTime(scrapeVol, now, 0.045);

    // 3. Crisp icy granular crystal crunch
    const crunchVol = Math.min(0.34, snowIntensity * (0.11 + speedNorm * 0.28));
    this.crunchFilter.frequency.setTargetAtTime(2450 + speedNorm * 1350 + snowIntensity * 520, now, 0.04);
    this.crunchGain.gain.setTargetAtTime(crunchVol, now, 0.045);

    // Stereo drift swoosh panned gently opposite the steering direction
    const driftVol = Math.min(0.34, driftIntensity * (0.12 + speedNorm * 0.24));
    this.driftFilter.frequency.setTargetAtTime(1280 + driftIntensity * 900 + speedNorm * 420, now, 0.04);
    this.driftGain.gain.setTargetAtTime(driftVol, now, 0.045);
    if (this.driftPanner) {
      const targetPan = Math.max(-0.55, Math.min(0.55, -steerInput * 0.52 * (0.4 + driftIntensity * 0.6)));
      this.driftPanner.pan.setTargetAtTime(targetPan, now, 0.08);
    }
  }

  private playTurboRelease(): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.setValueAtTime(2200, now);
      filt.frequency.exponentialRampToValueAtTime(1100, now + 0.16);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      src.connect(filt);
      filt.connect(gain);
      gain.connect(this.sfxBus);
      src.start(now);
      src.stop(now + 0.21);
    } catch {
      // ignore
    }
  }

  public playAudioPreview(): void {
    this.unlock();
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastPreviewTime < 0.18) return;
    this.lastPreviewTime = now;

    [659.25, 880.0].forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playComboTick(comboLevel: number): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastTickTime < 0.075) return;
    this.lastTickTime = now;

    const idx = Math.min(this.scaleHz.length - 1, Math.max(0, comboLevel - 1));
    const freq = this.scaleHz[idx];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.09);
    gain.gain.setValueAtTime(0.23, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playHorn(): void {
    if (!this.ctx || !this.sfxBus || this.muted || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    // Rich dual-tone vintage snowplow horn with subtle brass body
    [293.66, 369.99].forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const body = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      body.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.992, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.03);
      osc.frequency.setValueAtTime(freq * 0.985, now + 0.17);
      body.frequency.setValueAtTime(freq * 0.5, now);

      const bodyG = this.ctx.createGain();
      bodyG.gain.value = 0.35;

      filt.type = 'bandpass';
      filt.frequency.value = i === 0 ? 1150 : 1420;
      filt.Q.value = 0.7;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.022);
      gain.gain.setValueAtTime(0.24, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(filt);
      body.connect(bodyG);
      bodyG.connect(filt);
      filt.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now);
      body.start(now);
      osc.stop(now + 0.31);
      body.stop(now + 0.31);
    });
  }

  public playComboCashIn(comboLevel: number): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = comboLevel >= 5 ? [0, 2, 4, 5, 7] : comboLevel >= 3 ? [0, 2, 4, 5] : [0, 2, 4];
    notes.forEach((n, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(this.scaleHz[n], t);
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playBellPickup(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [1046.5, 1318.5, 1567.98].forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.035;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const oGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2.0, t);
      oGain.gain.setValueAtTime(0.08, t);
      oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
      osc.connect(gain);
      overtone.connect(oGain);
      oGain.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.46);
      overtone.stop(t + 0.46);
    });
  }

  public playDriftSmash(): void {
    if (!this.ctx || !this.sfxBus || !this.snowCrunchBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    // Pillowy deep snow impact thump
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    oGain.gain.setValueAtTime(0.45, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(oGain);
    oGain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.27);

    // Sparkling granular snow explosion burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.snowCrunchBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(880, now);
    filt.frequency.exponentialRampToValueAtTime(2800, now + 0.24);
    filt.Q.value = 0.65;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.46, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(filt);
    filt.connect(nGain);
    nGain.connect(this.sfxBus);
    src.start(now);
    src.stop(now + 0.36);
  }

  public playSnowmanBoing(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(215, now);
    osc.frequency.exponentialRampToValueAtTime(435, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.26);
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.33);
  }

  public playBump(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    // Solid body thud + tiny bumper rattle
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(138, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.13);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.17);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 620;
      filt.Q.value = 1.2;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.sfxBus);
      src.start(now);
      src.stop(now + 0.09);
    }
  }

  public playTurboStart(): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(360, now);
    filt.frequency.exponentialRampToValueAtTime(2400, now + 0.24);
    filt.Q.value = 1.1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.34, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.sfxBus);
    src.start(now);
    src.stop(now + 0.38);
  }

  public playUpgradeBuy(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [320, 440].forEach((f, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.055);
    });
    [783.99, 1046.5].forEach((f, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + 0.12 + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playShiftComplete(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0, d: 0.16 },
      { f: 659.25, t: 0.13, d: 0.16 },
      { f: 783.99, t: 0.26, d: 0.16 },
      { f: 1046.5, t: 0.4, d: 0.58 },
      { f: 783.99, t: 0.4, d: 0.58 },
      { f: 659.25, t: 0.4, d: 0.58 },
    ];
    melody.forEach((n) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.26, now + n.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    });
  }

  public suspend(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      this.engineGain?.gain.setTargetAtTime(0, now, 0.01);
      this.engineChugGain?.gain.setTargetAtTime(0, now, 0.01);
      this.turboGain?.gain.setTargetAtTime(0, now, 0.01);
      this.scrapeGain?.gain.setTargetAtTime(0, now, 0.01);
      this.crunchGain?.gain.setTargetAtTime(0, now, 0.01);
      this.plowRumbleGain?.gain.setTargetAtTime(0, now, 0.01);
      this.driftGain?.gain.setTargetAtTime(0, now, 0.01);
      this.windGain?.gain.setTargetAtTime(0, now, 0.01);
      if (this.ctx.state === 'running') {
        void this.ctx.suspend();
      }
    } catch {
      // ignore suspend errors
    }
  }

  public resume(): void {
    if (!this.ctx) return;
    try {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // ignore resume errors
    }
  }

  public dispose(): void {
    const stopSafe = (node: OscillatorNode | AudioBufferSourceNode | null) => {
      try {
        node?.stop();
      } catch {
        // ignore
      }
    };
    stopSafe(this.engineSubOsc);
    stopSafe(this.engineOsc1);
    stopSafe(this.engineOsc2);
    stopSafe(this.engineChugOsc);
    stopSafe(this.turboOsc);
    stopSafe(this.scrapeSource);
    stopSafe(this.crunchSource);
    stopSafe(this.plowRumbleSource);
    stopSafe(this.driftSource);
    stopSafe(this.windSource);
    stopSafe(this.windLfo);
    try {
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.sfxBus = null;
    this.compressor = null;
    this.initialized = false;
  }
}
