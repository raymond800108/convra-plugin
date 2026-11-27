import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { lineCoverage, medianPitchHz, pitchDrift } from "./qc.mjs";

const words = (s) => [...s].filter((c) => c.trim()).map((text, i) => ({ text, start: i * 0.2, end: i * 0.2 + 0.2 }));

test("a misheard brand name is reported not found with its best guess", () => {
  const r = lineCoverage([{ id: "n1", text: "用 Convra 一鍵生成", chunks: [] }], words("用康瑞一键生成"));
  assert.equal(r[0].found, false);
  assert.match(r[0].best, /康瑞/);
});

test("a spoken line is found with score ≥ 0.8", () => {
  const r = lineCoverage([{ id: "n1", text: "這個不用選", chunks: [] }], words("这个不用选"));
  assert.equal(r[0].found, true);
  assert.ok(r[0].score >= 0.8, String(r[0].score));
});

test("pitchDrift flags a segment 27 Hz low as needing ×1.08+", () => {
  const d = pitchDrift([220, 220, 193, 220]);
  assert.equal(d.refHz, 220);
  assert.deepEqual(d.outOfRange, [2]);
  assert.ok(d.factors[2] > 1.08);
});

test("pitchDrift within range flags nothing", () => {
  assert.deepEqual(pitchDrift([210, 220, 215]).outOfRange, []);
});

test("medianPitchHz reads a 200 Hz tone within 5 %", async () => {
  const f = path.join(mkdtempSync(path.join(tmpdir(), "convra-qc-")), "tone.wav");
  spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "sine=f=200:d=2", "-ar", "16000", f]);
  const hz = await medianPitchHz(f);
  assert.ok(Math.abs(hz - 200) / 200 < 0.05, `got ${hz}`);
});

test("with two takes the reference is their average, so natural intonation is not flagged", () => {
  const d = pitchDrift([222.2, 205.1]);
  assert.ok(Math.abs(d.refHz - 213.65) < 0.01, String(d.refHz));
  assert.deepEqual(d.outOfRange, []);
});

test("the best match keeps a misheard Latin brand name in its place (no CJK-only drift)", () => {
  const r = lineCoverage([{ id: "x", text: "用 Convra 做三步" }], [{ text: "用Comvra做", start: 0, end: 1 }, { text: "三步", start: 1, end: 1.5 }]);
  assert.equal(r[0].found, false);
  assert.equal(r[0].best, "用Comvra做三步");
});
