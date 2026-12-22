// The sounds the games make, synthesised so there is nothing to download: vinyl
// coming off paper, a sticker being pressed down, and a VS going off, which
// sounds like whatever it is made of. Only ever in answer to something the
// player did.
import type { VsKind } from '../../../lib/debate/vs';

let context: AudioContext | null = null;

function noise(ctx: AudioContext, seconds: number, shape: (k: number, i: number) => number) {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * shape(i / n, i);
  return buffer;
}

function burst(
  ctx: AudioContext,
  buffer: AudioBuffer,
  type: BiquadFilterType,
  from: number,
  to: number,
  volume: number,
) {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = type;
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(from, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + buffer.duration);
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

/** A note, or several that do not agree, each dying away at its own rate. */
function ring(
  ctx: AudioContext,
  notes: [from: number, to: number, seconds: number, volume: number][],
  wave: OscillatorType = 'sine',
) {
  for (const [from, to, seconds, volume] of notes) {
    const note = ctx.createOscillator();
    const gain = ctx.createGain();
    note.type = wave;
    note.frequency.setValueAtTime(from, ctx.currentTime);
    note.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    note.connect(gain).connect(ctx.destination);
    note.start();
    note.stop(ctx.currentTime + seconds);
  }
}

/** Null until the player has touched something: browsers refuse, and log an error. */
function speaker(): AudioContext | null {
  const active = (navigator as { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (active && !active.hasBeenActive) return null;
  context ??= new AudioContext();
  return context;
}

/** Two sides meeting. */
export function playStrike(kind: VsKind) {
  try {
    const ctx = speaker();
    if (!ctx) return;
    const fall = (seconds: number, steep = 3) => noise(ctx, seconds, (k) => Math.pow(1 - k, steep));
    burst(ctx, fall(0.16), 'lowpass', 260, 70, 0.7);
    if (kind === 'lava') burst(ctx, fall(0.5, 4), 'bandpass', 900, 160, 0.3);
    if (kind === 'stone') {
      const rubble = noise(ctx, 0.5, (k) => Math.pow(1 - k, 2) * (Math.random() < 0.03 ? 6 : 0.4));
      burst(ctx, rubble, 'bandpass', 700, 240, 0.34);
    }
    if (kind === 'steel') {
      ring(ctx, [[523, 518, 0.7, 0.07], [1391, 1380, 0.5, 0.05], [2237, 2220, 0.3, 0.035]]); // prettier-ignore
    }
    if (kind === 'blade') {
      burst(ctx, fall(0.45, 2), 'bandpass', 3200, 8200, 0.12);
      ring(ctx, [
        [3100, 3400, 0.6, 0.022],
        [4650, 5000, 0.5, 0.014],
      ]);
    }
    if (kind === 'cosmic')
      ring(
        ctx,
        [
          [880, 110, 0.5, 0.08],
          [1320, 165, 0.42, 0.04],
        ],
        'triangle',
      );
  } catch {
    // as below
  }
}

export function playSound(kind: 'peel' | 'slap', volume = 1) {
  try {
    const ctx = speaker();
    if (!ctx) return;
    if (kind === 'peel') {
      const rasp = noise(
        ctx,
        0.42,
        (k, i) => Math.sin(Math.PI * k) * (0.55 + 0.45 * Math.sin(i / 90)),
      );
      burst(ctx, rasp, 'bandpass', 1700, 5200, 0.09 * volume);
      return;
    }
    const tap = (seconds: number) => noise(ctx, seconds, (k) => Math.pow(1 - k, 3));
    burst(ctx, tap(0.07), 'bandpass', 2600, 900, 0.16 * volume);
    burst(ctx, tap(0.12), 'lowpass', 240, 90, 0.6 * volume);
  } catch {
    // no audio device, or audio blocked: the game is complete without it
  }
}
