// Pure helpers for the convra plugin's prepare.mjs and render.mjs.
// No dependencies: Node 22 and ffmpeg are all the customer installs.

import { spawn } from "node:child_process";
import path from "node:path";

/** Spans from ffmpeg `silencedetect` stderr. A silence still open at the end
 *  of the file closes at the take's length. */
export function parseSilences(stderr, durationSec) {
  const out = [];
  let open = null;
  for (const line of String(stderr).split(/\r?\n/)) {
    const s = line.match(/silence_start:\s*(-?[\d.]+)/);
    if (s) {
      open = Math.max(0, Number(s[1]));
      continue;
    }
    const e = line.match(/silence_end:\s*([\d.]+)/);
    if (e && open !== null) {
      out.push({ start: open, end: Number(e[1]) });
      open = null;
    }
  }
  if (open !== null && durationSec > open) out.push({ start: open, end: durationSec });
  return out;
}

/** HyperFrames writes a flat [{text,start,end,id}]; accept {words:[...]} too. */
export function toWords(transcript) {
  const list = Array.isArray(transcript) ? transcript : Array.isArray(transcript?.words) ? transcript.words : [];
  return list
    .map((w) => ({ text: String(w?.text ?? "").trim(), start: Number(w?.start), end: Number(w?.end) }))
    .filter((w) => w.text && Number.isFinite(w.start) && Number.isFinite(w.end) && w.end >= w.start);
}

/** 1080×1920 from any source: landscape is centre-cropped (the speaker is
 *  almost always centred), vertical is scaled and padded if it is not 9:16. */
export function frameFilter(width, height) {
  if (width / height > 9 / 16 + 0.01) {
    return "scale=-2:1920,crop=1080:1920,setsar=1";
  }
  return "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1";
}

const n = (x) => String(Math.round(x * 1e6) / 1e6);
const FADE = 0.015;

/** ffmpeg arguments that cut `input` down to `keep` in one pass.
 *
 *  Video: convert to constant `fps`, then select whole frames by time — the
 *  server put every span edge on the same frame grid, so frame counts are
 *  exact and the cut timeline matches its captions. Audio: each span trimmed
 *  sample-accurately with a 15 ms fade at both ends so joins do not click,
 *  then concatenated. No crossfade overlap: output length == Σ keep. */
export function cutArgs({ input, output, keep, fps, width, height }) {
  if (!Number.isInteger(fps) || fps < 1 || fps > 120) throw new Error(`bad fps ${fps}`);
  // Whole frames by index on the fps grid. Selecting by rounded seconds added
  // or dropped a frame per span depending on how k/fps rounded, and the
  // drift accumulated against the sample-exact audio at every join.
  const ranges = keep.map((s) => frameRange(s, fps)).filter(([a, b]) => b > a);
  if (!ranges.length) throw new Error("nothing to keep");
  const select = ranges.map(([a, b]) => `between(n,${a},${b - 1})`).join("+");
  const video = `[0:v]setpts=PTS-STARTPTS,fps=${fps},select='${select}',setpts=N/${fps}/TB,${frameFilter(width, height)}[v]`;

  // Audio trimmed to the same frame boundaries, sample-accurate.
  const parts = [];
  const labels = ranges.map((_, i) => `a${i}`);
  parts.push(
    ranges.length > 1
      ? `[0:a]aresample=48000,asetpts=PTS-STARTPTS,asplit=${ranges.length}${labels.map((l) => `[${l}]`).join("")}`
      : `[0:a]aresample=48000,asetpts=PTS-STARTPTS[a0]`,
  );
  ranges.forEach(([a, b], i) => {
    const start = a / fps;
    const len = (b - a) / fps;
    const fade = Math.min(FADE, len / 4);
    parts.push(
      `[a${i}]atrim=start=${n(start)}:end=${n(b / fps)},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=${n(fade)},afade=t=out:st=${n(len - fade)}:d=${n(fade)}[b${i}]`,
    );
  });
  parts.push(`${ranges.map((_, i) => `[b${i}]`).join("")}concat=n=${ranges.length}:v=0:a=1[a]`);

  return [
    "-v", "error", "-y", "-i", input,
    "-filter_complex", [video, ...parts].join(";"),
    "-map", "[v]", "-map", "[a]",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
    output,
  ];
}

