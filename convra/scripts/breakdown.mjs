#!/usr/bin/env node
// Break a reference reel down into its structure (free, runs on this machine).
//
//   node breakdown.mjs <video> <outDir> [--lang zh]
//
// Writes <outDir>/frames/f-XXXX.jpg (every 0.5 s), <outDir>/sheet.jpg (all of them,
// 6 per row) and <outDir>/breakdown.json:
//   { durationSec, sceneTimes, beats: [{start, end, text}], words, wordsPerSec }
// Works on a reel with no speech (words: [], wordsPerSec: 0).
// Use it for STRUCTURE only — beats, seconds, sentence patterns, shot types,
// motion density. Never copy the words, the people or the visuals.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { checkEnv, probe, run, toWords } from "../skills/edit/scripts/lib.mjs";
import { beatsFrom, parseSceneTimes } from "./lib/scenes.mjs";

const HF = ["-y", "hyperframes@0.9.17"];
const done = (o) => { console.log(JSON.stringify(o)); process.exit(o.ok ? 0 : 1); };
const flag = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const [videoArg, outArg] = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !all[i - 1]?.startsWith("--"));
if (!videoArg || !outArg) done({ ok: false, error: "usage", message: "node breakdown.mjs <video> <outDir>" });
const env = await checkEnv();
if (!env.ok) done({ ok: false, error: "missing_tools", missing: env.missing, message: `還缺:${env.missing.join("、")}。輸入 /convra:setup。` });

const video = path.resolve(videoArg);
const out = path.resolve(outArg);
mkdirSync(path.join(out, "frames"), { recursive: true });
let info;
try { info = await probe(video); } catch (e) { done({ ok: false, error: "not_a_video", message: `讀不到這支影片:${e.message}` }); }
const dur = info.durationSec;

await run("ffmpeg", ["-v", "error", "-y", "-i", video, "-vf", "fps=2,scale=270:-1", path.join(out, "frames", "f-%04d.jpg")]);
const rows = Math.max(1, Math.ceil((dur * 2) / 6));
await run("ffmpeg", ["-v", "error", "-y", "-i", video, "-vf", `fps=2,scale=180:-1,tile=6x${rows}`, "-frames:v", "1", path.join(out, "sheet.jpg")]);

const sc = await run("ffmpeg", ["-hide_banner", "-i", video, "-vf", "select='gt(scene,0.3)',showinfo", "-f", "null", "-"]);
const sceneTimes = parseSceneTimes(sc.stderr);

let words = [];
const hasAudio = (await run("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", video])).stdout.trim() !== "";
if (hasAudio) {
  const tr = await run("npx", [...HF, "transcribe", video, "-l", flag("lang", "zh"), "-m", flag("model", "small"), "--json", "-d", out], { cwd: out });
  if (tr.code === 0 && existsSync(path.join(out, "transcript.json"))) words = toWords(JSON.parse(readFileSync(path.join(out, "transcript.json"), "utf8")));
}
const beats = beatsFrom(sceneTimes, dur, words);
const chars = words.reduce((n, w) => n + [...w.text].filter((c) => /[㐀-鿿]/.test(c)).length + (/[A-Za-z]/.test(w.text) ? 1 : 0), 0);
const breakdown = { durationSec: dur, sceneTimes, beats, words, wordsPerSec: dur ? Math.round((chars / dur) * 10) / 10 : 0 };
writeFileSync(path.join(out, "breakdown.json"), JSON.stringify(breakdown, null, 1) + "\n");
done({ ok: true, durationSec: dur, cuts: sceneTimes.length, beats: beats.length, wordsPerSec: breakdown.wordsPerSec, sheet: path.join(out, "sheet.jpg") });
