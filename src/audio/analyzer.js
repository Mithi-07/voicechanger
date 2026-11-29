import { PitchDetector } from "pitchy";

const SIZE = 2048;      // analysis window (samples)
const HOP = 1024;       // step between windows
const SILENCE_DB = -50; // frames quieter than this are ignored

const toDb = (x) => 20 * Math.log10(Math.max(x, 1e-8));

function percentile(sorted, p) {
  return sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))];
}

// Small in-place radix-2 FFT (length must be a power of 2)
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

const hann = Float32Array.from(
  { length: SIZE },
  (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (SIZE - 1))
);

// Brightness: the "centre of mass" of the spectrum, in Hz
function spectralCentroid(frame, sampleRate, re, im) {
  for (let i = 0; i < SIZE; i++) {
    re[i] = frame[i] * hann[i];
    im[i] = 0;
  }
  fft(re, im);
  let num = 0, den = 0;
  for (let k = 1; k < SIZE / 2; k++) {
    const mag = Math.hypot(re[k], im[k]);
    num += k * mag;
    den += mag;
  }
  return den ? (num / den) * (sampleRate / SIZE) : 0;
}

// Rough syllables per second: count energy peaks in the loudness envelope
function estimateSyllableRate(envelope, activeFrames, hopSec) {
  const smooth = envelope.map((_, i) => {
    const a = envelope[i - 1] ?? envelope[i];
    const b = envelope[i + 1] ?? envelope[i];
    return (a + envelope[i] + b) / 3;
  });
  const nonZero = smooth.filter((v) => v > 0).sort((a, b) => a - b);
  if (!nonZero.length || !activeFrames) return null;
  const threshold = nonZero[nonZero.length >> 1] * 0.6;
  let peaks = 0, last = -10;
  for (let i = 1; i < smooth.length - 1; i++) {
    if (smooth[i] > threshold && smooth[i] > smooth[i - 1] &&
        smooth[i] >= smooth[i + 1] && i - last >= 5) {
      peaks++;
      last = i;
    }
  }
  return peaks / (activeFrames * hopSec);
}

export function analyze(buffer) {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const detector = PitchDetector.forFloat32Array(SIZE);
  const re = new Float32Array(SIZE);
  const im = new Float32Array(SIZE);

  const f0s = [], levels = [], centroids = [], envelope = [];

  for (let i = 0; i + SIZE <= data.length; i += HOP) {
    const frame = data.subarray(i, i + SIZE);
    let sum = 0;
    for (let j = 0; j < SIZE; j++) sum += frame[j] * frame[j];
    const rms = Math.sqrt(sum / SIZE);
    const db = toDb(rms);

    if (db <= SILENCE_DB) {
      envelope.push(0);
      continue;
    }
    envelope.push(rms);
    levels.push(db);

    const [pitch, clarity] = detector.findPitch(frame, sr);
    if (clarity > 0.9 && pitch > 70 && pitch < 450) {
      f0s.push(pitch);
      centroids.push(spectralCentroid(frame, sr, re, im));
    }
  }

  if (f0s.length < 5) return { hasVoice: false };

  f0s.sort((a, b) => a - b);
  levels.sort((a, b) => a - b);

  return {
    hasVoice: true,
    duration: buffer.duration,
    medianF0: Math.round(percentile(f0s, 0.5)),
    f0Low: Math.round(percentile(f0s, 0.1)),
    f0High: Math.round(percentile(f0s, 0.9)),
    loudnessDb: Math.round(levels.reduce((a, b) => a + b, 0) / levels.length),
    dynamicRangeDb: Math.round(percentile(levels, 0.95) - percentile(levels, 0.1)),
    brightnessHz: Math.round(centroids.reduce((a, b) => a + b, 0) / centroids.length),
    syllablesPerSec: estimateSyllableRate(envelope, levels.length, HOP / sr),
  };
}

// Used later by the options panel: "-2 semitones on 120 Hz -> about 107 Hz"
export const shiftedPitch = (hz, semitones) => Math.round(hz * 2 ** (semitones / 12));