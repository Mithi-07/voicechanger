import { processOffline } from "@soundtouchjs/audio-worklet";
import processorUrl from "@soundtouchjs/audio-worklet/processor?url";

export const RANGES = {
  pitch:       [-12, 12],  // semitones
  tempo:       [0.8, 1.2], // speed multiplier, pitch unchanged
  bass:        [-12, 12],  // dB, low shelf @ 120 Hz
  warmth:      [-12, 12],  // dB, peaking @ 300 Hz
  presence:    [-12, 12],  // dB, peaking @ 3 kHz
  brightness:  [-12, 12],  // dB, high shelf @ 8 kHz
  compression: [0, 1],
  reverb:      [0, 1],
  gain:        [-12, 12],  // dB
};

export const NEUTRAL = {
  pitch: 0, tempo: 1, bass: 0, warmth: 0, presence: 0,
  brightness: 0, compression: 0, reverb: 0, gain: 0,
};

// Keeps every value inside its slider range (also protects against bad saved presets)
export function clampParams(raw = {}) {
  const out = {};
  for (const [key, [min, max]] of Object.entries(RANGES)) {
    const v = Number(raw[key]);
    out[key] = Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : NEUTRAL[key];
  }
  return out;
}

// Pitch (semitones) and tempo (speed, pitch unchanged) via SoundTouch.
// Output keeps the input's channel count and sample rate.
function shiftPitchTempo(buffer, semitones, tempo) {
  return processOffline({
    input: buffer,
    processorUrl,
    pitchSemitones: semitones,
    playbackRate: tempo,
  });
}

// Simple synthetic room: decaying noise
function makeImpulse(ctx, seconds = 1.2, decay = 3) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return ir;
}

export async function render(buffer, rawParams) {
  const p = clampParams(rawParams);

  let src = buffer;
  if (p.pitch !== 0 || p.tempo !== 1) src = await shiftPitchTempo(buffer, p.pitch, p.tempo);

  const sr = src.sampleRate;
  const tail = p.reverb > 0 ? 1.5 : 0;
  const ctx = new OfflineAudioContext(2, Math.ceil(src.length + tail * sr), sr);

  const source = ctx.createBufferSource();
  source.buffer = src;

  const eq = (type, freq, gain, q = 1) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = Math.min(freq, sr * 0.45);
    f.gain.value = gain;
    f.Q.value = q;
    return f;
  };
  const chain = [
    eq("lowshelf", 120, p.bass),
    eq("peaking", 300, p.warmth, 0.9),
    eq("peaking", 3000, p.presence, 1),
    eq("highshelf", 8000, p.brightness),
  ];

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12 - 24 * p.compression;
  comp.ratio.value = 1 + 5 * p.compression;   // 1:1 = no compression
  comp.knee.value = 12;
  comp.attack.value = 0.01;
  comp.release.value = 0.25;
  const makeup = ctx.createGain();
  makeup.gain.value = 10 ** ((p.compression * 4) / 20);

  const master = ctx.createGain();
  master.gain.value = 10 ** (p.gain / 20);

  let node = source;
  for (const f of [...chain, comp, makeup]) {
    node.connect(f);
    node = f;
  }
  node.connect(master); // dry path

  if (p.reverb > 0) {
    const conv = ctx.createConvolver();
    conv.buffer = makeImpulse(ctx);
    const wet = ctx.createGain();
    wet.gain.value = p.reverb * 0.5;
    node.connect(conv);
    conv.connect(wet);
    wet.connect(master);
  }

  master.connect(ctx.destination);
  source.start();
  return ctx.startRendering();
}