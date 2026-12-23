import type { MelodyId } from '../types';

interface NoteStep {
  freq: number; // 0 = rest
  beats: number;
}

const N: Record<string, number> = {
  R: 0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  Bb5: 932.33,
  B5: 987.77,
  C6: 1046.5,
};

const MELODIES: Record<MelodyId, { tempo: number; notes: NoteStep[] }> = {
  jingle_bells: {
    tempo: 138,
    notes: [
      { freq: N.E5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.E5, beats: 2 },
      { freq: N.E5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.E5, beats: 2 },
      { freq: N.E5, beats: 1 }, { freq: N.G5, beats: 1 }, { freq: N.C5, beats: 1.5 }, { freq: N.D5, beats: 0.5 },
      { freq: N.E5, beats: 3 }, { freq: N.R, beats: 1 },
      { freq: N.F5, beats: 1 }, { freq: N.F5, beats: 1 }, { freq: N.F5, beats: 1.5 }, { freq: N.F5, beats: 0.5 },
      { freq: N.F5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.E5, beats: 1 },
      { freq: N.E5, beats: 1 }, { freq: N.D5, beats: 1 }, { freq: N.D5, beats: 1 }, { freq: N.E5, beats: 1 },
      { freq: N.D5, beats: 2 }, { freq: N.G5, beats: 2 },
    ],
  },
  happy_birthday: {
    tempo: 118,
    notes: [
      { freq: N.G4, beats: 0.75 }, { freq: N.G4, beats: 0.25 }, { freq: N.A4, beats: 1 }, { freq: N.G4, beats: 1 }, { freq: N.C5, beats: 1 }, { freq: N.B4, beats: 2 },
      { freq: N.G4, beats: 0.75 }, { freq: N.G4, beats: 0.25 }, { freq: N.A4, beats: 1 }, { freq: N.G4, beats: 1 }, { freq: N.D5, beats: 1 }, { freq: N.C5, beats: 2 },
      { freq: N.G4, beats: 0.75 }, { freq: N.G4, beats: 0.25 }, { freq: N.G5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.C5, beats: 1 }, { freq: N.B4, beats: 1 }, { freq: N.A4, beats: 1.5 },
      { freq: N.R, beats: 0.5 },
      { freq: N.F5, beats: 0.75 }, { freq: N.F5, beats: 0.25 }, { freq: N.E5, beats: 1 }, { freq: N.C5, beats: 1 }, { freq: N.D5, beats: 1 }, { freq: N.C5, beats: 2.5 },
    ],
  },
  auld_lang_syne: {
    tempo: 108,
    notes: [
      { freq: N.G4, beats: 1 }, { freq: N.C5, beats: 1.5 }, { freq: N.C5, beats: 0.5 }, { freq: N.C5, beats: 1 }, { freq: N.E5, beats: 1 },
      { freq: N.D5, beats: 1.5 }, { freq: N.C5, beats: 0.5 }, { freq: N.D5, beats: 1 }, { freq: N.E5, beats: 1 },
      { freq: N.C5, beats: 1.5 }, { freq: N.C5, beats: 0.5 }, { freq: N.E5, beats: 1 }, { freq: N.G5, beats: 1 },
      { freq: N.A5, beats: 3 }, { freq: N.R, beats: 1 },
      { freq: N.A5, beats: 1 }, { freq: N.G5, beats: 1.5 }, { freq: N.E5, beats: 0.5 }, { freq: N.E5, beats: 1 }, { freq: N.C5, beats: 1 },
      { freq: N.D5, beats: 1.5 }, { freq: N.C5, beats: 0.5 }, { freq: N.D5, beats: 1 }, { freq: N.E5, beats: 1 },
      { freq: N.C5, beats: 2.5 }, { freq: N.R, beats: 1.5 },
    ],
  },
  spring_festival: {
    tempo: 130,
    notes: [
      { freq: N.E5, beats: 1 }, { freq: N.G5, beats: 1 }, { freq: N.A5, beats: 1 }, { freq: N.G5, beats: 1 },
      { freq: N.E5, beats: 1 }, { freq: N.D5, beats: 1 }, { freq: N.C5, beats: 2 },
      { freq: N.D5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.G5, beats: 1 }, { freq: N.E5, beats: 1 },
      { freq: N.D5, beats: 2 }, { freq: N.R, beats: 2 },
      { freq: N.C5, beats: 1 }, { freq: N.D5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.G5, beats: 1 },
      { freq: N.A5, beats: 1.5 }, { freq: N.G5, beats: 0.5 }, { freq: N.E5, beats: 2 },
      { freq: N.G5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.D5, beats: 1 }, { freq: N.C5, beats: 2.5 },
    ],
  },
  romantic_waltz: {
    tempo: 102,
    notes: [
      { freq: N.E5, beats: 1.5 }, { freq: N.G5, beats: 0.5 }, { freq: N.A5, beats: 1 },
      { freq: N.G5, beats: 2 }, { freq: N.E5, beats: 1 },
      { freq: N.F5, beats: 1.5 }, { freq: N.E5, beats: 0.5 }, { freq: N.D5, beats: 1 },
      { freq: N.C5, beats: 2.5 }, { freq: N.R, beats: 0.5 },
      { freq: N.D5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.G5, beats: 1 },
      { freq: N.C6, beats: 2 }, { freq: N.B5, beats: 1 },
      { freq: N.A5, beats: 1.5 }, { freq: N.G5, beats: 0.5 }, { freq: N.E5, beats: 1 },
      { freq: N.G5, beats: 2.5 }, { freq: N.R, beats: 0.5 },
    ],
  },
  loy_krathong: {
    tempo: 116,
    notes: [
      { freq: N.G5, beats: 1 }, { freq: N.G5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.G5, beats: 1 },
      { freq: N.A5, beats: 2 }, { freq: N.G5, beats: 2 },
      { freq: N.E5, beats: 1 }, { freq: N.D5, beats: 1 }, { freq: N.C5, beats: 1 }, { freq: N.D5, beats: 1 },
      { freq: N.E5, beats: 3 }, { freq: N.R, beats: 1 },
      { freq: N.C5, beats: 1 }, { freq: N.D5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.G5, beats: 1 },
      { freq: N.E5, beats: 1.5 }, { freq: N.D5, beats: 0.5 }, { freq: N.C5, beats: 2.5 },
    ],
  },
  cozy_spooky: {
    tempo: 110,
    notes: [
      { freq: N.A4, beats: 1 }, { freq: N.C5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.F5, beats: 1 },
      { freq: N.E5, beats: 2 }, { freq: N.C5, beats: 2 },
      { freq: N.D5, beats: 1 }, { freq: N.F5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.D5, beats: 1 },
      { freq: N.C5, beats: 2 }, { freq: N.B4, beats: 2 },
      { freq: N.A4, beats: 1.5 }, { freq: N.E5, beats: 1.5 }, { freq: N.A5, beats: 2 },
    ],
  },
  gentle_chimes: {
    tempo: 96,
    notes: [
      { freq: N.C5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.G5, beats: 1.5 }, { freq: N.E5, beats: 0.5 },
      { freq: N.A5, beats: 2 }, { freq: N.G5, beats: 2 },
      { freq: N.F5, beats: 1 }, { freq: N.E5, beats: 1 }, { freq: N.D5, beats: 1.5 }, { freq: N.E5, beats: 0.5 },
      { freq: N.C5, beats: 3 }, { freq: N.R, beats: 1 },
      { freq: N.G5, beats: 1 }, { freq: N.A5, beats: 1 }, { freq: N.C6, beats: 2 },
      { freq: N.G5, beats: 1.5 }, { freq: N.E5, beats: 0.5 }, { freq: N.D5, beats: 2 },
      { freq: N.E5, beats: 1 }, { freq: N.D5, beats: 1 }, { freq: N.C5, beats: 2.5 },
    ],
  },
};