/** Run a command; resolve with {code, stdout, stderr}. Never rejects. */
export function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { ...opts, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    p.stdout.on("data", (d) => (stdout += d));
    p.stderr.on("data", (d) => (stderr += d));
    p.on("error", (e) => resolve({ code: -1, stdout, stderr: String(e) }));
    p.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

/** What the customer still has to install. Node itself is already running. */
export async function checkEnv() {
  const missing = [];
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 22) missing.push(`Node 22+(現在是 ${process.versions.node})`);
  for (const bin of ["ffmpeg", "ffprobe"]) {
    const r = await run(bin, ["-version"]);
    if (r.code !== 0) missing.push(bin);
  }
  return { ok: missing.length === 0, missing };
}

/** Width, height, duration of the first video stream. */
export async function probe(file) {
  const r = await run("ffprobe", [
    "-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height:format=duration", "-of", "json", file,
  ]);
  if (r.code !== 0) throw new Error(`ffprobe failed: ${r.stderr.slice(-300)}`);
  const j = JSON.parse(r.stdout);
  const s = j.streams?.[0] ?? {};
  return { width: Number(s.width), height: Number(s.height), durationSec: Number(j.format?.duration) };
}

/** Where render.mjs may download from: Convra's own hosts (the bundle is a
 *  signed R2 URL, the font is on studio.convra.net), or this machine for tests. */
export function isAllowedUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  const h = u.hostname;
  if (u.protocol === "https:") {
    // Convra's site and our bucket's signed URLs. Nothing else: a bundle
    // from anywhere else is not ours, whatever the agent was told.
    return h === "convra.net" || h.endsWith(".convra.net") || /^([a-z0-9-]+\.)?[a-z0-9]+\.r2\.cloudflarestorage\.com$/.test(h);
  }
  return u.protocol === "http:" && (h === "localhost" || h === "127.0.0.1");
}

/** Frame indices [a, b) of a span on the fps grid. */
export function frameRange(span, fps) {
  return [Math.round(span.start * fps), Math.round(span.end * fps)];
}

/** How many video frames a cut to `keep` must have. */
export function expectedFrames(keep, fps) {
  return keep.reduce((n, s) => {
    const [a, b] = frameRange(s, fps);
    return n + Math.max(0, b - a);
  }, 0);
}

/** `root/rel`, or null when `rel` could land anywhere outside `root`. The
 *  bundle comes over the network: treat its paths like any untrusted input. */
export function safeJoin(root, rel) {
  if (typeof rel !== "string" || !rel || rel.includes("\\") || rel.startsWith("/")) return null;
  const parts = rel.split("/");
  if (parts.some((p) => !p || p === "." || p === ".." || !/^[A-Za-z0-9._-]+$/.test(p))) return null;
  const abs = path.resolve(root, rel);
  const back = path.relative(path.resolve(root), abs);
  return back && !back.startsWith("..") && !path.isAbsolute(back) ? abs : null;
}

/** The cut has the right number of frames. Interior joins are exact; only
 *  ffmpeg's fps converter may withhold the source's very last frame when a
 *  span ends at the end of the file — one frame short, never more, never long. */
export function framesMatch(got, keep, fps) {
  const want = expectedFrames(keep, fps);
  return got === want || got === want - 1;
}

/** ffmpeg arguments that put the speech, the music bed (ducked under the
 *  speech) and the sound effects into one track of exactly `total` seconds.
 *  `speech` and the files are absolute paths; `audio` comes from the bundle
 *  and has been checked by checkAudio(). */
export function mixArgs({ speech, total, audio, root, output }) {
  const T = n(total);
  const ins = ["-i", speech, "-ss", n(audio.music.offset), "-t", n(total + 0.5), "-i", path.join(root, audio.music.path)];
  const fc = [
    "[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit[vo][sc]",
    `[1:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${n(audio.music.volume)},afade=t=in:d=0.3,afade=t=out:st=${n(Math.max(0, total - 1.2))}:d=1.2[bed0]`,
    "[bed0][sc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=250[bed]",
  ];
  const mix = ["[vo]", "[bed]"];
  audio.sfx.forEach((s, i) => {
    const k = i + 2;
    const ms = Math.round(s.at * 1000);
    ins.push("-i", path.join(root, s.path));
    fc.push(`[${k}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${n(s.volume)},adelay=${ms}|${ms}[s${k}]`);
    mix.push(`[s${k}]`);
  });
  fc.push(`${mix.join("")}amix=inputs=${mix.length}:normalize=0:duration=first,atrim=0:${T},apad=whole_dur=${T}[out]`);
  return ["-v", "error", "-y", ...ins, "-filter_complex", fc.join(";"), "-map", "[out]", "-c:a", "pcm_s16le", output];
}

