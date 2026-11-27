import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { makeSfx } from "./make-sfx.mjs";

const probe = (f) => Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" }).stdout.trim());
const maxDb = (f) => Number((spawnSync("ffmpeg", ["-hide_banner", "-i", f, "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" }).stderr.match(/max_volume:\s*(-?[\d.]+) dB/) || [])[1]);

test("makes four short, audible sfx files", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "convra-sfx-"));
  const out = await makeSfx(dir);
  for (const k of ["whoosh", "pop", "click", "flash"]) assert.ok(existsSync(out[k]), k);
  const d = Object.fromEntries(Object.entries(out).map(([k, f]) => [k, probe(f)]));
  assert.ok(d.whoosh >= 0.3 && d.whoosh <= 0.8, `whoosh ${d.whoosh}`);
  assert.ok(d.pop < 0.25, `pop ${d.pop}`);
  assert.ok(d.click < 0.1, `click ${d.click}`);
  assert.ok(d.flash >= 0.2 && d.flash <= 0.6, `flash ${d.flash}`);
  for (const [k, f] of Object.entries(out)) assert.ok(maxDb(f) > -30, `${k} is silent`);
});

test("a second run reuses the files", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "convra-sfx-"));
  const a = await makeSfx(dir);
  const b = await makeSfx(dir);
  assert.deepEqual(a, b);
});

test("doctor and mix share one sfx cache: CONVRA_SFX_CACHE, else ~/.cache/convra/sfx", async () => {
  const { sfxCacheDir } = await import("./make-sfx.mjs");
  const { homedir } = await import("node:os");
  const prev = process.env.CONVRA_SFX_CACHE;
  process.env.CONVRA_SFX_CACHE = "/tmp/x-sfx";
  assert.equal(sfxCacheDir(), "/tmp/x-sfx");
  delete process.env.CONVRA_SFX_CACHE;
  assert.equal(sfxCacheDir(), path.join(homedir(), ".cache", "convra", "sfx"));
  if (prev) process.env.CONVRA_SFX_CACHE = prev;
});
