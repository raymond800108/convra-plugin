#!/usr/bin/env node
// convra plugin — step 1 of /convra:edit, on the customer's machine.
//
//   node prepare.mjs <video> <workdir> [--lang zh] [--model small]
//
// Probes the video, transcribes it word by word with HyperFrames' local
// Whisper, measures silences with ffmpeg, and writes <workdir>/analysis.json.
// Prints ONE JSON line for the agent: {ok, analysisPath, analysisBytes,
// durationSec, words, silences} or {ok:false, error, message}.

import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { checkEnv, parseSilences, probe, run, toWords, unlag, unsmear } from "./lib.mjs";

const HF = ["-y", "hyperframes@0.9.17"];

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
}

function done(obj) {
  console.log(JSON.stringify(obj));
  process.exit(obj.ok ? 0 : 1);
}

const [video, workdir] = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !all[i - 1]?.startsWith("--"));
if (!video || !workdir) done({ ok: false, error: "usage", message: "node prepare.mjs <video> <workdir> [--lang zh]" });

const env = await checkEnv();
if (!env.ok) done({ ok: false, error: "missing_tools", missing: env.missing, message: `還缺:${env.missing.join("、")}。輸入 /convra:setup,我會告訴你怎麼裝。` });

const src = path.resolve(video);
const out = path.resolve(workdir);
await mkdir(out, { recursive: true });

let info;
try {
  info = await probe(src);
} catch (e) {
  done({ ok: false, error: "not_a_video", message: `讀不到這支影片:${e.message}` });
}
if (!(info.durationSec >= 3 && info.durationSec <= 600)) {
  done({ ok: false, error: "bad_duration", durationSec: info.durationSec, message: "影片要 3 秒到 10 分鐘。更長的請用 Convra 網站的「長片切短片」。" });
}

// Transcribe. HyperFrames downloads its Whisper runtime and model on first use.
const lang = arg("lang", "zh");
const model = arg("model", "small");
const tr = await run("npx", [...HF, "transcribe", src, "-l", lang, "-m", model, "--json", "-d", out], { cwd: out });
if (tr.code !== 0) done({ ok: false, error: "transcribe_failed", message: tr.stderr.split("\n").filter(Boolean).slice(-4).join(" / ") });
const heard = toWords(JSON.parse(await readFile(path.join(out, "transcript.json"), "utf8")));
if (!heard.length) done({ ok: false, error: "no_speech", message: "沒有聽到講話。這個功能是剪講話片的。" });

// Quiet below -35 dB. Pauses of 0.1 s and up re-time words Whisper starts late
// (unlag); those of 0.6 s and up are silences, and the server decides which to
// cut. One pass: silencedetect's spans do not depend on its minimum duration.
const sd = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", src, "-af", "silencedetect=n=-35dB:d=0.1", "-f", "null", "-"]);
const pauses = parseSilences(sd.stderr, info.durationSec);
const silences = pauses.filter((s) => s.end - s.start >= 0.6);
const words = unlag(unsmear(heard, silences), pauses);

const analysis = { durationSec: info.durationSec, width: info.width, height: info.height, words, silences };
const analysisPath = path.join(out, "analysis.json");
await writeFile(analysisPath, JSON.stringify(analysis));
const { size } = await stat(analysisPath);

done({
  ok: true,
  analysisPath,
  analysisBytes: size,
  durationSec: Math.round(info.durationSec * 1000) / 1000,
  width: info.width,
  height: info.height,
  words: words.length,
  silences: silences.length,
});
