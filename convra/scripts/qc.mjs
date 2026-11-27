#!/usr/bin/env node
// Check generated takes BEFORE finishing (free, runs on this machine).
//
//   node qc.mjs <takes.json> <outDir> [--voice vo.mp3] [--lang zh]
//
// takes.json is the same file assemble.mjs reads. For every take it writes a
// contact sheet (a frame every 0.5 s, 5 per row) to <outDir>/sheet-<n>.jpg and a
// transcript; then it checks that every script line was spoken (brand names
// exactly) and that no take's voice sits off the others. Writes <outDir>/qc.json
// and prints one JSON line { ok, sheets, missing, drift, message }.
// Look at every sheet at full size: same face as the host card, same outfit,
// props in hand, no on-screen text or logos, chest-up framing.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { checkEnv, probe, run, toWords } from "../skills/edit/scripts/lib.mjs";
import { lineCoverage, medianPitchHz, pitchDrift } from "./lib/qc.mjs";
import { takeHasAudio } from "./lib/media.mjs";

const HF = ["-y", "hyperframes@0.9.17"];
const done = (o) => { console.log(JSON.stringify(o)); process.exit(o.ok ? 0 : 1); };
const flag = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const [takesPath, outArg] = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !all[i - 1]?.startsWith("--"));
if (!takesPath || !outArg) done({ ok: false, error: "usage", message: "node qc.mjs <takes.json> <outDir>" });
const env = await checkEnv();
if (!env.ok) done({ ok: false, error: "missing_tools", missing: env.missing, message: `還缺:${env.missing.join("、")}。輸入 /convra:setup。` });

const base = path.dirname(path.resolve(takesPath));
const out = path.resolve(outArg);
mkdirSync(out, { recursive: true });
const spec = JSON.parse(readFileSync(takesPath, "utf8"));
const takes = (spec.takes ?? []).slice().sort((a, b) => (a.seg ?? 0) - (b.seg ?? 0));
const lang = flag("lang", "zh");

const voiceArg = flag("voice", null);
const voice = voiceArg ? path.resolve(voiceArg) : null;
if (voice && !existsSync(voice)) done({ ok: false, error: "voice_missing", message: `找不到旁白檔 ${voiceArg}` });

async function transcribe(file, dir) {
  mkdirSync(dir, { recursive: true });
  const tr = await run("npx", [...HF, "transcribe", file, "-l", lang, "-m", flag("model", "small"), "--json", "-d", dir], { cwd: dir });
  const f = path.join(dir, "transcript.json");
  if (tr.code !== 0 || !existsSync(f)) return { ok: false, words: [], error: tr.stderr.split("\n").filter(Boolean).slice(-2).join(" / ") };
  return { ok: true, words: toWords(JSON.parse(readFileSync(f, "utf8"))) };
}

const report = [];
const allWords = [];
const failedTranscripts = [];
let offset = 0;
for (const [i, t] of takes.entries()) {
  const src = path.resolve(base, t.file);
  if (!existsSync(src)) done({ ok: false, error: "take_missing", message: `找不到 ${t.file}` });
  const dur = (await probe(src)).durationSec;
  const sheet = path.join(out, `sheet-${i + 1}.jpg`);
  const rows = Math.max(1, Math.ceil(dur / 0.5 / 5));
  await run("ffmpeg", ["-v", "error", "-y", "-i", src, "-vf", `fps=2,scale=216:-1,tile=5x${rows}`, "-frames:v", "1", sheet]);
  const dir = path.join(out, `take-${i + 1}`);
  const voiced = !voice && (await takeHasAudio(src));
  let words = [];
  let hz = NaN;
  if (voiced) {
    const tr = await transcribe(src, dir);
    if (!tr.ok) failedTranscripts.push(t.file);
    words = tr.words;
    const wav = path.join(dir, "voice.wav");
    await run("ffmpeg", ["-v", "error", "-y", "-i", src, "-vn", "-ac", "1", "-ar", "16000", wav]);
    hz = existsSync(wav) ? await medianPitchHz(wav) : NaN;
  }
  allWords.push(...words.map((w) => ({ ...w, start: w.start + offset, end: w.end + offset })));
  offset += dur;
  report.push({ file: t.file, durationSec: dur, sheet, voiced, heard: words.map((w) => w.text).join(""), medianHz: hz });
}

// Voice-over mode: the lines live in the voice file, not in the (silent) shots.
let voiceHeard = null;
if (voice) {
  const tr = await transcribe(voice, path.join(out, "voice"));
  if (!tr.ok) failedTranscripts.push(path.basename(voice));
  allWords.push(...tr.words);
  voiceHeard = tr.words.map((w) => w.text).join("");
}

const canCheckLines = failedTranscripts.length === 0;
const coverage = canCheckLines ? lineCoverage(spec.script ?? [], allWords) : [];
const voicedTakes = report.map((r, i) => ({ i, hz: r.medianHz })).filter((x) => Number.isFinite(x.hz));
let drift = null;
if (voicedTakes.length > 1) {
  const d = pitchDrift(voicedTakes.map((x) => x.hz));
  // report factors per take (silent takes get 1) so they can be copied into takes.json as-is
  const factors = report.map(() => 1);
  voicedTakes.forEach((x, k) => (factors[x.i] = d.factors[k]));
  drift = { refHz: d.refHz, factors, outOfRange: d.outOfRange.map((k) => voicedTakes[k].i) };
}
const missing = coverage.filter((c) => !c.found);
writeFileSync(path.join(out, "qc.json"), JSON.stringify({ takes: report, voiceHeard, coverage, drift, failedTranscripts }, null, 1) + "\n");

const notes = [];
if (!canCheckLines) notes.push(`語音辨識沒有跑成功(${failedTranscripts.join("、")}),這次沒辦法檢查每句有沒有講到:先輸入 /convra:setup 確認語音辨識模型,再跑一次 QC。不要因此重生片段`);
if (missing.length) notes.push(`沒聽到或聽錯:${missing.map((m) => `${m.id}(聽到「${m.best}」)`).join("、")}`);
if (drift?.outOfRange.length) notes.push(`第 ${drift.outOfRange.map((i) => i + 1).join("、")} 段的聲音比其他段高或低很多:先請使用者用耳朵聽,真的不像同一個人才報價重生那一段(不要硬拉超過 ×0.93–×1.08)`);
else if (drift) notes.push(`聲音高低可以在剪接時拉平:pitch ${drift.factors.join(" / ")}`);
done({
  ok: true,
  sheets: report.map((r) => r.sheet),
  missing: missing.map((m) => ({ id: m.id, heard: m.best, score: m.score })),
  drift,
  failedTranscripts,
  message: notes.join(";") || "每句都有講到,聲音一致。",
});
