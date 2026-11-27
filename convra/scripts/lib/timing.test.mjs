import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { alignScript, clampPitch, segsFrom } from "./timing.mjs";

/** Whisper-style words: one entry per token with times. */
const words = (spec) => spec.map(([text, start, end]) => ({ text, start, end }));
const L = [
  { id: "n1", text: "還在煩惱要用哪一個", chunks: ["還在煩惱", "要用*哪一個"] },
  { id: "n2", text: "這個不用選", chunks: ["這個", "不用選"] },
  { id: "n3", text: "兩個一起用", chunks: ["兩個", "*一起用"] },
];
const WORDS = words([
  ["还在", 0.2, 0.6], ["烦恼", 0.6, 1.0], ["要用", 1.05, 1.4], ["哪一个", 1.4, 2.0],
  ["这个", 2.3, 2.7], ["不用选", 2.7, 3.4],
  ["两个", 3.7, 4.1], ["一起用", 4.1, 4.9],
]);

test("alignScript finds each line and returns its start/end", () => {
  const { timing, misses } = alignScript(L, WORDS);
  assert.deepEqual(misses, []);
  assert.ok(Math.abs(timing.sent.n1.s - 0.2) < 0.05, `n1.s ${timing.sent.n1.s}`);
  assert.ok(Math.abs(timing.sent.n1.e - 2.0) < 0.05, `n1.e ${timing.sent.n1.e}`);
  assert.ok(Math.abs(timing.sent.n3.e - 4.9) < 0.05);
});

test("Simplified transcript still matches a Traditional script (这/這, 选/選)", () => {
  const { timing } = alignScript(L, WORDS);
  assert.ok(Math.abs(timing.sent.n2.s - 2.3) < 0.05, `n2.s ${timing.sent.n2.s}`);
});

test("chunks keep their text (with *) and their times are monotonic inside a line", () => {
  const { timing } = alignScript(L, WORDS);
  assert.equal(timing.chunks.n1[1][0], "要用*哪一個");
  const starts = Object.values(timing.chunks).flat().map((c) => c[1]);
  assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
  assert.ok(Math.abs(timing.chunks.n1[1][1] - 1.05) < 0.05, `chunk start ${timing.chunks.n1[1][1]}`);
});

test("a line that was never spoken is a miss, not a crash", () => {
  const spoken = WORDS.filter((w) => !["这个", "不用选"].includes(w.text));
  const { timing, misses } = alignScript(L, spoken);
  assert.deepEqual(misses, ["n2"]);
  assert.ok(timing.sent.n2, "a missed line still gets interpolated times");
});

test("mixed Latin + CJK lines match word by word", () => {
  const lines = [{ id: "a", text: "用 Claude 寫", chunks: ["用 Claude", "寫"] }];
  const { misses, timing } = alignScript(lines, words([["用", 0, 0.2], ["claude", 0.2, 0.7], ["写", 0.7, 1.0]]));
  assert.deepEqual(misses, []);
  assert.ok(Math.abs(timing.chunks.a[1][1] - 0.7) < 0.05);
});

test("clampPitch keeps 0.93–1.08", () => {
  assert.equal(clampPitch(0.8), 0.93);
  assert.equal(clampPitch(1.2), 1.08);
  assert.equal(clampPitch(1.0), 1.0);
  assert.equal(clampPitch(undefined), 1.0);
});

test("segsFrom turns take lengths into [start, end] pairs", () => {
  assert.deepEqual(segsFrom([2, 3.5]), [[0, 2], [2, 5.5]]);
});

test("assemble refuses zoom 1.6 before touching any file", () => {
  const script = fileURLToPath(new URL("../assemble.mjs", import.meta.url));
  const r = spawnSync(process.execPath, [script, "/nope/takes.json", "/nope/out", "--zoom", "1.6"], { encoding: "utf8" });
  const out = JSON.parse(r.stdout.trim().split("\n").pop());
  assert.equal(out.ok, false);
  assert.equal(out.error, "zoom_too_large");
});

test("the take audio chain resamples to 48 kHz before shifting pitch, and pads to the picture", async () => {
  const { takeAudioFilter } = await import("./timing.mjs");
  const f = takeAudioFilter({ pitch: 1.03, speed: 1.1, durationSec: 5.5 });
  assert.ok(f.indexOf("aresample=48000") < f.indexOf("asetrate=48000*1.03"), f);
  assert.match(f, /apad=whole_dur=5\.5,atrim=0:5\.5$/);
  assert.doesNotMatch(takeAudioFilter({ pitch: 1, speed: 1.1, durationSec: 2 }), /asetrate/);
});

test("a trim past the clip's end is clamped to the picture, so audio is not padded longer than video", async () => {
  const { trimmedSeconds } = await import("./timing.mjs");
  assert.equal(trimmedSeconds([1, 99], 6), 5);
  assert.equal(trimmedSeconds([1, 4], 6), 3);
  assert.equal(trimmedSeconds(undefined, 6), 6);
});

test("planTiming estimates sentence and chunk times from plan beats (syllable-weighted, inside each beat)", async () => {
  const { planTiming } = await import("./timing.mjs");
  const plan = { beats: [
    { id: "b1", seconds: 4, lines: [{ id: "o1", text: "還在煩惱", chunks: ["還在", "煩惱"] }, { id: "o2", text: "不用選", chunks: ["不用選"] }] },
    { id: "b2", seconds: 6, lines: [{ id: "n1", text: "第一步把問題丟給它", chunks: ["第一步", "把問題丟給它"] }] },
  ] };
  const t = planTiming(plan);
  assert.deepEqual(t.segs, [[0, 4], [4, 10]]);
  assert.equal(t.dur, 10);
  assert.ok(t.sent.o1.s >= 0 && t.sent.o1.e <= t.sent.o2.s && t.sent.o2.e <= 4);
  assert.ok(t.sent.n1.s >= 4 && t.sent.n1.e <= 10);
  assert.equal(t.chunks.n1.length, 2);
  assert.ok(t.chunks.n1[1][1] > t.chunks.n1[0][1]);
});

test("Chinese numerals and digits fold to the same tokens (四十 = 40, 一百二 = 120, 兩千 = 2000)", async () => {
  const { tokens } = await import("./timing.mjs");
  assert.deepEqual(tokens("一塊成本四十塊,賣一百二,一週做三十塊,多出兩千多塊"), tokens("一块成本40块,卖120,一周做30块,多出2000多块"));
  assert.deepEqual(tokens("三百五十元"), tokens("350元"));
  assert.deepEqual(tokens("十二個"), tokens("12個"));
});

test("a proof line full of numbers is found by QC when whisper writes digits", async () => {
  const { lineCoverage } = await import("./qc.mjs");
  const r = lineCoverage([{ id: "s3", text: "算一下,一塊成本四十塊,賣一百二,一週做三十塊。" }], [{ text: "算一下一块成本40块卖120一周做30块", start: 0, end: 4 }]);
  assert.equal(r[0].found, true, JSON.stringify(r[0]));
});
