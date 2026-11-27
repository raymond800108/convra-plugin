#!/usr/bin/env node
// Put the sound on a rendered (silent) reel and export it for Instagram.
//
//   node mix.mjs <projectDir> <rendered.mp4> <out.mp4> [--music bed.mp3] [--music-volume 0.3] [--loud -14]
//
// Voice: <projectDir>/assets/audio/vo.wav (from assemble.mjs). Music (optional):
// ducked under the voice. Sound effects: the cues build.mjs wrote to sfx.json,
// synthesised on first use. Loudness −14 LUFS (two-pass), H.264 Main + AAC,
// faststart. Also writes <out>-phone.mp4 (720p) for a quick look on a phone.
// Prints one JSON line { ok, output, phone }.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { exportArgs, probe, run } from "../skills/edit/scripts/lib.mjs";
import { makeSfx, sfxCacheDir } from "../kit/sfx/make-sfx.mjs";

const done = (o) => { console.log(JSON.stringify(o)); process.exit(o.ok ? 0 : 1); };
const flag = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const positional = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !all[i - 1]?.startsWith("--"));
const [projectArg, renderedArg, outArg] = positional;
if (!projectArg || !renderedArg || !outArg) done({ ok: false, error: "usage", message: "node mix.mjs <projectDir> <rendered.mp4> <out.mp4> [--music bed.mp3]" });

const project = path.resolve(projectArg);
const rendered = path.resolve(renderedArg);
const output = path.resolve(outArg);
const vo = path.join(project, "assets", "audio", "vo.wav");
if (!existsSync(rendered)) done({ ok: false, error: "render_missing", message: `找不到 ${renderedArg}` });
if (!existsSync(vo)) done({ ok: false, error: "voice_missing", message: "找不到 assets/audio/vo.wav — 先跑 assemble.mjs。" });

const music = flag("music", null);
const musicVol = Math.min(1, Math.max(0, Number(flag("music-volume", "0.3"))));
const loud = Number(flag("loud", "-14"));
const total = (await probe(rendered)).durationSec;
const n = (x) => String(Math.round(x * 1000) / 1000);

const cues = existsSync(path.join(project, "sfx.json")) ? JSON.parse(readFileSync(path.join(project, "sfx.json"), "utf8")) : [];
const sfxFiles = cues.length ? await makeSfx(sfxCacheDir()) : {};

const ins = ["-i", vo];
const fc = ["[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit[vo][sc]"];
const mixIn = ["[vo]"];
let k = 1;
if (music) {
  if (!existsSync(music)) done({ ok: false, error: "music_missing", message: `找不到 ${music}` });
  ins.push("-stream_loop", "-1", "-i", path.resolve(music));
  fc.push(`[${k}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${n(total)},volume=${n(musicVol)},afade=t=in:d=0.4,afade=t=out:st=${n(Math.max(0, total - 1.2))}:d=1.2[bed0]`);
  fc.push("[bed0][sc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=250[bed]");
  mixIn.push("[bed]");
  k++;
} else {
  fc[0] = "[0:a]aformat=sample_rates=48000:channel_layouts=stereo[vo]";
}
for (const c of cues.slice(0, 200)) {
  const file = sfxFiles[c.sound];
  if (!file) continue;
  const ms = Math.max(0, Math.round(c.t * 1000));
  ins.push("-i", file);
  fc.push(`[${k}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${n(c.gain ?? 0.4)},adelay=${ms}|${ms}[s${k}]`);
  mixIn.push(`[s${k}]`);
  k++;
}
fc.push(`${mixIn.join("")}amix=inputs=${mixIn.length}:normalize=0:duration=first,atrim=0:${n(total)},apad=whole_dur=${n(total)}[out]`);

mkdirSync(path.dirname(output), { recursive: true });
const mixWav = output.replace(/\.mp4$/i, "") + ".mix.wav";
let r = await run("ffmpeg", ["-v", "error", "-y", ...ins, "-filter_complex", fc.join(";"), "-map", "[out]", "-c:a", "pcm_s16le", mixWav]);
if (r.code !== 0) done({ ok: false, error: "mix_failed", message: r.stderr.slice(-400) });

const meas = await run("ffmpeg", ["-hide_banner", "-i", mixWav, "-af", `loudnorm=I=${loud}:TP=-1.5:LRA=11:print_format=json`, "-f", "null", "-"]);
let measured = null;
try { measured = JSON.parse(meas.stderr.slice(meas.stderr.lastIndexOf("{"))); } catch { measured = null; }
r = await run("ffmpeg", exportArgs({ video: rendered, mix: mixWav, output, loudness: loud, measured }));
if (r.code !== 0 || !existsSync(output)) done({ ok: false, error: "export_failed", message: r.stderr.slice(-400) });

const phone = output.replace(/\.mp4$/i, "") + "-phone.mp4";
r = await run("ffmpeg", ["-v", "error", "-y", "-i", output, "-vf", "scale=720:1280", "-c:v", "libx264", "-profile:v", "main", "-crf", "26", "-preset", "slow", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", phone]);
done({ ok: true, output, ...(r.code === 0 ? { phone } : {}), durationSec: total, sfx: cues.length, music: !!music });
