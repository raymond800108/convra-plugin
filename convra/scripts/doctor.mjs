#!/usr/bin/env node
// What this machine still needs for the Convra plugin, and the exact command to fix it.
//
//   node doctor.mjs           → check only (fast, changes nothing)
//   node doctor.mjs --warm    → also download the renderer's Chrome and the speech model
//                               (~600 MB the first time) so the first edit does not wait,
//                               and prepare the motion kit's sound effects
//   node doctor.mjs --sfx     → only prepare the sound effects (fast)
//
// Prints one JSON line: {ok, platform, checks:[{name, ok, detail}], missing, fix, notes}

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { installHint } from "./common.mjs";
import { makeSfx, sfxCacheDir } from "../kit/sfx/make-sfx.mjs";

export const HF = "hyperframes@0.9.17";
const win = process.platform === "win32";

function run(cmd, args, timeoutMs = 120000) {
  return new Promise((resolve) => {
    let stdout = "", stderr = "";
    const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], shell: win });
    const t = setTimeout(() => p.kill(), timeoutMs);
    p.stdout.on("data", (d) => (stdout += d));
    p.stderr.on("data", (d) => (stderr += d));
    p.on("error", (e) => { clearTimeout(t); resolve({ code: -1, stdout, stderr: String(e) }); });
    p.on("close", (code) => { clearTimeout(t); resolve({ code, stdout, stderr }); });
  });
}

const warm = process.argv.includes("--warm");
const checks = [];
const missing = [];
const notes = [];
const add = (name, ok, detail) => checks.push({ name, ok, detail });

/** The kit's synthesised sound effects, made once into a cache the mix step can reuse. */
async function warmSfx() {
  const dir = sfxCacheDir();
  try {
    await makeSfx(dir);
    add("動畫音效", true, dir);
  } catch (e) {
    add("動畫音效", false, e instanceof Error ? e.message : String(e));
  }
}

if (process.argv.includes("--sfx")) {
  await warmSfx();
  const ok = checks.every((c) => c.ok);
  process.stdout.write(JSON.stringify({ ok, platform: process.platform, checks, missing, fix: "", notes }) + "\n");
  process.exit(ok ? 0 : 1);
}

const major = Number(process.versions.node.split(".")[0]);
add("Node 22+", major >= 22, process.versions.node);
if (major < 22) missing.push("node");

for (const bin of ["ffmpeg", "ffprobe"]) {
  const r = await run(bin, ["-version"], 15000);
  const v = r.stdout.split("\n")[0]?.match(/version (\S+)/)?.[1];
  add(bin, r.code === 0, r.code === 0 ? v ?? "ok" : "沒有安裝");
  if (r.code !== 0 && !missing.includes("ffmpeg")) missing.push("ffmpeg");
}

// Speech-to-text (whisper.cpp) — only /convra:edit needs it. HyperFrames looks
// for HYPERFRAMES_WHISPER_PATH, then whisper-cli on PATH; on macOS it can brew
// it itself, on Windows it would have to compile it, so we say how instead.
const envWhisper = process.env.HYPERFRAMES_WHISPER_PATH;
let whisperOk = !!(envWhisper && existsSync(envWhisper));
if (!whisperOk) whisperOk = (await run(win ? "where" : "which", ["whisper-cli"], 10000)).code === 0;
add("語音辨識 whisper-cpp(剪講話片用)", whisperOk, whisperOk ? "ok" : "沒有安裝");
if (!whisperOk) {
  if (process.platform === "darwin") missing.push("whisper-cpp");
  else if (win) notes.push("Windows:到 https://github.com/ggml-org/whisper.cpp/releases 下載 whisper-bin-x64.zip,解壓縮後把 whisper-cli.exe 的完整路徑設成環境變數 HYPERFRAMES_WHISPER_PATH。只有剪講話片需要。");
  else notes.push("Linux:照 https://github.com/ggml-org/whisper.cpp#building 編譯 whisper-cli。只有剪講話片需要。");
}

if (process.platform === "darwin" && missing.length) {
  const brew = await run("which", ["brew"], 10000);
  if (brew.code !== 0) notes.push("先裝 Homebrew(會要你輸入電腦密碼,要自己在終端機打):/bin/bash -c \"$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\"");
}

// The renderer's Chrome and the speech model: downloaded on first use. --warm does it now.
const npx = win ? "npx.cmd" : "npx";
if (major >= 22) {
  const p = await run(npx, ["-y", HF, "browser", "path"], 120000);
  const chromePath = p.stdout.trim().split("\n").pop();
  let chromeOk = p.code === 0 && !!chromePath && existsSync(chromePath);
  if (!chromeOk && warm) {
    const e = await run(npx, ["-y", HF, "browser", "ensure"], 600000);
    chromeOk = e.code === 0;
  }
  add("出圖用的瀏覽器(第一次會自動下載)", chromeOk, chromeOk ? "ok" : warm ? "下載失敗,檢查網路後再跑一次" : "還沒下載");

  if (warm && whisperOk && !missing.includes("ffmpeg")) {
    const dir = mkdtempSync(path.join(tmpdir(), "convra-warm-"));
    const wav = path.join(dir, "tone.wav");
    await run("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "sine=frequency=440:duration=2", wav], 30000);
    const t = await run(npx, ["-y", HF, "transcribe", wav, "-l", "zh", "-m", "small", "--json", "-d", dir], 900000);
    add("語音辨識模型(約 470 MB)", t.code === 0, t.code === 0 ? "ok" : "下載失敗,檢查網路後再跑一次");
  }
  if (warm && !missing.includes("ffmpeg")) await warmSfx();
}

const fix = installHint(process.platform, missing);
const ok = checks.every((c) => c.ok || c.name.startsWith("出圖用") || c.name.startsWith("語音辨識模型"));
process.stdout.write(JSON.stringify({ ok, platform: process.platform, checks, missing, fix, notes }) + "\n");
