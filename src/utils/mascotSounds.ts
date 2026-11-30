// Lightweight zero-asset Web Audio synthesizer for playful mascot giggles, jelly boings & cartoon drama chirps.
// Only runs on browser interactions when unmuted and outside calm/reduced-motion mode.

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  startTime: number,
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType = 'sine',
  peakGain = 0.065
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.02, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.01);
}

function playSteamHiss(ctx: AudioContext, startTime: number, duration = 0.26, peakGain = 0.032) {
  const frameCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2800, startTime);
  filter.frequency.exponentialRampToValueAtTime(1350, startTime + duration);
  filter.Q.setValueAtTime(2.2, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0005, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  noise.start(startTime);
  noise.stop(startTime + duration + 0.01);
}

function playFilteredGrumble(
  ctx: AudioContext,
  startTime: number,
  freqStart: number,
  freqEnd: number,
  duration: number,
  peakGain = 0.036
) {
  const osc = ctx.createOscillator();
  const lowpass = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freqStart, startTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(55, freqEnd), startTime + duration);

  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(480, startTime);
  lowpass.Q.setValueAtTime(1.4, startTime);

  gain.gain.setValueAtTime(0.0008, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.022);
  gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

  osc.connect(lowpass);
  lowpass.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.01);
}

export function playMascotSound(kind: 'giggle' | 'drama' | 'boop' | 'spin' | 'grumpy'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    if (kind === 'giggle') {
      // Cute 3-chirp "he-he-he!" bouncy notes
      playTone(ctx, now, 520, 680, 0.085, 'sine', 0.06);
      playTone(ctx, now + 0.095, 620, 820, 0.085, 'sine', 0.06);
      playTone(ctx, now + 0.19, 720, 960, 0.11, 'triangle', 0.055);
    } else if (kind === 'boop') {
      // Rubbery jelly jiggle boop
      playTone(ctx, now, 310, 560, 0.13, 'sine', 0.065);
    } else if (kind === 'drama') {
      // Comical cartoon "waaah-nope!" two-note descending buzz
      playTone(ctx, now, 410, 270, 0.16, 'triangle', 0.065);
      playTone(ctx, now + 0.17, 290, 165, 0.24, 'sawtooth', 0.035);
    } else if (kind === 'grumpy') {
      // Subtle steam-puff "pssshh" + low muffled grumpy murmur when Tomy turns tomato-red angry
      playSteamHiss(ctx, now, 0.26, 0.03);
      playFilteredGrumble(ctx, now + 0.03, 195, 128, 0.22, 0.036);
    } else if (kind === 'spin') {
      // Sparkling helicopter spin ascending trill
      playTone(ctx, now, 440, 660, 0.07, 'sine', 0.05);
      playTone(ctx, now + 0.075, 587, 880, 0.07, 'sine', 0.05);
      playTone(ctx, now + 0.15, 784, 1175, 0.12, 'triangle', 0.05);
    }
  } catch {
    // Ignore autoplay or audio context blocks gracefully
  }
}
