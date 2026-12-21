// Original backing track for the videos, synthesized from scratch so there is no licence or copyright claim.
// The tempo is adjusted so the big number (the "reveal") lands exactly on a downbeat.
const SR = 44100;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Four moods; each video always gets the same one. Chords are MIDI notes, one chord per bar.
const MOODS = [
  { bass: [45, 41, 48, 43], chords: [[57, 60, 64, 67], [57, 60, 65, 69], [55, 60, 64, 71], [55, 59, 62, 69]] },
  { bass: [41, 43, 40, 45], chords: [[57, 60, 64, 69], [59, 62, 67, 69], [55, 59, 64, 67], [57, 60, 64, 71]] },
  { bass: [43, 38, 40, 48], chords: [[59, 62, 66, 69], [57, 62, 66, 69], [55, 59, 64, 71], [55, 60, 64, 67]] },
  { bass: [38, 46, 41, 48], chords: [[57, 60, 65, 69], [58, 62, 65, 69], [57, 60, 65, 72], [55, 60, 64, 67]] },
];

export function pickMood(id) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % MOODS.length;
}

/** Returns a 16-bit stereo WAV buffer of `length` seconds whose drop is at `reveal` seconds. */
export function makeTrack({ length, reveal, mood = 0 }) {
  const { bass, chords } = MOODS[mood];
  const bars = Math.max(2, Math.round(reveal * 108 / 240)); // whole bars before the reveal, near 108 BPM
  const bar = reveal / bars, beat = bar / 4, step = beat / 4;
  const n = Math.ceil(length * SR);
  const L = new Float32Array(n), R = new Float32Array(n); // music
  const DL = new Float32Array(n), DR = new Float32Array(n); // drums
  const duck = new Float32Array(n).fill(1);
  let seed = 7;
  const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  const add = (l, r, t, dur, pan, fn) => {
    const s = Math.round(t * SR), e = Math.min(n, s + Math.round(dur * SR));
    const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
    for (let i = Math.max(0, s); i < e; i++) { const v = fn((i - s) / SR); l[i] += v * gl; r[i] += v * gr; }
  };
  const TAU = 2 * Math.PI;

  const kick = (t) => {
    add(DL, DR, t, 0.32, 0, (x) => 0.95 * Math.sin(TAU * (48 * x + 6 * (1 - Math.exp(-x * 28)))) * Math.exp(-x * 11) * Math.min(1, x * 900));
    const s = Math.round(t * SR), len = Math.round(beat * 0.8 * SR);
    for (let i = s; i < Math.min(n, s + len); i++) duck[i] = Math.min(duck[i], 0.45 + 0.55 * ((i - s) / len));
  };
  const clap = (t) => { let lp = 0; add(DL, DR, t, 0.2, 0.05, (x) => {
    const w = noise(); lp += 0.35 * (w - lp);
    const flam = x < 0.024 ? Math.exp(-(x % 0.012) * 200) : Math.exp(-(x - 0.024) * 24);
    return 0.42 * (w - lp) * flam; }); };
  const hat = (t, g) => { let p = 0; add(DL, DR, t, 0.06, 0.3, (x) => { const w = noise(), v = w - p; p = w; return g * v * Math.exp(-x * 75); }); };
  // Warm electric-piano pluck: sine modulated by a decaying sine.
  const pluck = (t, m, g, dur, pan) => { const f = hz(m); add(L, R, t, dur, pan, (x) =>
    g * Math.sin(TAU * f * x + 1.5 * Math.exp(-x * 9) * Math.sin(TAU * 2 * f * x)) * Math.exp(-x * 3.2) * Math.min(1, x * 250) * Math.min(1, (dur - x) * 40)); };
  const pad = (t, m, g, dur, pan) => { const f = hz(m); add(L, R, t, dur + 0.12, pan, (x) =>
    g * (Math.sin(TAU * f * 1.002 * x) + Math.sin(TAU * f * 0.998 * x) + 0.3 * Math.sin(TAU * 2 * f * x)) * Math.min(1, x * 8) * Math.min(1, Math.max(0, dur + 0.12 - x) * 8)); };
  // Phone speakers barely play bass, so the weight of the track is in the piano and the bass has overtones.
  const sub = (t, m, dur) => { const f = hz(m); add(L, R, t, dur, 0, (x) =>
    0.15 * Math.tanh(1.6 * Math.sin(TAU * f * x) + 0.9 * Math.sin(TAU * 2 * f * x)) * Math.min(1, x * 200) * Math.min(1, (dur - x) * 50)); };

  const totalBars = Math.ceil(length / bar);
  for (let b = 0; b < totalBars; b++) {
    const t0 = b * bar, after = b >= bars, last = b === bars - 1;
    const c = chords[(b - bars + 400) % 4], root = bass[(b - bars + 400) % 4];
    c.forEach((m, i) => pad(t0, m, after ? 0.045 : 0.034, bar, i * 0.4 - 0.6));
    for (const s of [0, 3, 6, 10, 12]) c.forEach((m, i) => pluck(t0 + s * step + i * 0.006, m, s ? 0.12 : 0.16, 0.9, i * 0.3 - 0.45));
    // Melody on top: chord tones an octave up.
    [[2, 3], [5, 2], [8, 1], [11, 2], [14, 3]].forEach(([s, k]) => pluck(t0 + s * step, c[k] + 12, after ? 0.22 : 0.15, 0.7, s % 4 ? 0.35 : -0.35));
    for (const [s, d] of [[0, 3], [3, 3], [6, 3], [10, 2], [12, 3]]) if (b > 0 || after) sub(t0 + s * step, root - (root > 43 ? 12 : 0), d * step);
    for (let q = 0; q < 4; q++) {
      if (!(last && q === 3)) kick(t0 + q * beat); // a beat of air right before the drop
      if (q % 2 && (b > 0 || after)) clap(t0 + q * beat);
    }
    for (let s = 0; s < 16; s++) hat(t0 + s * step, s % 4 === 2 ? 0.24 : 0.09);
  }
  // Riser into the reveal, then a soft cymbal and a bright chord on it.
  let lp = 0;
  add(DL, DR, reveal - bar, bar, 0, (x) => { const k = x / bar; lp += (0.03 + 0.5 * k * k) * (noise() - lp); return 0.2 * k * k * lp; });
  let p = 0;
  add(DL, DR, reveal, 1.8, -0.1, (x) => { const w = noise(), v = w - p; p = w; return 0.16 * v * Math.exp(-x * 2.6); });
  chords[0].forEach((m, i) => pluck(reveal + i * 0.03, m + 24, 0.09, 1.6, i * 0.4 - 0.6));

  // Ping-pong echo on the music, ducking under the kick, soft limiting and fades.
  const d = Math.round(3 * step * SR), pcm = Buffer.alloc(44 + n * 4);
  for (let i = d; i < n; i++) { const l = L[i - d], r = R[i - d]; L[i] += 0.24 * r; R[i] += 0.24 * l; }
  for (let i = 0; i < n; i++) {
    const t = i / SR, fade = Math.min(1, t / 0.02) * Math.min(1, Math.max(0, length - t) / 0.9);
    const out = (m, dr) => Math.round(32000 * fade * Math.tanh(0.9 * (m * duck[i] + dr * 0.75)));
    pcm.writeInt16LE(out(L[i], DL[i]), 44 + i * 4);
    pcm.writeInt16LE(out(R[i], DR[i]), 46 + i * 4);
  }
  pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + n * 4, 4); pcm.write('WAVEfmt ', 8);
  pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22);
  pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34);
  pcm.write('data', 36); pcm.writeUInt32LE(n * 4, 40);
  return pcm;
}
