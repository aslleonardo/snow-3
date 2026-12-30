/**
 * Procedural Web Audio Cozy Alpine Radio synthesizer.
 * Features lush stereo echo ambience, warm Rhodes tremolo, woody acoustic plucks,
 * analog dial tuning swoosh, and evolving 8-bar A/B winter progressions with zero external files.
 */

export interface RadioStation {
  id: string;
  name: string;
  genre: 'Chill Lo-Fi' | 'Winter Acoustic';
  bpm: number;
  description: string;
  accent: string;
}

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: 'lofi-pine',
    name: 'Pinecrest Lo-Fi',
    genre: 'Chill Lo-Fi',
    bpm: 72,
    description: 'Rhodes hangat, ketukan santai & desis vinyl lembut.',
    accent: '#E6A93B',
  },
  {
    id: 'fireside-guitar',
    name: 'Fireside Acoustic',
    genre: 'Winter Acoustic',
    bpm: 84,
    description: 'Petikan gitar akustik musim dingin yang menenangkan.',
    accent: '#D97B4A',
  },
  {
    id: 'frosty-rhodes',
    name: 'Frosty Rhodes',
    genre: 'Chill Lo-Fi',
    bpm: 64,
    description: 'Akord jazz alpine lambat di bawah bintang malam.',
    accent: '#6CB4EE',
  },
  {
    id: 'snowfall-bells',
    name: 'Snowfall Music Box',
    genre: 'Winter Acoustic',
    bpm: 90,
    description: 'Kotak musik kristal & lonceng salju berkilau.',
    accent: '#9AE6B4',
  },
];