export function triggerMusicBoxNote(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  startTime: number,
  volume = 0.16,
) {
  if (freq <= 0) return;

  // Fundamental sine + crystalline overtone for cozy music-box tine timbre
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();
  const overtoneGain = ctx.createGain();

  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, startTime);

  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2, startTime);

  overtoneGain.gain.setValueAtTime(0.22, startTime);
  overtoneGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.45);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 1.55);

  osc1.connect(gain);
  osc2.connect(overtoneGain);
  overtoneGain.connect(gain);
  gain.connect(dest);

  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(startTime + 1.6);
  osc2.stop(startTime + 1.6);
}

export function playTapChime(step = 0) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const scale = [N.C5, N.E5, N.G5, N.C6];
    const freq = scale[step % scale.length];
    triggerMusicBoxNote(ctx, ctx.destination, freq, ctx.currentTime + 0.01, 0.15);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1700);
  } catch {
    // Ignore autoplay errors silently
  }
}

export class MusicBoxPlayer {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private isPlaying = false;
  private noteIndex = 0;

  start(melodyId: MelodyId) {
    this.stop();
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.isPlaying = true;
      this.noteIndex = 0;
      const melody = MELODIES[melodyId] ?? MELODIES.gentle_chimes;
      const beatMs = (60 / melody.tempo) * 1000;

      const scheduleNext = () => {
        if (!this.isPlaying || !this.ctx) return;
        const step = melody.notes[this.noteIndex % melody.notes.length];
        this.noteIndex += 1;
        if (step.freq > 0) {
          triggerMusicBoxNote(this.ctx, this.ctx.destination, step.freq, this.ctx.currentTime + 0.02, 0.13);
        }
        this.timer = window.setTimeout(scheduleNext, step.beats * beatMs);
      };
      scheduleNext();
    } catch {
      this.isPlaying = false;
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

/**
 * Schedules a complete music-box track into a Web Audio MediaStreamDestination
 * for recording inside the 9:16 video export.
 */
export function scheduleMusicBoxForDuration(
  ctx: AudioContext,
  dest: AudioNode,
  melodyId: MelodyId,
  durationSec: number,
) {
  const melody = MELODIES[melodyId] ?? MELODIES.gentle_chimes;
  const beatSec = 60 / melody.tempo;
  let t = ctx.currentTime + 0.08;
  let i = 0;
  const endTime = ctx.currentTime + durationSec - 0.3;

  while (t < endTime) {
    const step = melody.notes[i % melody.notes.length];
    if (step.freq > 0) {
      triggerMusicBoxNote(ctx, dest, step.freq, t, 0.16);
    }
    t += step.beats * beatSec;
    i += 1;
  }
}

// ============================================================================
// Cozy Home & Storefront Background Audio (Music Box + Kalimba + Felt Piano)
// ============================================================================

interface BgmStep {
  melody: number; // Hz (0 = rest)
  beats: number;
  chord?: number[]; // Optional felt-piano rolled chord on this beat
}

interface BgmArrangement {
  tempo: number;
  steps: BgmStep[];
}

const LOW = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  Gs4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
};

type BgmThemeId =
  | 'christmas_waltz'
  | 'cheerful_pastel'
  | 'spring_pentatonic'
  | 'sweet_waltz'
  | 'lantern_river'
  | 'autumn_whimsy'
  | 'cozy_giftshop';

const BGM_ARRANGEMENTS: Record<BgmThemeId, BgmArrangement> = {
  // Cozy "We Wish You a Merry Christmas" chimes + warm felt-piano chords (3/4)
  christmas_waltz: {
    tempo: 112,
    steps: [
      { melody: N.G4, beats: 1 },
      { melody: N.C5, beats: 1, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.C5, beats: 0.5 },
      { melody: N.D5, beats: 0.5 },
      { melody: N.C5, beats: 0.5 },
      { melody: N.B4, beats: 0.5 },
      { melody: N.A4, beats: 1, chord: [LOW.F3, LOW.C4, LOW.F4] },
      { melody: N.A4, beats: 1 },
      { melody: N.A4, beats: 1 },
      { melody: N.D5, beats: 1, chord: [LOW.D3, LOW.A3, LOW.Fs4] },
      { melody: N.D5, beats: 0.5 },
      { melody: N.E5, beats: 0.5 },
      { melody: N.D5, beats: 0.5 },
      { melody: N.C5, beats: 0.5 },
      { melody: N.B4, beats: 1, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.G4, beats: 1 },
      { melody: N.G4, beats: 1 },
      { melody: N.E5, beats: 1, chord: [LOW.E3, LOW.B3, LOW.Gs4] },
      { melody: N.E5, beats: 0.5 },
      { melody: N.F5, beats: 0.5 },
      { melody: N.E5, beats: 0.5 },
      { melody: N.D5, beats: 0.5 },
      { melody: N.C5, beats: 1, chord: [LOW.A3, LOW.E4, LOW.A4] },
      { melody: N.A4, beats: 1 },
      { melody: N.G4, beats: 0.5 },
      { melody: N.G4, beats: 0.5 },
      { melody: N.A4, beats: 1, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.D5, beats: 1, chord: [LOW.G3, LOW.D4, LOW.F4] },
      { melody: N.B4, beats: 1 },
      { melody: N.C5, beats: 2, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.R, beats: 1 },
      // Gentle B-section ("Good tidings we bring...")
      { melody: N.G4, beats: 1 },
      { melody: N.C5, beats: 1, chord: [LOW.C3, LOW.E3, LOW.G3, LOW.C4] },
      { melody: N.C5, beats: 1 },
      { melody: N.C5, beats: 1 },
      { melody: N.B4, beats: 2, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.B4, beats: 1 },
      { melody: N.C5, beats: 1, chord: [LOW.A3, LOW.E4, LOW.A4] },
      { melody: N.B4, beats: 1 },
      { melody: N.A4, beats: 1 },
      { melody: N.G4, beats: 2, chord: [LOW.E3, LOW.B3, LOW.G4] },
      { melody: N.D5, beats: 1 },
      { melody: N.E5, beats: 1, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.D5, beats: 0.5 },
      { melody: N.C5, beats: 0.5 },
      { melody: N.G5, beats: 1 },
      { melody: N.G4, beats: 1, chord: [LOW.G3, LOW.D4, LOW.F4] },
      { melody: N.G4, beats: 0.5 },
      { melody: N.G4, beats: 0.5 },
      { melody: N.A4, beats: 1, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.D5, beats: 1, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.B4, beats: 1 },
      { melody: N.C5, beats: 3, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.R, beats: 1 },
    ],
  },

  // Cheerful upbeat pastel chimes for New Year, Birthday, Graduation, Songkran
  cheerful_pastel: {
    tempo: 118,
    steps: [
      { melody: N.E5, beats: 0.5, chord: [LOW.C3, LOW.G3, LOW.B3, LOW.E4] },
      { melody: N.G5, beats: 0.5 },
      { melody: N.C6, beats: 1 },
      { melody: N.B5, beats: 0.5 },
      { melody: N.G5, beats: 0.5 },
      { melody: N.E5, beats: 1 },
      { melody: N.D5, beats: 0.5, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.G5, beats: 0.5 },
      { melody: N.B5, beats: 1 },
      { melody: N.A5, beats: 1 },
      { melody: N.G5, beats: 1 },
      { melody: N.E5, beats: 0.5, chord: [LOW.A3, LOW.E4, LOW.G4] },
      { melody: N.G5, beats: 0.5 },
      { melody: N.A5, beats: 1 },
      { melody: N.G5, beats: 0.5 },
      { melody: N.E5, beats: 0.5 },
      { melody: N.C5, beats: 1 },
      { melody: N.D5, beats: 1, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.E5, beats: 1 },
      { melody: N.G5, beats: 1.5, chord: [LOW.G3, LOW.D4, LOW.F4] },
      { melody: N.R, beats: 0.5 },
      { melody: N.C5, beats: 0.5, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.E5, beats: 0.5 },
      { melody: N.G5, beats: 1 },
      { melody: N.A5, beats: 0.5 },
      { melody: N.G5, beats: 0.5 },
      { melody: N.E5, beats: 1 },
      { melody: N.F5, beats: 1, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.E5, beats: 0.5 },
      { melody: N.D5, beats: 0.5 },
      { melody: N.C5, beats: 2, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.D5, beats: 0.5, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.E5, beats: 0.5 },
      { melody: N.D5, beats: 1 },
      { melody: N.C5, beats: 2.5, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.R, beats: 1.5 },
    ],
  },

  // Festive joyful pentatonic chimes for Chinese New Year
  spring_pentatonic: {
    tempo: 116,
    steps: [
      { melody: N.E5, beats: 1, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.G5, beats: 0.5 },
      { melody: N.A5, beats: 0.5 },
      { melody: N.G5, beats: 1 },
      { melody: N.E5, beats: 1 },
      { melody: N.D5, beats: 1, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.E5, beats: 1 },
      { melody: N.C5, beats: 2, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.D5, beats: 0.5, chord: [LOW.A3, LOW.E4, LOW.A4] },
      { melody: N.E5, beats: 0.5 },
      { melody: N.G5, beats: 1 },
      { melody: N.A5, beats: 1, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.C6, beats: 1 },
      { melody: N.G5, beats: 2.5, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.R, beats: 1.5 },
      { melody: N.C6, beats: 1, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.A5, beats: 1 },
      { melody: N.G5, beats: 1, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.E5, beats: 1 },
      { melody: N.D5, beats: 1, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.G5, beats: 1 },
      { melody: N.E5, beats: 1 },
      { melody: N.D5, beats: 1 },
      { melody: N.C5, beats: 3, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.R, beats: 1 },
    ],
  },

  // Sweet warm Waltz music box for Valentine, White Day, Mother's Day, Father's Day, Anniversary
  sweet_waltz: {
    tempo: 98,
    steps: [
      { melody: N.E5, beats: 1.5, chord: [LOW.C3, LOW.G3, LOW.B3, LOW.E4] },
      { melody: N.G5, beats: 0.5 },
      { melody: N.A5, beats: 1 },
      { melody: N.G5, beats: 2, chord: [LOW.E3, LOW.B3, LOW.G4] },
      { melody: N.E5, beats: 1 },
      { melody: N.F5, beats: 1.5, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.E5, beats: 0.5 },
      { melody: N.D5, beats: 1 },
      { melody: N.C5, beats: 2.5, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.R, beats: 0.5 },
      { melody: N.D5, beats: 1, chord: [LOW.D3, LOW.A3, LOW.F4] },
      { melody: N.E5, beats: 1 },
      { melody: N.G5, beats: 1 },
      { melody: N.C6, beats: 2, chord: [LOW.A3, LOW.E4, LOW.G4] },
      { melody: N.B5, beats: 1 },
      { melody: N.A5, beats: 1.5, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.G5, beats: 0.5 },
      { melody: N.E5, beats: 1 },
      { melody: N.D5, beats: 2, chord: [LOW.G3, LOW.D4, LOW.F4] },
      { melody: N.E5, beats: 1 },
      { melody: N.C5, beats: 2.5, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.R, beats: 0.5 },
    ],
  },

  // Flowing golden chimes for Loy Krathong
  lantern_river: {
    tempo: 106,
    steps: [
      { melody: N.G5, beats: 1, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.G5, beats: 1 },
      { melody: N.E5, beats: 1 },
      { melody: N.G5, beats: 1 },
      { melody: N.A5, beats: 2, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.G5, beats: 2, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.E5, beats: 1, chord: [LOW.A3, LOW.E4, LOW.A4] },
      { melody: N.D5, beats: 1 },
      { melody: N.C5, beats: 1, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.D5, beats: 1 },
      { melody: N.E5, beats: 3, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.R, beats: 1 },
      { melody: N.C5, beats: 1, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.D5, beats: 1 },
      { melody: N.E5, beats: 1 },
      { melody: N.G5, beats: 1 },
      { melody: N.E5, beats: 1.5, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.D5, beats: 0.5 },
      { melody: N.C5, beats: 3, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.R, beats: 1 },
    ],
  },

  // Cute cozy autumn music box for Halloween
  autumn_whimsy: {
    tempo: 104,
    steps: [
      { melody: N.E5, beats: 1, chord: [LOW.A3, LOW.C4, LOW.E4] },
      { melody: N.A5, beats: 1 },
      { melody: N.G5, beats: 1 },
      { melody: N.E5, beats: 2, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.C5, beats: 1 },
      { melody: N.D5, beats: 1, chord: [LOW.D3, LOW.A3, LOW.F4] },
      { melody: N.F5, beats: 1 },
      { melody: N.E5, beats: 1 },
      { melody: N.C5, beats: 2, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.B4, beats: 1, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.A4, beats: 1.5, chord: [LOW.A3, LOW.C4, LOW.E4] },
      { melody: N.C5, beats: 0.5 },
      { melody: N.E5, beats: 1 },
      { melody: N.A5, beats: 2, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.R, beats: 1 },
    ],
  },

  // Warm default gift-shop kalimba & felt piano
  cozy_giftshop: {
    tempo: 100,
    steps: [
      { melody: N.C5, beats: 1, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.E5, beats: 1 },
      { melody: N.G5, beats: 1.5 },
      { melody: N.E5, beats: 0.5 },
      { melody: N.A5, beats: 2, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.G5, beats: 2, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.F5, beats: 1, chord: [LOW.D3, LOW.A3, LOW.F4] },
      { melody: N.E5, beats: 1 },
      { melody: N.D5, beats: 1.5, chord: [LOW.G3, LOW.D4, LOW.F4] },
      { melody: N.E5, beats: 0.5 },
      { melody: N.C5, beats: 3, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.R, beats: 1 },
      { melody: N.G5, beats: 1, chord: [LOW.E3, LOW.B3, LOW.G4] },
      { melody: N.A5, beats: 1 },
      { melody: N.C6, beats: 2, chord: [LOW.A3, LOW.E4, LOW.G4] },
      { melody: N.G5, beats: 1.5, chord: [LOW.F3, LOW.C4, LOW.A4] },
      { melody: N.E5, beats: 0.5 },
      { melody: N.D5, beats: 2, chord: [LOW.G3, LOW.D4, LOW.G4] },
      { melody: N.E5, beats: 1 },
      { melody: N.D5, beats: 1 },
      { melody: N.C5, beats: 2.5, chord: [LOW.C3, LOW.G3, LOW.E4] },
      { melody: N.R, beats: 1.5 },
    ],
  },
};

export function getBgmThemeForFestival(festivalId: string): BgmThemeId {
  switch (festivalId) {
    case 'christmas':
      return 'christmas_waltz';
    case 'new_year':
    case 'birthday':
    case 'graduation':
    case 'songkran':
      return 'cheerful_pastel';
    case 'chinese_new_year':
      return 'spring_pentatonic';
    case 'valentine':
    case 'white_day':
    case 'anniversary':
    case 'mothers_day':
    case 'fathers_day':
    case 'miss_you':
    case 'sorry':
      return 'sweet_waltz';
    case 'loy_krathong':
      return 'lantern_river';
    case 'halloween':
      return 'autumn_whimsy';
    default:
      return 'cozy_giftshop';
  }
}

function triggerKalimbaMelodyNote(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  startTime: number,
  volume = 0.24,
) {
  if (freq <= 0) return;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.016);
  gain.gain.exponentialRampToValueAtTime(volume * 0.36, startTime + 0.34);
  gain.gain.exponentialRampToValueAtTime(0.0006, startTime + 1.55);