/** The bundle's audio block is safe to hand to ffmpeg: known paths, sane numbers. */
export function checkAudio(audio, root) {
  if (!audio) return true;
  const okNum = (v, a, b) => typeof v === "number" && Number.isFinite(v) && v >= a && v <= b;
  if (!audio.music || !safeJoin(root, audio.music.path) || !okNum(audio.music.offset, 0, 600) || !okNum(audio.music.volume, 0, 1)) return false;
  if (!Array.isArray(audio.sfx) || audio.sfx.length > 300) return false;
  if (!okNum(audio.loudness ?? -14, -30, -8)) return false;
  return audio.sfx.every((s) => s && safeJoin(root, s.path) && okNum(s.at, 0, 3600) && okNum(s.volume, 0, 1));
}

/** Silent render + mix → IG file: loudness-normalised, H.264 Main, faststart. */
export function exportArgs({ video, mix, output, loudness, measured }) {
  const ln = measured
    ? `loudnorm=I=${loudness}:TP=-1.5:LRA=11:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true`
    : `loudnorm=I=${loudness}:TP=-1.5:LRA=11`;
  return ["-v", "error", "-y", "-i", video, "-i", mix, "-map", "0:v:0", "-map", "1:a:0", "-af", ln,
    "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium",
    "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-movflags", "+faststart", "-shortest", output];
}

/** Whisper smears words into a measured silence from both sides. A word
 *  that starts right at its beginning (within `maxTail`) and runs straight on
 *  from the word before (within `chain`) is the dragged tail of the phrase
 *  before it, and stays. Any other word "inside" was said after the silence:
 *  move it to the silence's end, squeezed (60 ms each) so later words barely
 *  shift. Words stay in order and never overlap. */
export function unsmear(words, silences, { minSilence = 0.3, squeeze = 0.06, chain = 0.12, maxTail = 0.2 } = {}) {
  const out = words.map((w) => ({ ...w }));
  for (const s of silences) {
    if (s.end - s.start < minSilence) continue;
    let t = s.end;
    let tail = true;
    let last = -1; // index of the last word moved out of this silence
    out.forEach((w, i) => {
      if (w.start < s.start || w.start >= s.end) return;
      const prev = out[i - 1];
      tail = tail && !!prev && w.start - s.start < maxTail && w.start - prev.end < chain;
      if (tail) return;
      w.start = t;
      w.end = t + squeeze;
      t = w.end;
      last = i;
    });
    // Push the words after them just far enough to keep order.
    for (let i = last + 1; last >= 0 && i < out.length; i++) {
      if (out[i].start >= out[i - 1].end) break;
      out[i].start = out[i - 1].end;
      if (out[i].end < out[i].start + 0.02) out[i].end = out[i].start + 0.02;
    }
  }
  return out.map((w) => ({ text: w.text, start: Math.round(w.start * 1000) / 1000, end: Math.round(w.end * 1000) / 1000 }));
}

/** The opposite smear: after a short pause Whisper often starts the next word
 *  late (0.2–0.3 s in Mandarin), leaving its first syllable in audio no word
 *  claims. A cut that starts at that word then leaves the syllable behind —
 *  a retake cut kept 「一」 and the reel said 「一…一拍之前」. When the word
 *  before a pause ends inside it and the next word starts within `maxLag`
 *  of the pause's end, start that word at the pause's end. */
export function unlag(words, pauses, { maxLag = 0.5 } = {}) {
  const out = words.map((w) => ({ ...w }));
  for (const p of pauses) {
    const i = out.findIndex((w) => w.start >= p.end - 0.01);
    if (i < 0) continue;
    const w = out[i];
    const lag = w.start - p.end;
    if (lag <= 0.02 || lag > maxLag) continue;
    if (i > 0 && out[i - 1].end > p.end + 0.02) continue; // still talking: not a gap
    w.start = p.end;
  }
  return out.map((w) => ({ text: w.text, start: Math.round(w.start * 1000) / 1000, end: Math.round(w.end * 1000) / 1000 }));
}
