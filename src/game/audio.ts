type MusicMood = 'sunny' | 'twilight' | 'space' | 'chase' | 'jungle' | 'ice' | 'swamp' | 'desert';

// Energetic 16-step chord/melody loops (~142 BPM => 106ms per 16th note)
// 0 = rest
const SUNNY_MELODY = [
  523.25, 0, 659.25, 783.99,
  1046.5, 0, 880.0, 783.99,
  659.25, 783.99, 880.0, 0,
  987.77, 0, 880.0, 783.99,
];
const SUNNY_MELODY_B = [
  659.25, 0, 783.99, 987.77,
  1046.5, 0, 1174.66, 1046.5,
  880.0, 783.99, 659.25, 587.33,
  659.25, 0, 523.25, 0,
];
const SUNNY_BASS = [
  130.81, 0, 261.63, 130.81,
  174.61, 0, 349.23, 174.61,
  196.0, 0, 392.0, 196.0,
  164.81, 0, 196.0, 220.0,
];
const SUNNY_CHORDS = [
  [523.25, 659.25, 783.99], // C
  [523.25, 698.46, 880.0],  // F
  [493.88, 587.33, 783.99], // G
  [523.25, 659.25, 783.99], // C
];

const TWILIGHT_MELODY = [
  440.0, 0, 523.25, 659.25,
  783.99, 0, 659.25, 587.33,
  523.25, 659.25, 783.99, 0,
  880.0, 0, 783.99, 659.25,
];
const TWILIGHT_MELODY_B = [
  659.25, 0, 783.99, 880.0,
  1046.5, 0, 880.0, 783.99,
  659.25, 587.33, 523.25, 493.88,
  523.25, 0, 440.0, 0,
];
const TWILIGHT_BASS = [
  110.0, 0, 220.0, 110.0,
  146.83, 0, 293.66, 146.83,
  164.81, 0, 329.63, 164.81,
  130.81, 0, 164.81, 196.0,
];
const TWILIGHT_CHORDS = [
  [440.0, 523.25, 659.25], // Am
  [440.0, 587.33, 698.46], // Dm
  [493.88, 659.25, 783.99], // Em
  [440.0, 523.25, 659.25], // Am
];

const SPACE_MELODY = [
  392.0, 0, 493.88, 587.33,
  783.99, 0, 739.99, 659.25,
  587.33, 0, 739.99, 880.0,
  987.77, 0, 880.0, 739.99,
];
const SPACE_MELODY_B = [
  783.99, 0, 987.77, 1174.66,
  1318.51, 0, 1174.66, 987.77,
  880.0, 739.99, 659.25, 587.33,
  493.88, 587.33, 739.99, 0,
];
const SPACE_BASS = [
  98.0, 98.0, 196.0, 98.0,
  130.81, 130.81, 261.63, 130.81,
  146.83, 146.83, 293.66, 146.83,
  123.47, 0, 146.83, 164.81,
];
const SPACE_CHORDS = [
  [392.0, 493.88, 587.33], // G
  [523.25, 659.25, 783.99], // C
  [440.0, 587.33, 739.99], // D
  [493.88, 587.33, 783.99], // Em
];

// Playful, upbeat, NON-SCARY kids chase music (bright C major pentatonic marimba bounce!)
const CHASE_MELODY = [
  523.25, 659.25, 783.99, 659.25,
  880.0, 0, 783.99, 659.25,
  587.33, 659.25, 783.99, 880.0,
  1046.5, 0, 880.0, 783.99,
];
const CHASE_MELODY_B = [
  1046.5, 880.0, 783.99, 880.0,
  1174.66, 0, 1046.5, 783.99,
  659.25, 783.99, 880.0, 1046.5,
  783.99, 659.25, 523.25, 0,
];
const CHASE_BASS = [
  261.63, 0, 329.63, 0,
  392.0, 0, 329.63, 0,
  293.66, 0, 349.23, 0,
  392.0, 0, 261.63, 0,
];
const CHASE_CHORDS = [
  [523.25, 659.25, 783.99], // C
  [523.25, 698.46, 880.0],  // F
  [587.33, 783.99, 987.77], // G
  [523.25, 659.25, 783.99], // C
];