// Helper: MIDI note number to frequency in Hz
function midiHz(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

interface ChordBar {
  chords: number[]; // MIDI notes
  bass: number;
  melody: (number | null)[]; // 8 eighth-note steps
}

// 8-bar evolving A/B progressions per station so tracks breathe and never feel tight/repetitive
const TRACK_PROGRESSIONS: Record<string, ChordBar[]> = {
  // Fmaj7 - Em7 - Dm7 - Cmaj7 | Fmaj7 - Em7 - Dm7 - G13sus turnaround
  'lofi-pine': [
    { chords: [53, 57, 60, 64, 67], bass: 41, melody: [76, null, 72, 74, null, 76, 79, null] },
    { chords: [52, 55, 59, 62, 67], bass: 40, melody: [74, null, 71, null, 69, 71, 74, null] },
    { chords: [50, 53, 57, 60, 64], bass: 38, melody: [72, null, 69, 72, null, 74, 72, null] },
    { chords: [48, 52, 55, 59, 62], bass: 36, melody: [71, null, 67, null, 72, null, 67, null] },
    { chords: [53, 57, 60, 64, 69], bass: 41, melody: [79, null, 76, 74, null, 72, 74, 76] },
    { chords: [52, 55, 59, 62, 64], bass: 40, melody: [76, null, 74, null, 71, 69, 71, null] },
    { chords: [50, 53, 57, 60, 64], bass: 38, melody: [72, 74, null, 76, 74, null, 72, null] },
    { chords: [50, 55, 57, 62, 65], bass: 43, melody: [74, null, 72, null, 71, null, 69, null] },
  ],
  // Cozy G - D/F# - Em7 - Cadd9 with melodic B-section fingerpicking
  'fireside-guitar': [
    { chords: [55, 59, 62, 67, 71], bass: 43, melody: [67, 71, 74, 71, 79, 74, 71, 67] },
    { chords: [54, 57, 62, 66, 69], bass: 42, melody: [66, 69, 74, 69, 78, 74, 69, 66] },
    { chords: [52, 55, 59, 62, 67], bass: 40, melody: [64, 67, 71, 67, 76, 71, 67, 64] },
    { chords: [48, 55, 60, 62, 67], bass: 36, melody: [60, 67, 72, 74, 72, 67, 64, 62] },
    { chords: [55, 59, 62, 67, 71], bass: 43, melody: [71, 74, 79, 74, 76, 74, 71, 67] },
    { chords: [54, 57, 62, 66, 69], bass: 42, melody: [69, 74, 78, 74, 74, 71, 69, 66] },
    { chords: [52, 55, 59, 62, 67], bass: 40, melody: [67, 71, 76, 74, 71, 67, 64, 67] },
    { chords: [50, 54, 57, 62, 66], bass: 38, melody: [62, 69, 74, 71, 69, 66, 62, 64] },
  ],
  // Dreamy late-night alpine jazz Bbmaj7 - Am7 - Gm7 - Fmaj7 + warm variation
  'frosty-rhodes': [
    { chords: [50, 53, 57, 58, 62], bass: 34, melody: [null, 74, null, 72, 69, null, 70, null] },
    { chords: [48, 52, 55, 57, 60], bass: 33, melody: [null, 72, null, 69, 67, null, 69, null] },
    { chords: [46, 50, 53, 55, 58], bass: 31, melody: [null, 70, null, 67, 65, null, 67, null] },
    { chords: [45, 48, 52, 53, 57], bass: 29, melody: [null, 69, 67, null, 65, null, null, 64] },
    { chords: [50, 53, 57, 62, 65], bass: 34, melody: [77, null, 74, null, 72, 70, 69, null] },
    { chords: [48, 52, 55, 59, 62], bass: 33, melody: [null, 74, 72, null, 69, null, 67, null] },
    { chords: [46, 50, 53, 57, 60], bass: 31, melody: [72, null, 70, null, 67, 69, 70, null] },
    { chords: [45, 48, 52, 55, 58], bass: 36, melody: [69, null, 67, 65, null, 64, null, 62] },
  ],
  // Sparkling celesta/music-box winter waltz feel with delicate B-section climb
  'snowfall-bells': [
    { chords: [60, 64, 67], bass: 48, melody: [84, null, 79, 83, null, 79, 76, null] },
    { chords: [57, 60, 64], bass: 45, melody: [81, null, 76, 79, null, 76, 72, null] },
    { chords: [53, 57, 60], bass: 41, melody: [77, null, 72, 76, null, 72, 69, null] },
    { chords: [55, 59, 62], bass: 43, melody: [79, null, 74, 83, null, 79, 74, null] },
    { chords: [60, 64, 67, 71], bass: 48, melody: [88, null, 84, 83, null, 79, 81, null] },
    { chords: [57, 60, 64, 67], bass: 45, melody: [84, null, 81, 79, null, 76, 79, null] },
    { chords: [53, 57, 60, 64], bass: 41, melody: [81, null, 77, 76, null, 72, 74, null] },
    { chords: [55, 59, 62, 65], bass: 43, melody: [79, null, 83, 86, null, 83, 79, null] },
  ],
};

export class CozyAlpineRadio {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private dryGain: GainNode | null = null;
  private echoSend: GainNode | null = null;
  private vinylSource: AudioBufferSourceNode | null = null;
  private vinylGain: GainNode | null = null;
  private tremoloLfo: OscillatorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private stationId = RADIO_STATIONS[0].id;
  private enabled = true;
  private backgroundPaused = false;
  private volume = 0.65;
  private timerId: number | null = null;
  private nextNoteTime = 0;
  private step = 0;

  public attach(ctx: AudioContext, destination: AudioNode): void {
    if (this.ctx === ctx && this.bus) {
      this.syncVinylAndScheduler();
      return;
    }
    this.detach();
    this.ctx = ctx;

    // Gentle lo-fi master filter for cozy warmth
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = this.getStation().genre === 'Chill Lo-Fi' ? 2350 : 4400;
    this.filter.Q.value = 0.55;

    this.bus = ctx.createGain();
    this.bus.gain.value = this.enabled ? this.effectiveGain() : 0;

    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 0.92;

    // Subtle stereo tremolo / warmth movement on bus
    this.filter.connect(this.dryGain);
    this.dryGain.connect(this.bus);

    if (typeof ctx.createStereoPanner === 'function') {
      const busPanner = ctx.createStereoPanner();
      this.tremoloLfo = ctx.createOscillator();
      this.tremoloLfo.type = 'sine';
      this.tremoloLfo.frequency.value = 0.28;
      const panDepth = ctx.createGain();
      panDepth.gain.value = 0.08;
      this.tremoloLfo.connect(panDepth);
      panDepth.connect(busPanner.pan);
      this.bus.connect(busPanner);
      busPanner.connect(destination);
      this.tremoloLfo.start();
    } else {
      this.bus.connect(destination);
    }

    // Lush cozy stereo cross-feedback delay send (gives Rhodes, guitar & music box real room space!)
    this.echoSend = ctx.createGain();
    this.echoSend.gain.value = 0.28;
    const delayL = ctx.createDelay(1.0);
    const delayR = ctx.createDelay(1.0);
    delayL.delayTime.value = 0.28;
    delayR.delayTime.value = 0.41;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.34;
    fbR.gain.value = 0.3;

    const echoCut = ctx.createBiquadFilter();
    echoCut.type = 'lowpass';
    echoCut.frequency.value = 1750;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.48;

    this.filter.connect(this.echoSend);
    this.echoSend.connect(echoCut);
    echoCut.connect(delayL);
    echoCut.connect(delayR);

    // Cross-feed slightly for warm stereo tail
    delayL.connect(fbL);
    fbL.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayL);

    if (typeof ctx.createStereoPanner === 'function') {
      const panL = ctx.createStereoPanner();
      const panR = ctx.createStereoPanner();
      panL.pan.value = -0.58;
      panR.pan.value = 0.58;
      delayL.connect(panL);
      delayR.connect(panR);
      panL.connect(wetGain);
      panR.connect(wetGain);
    } else {
      delayL.connect(wetGain);
      delayR.connect(wetGain);
    }
    wetGain.connect(this.bus);

    // Seamless 3s vinyl crackle / brushed noise buffer
    const sr = ctx.sampleRate;
    const len = sr * 3;
    this.noiseBuffer = ctx.createBuffer(1, len, sr);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      let sample = (Math.random() * 2 - 1) * 0.055;
      // Sparse gentle vinyl pops
      if (Math.random() < 0.0012) {
        sample += (Math.random() * 2 - 1) * 0.36;
      }
      data[i] = sample;
    }

    this.vinylGain = ctx.createGain();
    this.vinylGain.gain.value = 0;
    this.vinylGain.connect(this.bus);

    this.vinylSource = ctx.createBufferSource();
    this.vinylSource.buffer = this.noiseBuffer;
    this.vinylSource.loop = true;

    const vinylBp = ctx.createBiquadFilter();
    vinylBp.type = 'bandpass';
    vinylBp.frequency.value = 2750;
    vinylBp.Q.value = 0.78;

    this.vinylSource.connect(vinylBp);
    vinylBp.connect(this.vinylGain);
    this.vinylSource.start();

    this.nextNoteTime = ctx.currentTime + 0.08;
    this.syncVinylAndScheduler();
  }

  private effectiveGain(): number {
    return Math.max(0, Math.min(1, this.volume)) * 0.8;
  }

  public getStation(): RadioStation {
    return RADIO_STATIONS.find((s) => s.id === this.stationId) ?? RADIO_STATIONS[0];
  }

  public getStationId(): string {
    return this.getStation().id;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setState(enabled: boolean, stationId: string, volume: number): void {
    const stationChanged = stationId !== this.stationId;
    this.enabled = enabled;
    this.stationId = RADIO_STATIONS.some((s) => s.id === stationId) ? stationId : RADIO_STATIONS[0].id;
    this.volume = Math.max(0, Math.min(1, volume));

    if (stationChanged) {
      this.step = 0;
      if (this.ctx) {
        this.nextNoteTime = this.ctx.currentTime + 0.1;
        if (this.enabled && !this.backgroundPaused) {
          this.playDialTuneSweep();
        }
      }
    }

    if (this.bus && this.ctx) {
      const now = this.ctx.currentTime;
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setTargetAtTime(this.enabled ? this.effectiveGain() : 0, now, stationChanged ? 0.08 : 0.14);
    }

    if (this.filter && this.ctx) {
      const st = this.getStation();
      const targetHz = st.genre === 'Chill Lo-Fi' ? 2350 : 4400;
      this.filter.frequency.setTargetAtTime(targetHz, this.ctx.currentTime, 0.15);
    }

    if (this.echoSend && this.ctx) {
      const st = this.getStation();
      const wetAmt = st.id === 'snowfall-bells' ? 0.36 : st.id === 'frosty-rhodes' ? 0.34 : 0.24;
      this.echoSend.gain.setTargetAtTime(wetAmt, this.ctx.currentTime, 0.2);
    }

    this.syncVinylAndScheduler();
  }

  private playDialTuneSweep(): void {
    if (!this.ctx || !this.bus || !this.noiseBuffer) return;
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100, now);
      bp.frequency.exponentialRampToValueAtTime(3400, now + 0.14);
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.bus);
      src.start(now);
      src.stop(now + 0.19);
    } catch {
      // ignore
    }
  }

  public suspend(): void {
    this.backgroundPaused = true;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.bus?.gain.cancelScheduledValues(now);
      this.bus?.gain.setTargetAtTime(0, now, 0.02);
      this.vinylGain?.gain.cancelScheduledValues(now);
      this.vinylGain?.gain.setTargetAtTime(0, now, 0.02);
    }
  }

  public resume(): void {
    this.backgroundPaused = false;
    if (!this.ctx) return;
    if (this.bus) {
      const now = this.ctx.currentTime;
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setTargetAtTime(this.enabled ? this.effectiveGain() : 0, now, 0.08);
    }
    this.syncVinylAndScheduler();
  }

  private syncVinylAndScheduler(): void {
    if (!this.ctx) return;

    const shouldPlay = this.enabled && !this.backgroundPaused;

    if (this.vinylGain) {
      const st = this.getStation();
      const crackle = shouldPlay && st.genre === 'Chill Lo-Fi' ? 0.15 : shouldPlay ? 0.025 : 0;
      this.vinylGain.gain.setTargetAtTime(crackle, this.ctx.currentTime, 0.25);
    }

    if (shouldPlay && this.timerId === null) {
      this.nextNoteTime = Math.max(this.nextNoteTime, this.ctx.currentTime + 0.05);
      this.timerId = window.setInterval(() => this.scheduler(), 120);
    } else if (!shouldPlay && this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private scheduler(): void {
    if (!this.ctx || !this.filter || !this.enabled || this.backgroundPaused) return;
    if (this.ctx.state !== 'running') return;

    const st = this.getStation();
    const eighthDur = 60 / st.bpm / 2;
    const lookAhead = 0.28;

    // If tab was backgrounded, snap schedule forward cleanly
    if (this.nextNoteTime < this.ctx.currentTime - 0.5) {
      this.nextNoteTime = this.ctx.currentTime + 0.06;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      this.scheduleStep(st, this.step, this.nextNoteTime, eighthDur);
      this.nextNoteTime += eighthDur;
      this.step = (this.step + 1) % 64; // 8 bars * 8 eighth-notes (A + B sections)
    }
  }

  private scheduleStep(st: RadioStation, globalStep: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.filter) return;
    const prog = TRACK_PROGRESSIONS[st.id] ?? TRACK_PROGRESSIONS['lofi-pine'];
    const barIdx = Math.floor(globalStep / 8) % prog.length;
    const s = globalStep % 8;
    const bar = prog[barIdx];
    const barDur = stepDur * 8;

    // Gentle human swing & velocity variation
    const swing = st.genre === 'Chill Lo-Fi' && s % 2 === 1 ? stepDur * 0.14 : 0;
    const velJitter = 0.92 + Math.random() * 0.16;
    const t = time + swing;

    if (st.id === 'lofi-pine' || st.id === 'frosty-rhodes') {
      if (s === 0) {
        this.playRhodesChord(bar.chords, t, barDur * 0.96, (st.id === 'frosty-rhodes' ? 0.08 : 0.095) * velJitter);
        this.playSoftBass(bar.bass, t, barDur * 0.88, 0.145);
      } else if (st.id === 'lofi-pine' && s === 5) {
        this.playSoftBass(bar.bass + (barIdx % 2 === 0 ? 7 : 12), t, stepDur * 2.2, 0.072);
      } else if (st.id === 'frosty-rhodes' && s === 4 && barIdx >= 4) {
        this.playSoftBass(bar.bass + 7, t, stepDur * 2.6, 0.07);
      }

      if (st.id === 'lofi-pine') {
        if (s === 0 || s === 5) this.playLoFiKick(t, 0.145);
        if (s === 2 || s === 6) this.playSoftSnare(t, 0.062 * velJitter);
        if (s % 2 === 0 || (barIdx >= 4 && s === 7)) this.playShaker(t, (s === 7 ? 0.018 : 0.025) * velJitter);
      } else {
        if (s === 0) this.playLoFiKick(t, 0.082);
        if (s === 4) this.playShaker(t, 0.024 * velJitter);
      }

      const mel = bar.melody[s];
      if (mel !== null) {
        this.playRhodesNote(mel, t, stepDur * 2.6, 0.068 * velJitter);
      }
    } else if (st.id === 'fireside-guitar') {
      const note = bar.melody[s];
      if (note !== null) {
        this.playAcousticPluck(note, t, stepDur * 3.0, (s === 0 ? 0.125 : 0.088) * velJitter);
      }
      if (s === 0 || s === 4) {
        this.playAcousticPluck(bar.bass + (s === 4 ? 7 : 0), t, barDur * 0.56, 0.112);
      }
      if (s === 0) {
        this.playWarmPad(bar.chords.slice(0, 3), t, barDur * 1.02, 0.026);
      }
    } else {
      // Snowfall Music Box: sparkling celesta + soft alpine harp chord
      if (s === 0) {
        this.playWarmPad(bar.chords.slice(0, 4), t, barDur * 1.04, 0.035);
        this.playSoftBass(bar.bass, t, barDur * 0.74, 0.082);
      }
      if (s === 1 || s === 4) {
        const arp = bar.chords[s === 1 ? 1 : 2 % bar.chords.length];
        this.playMusicBox(arp + 12, t, stepDur * 3.2, 0.056 * velJitter);
      }
      const mel = bar.melody[s];
      if (mel !== null) {
        this.playMusicBox(mel, t, stepDur * 3.6, 0.076 * velJitter);
      }
    }
  }

  private playRhodesChord(notes: number[], t: number, dur: number, vol: number): void {
    notes.forEach((n, i) => {
      // Gentle rolled chord strum for organic Rhodes touch
      this.playRhodesNote(n, t + i * 0.02, dur, vol * 0.64);
    });
  }

  private playRhodesNote(midi: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    const freq = midiHz(midi);
    const osc = this.ctx.createOscillator();
    const bell = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const bellG = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    // Warm analog tape pitch drift
    osc.detune.setValueAtTime((Math.random() - 0.5) * 7, t);

    // Subtle FM-style tine bell shimmer
    bell.type = 'triangle';
    bell.frequency.setValueAtTime(freq * 2.002, t);
    bellG.gain.setValueAtTime(vol * 0.28, t);
    bellG.gain.exponentialRampToValueAtTime(0.0005, t + Math.min(0.42, dur * 0.45));

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.024);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    osc.connect(g);
    bell.connect(bellG);
    bellG.connect(g);
    g.connect(this.filter);

    osc.start(t);
    bell.start(t);
    osc.stop(t + dur + 0.05);
    bell.stop(t + dur + 0.05);
  }

  private playWarmPad(notes: number[], t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    notes.forEach((m) => {
      if (!this.ctx || !this.filter) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiHz(m), t);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 5, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.36);
      g.gain.setValueAtTime(vol * 0.85, t + dur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      osc.connect(g);
      g.connect(this.filter);
      osc.start(t);
      osc.stop(t + dur + 0.06);
    });
  }

  private playAcousticPluck(midi: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    const freq = midiHz(midi);

    // Layered woody body resonance + plucked string transient
    const body = this.ctx.createOscillator();
    const str = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const bodyGain = this.ctx.createGain();
    const g = this.ctx.createGain();

    body.type = 'sine';
    body.frequency.setValueAtTime(freq, t);
    bodyGain.gain.value = 0.65;

    str.type = 'triangle';
    str.frequency.setValueAtTime(freq, t);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(freq * 5.2, t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.35), t + dur * 0.62);
    filt.Q.value = 1.25;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    body.connect(bodyGain);
    bodyGain.connect(g);
    str.connect(filt);
    filt.connect(g);
    g.connect(this.filter);

    body.start(t);
    str.start(t);
    body.stop(t + dur + 0.05);
    str.stop(t + dur + 0.05);

    // Tiny finger-pick transient brush
    if (this.noiseBuffer) {
      const pick = this.ctx.createBufferSource();
      pick.buffer = this.noiseBuffer;
      const pf = this.ctx.createBiquadFilter();
      pf.type = 'bandpass';
      pf.frequency.value = Math.min(4800, Math.max(1200, freq * 4));
      pf.Q.value = 1.6;
      const pg = this.ctx.createGain();
      pg.gain.setValueAtTime(vol * 0.25, t);
      pg.gain.exponentialRampToValueAtTime(0.0005, t + 0.025);
      pick.connect(pf);
      pf.connect(pg);
      pg.connect(this.filter);
      pick.start(t);
      pick.stop(t + 0.03);
    }
  }

  private playMusicBox(midi: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    const freq = midiHz(midi);
    const osc = this.ctx.createOscillator();
    const shimmer = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const sG = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(freq * 2.996, t);

    sG.gain.setValueAtTime(vol * 0.24, t);
    sG.gain.exponentialRampToValueAtTime(0.0005, t + 0.24);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0004, t + dur);

    osc.connect(g);
    shimmer.connect(sG);
    sG.connect(g);
    g.connect(this.filter);
    osc.start(t);
    shimmer.start(t);
    osc.stop(t + dur + 0.05);
    shimmer.stop(t + dur + 0.05);
  }

  private playSoftBass(midi: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiHz(midi), t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    osc.connect(g);
    g.connect(this.filter);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  private playLoFiKick(t: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(112, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(g);
    g.connect(this.filter);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  private playSoftSnare(t: number, vol: number): void {
    if (!this.ctx || !this.filter || !this.noiseBuffer) return;
    // Soft rim tap + warm brushed tail
    const body = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(185, t);
    body.frequency.exponentialRampToValueAtTime(110, t + 0.045);
    bg.gain.setValueAtTime(vol * 0.45, t);
    bg.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
    body.connect(bg);
    bg.connect(this.filter);
    body.start(t);
    body.stop(t + 0.06);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1480;
    filt.Q.value = 0.85;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.12);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.filter);
    src.start(t);
    src.stop(t + 0.13);
  }

  private playShaker(t: number, vol: number): void {
    if (!this.ctx || !this.filter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 4600;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.058);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.filter);
    src.start(t);
    src.stop(t + 0.068);
  }

  private detach(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    try {
      this.vinylSource?.stop();
    } catch {
      // ignore
    }
    try {
      this.tremoloLfo?.stop();
    } catch {
      // ignore
    }
    this.vinylSource = null;
    this.tremoloLfo = null;
    this.vinylGain = null;
    this.dryGain = null;
    this.echoSend = null;
    this.filter = null;
    this.bus = null;
    this.ctx = null;
  }

  public dispose(): void {
    this.detach();
  }
}
