import { settingsService } from './settingsService';

export type SoundType =
  | 'button-hover'
  | 'button-click'
  | 'menu-open'
  | 'menu-close'
  | 'magic-cast'
  | 'melee-swing'
  | 'jump'
  | 'dodge'
  | 'dominance-burst'
  | 'companion-assist'
  | 'heroine-damage'
  | 'enemy-hit'
  | 'pickup'
  | 'checkpoint-activate';

export type MusicTrack = 'menu' | 'gremlin-woods' | 'boss' | 'victory' | 'none';

interface TrackPattern {
  tempoMs: number;
  lead: Array<number | null>;
  bass: Array<number | null>;
  leadWave: OscillatorType;
}

const PATTERNS: Record<Exclude<MusicTrack, 'none'>, TrackPattern> = {
  // Gentle 16-bit romantic RPG arpeggio
  menu: {
    tempoMs: 220,
    leadWave: 'square',
    lead: [440, 523.25, 659.25, 880, 783.99, 659.25, 523.25, 659.25, 392, 493.88, 587.33, 783.99, 659.25, 587.33, 523.25, 493.88],
    bass: [110, null, 220, null, 87.31, null, 174.61, null, 130.81, null, 261.63, null, 98, null, 196, null],
  },
  // Upbeat 16-bit SNES/Genesis forest side-scroller groove
  'gremlin-woods': {
    tempoMs: 165,
    leadWave: 'square',
    lead: [293.66, 349.23, 440, null, 523.25, 440, 392, 349.23, 329.63, 392, 493.88, null, 440, 392, 349.23, 329.63],
    bass: [146.83, 146.83, 220, 146.83, 116.54, 116.54, 174.61, 116.54, 130.81, 130.81, 196, 130.81, 164.81, 164.81, 220, 196],
  },
  // Fast urgent 16-bit boss fight loop
  boss: {
    tempoMs: 130,
    leadWave: 'sawtooth',
    lead: [220, 261.63, 329.63, 220, 311.13, 329.63, 440, 392, 220, 246.94, 293.66, 349.23, 329.63, 293.66, 261.63, 246.94],
    bass: [110, 110, 164.81, 110, 103.83, 103.83, 155.56, 103.83, 98, 98, 146.83, 98, 82.41, 110, 123.47, 130.81],
  },
  // Triumphant 16-bit fanfare loop
  victory: {
    tempoMs: 175,
    leadWave: 'square',
    lead: [523.25, 659.25, 783.99, 1046.5, null, 783.99, 880, 1046.5],
    bass: [130.81, 196, 261.63, 392, 174.61, 220, 261.63, 523.25],
  },
};

class AudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentMusicTrack: MusicTrack = 'none';
  private pausedTrack: MusicTrack = 'none';
  private stepTimer: number | null = null;
  private stepIndex = 0;
  private isInitialized = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const initAudio = () => {
        this.init();
        if (this.currentMusicTrack !== 'none' && this.stepTimer === null) {
          const track = this.currentMusicTrack;
          this.currentMusicTrack = 'none';
          this.playMusic(track);
        }
        window.removeEventListener('click', initAudio);
        window.removeEventListener('keydown', initAudio);
        window.removeEventListener('touchstart', initAudio);
      };
      window.addEventListener('click', initAudio, { once: true });
      window.addEventListener('keydown', initAudio, { once: true });
      window.addEventListener('touchstart', initAudio, { once: true });
    }
  }

  private init() {
    if (this.isInitialized) return;
    try {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxClass) return;

      this.ctx = new AudioCtxClass();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.updateVolumes();
      this.isInitialized = true;
    } catch (e) {
      console.warn('[AudioService] Could not initialize Web Audio:', e);
    }
  }

  public updateVolumes() {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const settings = settingsService.getSettings();

    const isMuted = settings.audio.muted;
    const master = isMuted ? 0 : settings.audio.masterVolume / 100;
    const music = settings.audio.musicVolume / 100;
    const sfx = settings.audio.sfxVolume / 100;

    const now = this.ctx.currentTime;
    this.masterGain.gain.setValueAtTime(master, now);
    this.musicGain.gain.setValueAtTime(music * 0.35, now);
    this.sfxGain.gain.setValueAtTime(sfx * 0.55, now);
  }

  private triggerTone(
    freq: number,
    endFreq: number,
    durationSec: number,
    wave: OscillatorType,
    volume: number,
    target: GainNode,
    delaySec = 0
  ) {
    if (!this.ctx) return;
    const start = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + durationSec);
    }

    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + durationSec);

    osc.connect(gain);
    gain.connect(target);
    osc.start(start);
    osc.stop(start + durationSec + 0.01);
  }

  public playSound(type: SoundType) {
    if (!this.ctx || !this.sfxGain) {
      this.init();
      if (!this.ctx || !this.sfxGain) return;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const settings = settingsService.getSettings();
    if (settings.audio.muted || settings.audio.sfxVolume === 0) return;

    const out = this.sfxGain;

    switch (type) {
      case 'button-hover':
        this.triggerTone(660, 880, 0.045, 'square', 0.07, out);
        break;
      case 'button-click':
        this.triggerTone(523.25, 523.25, 0.06, 'square', 0.14, out, 0);
        this.triggerTone(783.99, 1046.5, 0.11, 'square', 0.14, out, 0.05);
        break;
      case 'menu-open':
        this.triggerTone(392, 783.99, 0.12, 'square', 0.12, out);
        break;
      case 'menu-close':
        this.triggerTone(659.25, 329.63, 0.12, 'square', 0.12, out);
        break;
      case 'jump':
        this.triggerTone(220, 587.33, 0.12, 'square', 0.14, out);
        break;
      case 'dodge':
        this.triggerTone(440, 140, 0.14, 'triangle', 0.18, out);
        break;
      case 'melee-swing':
        this.triggerTone(340, 110, 0.09, 'sawtooth', 0.16, out);
        break;
      case 'magic-cast':
        this.triggerTone(523.25, 1318.5, 0.16, 'square', 0.14, out);
        this.triggerTone(659.25, 1567.98, 0.14, 'triangle', 0.1, out, 0.03);
        break;
      case 'enemy-hit':
        this.triggerTone(180, 65, 0.1, 'sawtooth', 0.2, out);
        break;
      case 'heroine-damage':
        this.triggerTone(260, 75, 0.22, 'sawtooth', 0.24, out);
        break;
      case 'pickup':
        this.triggerTone(659.25, 659.25, 0.06, 'square', 0.14, out, 0);
        this.triggerTone(987.77, 1318.51, 0.14, 'square', 0.14, out, 0.06);
        break;
      case 'companion-assist':
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          this.triggerTone(freq, freq, 0.18, 'square', 0.11, out, idx * 0.045);
        });
        break;
      case 'dominance-burst':
        this.triggerTone(150, 38, 0.55, 'sawtooth', 0.3, out);
        this.triggerTone(440, 880, 0.35, 'square', 0.14, out, 0.08);
        break;
      case 'checkpoint-activate':
        [440, 554.37, 659.25, 880].forEach((freq, idx) => {
          this.triggerTone(freq, freq, 0.25, 'square', 0.14, out, idx * 0.08);
        });
        break;
    }
  }

  public playMusic(track: MusicTrack) {
    if (this.currentMusicTrack === track && this.stepTimer !== null) return;
    this.stopMusic();

    this.currentMusicTrack = track;
    this.pausedTrack = 'none';
    if (track === 'none') return;

    if (!this.ctx || !this.musicGain) {
      this.init();
      if (!this.ctx || !this.musicGain) return;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const pattern = PATTERNS[track];
    if (!pattern) return;

    this.stepIndex = 0;

    const scheduleStep = () => {
      if (!this.ctx || !this.musicGain) return;
      const settings = settingsService.getSettings();
      if (settings.audio.muted || settings.audio.musicVolume === 0) return;
      if (this.ctx.state === 'suspended') return;

      const idx = this.stepIndex % pattern.lead.length;
      const leadFreq = pattern.lead[idx];
      const bassFreq = pattern.bass[idx % pattern.bass.length];
      const noteLen = (pattern.tempoMs / 1000) * 0.85;

      if (leadFreq !== null) {
        this.triggerTone(leadFreq, leadFreq, noteLen, pattern.leadWave, 0.09, this.musicGain);
      }
      if (bassFreq !== null) {
        this.triggerTone(bassFreq, bassFreq, noteLen, 'triangle', 0.14, this.musicGain);
      }

      this.stepIndex++;
    };

    scheduleStep();
    this.stepTimer = window.setInterval(scheduleStep, pattern.tempoMs);
  }

  public pauseMusic() {
    if (this.currentMusicTrack !== 'none') {
      this.pausedTrack = this.currentMusicTrack;
      this.stopMusic();
    }
  }

  public resumeMusic() {
    if (this.pausedTrack !== 'none') {
      const track = this.pausedTrack;
      this.pausedTrack = 'none';
      this.playMusic(track);
    }
  }

  public stopMusic() {
    if (this.stepTimer !== null) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this.currentMusicTrack = 'none';
  }
}

export const audioService = new AudioService();
