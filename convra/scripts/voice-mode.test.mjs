// Faceless voice-over mode end to end (silent shots + one voice file). Needs
// ffmpeg, whisper-cpp and macOS `say`; skipped where they are missing (CI).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const has = (cmd) => spawnSync("which", [cmd]).status === 0;
const ready = has("ffmpeg") && has("whisper-cli") && has("say");
const S = (f) => fileURLToPath(new URL(f, import.meta.url));

test("assemble --voice builds cam.mp4 from silent shots and times captions to the voice-over", { skip: !ready && "needs ffmpeg, whisper-cli and say" }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), "convra-vo-"));
  mkdirSync(path.join(dir, "takes"));
  for (const [i, d] of [[1, 3], [2, 3.5]]) {
    spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `color=c=0x334455:s=1080x1920:d=${d}:r=30`, "-c:v", "libx264", "-pix_fmt", "yuv420p", path.join(dir, "takes", `s${i}.mp4`)]);
  }
  spawnSync("say", ["-v", "Meijia", "-o", path.join(dir, "takes", "vo.aiff"), "第一步把問題丟給它。第二步讓它幫你挑毛病。"]);
  writeFileSync(path.join(dir, "takes.json"), JSON.stringify({
    takes: [{ file: "takes/s1.mp4", seg: 1 }, { file: "takes/s2.mp4", seg: 2 }],
    script: [{ id: "a", text: "第一步把問題丟給它", chunks: ["第一步", "把問題丟給它"] }, { id: "b", text: "第二步讓它幫你挑毛病", chunks: ["第二步", "讓它幫你挑毛病"] }],
  }));
  const r = spawnSync(process.execPath, [S("./assemble.mjs"), path.join(dir, "takes.json"), path.join(dir, "hf"), "--voice", path.join(dir, "takes", "vo.aiff")], { encoding: "utf8" });
  const out = JSON.parse(r.stdout.trim().split("\n").pop());
  assert.equal(out.ok, true, r.stdout + r.stderr);
  assert.deepEqual(out.misses, []);
  const streams = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", path.join(dir, "hf", "assets", "video", "cam.mp4")], { encoding: "utf8" }).stdout;
  assert.match(streams, /audio/);
  assert.ok(existsSync(path.join(dir, "hf", "assets", "audio", "vo.wav")));
  const timing = JSON.parse(readFileSync(path.join(dir, "hf", "timing.json"), "utf8"));
  assert.ok(timing.sent.b.s > timing.sent.a.s);

  const q = spawnSync(process.execPath, [S("./qc.mjs"), path.join(dir, "takes.json"), path.join(dir, "qc"), "--voice", path.join(dir, "takes", "vo.aiff")], { encoding: "utf8" });
  const qo = JSON.parse(q.stdout.trim().split("\n").pop());
  assert.equal(qo.ok, true, q.stdout + q.stderr);
  assert.deepEqual(qo.missing, [], "silent shots must not count as missing lines");
});

test("assemble survives a silent take in host mode (silent track, no crash)", { skip: !has("ffmpeg") && "needs ffmpeg" }, async () => {
  const { takeHasAudio } = await import("./lib/media.mjs");
  const dir = mkdtempSync(path.join(tmpdir(), "convra-silent-"));
  const f = path.join(dir, "s.mp4");
  spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=black:s=320x568:d=1:r=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", f]);
  assert.equal(await takeHasAudio(f), false);
});
