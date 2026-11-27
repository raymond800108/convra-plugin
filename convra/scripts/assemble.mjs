#!/usr/bin/env node
// Generated takes → one edited video, its voice track, and caption timing.
//
//   node assemble.mjs <takes.json> <projectDir> [--voice vo.mp3] [--speed 1.1] [--zoom 1.07] [--lang zh]
//
// takes.json: {
//   "takes": [{ "file": "takes/seg-1.mp4", "trim": [0.2, 7.9], "pitch": 1.04, "seg": 1 }, …],
//   "script": [{ "id": "n1", "text": "…", "chunks": ["…", "*…"] }, …]
// }
// Host mode (default): the voice is the takes' own audio (a silent take gets silence).
// Voice-over mode (--voice): the takes are silent shots; the voice is that one file,
// and captions are timed to it.
// Writes <projectDir>/assets/video/cam.mp4, assets/audio/vo.wav and timing.json, and
// prints one JSON line { ok, misses, durationSec, segs }.
//
// Limits (they keep footage from looking processed): speed ≤ 1.15, zoom ≤ 1.1,
// pitch ×0.93–×1.08 (outside that, regenerate the take instead).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { checkEnv, probe, run, toWords } from "../skills/edit/scripts/lib.mjs";
import { audioSeconds, takeHasAudio, videoSeconds } from "./lib/media.mjs";
import { alignScript, clampPitch, segsFrom, takeAudioFilter, trimmedSeconds } from "./lib/timing.mjs";

const HF = ["-y", "hyperframes@0.9.17"];
const done = (o) => { console.log(JSON.stringify(o)); process.exit(o.ok ? 0 : 1); };
const flag = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const positional = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !all[i - 1]?.startsWith("--"));

const speed = Number(flag("speed", "1.1"));
const zoom = Number(flag("zoom", "1.07"));
const lang = flag("lang", "zh");
const voiceArg = flag("voice", null);
if (!(zoom >= 1 && zoom <= 1.1)) done({ ok: false, error: "zoom_too_large", message: `zoom ${zoom} is outside 1.0–1.1 — more than that softens the picture and looks processed.` });
if (!(speed >= 0.9 && speed <= 1.15)) done({ ok: false, error: "speed_too_fast", message: `speed ${speed} is outside 0.9–1.15 — faster sounds rushed; shorten the script instead.` });

const [takesPath, projectArg] = positional;
if (!takesPath || !projectArg) done({ ok: false, error: "usage", message: "node assemble.mjs <takes.json> <projectDir> [--voice vo.mp3] [--speed 1.1] [--zoom 1.07]" });
const env = await checkEnv();
if (!env.ok) done({ ok: false, error: "missing_tools", missing: env.missing, message: `還缺:${env.missing.join("、")}。輸入 /convra:setup。` });

const project = path.resolve(projectArg);
const base = path.dirname(path.resolve(takesPath));
const spec = JSON.parse(readFileSync(takesPath, "utf8"));
const takes = (spec.takes ?? []).slice().sort((a, b) => (a.seg ?? 0) - (b.seg ?? 0));
if (!takes.length) done({ ok: false, error: "no_takes", message: "takes.json has no takes." });
if (!Array.isArray(spec.script) || !spec.script.length) done({ ok: false, error: "no_script", message: "takes.json needs the script lines (id, text, chunks)." });
const voice = voiceArg ? path.resolve(voiceArg) : null;
if (voice && !existsSync(voice)) done({ ok: false, error: "voice_missing", message: `找不到旁白檔 ${voiceArg}` });

const work = path.join(project, ".assemble");
mkdirSync(work, { recursive: true });
mkdirSync(path.join(project, "assets", "video"), { recursive: true });
mkdirSync(path.join(project, "assets", "audio"), { recursive: true });

