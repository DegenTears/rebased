import { AssetGrade, SoundProfileId } from '../data/assets';

export interface SoundProfileSpec {
  id: SoundProfileId;
  name: string;
  bpm: number;
  tagline: string;
}

export const SOUND_PROFILES: SoundProfileSpec[] = [
  {
    id: 'sterling-cinema',
    name: 'Sterling Cinema',
    bpm: 92,
    tagline: 'Crisp metallic foil foley, deep sub-bass, and crystal bell harmonics',
  },
  {
    id: 'bullion-vault',
    name: 'Bullion Vault',
    bpm: 86,
    tagline: 'Warm 24K golden chord swells, brass resonance, and velvet clicks',
  },
  {
    id: 'neon-kinetic',
    name: 'Neon Kinetic',
    bpm: 124,
    tagline: 'High-voltage synth arpeggios, electric foil zip, and club-ready pulse',
  },
  {
    id: 'members-private',
    name: 'Members Private',
    bpm: 78,
    tagline: 'Atmospheric VIP diamond shimmer pads and deep heartbeat resonance',
  },
];

// Multi-profile dynamic Web Audio API sound & real-time FFT visualizer engine
class SterlingSoundEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private muted = false;
  private pulseActive = false;
  private pulseInterval: number | null = null;
  private masterGain: GainNode | null = null;
  private profile: SoundProfileId = 'sterling-cinema';
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.8;
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.7, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getProfile(): SoundProfileId {
    return this.profile;
  }

  public setProfile(next: SoundProfileId) {
    this.profile = next;
    if (this.pulseActive) {
      this.stopAudioPulse();
      this.startAudioPulse();
    } else {
      this.playProfilePreviewTone(next);
    }
  }

  public isPulseActive(): boolean {
    return this.pulseActive;
  }

  private playProfilePreviewTone(profile: SoundProfileId) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const chordMap: Record<SoundProfileId, number[]> = {
      'sterling-cinema': [587.33, 880, 1174.66],
      'bullion-vault': [392.0, 493.88, 739.99],
      'neon-kinetic': [523.25, 659.25, 1046.5],
      'members-private': [440, 659.25, 830.61, 1318.5],
    };

    chordMap[profile].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = profile === 'neon-kinetic' ? 'sawtooth' : profile === 'bullion-vault' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.035);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(profile === 'neon-kinetic' ? 2800 : 1800, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.035);
      g.gain.linearRampToValueAtTime(0.055, now + idx * 0.035 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.55 + idx * 0.05);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.035);
      osc.stop(now + 0.65);
    });
  }

  // Dynamic tactile foil crinkle while dragging across the tear strip
  public playFoilCrinkle(intensity = 0.5, grade: AssetGrade = 'silver') {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const duration = 0.048;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const baseFreq =
      grade === 'neon' ? 4200 : grade === 'members' ? 3800 : grade === 'gold' ? 2600 : 3200;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq + intensity * 2600, now);
    filter.Q.setValueAtTime(grade === 'neon' ? 4.4 : 2.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09 + intensity * 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + duration);

    // Subtle rising harmonic tension tone during tear drag
    if (intensity > 0.25) {
      const tension = ctx.createOscillator();
      tension.type = grade === 'neon' ? 'sawtooth' : 'sine';
      tension.frequency.setValueAtTime(280 + intensity * 620, now);

      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.025 * intensity, now);
      tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);

      tension.connect(tg);
      tg.connect(this.masterGain);
      tension.start(now);
      tension.stop(now + 0.065);
    }
  }

  // Grade-tailored pack rip burst soundscape
  public playPackRip(grade: AssetGrade = 'silver') {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // 1. Metallic foil shear tear transient
    const tearDuration = 0.46;
    const bufferSize = Math.floor(ctx.sampleRate * tearDuration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const crackle = Math.sin(t * 280) > 0.25 ? 1.0 : 0.42;
      data[i] = (Math.random() * 2 - 1) * crackle * Math.sin(t * Math.PI);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(grade === 'gold' ? 1800 : 2400, now);
    bp.frequency.exponentialRampToValueAtTime(grade === 'neon' ? 8400 : 6800, now + tearDuration);
    bp.Q.setValueAtTime(1.8, now);

    const tearGain = ctx.createGain();
    tearGain.gain.setValueAtTime(0.01, now);
    tearGain.gain.linearRampToValueAtTime(0.36, now + 0.07);
    tearGain.gain.exponentialRampToValueAtTime(0.001, now + tearDuration);

    noise.connect(bp);
    bp.connect(tearGain);
    tearGain.connect(this.masterGain);
    noise.start(now);

    // 2. Cinema sub-bass vacuum impact
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(grade === 'members' ? 135 : 112, now + 0.05);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.72);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.001, now + 0.05);
    subGain.gain.linearRampToValueAtTime(0.48, now + 0.11);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);

    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now + 0.05);
    sub.stop(now + 0.8);

    // 3. Grade-signature shimmer chord
    const gradeChords: Record<AssetGrade, number[]> = {
      silver: [587.33, 880, 1318.5, 1760],
      gold: [392.0, 493.88, 587.33, 783.99, 1174.66],
      neon: [523.25, 783.99, 1046.5, 1567.98, 2093.0],
      members: [329.63, 493.88, 659.25, 987.77, 1318.5, 1975.5],
    };

    gradeChords[grade].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = grade === 'neon' ? 'sawtooth' : grade === 'gold' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.12 + idx * 0.045);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(grade === 'neon' ? 4200 : 2800, now + 0.12);
      lp.frequency.exponentialRampToValueAtTime(600, now + 1.55);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + 0.12 + idx * 0.045);
      g.gain.linearRampToValueAtTime(grade === 'members' ? 0.085 : 0.07, now + 0.17 + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 1.5 + idx * 0.1);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + 0.12 + idx * 0.045);
      osc.stop(now + 1.85);
    });
  }

  // Distinct reveal fanfare per asset grade!
  public playGradeReveal(grade: AssetGrade) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    if (grade === 'members') {
      // Dramatic VIP diamond cascade + deep resonance bloom
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(98, now);
      sub.frequency.exponentialRampToValueAtTime(42, now + 0.9);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(0.42, now + 0.08);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      sub.connect(sg);
      sg.connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 1.15);

      const diamondNotes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0, 2637.02];
      diamondNotes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.048);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0005, now + idx * 0.048);
        g.gain.linearRampToValueAtTime(0.085, now + idx * 0.048 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0004, now + 1.7 + idx * 0.06);

        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + idx * 0.048);
        osc.stop(now + 2.2);
      });
      return;
    }

    if (grade === 'neon') {
      // High-energy rising cyber-free electric synth sweep + chord stab
      const sweep = ctx.createOscillator();
      sweep.type = 'sawtooth';
      sweep.frequency.setValueAtTime(220, now);
      sweep.frequency.exponentialRampToValueAtTime(1760, now + 0.24);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3400, now);
      const swGain = ctx.createGain();
      swGain.gain.setValueAtTime(0.075, now);
      swGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      sweep.connect(lp);
      lp.connect(swGain);
      swGain.connect(this.masterGain);
      sweep.start(now);
      sweep.stop(now + 0.36);

      [587.33, 880, 1174.66, 1760].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + 0.1 + idx * 0.03);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + 0.1 + idx * 0.03);
        g.gain.linearRampToValueAtTime(0.08, now + 0.13 + idx * 0.03);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 1.05);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + 0.1 + idx * 0.03);
        osc.stop(now + 1.12);
      });
      return;
    }

    if (grade === 'gold') {
      // Warm bullion brass & golden chime swell
      [392.0, 493.88, 587.33, 783.99, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx < 2 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + idx * 0.05);
        g.gain.linearRampToValueAtTime(0.08, now + idx * 0.05 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0006, now + 1.35);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + idx * 0.05);
        osc.stop(now + 1.45);
      });
      return;
    }

    // Sterling Silver crisp crystal chime
    [440, 659.25, 987.77, 1318.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.035);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.035);
      g.gain.linearRampToValueAtTime(0.06, now + idx * 0.035 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0007, now + 0.85);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.035);
      osc.stop(now + 0.92);
    });
  }

  public playTick() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const startFreq = this.profile === 'neon-kinetic' ? 1950 : this.profile === 'bullion-vault' ? 1120 : 1480;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.42, now + 0.035);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public toggleAudioPulse(): boolean {
    if (this.pulseActive) {
      this.stopAudioPulse();
      return false;
    }
    return this.startAudioPulse();
  }

  public startAudioPulse(): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    this.stopAudioPulse();
    this.pulseActive = true;
    this.stepIndex = 0;

    const spec = SOUND_PROFILES.find((p) => p.id === this.profile) ?? SOUND_PROFILES[0];
    const stepMs = Math.round((60 / spec.bpm / 4) * 1000); // 16th-note grid

    const triggerStep = () => {
      if (!this.pulseActive || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const step = this.stepIndex % 16;

      if (this.profile === 'sterling-cinema') {
        // Minimalist obsidian 92 BPM kick + silver hat + crystal arp
        if (step === 0 || step === 6 || step === 10) {
          this.playKick(now, 108, 36, 0.34, 0.32);
        }
        if (step % 2 === 1) {
          this.playHat(now, 7800, step % 4 === 3 ? 0.075 : 0.036);
        }
        const notes: Record<number, number> = { 0: 293.66, 4: 440, 8: 523.25, 12: 659.25, 14: 587.33 };
        if (notes[step]) this.playSynthNote(now, notes[step], 'triangle', 1900, 0.08, 0.55);
      } else if (this.profile === 'bullion-vault') {
        // Warm 86 BPM lounge pulse + rich golden major-9th chords
        if (step === 0 || step === 7 || step === 10) {
          this.playKick(now, 96, 38, 0.36, 0.38);
        }
        if (step === 4 || step === 12) {
          this.playHat(now, 4800, 0.065);
        }
        if (step === 0 || step === 8) {
          const chord = step === 0 ? [196, 246.94, 293.66, 369.99] : [174.61, 220, 261.63, 329.63];
          chord.forEach((f) => this.playSynthNote(now, f, 'sine', 1200, 0.048, 0.92));
        }
        const chimes: Record<number, number> = { 3: 783.99, 11: 987.77, 14: 880 };
        if (chimes[step]) this.playSynthNote(now, chimes[step], 'triangle', 2200, 0.05, 0.45);
      } else if (this.profile === 'neon-kinetic') {
        // High-energy 124 BPM driving electronic pulse + rapid bass & neon lead
        if (step % 4 === 0) {
          this.playKick(now, 132, 42, 0.38, 0.24);
        }
        if (step % 2 === 0 || step === 15) {
          this.playHat(now, 9200, step % 4 === 2 ? 0.09 : 0.038);
        }
        const bassline = [110, 110, 220, 110, 130.81, 130.81, 261.63, 130.81, 146.83, 146.83, 293.66, 146.83, 164.81, 146.83, 130.81, 123.47];
        this.playSynthNote(now, bassline[step], 'sawtooth', 1400, 0.068, 0.16);
        const lead: Record<number, number> = { 2: 659.25, 6: 783.99, 10: 880, 14: 1046.5 };
        if (lead[step]) this.playSynthNote(now, lead[step], 'triangle', 3600, 0.07, 0.28);
      } else {
        // Members Private — 78 BPM deep atmospheric heartbeat + celestial diamond shimmer
        if (step === 0 || step === 2) {
          this.playKick(now, 84, 32, step === 0 ? 0.42 : 0.24, 0.45);
        }
        if (step === 0 || step === 8) {
          const pad = step === 0 ? [220, 329.63, 415.3, 493.88] : [196, 293.66, 392, 493.88];
          pad.forEach((f) => this.playSynthNote(now, f, 'sine', 1100, 0.045, 1.35));
        }
        const sparkles: Record<number, number> = { 4: 1318.5, 7: 1661.2, 11: 1975.5, 15: 2637.02 };
        if (sparkles[step]) this.playSynthNote(now, sparkles[step], 'triangle', 3200, 0.042, 0.72);
      }

      this.stepIndex++;
    };

    triggerStep();
    this.pulseInterval = window.setInterval(triggerStep, stepMs);
    return true;
  }

  private playKick(now: number, startFreq: number, endFreq: number, vol: number, decay: number) {
    if (!this.ctx || !this.masterGain) return;
    const kick = this.ctx.createOscillator();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(startFreq, now);
    kick.frequency.exponentialRampToValueAtTime(endFreq, now + decay * 0.85);

    const kGain = this.ctx.createGain();
    kGain.gain.setValueAtTime(vol, now);
    kGain.gain.exponentialRampToValueAtTime(0.001, now + decay);

    kick.connect(kGain);
    kGain.connect(this.masterGain);
    kick.start(now);
    kick.stop(now + decay + 0.02);
  }

  private playHat(now: number, hpFreq: number, vol: number) {
    if (!this.ctx || !this.masterGain) return;
    const len = Math.floor(this.ctx.sampleRate * 0.032);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(hpFreq, now);

    const hGain = this.ctx.createGain();
    hGain.gain.setValueAtTime(vol, now);
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    src.connect(hp);
    hp.connect(hGain);
    hGain.connect(this.masterGain);
    src.start(now);
  }

  private playSynthNote(
    now: number,
    freq: number,
    type: OscillatorType,
    cutoff: number,
    vol: number,
    decay: number
  ) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff, now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(240, cutoff * 0.22), now + decay * 0.9);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0007, now + decay);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + decay + 0.03);
  }

  public stopAudioPulse() {
    this.pulseActive = false;
    if (this.pulseInterval !== null) {
      window.clearInterval(this.pulseInterval);
      this.pulseInterval = null;
    }
  }

  public getSpectrum(): { energy: number; bars: number[] } {
    const barCount = 32;
    if (!this.analyser || !this.freqData || !this.pulseActive) {
      return { energy: 0, bars: new Array(barCount).fill(0) };
    }
    this.analyser.getByteFrequencyData(this.freqData);
    const bars: number[] = [];
    let total = 0;
    const step = Math.max(1, Math.floor(this.freqData.length / barCount));
    for (let i = 0; i < barCount; i++) {
      const val = (this.freqData[i * step] ?? 0) / 255;
      bars.push(val);
      total += val;
    }
    return { energy: Math.min(1, (total / barCount) * 2.2), bars };
  }
}

export const soundEngine = new SterlingSoundEngine();
