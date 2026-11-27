#!/usr/bin/env node
// convra plugin — last step of /convra:edit, on the customer's machine.
//
//   node render.mjs <video> <bundleUrl> <workdir> [--broll broll-1.mp4=/abs/path ...]
//
// Downloads the composition bundle from Convra, cuts the source down to the
// approved keep-list, writes the HyperFrames project and renders
// <workdir>/final.mp4. Prints ONE JSON line: {ok, output, durationSec} or
// {ok:false, error, message}.

import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { checkAudio, cutArgs, expectedFrames, exportArgs, framesMatch, isAllowedUrl, mixArgs, probe, run, safeJoin } from "./lib.mjs";

const HF = ["-y", "hyperframes@0.9.17"];

function done(obj) {
  console.log(JSON.stringify(obj));
  process.exit(obj.ok ? 0 : 1);
}

const positional = [];
const broll = new Map();
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === "--broll") {
    const [name, file] = String(process.argv[++i] ?? "").split(/=(.*)/s);
    broll.set(name, file);
  } else positional.push(a);
}
const [video, bundleUrl, workdir] = positional;
if (!video || !bundleUrl || !workdir) done({ ok: false, error: "usage", message: "node render.mjs <video> <bundleUrl> <workdir> [--broll broll-1.mp4=/path]" });

const out = path.resolve(workdir);
const proj = path.join(out, "project");
await mkdir(path.join(proj, "assets", "fonts"), { recursive: true });

// 1. The bundle.
if (!isAllowedUrl(bundleUrl)) done({ ok: false, error: "bad_url", message: "合成檔網址不對。" });
let bundle;
try {
  const res = await fetch(bundleUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  bundle = await res.json();
} catch (e) {
  done({ ok: false, error: "bundle_unreachable", message: `下載不到合成檔(${e.message})。網址一小時後失效,請重新 compose。` });
}
if (![1, 2, 3].includes(bundle?.version) || !Array.isArray(bundle.keep) || !bundle.files?.["index.html"]) {
  done({ ok: false, error: "bad_bundle", message: "合成檔格式不對,請更新 plugin。" });
}

// 2. Files and assets — every path checked, nothing may escape the project.
const fps = Number(bundle.fps ?? 30);
if (!Number.isInteger(fps) || fps < 1 || fps > 120) done({ ok: false, error: "bad_bundle", message: `bad fps ${bundle.fps}` });
for (const [name, body] of Object.entries(bundle.files)) {
  const dest = safeJoin(proj, name);
  if (!dest || typeof body !== "string") done({ ok: false, error: "bad_bundle", message: `bad path ${name}` });
  await writeFile(dest, body);
}
for (const a of bundle.assets ?? []) {
  const dest = safeJoin(proj, a?.path);
  if (!dest || !isAllowedUrl(a.url)) done({ ok: false, error: "bad_bundle", message: `bad asset ${a?.path}` });
  if (existsSync(dest)) continue;
  const res = await fetch(a.url);
  if (!res.ok) done({ ok: false, error: "asset_unreachable", message: `下載不到 ${a.path}(HTTP ${res.status})` });
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, Buffer.from(await res.arrayBuffer()));
}
for (const b of bundle.broll ?? []) {
  const dest = safeJoin(proj, b?.path);
  if (!dest) done({ ok: false, error: "bad_bundle", message: `bad B-roll path ${b?.path}` });
  const name = path.basename(dest);
  const file = broll.get(name);
  if (!file || !existsSync(file)) done({ ok: false, error: "broll_missing", need: name, message: `少了素材 ${name}:用 --broll ${name}=<檔案路徑> 提供。` });
  await copyFile(file, dest);
}

if (!checkAudio(bundle.audio, proj)) done({ ok: false, error: "bad_bundle", message: "bad audio block" });
for (const f of bundle.frames ?? []) {
  if (!safeJoin(proj, f?.path) || !/\.jpg$/.test(f.path) || typeof f.at !== "number" || !Number.isFinite(f.at) || f.at < 0) {
    done({ ok: false, error: "bad_bundle", message: `bad frame ${f?.path}` });
  }
}

// 3. Cut the source to the approved keep-list.
const info = await probe(path.resolve(video));
const cut = await run("ffmpeg", cutArgs({
  input: path.resolve(video),
  output: path.join(proj, "assets", "cut.mp4"),
  keep: bundle.keep,
  fps,
  width: info.width,
  height: info.height,
}));
if (cut.code !== 0) done({ ok: false, error: "cut_failed", message: cut.stderr.slice(-400) });
// Count the video frames, not the container duration: the container reports
// the longer stream, so a video track short of its audio would pass.
const counted = await run("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v:0",
  "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", path.join(proj, "assets", "cut.mp4")]);
const frames = Number(counted.stdout.trim());
const want = expectedFrames(bundle.keep, fps);
if (!framesMatch(frames, bundle.keep, fps)) {
  done({ ok: false, error: "cut_length_mismatch", expected: want, got: frames, message: "剪出來的畫格數和計畫不一樣,字幕會對不上,所以停下來。" });
}

// 4. Stills for the cards, grabbed from the cut itself.
for (const f of bundle.frames ?? []) {
  const dest = safeJoin(proj, f.path);
  await mkdir(path.dirname(dest), { recursive: true });
  const g = await run("ffmpeg", ["-v", "error", "-y", "-ss", String(f.at), "-i", path.join(proj, "assets", "cut.mp4"), "-frames:v", "1", "-vf", "scale=540:-2", "-q:v", "3", dest]);
  if (g.code !== 0) done({ ok: false, error: "frame_failed", message: g.stderr.slice(-300) });
}

// 5. Render.
const output = path.join(out, "final.mp4");
const silent = bundle.audio ? path.join(out, "render.mp4") : output;
const r = await run("npx", [...HF, "render", proj, "-o", silent, "--quiet"], {
  cwd: proj,
  env: { ...process.env, PRODUCER_BROWSER_GPU_MODE: process.platform === "darwin" ? "hardware" : process.env.PRODUCER_BROWSER_GPU_MODE ?? "" },
});
if (r.code !== 0 || !existsSync(silent)) done({ ok: false, error: "render_failed", message: (r.stderr || r.stdout).split("\n").filter(Boolean).slice(-5).join(" / ") });

// 6. Sound: speech + ducked music bed + effects, then an IG-ready file.
if (bundle.audio) {
  const mix = path.join(out, "mix.wav");
  const m = await run("ffmpeg", mixArgs({ speech: path.join(proj, "assets", "cut.mp4"), total: bundle.durationSec, audio: bundle.audio, root: proj, output: mix }));
  if (m.code !== 0) done({ ok: false, error: "mix_failed", message: m.stderr.slice(-400) });
  const loud = bundle.audio.loudness ?? -14;
  const meas = await run("ffmpeg", ["-hide_banner", "-i", mix, "-af", `loudnorm=I=${loud}:TP=-1.5:LRA=11:print_format=json`, "-f", "null", "-"]);
  let measured = null;
  try { measured = JSON.parse(meas.stderr.slice(meas.stderr.lastIndexOf("{"), meas.stderr.lastIndexOf("}") + 1)); } catch { measured = null; }
  const x = await run("ffmpeg", exportArgs({ video: silent, mix, output, loudness: loud, measured }));
  if (x.code !== 0 || !existsSync(output)) done({ ok: false, error: "export_failed", message: x.stderr.slice(-400) });
}
const fin = await probe(output);
done({ ok: true, output, durationSec: Math.round(fin.durationSec * 100) / 100, width: fin.width, height: fin.height });