// 1) normalise each take: trim → pitch (tempo kept) → speed → 1080×1920 with a gentle zoom, 30 fps, 48 kHz stereo.
//    Voice-over mode keeps only the picture; a silent take in host mode gets a silent track of its exact length.
const parts = [];
const lengths = [];
for (const [i, t] of takes.entries()) {
  const src = path.resolve(base, t.file);
  if (!existsSync(src)) done({ ok: false, error: "take_missing", message: `找不到 ${t.file}` });
  const out = path.join(work, `part-${i}.mov`);
  const trim = Array.isArray(t.trim) ? ["-ss", String(t.trim[0]), "-to", String(t.trim[1])] : [];
  const v = `setpts=PTS/${speed},scale=${Math.round(1080 * zoom)}:${Math.round(1920 * zoom)}:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p`;
  const partDur = trimmedSeconds(t.trim, await videoSeconds(src)) / speed;
  const enc = ["-c:v", "libx264", "-crf", "14", "-preset", "medium"];
  let args;
  if (voice) {
    args = [...trim, "-i", src, "-vf", v, "-an", ...enc, out];
  } else if (await takeHasAudio(src)) {
    const a = takeAudioFilter({ pitch: clampPitch(t.pitch ?? 1), speed, durationSec: partDur });
    args = [...trim, "-i", src, "-vf", v, "-af", a, ...enc, "-c:a", "pcm_s16le", "-ar", "48000", out];
  } else {
    args = [...trim, "-i", src, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-map", "0:v:0", "-map", "1:a:0", "-vf", v,
      "-af", `atrim=0:${partDur.toFixed(3)}`, ...enc, "-c:a", "pcm_s16le", "-ar", "48000", out];
  }
  const r = await run("ffmpeg", ["-v", "error", "-y", ...args]);
  if (r.code !== 0) done({ ok: false, error: "ffmpeg_failed", message: `take ${t.file}: ${r.stderr.slice(-300)}` });
  parts.push(out);
  lengths.push(await videoSeconds(out));
}

// 2) concatenate → cam.mp4 (picture + voice) and vo.wav (voice only)
const list = path.join(work, "list.txt");
writeFileSync(list, parts.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join("\n") + "\n");
const cam = path.join(project, "assets", "video", "cam.mp4");
const vo = path.join(project, "assets", "audio", "vo.wav");
const segs = segsFrom(lengths);
const dur = segs[segs.length - 1][1];
let r;
let voiceSec = 0;
if (voice) {
  r = await run("ffmpeg", ["-v", "error", "-y", "-i", voice, "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", vo]);
  if (r.code !== 0) done({ ok: false, error: "voice_failed", message: r.stderr.slice(-300) });
  voiceSec = await audioSeconds(vo);
  const picture = path.join(work, "picture.mov");
  r = await run("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", picture]);
  if (r.code !== 0) done({ ok: false, error: "concat_failed", message: r.stderr.slice(-300) });
  r = await run("ffmpeg", ["-v", "error", "-y", "-i", picture, "-i", vo, "-map", "0:v:0", "-map", "1:a:0",
    "-af", `apad=whole_dur=${dur},atrim=0:${dur}`, "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", cam]);
  if (r.code !== 0) done({ ok: false, error: "concat_failed", message: r.stderr.slice(-300) });
} else {
  r = await run("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", cam]);
  if (r.code !== 0) done({ ok: false, error: "concat_failed", message: r.stderr.slice(-300) });
  r = await run("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-vn", "-c:a", "pcm_s16le", "-ar", "48000", vo]);
  if (r.code !== 0) done({ ok: false, error: "voice_failed", message: r.stderr.slice(-300) });
}

// 3) transcribe the voice as it sits in the cut and align the script to what was said
const tr = await run("npx", [...HF, "transcribe", cam, "-l", lang, "-m", flag("model", "small"), "--json", "-d", work], { cwd: work });
if (tr.code !== 0) done({ ok: false, error: "transcribe_failed", message: `語音辨識沒有跑成功(第一次要下載模型,檢查網路;或輸入 /convra:setup):${tr.stderr.split("\n").filter(Boolean).slice(-3).join(" / ")}` });
const words = toWords(JSON.parse(readFileSync(path.join(work, "transcript.json"), "utf8")));
const { timing, misses } = alignScript(spec.script, words);
writeFileSync(path.join(project, "timing.json"), JSON.stringify({ ...timing, segs, dur }, null, 1) + "\n");
const notes = [];
if (misses.length) notes.push(`這幾句沒有對到講出來的話:${misses.join("、")}。看 QC 的轉錄,確認是聽錯字還是真的少講。`);
if (voice && voiceSec > dur + 0.3) notes.push(`旁白(${voiceSec.toFixed(1)} 秒)比畫面(${dur.toFixed(1)} 秒)長,超出的部分會被切掉:加一個鏡頭或縮短旁白。`);
done({ ok: true, durationSec: dur, segs, misses, ...(voice ? { voiceSec } : {}), ...(notes.length ? { message: notes.join(" ") } : {}) });
