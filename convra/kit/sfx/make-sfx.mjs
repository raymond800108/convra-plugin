#!/usr/bin/env node
// Synthesise the kit's sound effects with ffmpeg alone, so no third-party audio
// ships with the plugin: whoosh (filtered noise sweep), pop (pitched blip),
// click (short filtered transient) and flash (bright shimmer). 48 kHz stereo wav.
//
//   node make-sfx.mjs <outDir>
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { isMain } from "../../scripts/lib/main.mjs";

const RECIPES = {
  whoosh: ["-f", "lavfi", "-i", "anoisesrc=d=0.55:c=pink:a=0.9", "-af",
    "highpass=f=300,lowpass=f=5200,afade=t=in:d=0.28,afade=t=out:st=0.3:d=0.25,volume=2.2"],
  pop: ["-f", "lavfi", "-i", "sine=f=880:d=0.14", "-af",
    "asetrate=48000*1.25,aresample=48000,afade=t=in:d=0.005,afade=t=out:st=0.03:d=0.11,volume=1.6"],
  click: ["-f", "lavfi", "-i", "anoisesrc=d=0.05:c=white:a=1", "-af",
    "highpass=f=2000,afade=t=out:st=0.004:d=0.045,volume=2.5"],
  flash: ["-f", "lavfi", "-i", "sine=f=1760:d=0.4", "-f", "lavfi", "-i", "sine=f=2637:d=0.4", "-filter_complex",
    "amix=inputs=2:normalize=0,tremolo=f=18:d=0.6,afade=t=in:d=0.01,afade=t=out:st=0.08:d=0.32,volume=0.9"],
};

/** The one place the sound effects live on this machine (doctor --warm fills it, mix.mjs reads it). */
export function sfxCacheDir() {
  return process.env.CONVRA_SFX_CACHE || path.join(homedir(), ".cache", "convra", "sfx");
}

export async function makeSfx(outDir) {
  mkdirSync(outDir, { recursive: true });
  const out = {};
  for (const [name, args] of Object.entries(RECIPES)) {
    const file = path.join(outDir, `${name}.wav`);
    out[name] = file;
    if (existsSync(file)) continue;
    const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args, "-ar", "48000", "-ac", "2", file], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`ffmpeg could not make ${name}: ${r.stderr || r.error?.message}`);
  }
  return out;
}

if (isMain(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) {
    console.log(JSON.stringify({ ok: false, error: "usage", message: "node make-sfx.mjs <outDir>" }));
    process.exit(2);
  }
  console.log(JSON.stringify({ ok: true, files: await makeSfx(dir) }));
}
