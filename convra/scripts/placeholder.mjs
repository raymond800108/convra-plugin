#!/usr/bin/env node
// Gate-1 storyboard footage, before anything is generated (free).
//
//   node placeholder.mjs <plan.json> <hfDir> [--color 0x2f3e4e]
//
// Writes <hfDir>/assets/video/cam.mp4 (a solid-colour 1080×1920 clip as long as the
// plan) and <hfDir>/timing.json (sentence and caption times estimated from the
// plan's beats). Then write composition.json, build it and run board.mjs.
// After the real takes exist, assemble.mjs overwrites both files.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { checkEnv, run } from "../skills/edit/scripts/lib.mjs";
import { planTiming } from "./lib/timing.mjs";

const done = (o) => { console.log(JSON.stringify(o)); process.exit(o.ok ? 0 : 1); };
const flag = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const [planPath, hfArg] = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !all[i - 1]?.startsWith("--"));
if (!planPath || !hfArg) done({ ok: false, error: "usage", message: "node placeholder.mjs <plan.json> <hfDir>" });
const env = await checkEnv();
if (!env.ok) done({ ok: false, error: "missing_tools", missing: env.missing, message: `還缺:${env.missing.join("、")}。輸入 /convra:setup。` });

const plan = JSON.parse(readFileSync(planPath, "utf8"));
const timing = planTiming(plan);
if (!timing.dur) done({ ok: false, error: "no_beats", message: "plan.json has no beats with seconds." });
const hf = path.resolve(hfArg);
mkdirSync(path.join(hf, "assets", "video"), { recursive: true });
writeFileSync(path.join(hf, "timing.json"), JSON.stringify(timing, null, 1) + "\n");
const color = /^0x[0-9a-fA-F]{6}$/.test(flag("color", "")) ? flag("color") : "0x2f3e4e";
const r = await run("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `color=c=${color}:s=1080x1920:d=${timing.dur}:r=30`,
  "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", String(timing.dur), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac",
  path.join(hf, "assets", "video", "cam.mp4")]);
if (r.code !== 0) done({ ok: false, error: "ffmpeg_failed", message: r.stderr.slice(-300) });
done({ ok: true, durationSec: timing.dur, sentences: Object.keys(timing.sent).length, beatStarts: timing.segs.map((s) => s[0]) });