  // Warm kalimba fundamental
  const fund = ctx.createOscillator();
  fund.type = 'sine';
  fund.frequency.setValueAtTime(freq, startTime);
  fund.connect(gain);

  // Soft wooden pluck overtone (2nd harmonic)
  const pluck = ctx.createOscillator();
  const pluckGain = ctx.createGain();
  pluck.type = 'triangle';
  pluck.frequency.setValueAtTime(freq * 2, startTime);
  pluckGain.gain.setValueAtTime(0.18, startTime);
  pluckGain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.3);
  pluck.connect(pluckGain);
  pluckGain.connect(gain);

  // Delicate music-box tine sparkle (3rd harmonic)
  const tine = ctx.createOscillator();
  const tineGain = ctx.createGain();
  tine.type = 'sine';
  tine.frequency.setValueAtTime(freq * 3, startTime);
  tineGain.gain.setValueAtTime(0.045, startTime);
  tineGain.gain.exponentialRampToValueAtTime(0.0006, startTime + 0.18);
  tine.connect(tineGain);
  tineGain.connect(gain);

  gain.connect(dest);

  fund.start(startTime);
  pluck.start(startTime);
  tine.start(startTime);
  fund.stop(startTime + 1.62);
  pluck.stop(startTime + 0.36);
  tine.stop(startTime + 0.24);
}

