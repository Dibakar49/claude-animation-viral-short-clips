// Synthesizes a deterministic 16-bit mono WAV SFX kit (whoosh, pop, tick, bass, pad,
// plus V2 riser, stamp, click, subdrop, ambience_room) — zero external assets.
// Adapted from claude-remotion-skill (MIT) with seeded PRNG for 100% deterministic output.
// Usage: node scripts/gen_sfx.mjs [out_dir]
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const SR = Number(process.env.SR || 48000);
const OUT = process.argv[2] || process.env.OUT_DIR || join(process.cwd(), "public", "sfx");
mkdirSync(OUT, { recursive: true });

let seed = 42197;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

function wav(samples) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  return buf;
}

const secs = (s) => Math.round(s * SR);

// whoosh — filtered noise burst, swelling then decaying
{
  const N = secs(0.4);
  const out = new Float32Array(N);
  let lp = 0;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const env = Math.sin(Math.PI * Math.pow(t, 0.7)) ** 2;
    const cutoff = 0.05 + 0.25 * Math.sin(Math.PI * t);
    lp += cutoff * ((rand() * 2 - 1) - lp);
    out[i] = lp * env * 0.9;
  }
  writeFileSync(join(OUT, "whoosh.wav"), wav(out));
}

// pop — quick pitch-dropping sine
{
  const N = secs(0.14);
  const out = new Float32Array(N);
  let phase = 0;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const f = 700 - 380 * t;
    phase += (2 * Math.PI * f) / SR;
    out[i] = Math.sin(phase) * Math.exp(-t * 9) * 0.8;
  }
  writeFileSync(join(OUT, "pop.wav"), wav(out));
}

// tick — tiny high blip (great for Counter2D ticks)
{
  const N = secs(0.05);
  const out = new Float32Array(N);
  let phase = 0;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    phase += (2 * Math.PI * 1900) / SR;
    out[i] = Math.sin(phase) * Math.exp(-t * 14) * 0.5;
  }
  writeFileSync(join(OUT, "tick.wav"), wav(out));
}

// bass — low sine impact thump
{
  const N = secs(0.45);
  const out = new Float32Array(N);
  let phase = 0;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const f = 85 - 25 * t;
    phase += (2 * Math.PI * f) / SR;
    out[i] = Math.sin(phase) * Math.exp(-t * 6) * 0.95;
  }
  writeFileSync(join(OUT, "bass.wav"), wav(out));
}

// V2: riser — upward filtered sweep for suspense/reveal buildup (0.9 s)
{
  const N = secs(0.9);
  const out = new Float32Array(N);
  let lp = 0;
  let phase = 0;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const env = Math.pow(t, 1.8) * (t > 0.94 ? (1 - t) / 0.06 : 1);
    const cutoff = 0.02 + 0.35 * t * t;
    lp += cutoff * ((rand() * 2 - 1) - lp);
    const f = 140 + 520 * t * t;
    phase += (2 * Math.PI * f) / SR;
    out[i] = (lp * 0.65 + Math.sin(phase) * 0.25) * env * 0.85;
  }
  writeFileSync(join(OUT, "riser.wav"), wav(out));
}

// V2: stamp — crisp documentary stamp/card slam (0.22 s)
{
  const N = secs(0.22);
  const out = new Float32Array(N);
  let phase = 0;
  let lp = 0;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const f = 150 - 95 * t;
    phase += (2 * Math.PI * f) / SR;
    lp += 0.28 * ((rand() * 2 - 1) - lp);
    const thump = Math.sin(phase) * Math.exp(-t * 11) * 0.85;
    const slap = lp * Math.exp(-t * 26) * 0.65;
    out[i] = thump + slap;
  }
  writeFileSync(join(OUT, "stamp.wav"), wav(out));
}

// V2: click — crisp UI/camera shutter click (0.04 s)
{
  const N = secs(0.04);
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const noise = (rand() * 2 - 1) * Math.exp(-t * 32);
    const ping = Math.sin(2 * Math.PI * 2600 * (i / SR)) * Math.exp(-t * 24);
    out[i] = (noise * 0.6 + ping * 0.4) * 0.7;
  }
  writeFileSync(join(OUT, "click.wav"), wav(out));
}

// V2: subdrop — cinematic climax sub-bass drop (0.8 s)
{
  const N = secs(0.8);
  const out = new Float32Array(N);
  let phase = 0;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const f = 92 * Math.pow(0.38, t);
    phase += (2 * Math.PI * f) / SR;
    out[i] = Math.sin(phase) * Math.exp(-t * 3.8) * 0.95;
  }
  writeFileSync(join(OUT, "subdrop.wav"), wav(out));
}

// V2: ambience_room — subtle deterministic warm room tone bed (8.0 s)
{
  const DUR = 8.0;
  const N = secs(DUR);
  const out = new Float32Array(N);
  let lp1 = 0;
  let lp2 = 0;
  for (let i = 0; i < N; i++) {
    const n = rand() * 2 - 1;
    lp1 += 0.015 * (n - lp1);
    lp2 += 0.008 * (lp1 - lp2);
    const t = i / SR;
    const fade = Math.min(1, t / 0.5) * Math.min(1, (DUR - t) / 0.5);
    out[i] = lp2 * 0.16 * fade;
  }
  writeFileSync(join(OUT, "ambience_room.wav"), wav(out));
}

// pad — warm detuned A-major drone (seeded phase)
{
  const DUR = 16.0;
  const N = secs(DUR);
  const out = new Float32Array(N);
  const freqs = [110, 164.81, 220, 277.18];
  const detune = 1.0015;
  for (const f of freqs) {
    for (const d of [f / detune, f * detune]) {
      let phase = rand() * Math.PI * 2;
      for (let i = 0; i < N; i++) {
        phase += (2 * Math.PI * d) / SR;
        out[i] += Math.sin(phase);
      }
    }
  }
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const attack = Math.min(1, t / 1.6);
    const release = Math.min(1, (DUR - t) / 2.2);
    const trem = 1 - 0.18 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.13 * t));
    out[i] *= (0.5 / (freqs.length * 2)) * attack * release * trem;
  }
  writeFileSync(join(OUT, "pad.wav"), wav(out));
}

console.log("Deterministic V2 SFX kit (10 WAVs) written to", OUT);