// Cheerful tropical jungle adventure music for Dino Island & Snake Island
const JUNGLE_MELODY = [
  392.0, 0, 523.25, 587.33,
  659.25, 587.33, 523.25, 0,
  440.0, 0, 523.25, 659.25,
  783.99, 0, 659.25, 523.25,
];
const JUNGLE_MELODY_B = [
  659.25, 783.99, 880.0, 0,
  783.99, 659.25, 587.33, 0,
  523.25, 659.25, 783.99, 659.25,
  587.33, 523.25, 392.0, 0,
];
const JUNGLE_BASS = [
  196.0, 0, 196.0, 246.94,
  261.63, 0, 220.0, 0,
  174.61, 0, 220.0, 261.63,
  196.0, 0, 246.94, 0,
];
const JUNGLE_CHORDS = [
  [392.0, 493.88, 587.33],
  [523.25, 659.25, 783.99],
  [440.0, 523.25, 659.25],
  [392.0, 493.88, 587.33],
];

// Sparkling Alaska ice melody
const ICE_MELODY = [
  783.99, 0, 1046.5, 987.77,
  880.0, 0, 783.99, 659.25,
  587.33, 0, 783.99, 880.0,
  1046.5, 0, 1174.66, 0,
];
const ICE_BASS = [
  196.0, 0, 261.63, 0,
  220.0, 0, 261.63, 0,
  196.0, 0, 293.66, 0,
  261.63, 0, 196.0, 0,
];

// Playful spooky-cute Witch Swamp melody (bouncy cartoon mystery, not scary!)
const SWAMP_MELODY = [
  329.63, 0, 392.0, 440.0,
  493.88, 0, 440.0, 392.0,
  329.63, 392.0, 493.88, 0,
  523.25, 493.88, 392.0, 0,
];
const SWAMP_BASS = [
  164.81, 0, 196.0, 0,
  164.81, 0, 220.0, 0,
  146.83, 0, 196.0, 0,
  164.81, 0, 130.81, 0,
];

// Sunny golden Desert adventure melody
const DESERT_MELODY = [
  440.0, 0, 466.16, 554.37,
  587.33, 0, 554.37, 466.16,
  440.0, 554.37, 659.25, 0,
  587.33, 554.37, 440.0, 0,
];
const DESERT_BASS = [
  110.0, 0, 220.0, 110.0,
  146.83, 0, 293.66, 146.83,
  164.81, 0, 329.63, 164.81,
  146.83, 0, 110.0, 0,
];

class GameAudio {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicEnabled = true;
  private sfxEnabled = true;
  private mood: MusicMood = 'sunny';
  private isRunningMusic = false;

  public configure(musicEnabled: boolean, sfxEnabled: boolean): void {
    this.musicEnabled = musicEnabled;
    this.sfxEnabled = sfxEnabled;
    if (!musicEnabled) {
      this.stopMusic();
    } else if (this.isRunningMusic && this.ctx && this.musicTimer === null) {
      this.scheduleMusic();
    }
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.ensureMusicNodes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private ensureMusicNodes(): void {
    if (!this.ctx) return;
    if (!this.musicBus) {
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.12;

      const master = this.ctx.createGain();
      master.gain.value = 0.72;
      master.connect(comp);
      comp.connect(this.ctx.destination);
      this.musicBus = master;
    }
    if (!this.noiseBuffer) {
      const length = Math.floor(this.ctx.sampleRate * 0.25);
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
  }

  public setMood(mood: MusicMood): void {
    this.mood = mood;
  }

  public startMusic(): void {
    this.isRunningMusic = true;
    this.unlock();
    if (this.musicEnabled && this.musicTimer === null) {
      this.scheduleMusic();
    }
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public pauseMusicFlag(active: boolean): void {
    this.isRunningMusic = active;
    if (!active) {
      this.stopMusic();
    } else if (this.musicEnabled && this.musicTimer === null) {
      this.scheduleMusic();
    }
  }

  private playKick(now: number, strength = 1): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.24 * strength, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  private playSnare(now: number, strength = 1): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;

    // Noise clap/snap
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1950, now);
    filter.Q.setValueAtTime(1.1, now);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.11 * strength, now + 0.004);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.musicBus);
    src.start(now);
    src.stop(now + 0.11);