function triggerFeltPianoChord(
  ctx: AudioContext,
  dest: AudioNode,
  freqs: number[],
  startTime: number,
  noteVolume = 0.065,
) {
  freqs.forEach((freq, idx) => {
    const t = startTime + idx * 0.032; // Gentle rolled human chord
    const osc = ctx.createOscillator();
    const warm = ctx.createOscillator();
    const warmGain = ctx.createGain();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    warm.type = 'triangle';
    warm.frequency.setValueAtTime(freq, t);
    warmGain.gain.setValueAtTime(0.16, t);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(noteVolume, t + 0.055);
    env.gain.exponentialRampToValueAtTime(noteVolume * 0.45, t + 0.8);
    env.gain.exponentialRampToValueAtTime(0.0005, t + 2.5);

    osc.connect(env);
    warm.connect(warmGain);
    warmGain.connect(env);
    env.connect(dest);

    osc.start(t);
    warm.start(t);
    osc.stop(t + 2.58);
    warm.stop(t + 2.58);
  });
}

/**
 * Browser-safe ambient Music Box + Kalimba + Felt Piano background player
 * for the Home & Storefront screens.
 * - Low cozy target volume (~22%)
 * - Gentle 1.5-second fade-in on start
 * - Soft lowpass warmth + subtle gift-shop echo delay tail
 */
