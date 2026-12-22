// The two sounds the packet makes, synthesised so there is nothing to download:
// vinyl coming off paper, and a sticker being pressed down. Only ever played in
// answer to something the player did.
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

export function playSound(kind: 'peel' | 'slap', volume = 1) {
  // Browsers refuse audio before a gesture, and log an error for trying.
  const active = (navigator as { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (active && !active.hasBeenActive) return;
  try {
    context ??= new AudioContext();
    const ctx = context;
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
