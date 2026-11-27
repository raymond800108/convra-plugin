// Checks for generated takes before any finishing work:
//   lineCoverage — was every script line actually spoken? (brand names must match exactly)
//   pitchDrift   — does one take's voice sit higher/lower than the others?
//   medianPitchHz — the voice's median pitch, measured with ffmpeg + autocorrelation.
import { spawn } from "node:child_process";
import { tokens, tokensWithRaw } from "./timing.mjs";

function lcsLen(a, b) {
  const prev = new Uint16Array(b.length + 1);
  const cur = new Uint16Array(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev.set(cur);
  }
  return prev[b.length];
}

/** Heard tokens with their original (unfolded) text, kept in step token by token. */
function heard(words) {
  return words.flatMap((w) => tokensWithRaw(w.text));
}

/**
 * For each script line: the best-matching stretch of the transcript, its score
 * (share of the line's tokens found in order) and whether it counts as spoken.
 * A Latin word in the line (usually a brand or product name) must be heard
 * exactly; otherwise the line is not found, however high the score.
 */
export function lineCoverage(lines, words, { minScore = 0.8 } = {}) {
  const h = heard(words);
  const ht = h.map((x) => x.tok);
  return lines.map((l) => {
    const lt = tokens(l.text);
    if (!lt.length) return { id: l.id, found: true, best: "", score: 1 };
    let bestScore = 0;
    let bestAt = [0, 0];
    const maxW = Math.ceil(lt.length * 1.5);
    for (let i = 0; i < ht.length; i++) {
      for (let w = Math.max(1, Math.floor(lt.length * 0.6)); w <= maxW && i + w <= ht.length; w++) {
        const s = lcsLen(lt, ht.slice(i, i + w)) / lt.length;
        if (s > bestScore + 1e-9) { bestScore = s; bestAt = [i, i + w]; }
      }
    }
    const window = ht.slice(bestAt[0], bestAt[1]);
    const latinOk = lt.filter((t) => /^[a-z0-9]+$/.test(t)).every((t) => window.includes(t));
    const best = h.slice(bestAt[0], bestAt[1]).map((x) => x.raw).join("");
    const score = Math.round(bestScore * 100) / 100;
    return { id: l.id, found: score >= minScore && latinOk, best, score };
  });
}

/** Median of the takes is the reference; factor = ref / take. Outside ×0.93–×1.08 needs a regenerate, not a stretch. */
export function pitchDrift(medianHz, { lo = 0.93, hi = 1.08 } = {}) {
  const sorted = [...medianHz].sort((a, b) => a - b);
  const mid = sorted.length / 2;
  const refHz = sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2;
  const factors = medianHz.map((hz) => Math.round((refHz / hz) * 1000) / 1000);
  const outOfRange = factors.map((f, i) => (f < lo || f > hi ? i : -1)).filter((i) => i >= 0);
  return { refHz, factors, outOfRange };
}

function pcm(file, rate) {
  return new Promise((resolve, reject) => {
    const p = spawn("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", String(rate), "-f", "f32le", "-"]);
    const chunks = [];
    p.stdout.on("data", (d) => chunks.push(d));
    p.on("error", reject);
    p.on("close", (code) => {
      if (code !== 0) return reject(new Error(`ffmpeg could not read ${file}`));
      const b = Buffer.concat(chunks);
      resolve(new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4)));
    });
  });
}

/** Median fundamental of the voiced frames (70–400 Hz), autocorrelation per 40 ms frame. */
export async function medianPitchHz(file) {
  const rate = 16000;
  const x = await pcm(file, rate);
  const frame = 640;
  const minLag = Math.floor(rate / 400);
  const maxLag = Math.ceil(rate / 70);
  const found = [];
  for (let s = 0; s + frame + maxLag < x.length; s += frame / 2) {
    let energy = 0;
    for (let i = 0; i < frame; i++) energy += x[s + i] * x[s + i];
    if (energy / frame < 1e-4) continue;
    const corr = new Float64Array(maxLag + 2);
    let best = 0;
    for (let lag = minLag; lag <= maxLag + 1; lag++) {
      let c = 0;
      for (let i = 0; i < frame; i++) c += x[s + i] * x[s + i + lag];
      corr[lag] = c;
      if (c > best) best = c;
    }
    if (best / energy < 0.5) continue;
    // the EARLIEST strong peak is the period; later ones are its multiples (octave errors)
    for (let lag = minLag + 1; lag <= maxLag; lag++) {
      if (corr[lag] >= 0.9 * best && corr[lag] >= corr[lag - 1] && corr[lag] >= corr[lag + 1]) {
        found.push(rate / lag);
        break;
      }
    }
  }
  if (!found.length) return NaN;
  found.sort((a, b) => a - b);
  return Math.round(found[Math.floor(found.length / 2)] * 10) / 10;
}