export class AmbientBgMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private busInput: AudioNode | null = null;
  private timer: number | null = null;
  private stepIndex = 0;
  private currentTheme: BgmThemeId | null = null;
  private playing = false;
  private readonly targetVolume = 0.22;

  isPlaying(): boolean {
    return this.playing;
  }

  private ensureGraph(): boolean {
    if (this.ctx && this.masterGain && this.busInput) {
      return true;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();

      // Master volume node (starts silent for smooth 1.5s fade-in)
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);

      // Warm felt-piano lowpass filter
      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.setValueAtTime(3400, ctx.currentTime);
      warmth.Q.setValueAtTime(0.5, ctx.currentTime);
      warmth.connect(master);

      // Subtle cozy echo tail (like a wooden music box in a warm room)
      const delay = ctx.createDelay(0.6);
      delay.delayTime.setValueAtTime(0.28, ctx.currentTime);
      const echoTone = ctx.createBiquadFilter();
      echoTone.type = 'lowpass';
      echoTone.frequency.setValueAtTime(2100, ctx.currentTime);
      const feedback = ctx.createGain();
      feedback.gain.setValueAtTime(0.18, ctx.currentTime);
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(0.16, ctx.currentTime);

      warmth.connect(delay);
      delay.connect(echoTone);
      echoTone.connect(feedback);
      feedback.connect(delay);
      echoTone.connect(wet);
      wet.connect(master);

      this.ctx = ctx;
      this.masterGain = master;
      this.busInput = warmth;
      return true;
    } catch {
      return false;
    }
  }

  start(festivalId: string, fadeInSec = 1.5): boolean {
    const theme = getBgmThemeForFestival(festivalId);
    if (!this.ensureGraph() || !this.ctx || !this.masterGain || !this.busInput) {
      return false;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    // If already playing the exact same theme, just ensure volume is faded in
    if (this.playing && this.currentTheme === theme) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(this.targetVolume, now + Math.min(fadeInSec, 0.8));
      return true;
    }

    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }

    this.currentTheme = theme;
    this.stepIndex = 0;
    this.playing = true;

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(this.targetVolume, now + fadeInSec);

    const arrangement = BGM_ARRANGEMENTS[theme] ?? BGM_ARRANGEMENTS.cozy_giftshop;
    const beatMs = (60 / arrangement.tempo) * 1000;

    const scheduleNext = () => {
      if (!this.playing || !this.ctx || !this.busInput) return;
      const step = arrangement.steps[this.stepIndex % arrangement.steps.length];
      this.stepIndex += 1;

      const t = this.ctx.currentTime + 0.03;
      if (step.chord && step.chord.length > 0) {
        triggerFeltPianoChord(this.ctx, this.busInput, step.chord, t, 0.068);
      }
      if (step.melody > 0) {
        triggerKalimbaMelodyNote(this.ctx, this.busInput, step.melody, t, 0.25);
      }

      this.timer = window.setTimeout(scheduleNext, step.beats * beatMs);
    };

    scheduleNext();
    return true;
  }

  switchFestivalIfPlaying(festivalId: string) {
    if (!this.playing) return;
    const nextTheme = getBgmThemeForFestival(festivalId);
    if (nextTheme !== this.currentTheme) {
      this.start(festivalId, 0.8);
    }
  }

  pause(fadeOutSec = 0.35) {
    if (!this.playing) return;
    this.playing = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + fadeOutSec);
      const ctxRef = this.ctx;
      window.setTimeout(() => {
        if (!this.playing && this.ctx === ctxRef && ctxRef.state === 'running') {
          ctxRef.suspend().catch(() => {});
        }
      }, Math.round(fadeOutSec * 1000) + 60);
    }
  }

  dispose() {
    this.playing = false;
    this.currentTheme = null;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.busInput = null;
    }
  }
}