    // Snappy drum body
    const body = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(220, now);
    body.frequency.exponentialRampToValueAtTime(125, now + 0.07);
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.exponentialRampToValueAtTime(0.09 * strength, now + 0.004);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    body.connect(bGain);
    bGain.connect(this.musicBus);
    body.start(now);
    body.stop(now + 0.085);
  }

  private playHiHat(now: number, open = false): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(open ? 6200 : 7800, now);

    const gain = this.ctx.createGain();
    const dur = open ? 0.095 : 0.036;
    const vol = open ? 0.055 : 0.032;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicBus);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  private playBassNote(now: number, freq: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.085, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playLeadNote(now: number, freq: number, mood: MusicMood): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type =
      mood === 'chase'
        ? 'sine'
        : mood === 'jungle'
          ? 'triangle'
          : mood === 'sunny'
            ? 'square'
            : mood === 'twilight'
              ? 'triangle'
              : 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(
      mood === 'chase' ? 3200 : mood === 'jungle' ? 2300 : mood === 'sunny' ? 2400 : mood === 'space' ? 2800 : 2100,
      now
    );

    const peak = mood === 'chase' ? 0.068 : mood === 'jungle' ? 0.056 : mood === 'space' ? 0.042 : 0.048;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (mood === 'chase' ? 0.12 : 0.16));

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  private playChordStab(now: number, notes: number[]): void {
    if (!this.ctx || !this.musicBus) return;
    for (const freq of notes) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.018, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      osc.connect(gain);
      gain.connect(this.musicBus);
      osc.start(now);
      osc.stop(now + 0.14);
    }
  }

  private scheduleMusic(): void {
    this.stopMusic();
    this.ensureMusicNodes();

    // 106ms per 16th note ≈ 141.5 BPM — super fun, lively arcade beat!
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      this.ensureMusicNodes();
      const now = this.ctx.currentTime + 0.01;
      const step = this.musicStep % 16;
      const bar = Math.floor(this.musicStep / 16) % 2; // alternates A and B phrases

      const mood = this.mood;
      const melody =
        mood === 'ice'
          ? ICE_MELODY
          : mood === 'swamp'
            ? SWAMP_MELODY
            : mood === 'desert'
              ? DESERT_MELODY
              : mood === 'chase'
                ? bar === 0
                  ? CHASE_MELODY
                  : CHASE_MELODY_B
                : mood === 'jungle'
                  ? bar === 0
                    ? JUNGLE_MELODY
                    : JUNGLE_MELODY_B
                  : mood === 'sunny'
                    ? bar === 0
                      ? SUNNY_MELODY
                      : SUNNY_MELODY_B
                    : mood === 'twilight'
                      ? bar === 0
                        ? TWILIGHT_MELODY
                        : TWILIGHT_MELODY_B
                      : bar === 0
                        ? SPACE_MELODY
                        : SPACE_MELODY_B;

      const bass =
        mood === 'ice'
          ? ICE_BASS
          : mood === 'swamp'
            ? SWAMP_BASS
            : mood === 'desert'
              ? DESERT_BASS
              : mood === 'chase'
                ? CHASE_BASS
                : mood === 'jungle'
                  ? JUNGLE_BASS
                  : mood === 'sunny'
                    ? SUNNY_BASS
                    : mood === 'twilight'
                      ? TWILIGHT_BASS
                      : SPACE_BASS;
      const chords =
        mood === 'chase'
          ? CHASE_CHORDS
          : mood === 'jungle' || mood === 'ice' || mood === 'swamp' || mood === 'desert'
            ? JUNGLE_CHORDS
            : mood === 'sunny'
              ? SUNNY_CHORDS
              : mood === 'twilight'
                ? TWILIGHT_CHORDS
                : SPACE_CHORDS;

      // 1) Punchy Kick (4-on-the-floor + bouncy syncopation)
      if (step === 0 || step === 4 || step === 8 || step === 12) {
        this.playKick(now, 1);
      } else if (step === 10 || (bar === 1 && step === 14)) {
        this.playKick(now, 0.72);
      }

      // 2) Crisp Snare / Clap on 2 and 4 + fun end-of-phrase fill
      if (step === 4 || step === 12) {
        this.playSnare(now, 1);
      } else if (bar === 1 && (step === 14 || step === 15)) {
        this.playSnare(now, step === 15 ? 0.9 : 0.6);
      }

      // 3) Energetic Hi-Hat groove (open hat on off-beats!)
      if (step % 2 === 0) {
        this.playHiHat(now, false);
      } else if (step === 3 || step === 7 || step === 11 || step === 15) {
        this.playHiHat(now, true);
      } else {
        this.playHiHat(now, false);
      }

      // 4) Bouncy Bassline
      const bFreq = bass[step];
      if (bFreq > 0) {
        this.playBassNote(now, bFreq);
      }

      // 5) Bright upbeat chord stabs on off-beats
      if (step === 2 || step === 6 || step === 10 || step === 14) {
        const chordIdx = Math.floor(step / 4) % chords.length;
        this.playChordStab(now, chords[chordIdx]);
      }

      // 6) Catchy Lead Melody
      const mFreq = melody[step];
      if (mFreq > 0) {
        this.playLeadNote(now, mFreq, mood);
        // Sparkle octave pop in upbeat B phrase / space mood
        if ((bar === 1 || mood === 'space') && (step === 4 || step === 12)) {
          this.playLeadNote(now + 0.05, mFreq * 2, mood);
        }
      }

      this.musicStep += 1;
    }, 106);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public bounce(spring = false, isPlanet = false): void {
    if (spring) {
      this.playTone(260, 760, 0.22, 'triangle', 0.14);
      this.playTone(420, 980, 0.18, 'sine', 0.08, 0.04);
    } else if (isPlanet) {
      this.playTone(190, 460, 0.16, 'sine', 0.12);
    } else {
      this.playTone(240, 520, 0.14, 'triangle', 0.1);
    }
  }

  public flap(): void {
    this.playTone(300, 170, 0.09, 'sine', 0.055);
  }

  public coin(combo = 1): void {
    const pitchBoost = Math.min(1.5, 1 + (combo - 1) * 0.06);
    this.playTone(987.77 * pitchBoost, 1318.51 * pitchBoost, 0.11, 'sine', 0.08);
    this.playTone(1318.51 * pitchBoost, 1567.98 * pitchBoost, 0.14, 'triangle', 0.05, 0.05);
  }

  public candy(combo = 1): void {
    const pitchBoost = Math.min(1.4, 1 + (combo - 1) * 0.05);
    this.playTone(523.25 * pitchBoost, 783.99 * pitchBoost, 0.12, 'triangle', 0.09);
    this.playTone(659.25 * pitchBoost, 1046.5 * pitchBoost, 0.15, 'sine', 0.08, 0.045);
  }

  public powerUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.04, 0.18, 'triangle', 0.09, i * 0.05);
    });
  }

  public shieldBreak(): void {
    this.playTone(640, 220, 0.22, 'sawtooth', 0.07);
    this.playTone(880, 320, 0.18, 'triangle', 0.08, 0.02);
  }

  public hitHazard(): void {
    this.playTone(180, 75, 0.24, 'sawtooth', 0.11);
  }

  public levelUp(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, i) => {
      this.playTone(n, n, 0.36, 'triangle', 0.085, i * 0.07);
    });
  }

  public click(): void {
    this.playTone(560, 720, 0.06, 'sine', 0.05);
  }

  public splash(): void {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.45);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.4);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);

    this.playTone(260, 90, 0.32, 'sine', 0.12);
  }

  public victory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.35, 'triangle', 0.095, i * 0.09);
    });
  }

  public star(count: number): void {
    const boost = Math.min(1.5, 1 + (count - 1) * 0.07);
    this.playTone(740 * boost, 1046 * boost, 0.16, 'sine', 0.11);
    this.playTone(988 * boost, 1480 * boost, 0.22, 'triangle', 0.08, 0.055);
  }

  public achievement(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.01, 0.32, 'triangle', 0.11, i * 0.065);
    });
  }

  public waterSplashBig(): void {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.85);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      const env = Math.exp(-i / (bufferSize * 0.35));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.8);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);

    this.playTone(220, 62, 0.45, 'sine', 0.18);
    this.playTone(540, 260, 0.22, 'triangle', 0.09, 0.08);
  }

  public gogglesOn(): void {
    this.playTone(340, 620, 0.11, 'sine', 0.11);
    this.playTone(460, 920, 0.12, 'triangle', 0.08, 0.09);
    this.playTone(680, 1140, 0.14, 'sine', 0.09, 0.19);
  }

  public bubbleShot(): void {
    this.playTone(420, 980, 0.09, 'sine', 0.075);
  }

  public monsterHit(): void {
    this.playTone(210, 95, 0.14, 'sawtooth', 0.09);
  }

  public monsterDefeat(): void {
    this.playTone(320, 860, 0.18, 'triangle', 0.11);
    this.playTone(520, 1240, 0.22, 'sine', 0.1, 0.07);
    this.playTone(220, 85, 0.16, 'sawtooth', 0.06, 0.02);
  }

  public starfishBounce(): void {
    this.playTone(340, 880, 0.18, 'sine', 0.12);
    this.playTone(587.33, 1174.66, 0.16, 'triangle', 0.08, 0.04);
  }

  public vineSwing(): void {
    this.playTone(280, 620, 0.22, 'sine', 0.09);
    this.playTone(440, 320, 0.18, 'triangle', 0.05, 0.11);
  }

  public checkpoint(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.02, 0.2, 'sine', 0.09, i * 0.055);
    });
  }

  public safeUnlock(): void {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.03, 0.24, 'triangle', 0.1, i * 0.06);
    });
  }

  public robotZap(): void {
    this.playTone(880, 1320, 0.09, 'triangle', 0.06);
    this.playTone(1320, 660, 0.11, 'sine', 0.05, 0.05);
  }

  public lifeLost(): void {
    this.playTone(320, 150, 0.22, 'triangle', 0.11);
    this.playTone(240, 120, 0.24, 'sine', 0.08, 0.09);
  }

  public fireRoar(): void {
    this.playTone(240, 620, 0.22, 'sawtooth', 0.08);
    this.playTone(540, 180, 0.28, 'triangle', 0.07, 0.06);
  }

  public snowmanReady(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
      this.playTone(n, n * 1.02, 0.2, 'sine', 0.09, i * 0.05);
    });
  }

  public gateOpen(): void {
    this.playTone(280, 520, 0.28, 'triangle', 0.11);
    this.playTone(520, 880, 0.32, 'sine', 0.1, 0.12);
  }

  public gooseHonk(): void {
    this.playTone(460, 380, 0.14, 'sawtooth', 0.05);
  }
}

export const gameAudio = new GameAudio();
