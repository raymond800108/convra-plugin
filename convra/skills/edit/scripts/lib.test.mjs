import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { cutArgs, expectedFrames, framesMatch, frameFilter, isAllowedUrl, parseSilences, safeJoin, toWords, unlag, unsmear } from "./lib.mjs";

const STDERR = `
[silencedetect @ 0x6000] silence_start: 5.012
[silencedetect @ 0x6000] silence_end: 8.01 | silence_duration: 2.998
size=N/A time=00:00:12.00 bitrate=N/A
[silencedetect @ 0x6000] silence_start: 11.2
`;

test("parseSilences reads ffmpeg silencedetect output", () => {
  assert.deepEqual(parseSilences(STDERR, 12), [
    { start: 5.012, end: 8.01 },
    { start: 11.2, end: 12 },
  ]);
});

test("parseSilences closes a trailing silence at the end of the take", () => {
  assert.deepEqual(parseSilences("silence_start: 3\n", 4), [{ start: 3, end: 4 }]);
});

test("toWords reads HyperFrames' flat transcript and drops empty words", () => {
  const out = toWords([
    { text: "別", start: 0, end: 0.16, id: "w0" },
    { text: " ", start: 0.16, end: 0.2, id: "w1" },
    { text: "再", start: 0.2, end: 0.32, id: "w2" },
  ]);
  assert.deepEqual(out, [
    { text: "別", start: 0, end: 0.16 },
    { text: "再", start: 0.2, end: 0.32 },
  ]);
});

test("toWords accepts a {words: [...]} wrapper too", () => {
  assert.equal(toWords({ words: [{ text: "a", start: 0, end: 1 }] }).length, 1);
});

test("frameFilter centre-crops landscape and fits vertical", () => {
  assert.match(frameFilter(1920, 1080), /crop=1080:1920/);
  assert.match(frameFilter(720, 1280), /scale=1080:1920/);
});

test("cutArgs selects video frames and trims audio per span with short fades", () => {
  const keep = [
    { start: 0, end: 1 },
    { start: 2, end: 3.5 },
  ];
  const args = cutArgs({ input: "in.mp4", output: "out.mp4", keep, fps: 30, width: 1080, height: 1920 });
  const graph = args[args.indexOf("-filter_complex") + 1];
  assert.match(graph, /fps=30/);
  // By frame index on the fps grid, never by rounded seconds.
  assert.match(graph, /between\(n,0,29\)\+between\(n,60,104\)/);
  assert.match(graph, /asplit=2/);
  assert.equal((graph.match(/afade=t=out/g) ?? []).length, 2);
  assert.match(graph, /concat=n=2:v=0:a=1/);
  assert.equal(args.at(-1), "out.mp4");
});

test("cutArgs handles a single kept span without asplit", () => {
  const args = cutArgs({ input: "in.mp4", output: "o.mp4", keep: [{ start: 0, end: 5 }], fps: 30, width: 1080, height: 1920 });
  const graph = args[args.indexOf("-filter_complex") + 1];
  assert.doesNotMatch(graph, /asplit/);
});

test("isAllowedUrl takes Convra's own hosts and this machine, nothing else", () => {
  assert.equal(isAllowedUrl("https://studio.convra.net/fonts/edit-caption.ttf"), true);
  assert.equal(isAllowedUrl("https://0123abcd.r2.cloudflarestorage.com/convra/edits/u/e/bundle.json?X-Amz-Signature=1"), true);
  // What compose really returns (virtual-hosted: <bucket>.<account>.r2…) — rejected until 2026-11-10.
  assert.equal(isAllowedUrl("https://convra-media.0d84e548ba1c9a76.r2.cloudflarestorage.com/edits/u/e/bundle.json?X-Amz-Signature=1"), true);
  assert.equal(isAllowedUrl("https://a.b.0d84e548.r2.cloudflarestorage.com/x"), false);
  assert.equal(isAllowedUrl("https://attacker.example/bundle.json"), false);
  assert.equal(isAllowedUrl("https://convra.net.attacker.example/x"), false);
  assert.equal(isAllowedUrl("https://r2.cloudflarestorage.com.evil.io/x"), false);
  assert.equal(isAllowedUrl("http://localhost:8765/bundle.json"), true);
  assert.equal(isAllowedUrl("http://127.0.0.1:8765/x"), true);
  assert.equal(isAllowedUrl("http://evil.example/x"), false);
  assert.equal(isAllowedUrl("file:///etc/passwd"), false);
  assert.equal(isAllowedUrl("http://localhost.evil.example/x"), false);
});

test("expectedFrames counts whole frames per span on the grid", () => {
  assert.equal(expectedFrames([{ start: 0, end: 1 }, { start: 2, end: 3.5 }], 30), 75);
  assert.equal(expectedFrames([{ start: 1 / 30 * 2, end: 1 / 30 * 5 }], 30), 3);
});

function hasFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

test("a real cut keeps exactly the frames the plan says, whatever the rounding", { skip: !hasFfmpeg() }, () => {
  // Edges at k/30 with k mod 3 = 1 and 2 — the values whose decimal rounding
  // used to add or drop a frame per span (reviewer measured 132 vs 128).
  const dir = mkdtempSync(path.join(tmpdir(), "convra-cut-"));
  const src = path.join(dir, "src.mp4");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=size=320x568:rate=30:duration=6",
    "-f", "lavfi", "-i", "sine=frequency=300:duration=6", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", src]);
  const f = (k) => k / 30;
  const keep = [
    { start: f(1), end: f(29) }, { start: f(32), end: f(59) },
    { start: f(62), end: f(89) }, { start: f(95), end: f(149) },
  ];
  const out = path.join(dir, "out.mp4");
  execFileSync("ffmpeg", cutArgs({ input: src, output: out, keep, fps: 30, width: 320, height: 568 }));
  const frames = Number(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v:0",
    "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", out], { encoding: "utf8" }).trim());
  assert.equal(frames, expectedFrames(keep, 30));
  const audio = Number(execFileSync("ffprobe", ["-v", "error", "-select_streams", "a:0",
    "-show_entries", "stream=duration", "-of", "csv=p=0", out], { encoding: "utf8" }).trim());
  assert.ok(Math.abs(audio - frames / 30) < 0.05, `audio ${audio}s vs video ${frames / 30}s`);
});

test("safeJoin keeps every path inside the project", () => {
  const root = "/tmp/proj";
  assert.equal(safeJoin(root, "index.html"), "/tmp/proj/index.html");
  assert.equal(safeJoin(root, "assets/fonts/caption.ttf"), "/tmp/proj/assets/fonts/caption.ttf");
  for (const bad of ["../../.zshrc", "assets/../../x", "/etc/passwd", "assets/./x", "", "a\\..\\b", "assets/../index.html"]) {
    assert.equal(safeJoin(root, bad), null, bad);
  }
});

test("cutArgs refuses an fps that is not a small whole number", () => {
  assert.throws(() => cutArgs({ input: "i", output: "o", keep: [{ start: 0, end: 1 }], fps: "30,metadata=mode=print:file=/tmp/x", width: 1080, height: 1920 }));
  assert.throws(() => cutArgs({ input: "i", output: "o", keep: [{ start: 0, end: 1 }], fps: 0, width: 1080, height: 1920 }));
});

test("a span ending at the very end of the source may lose only the final frame", { skip: !hasFfmpeg() }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), "convra-tail-"));
  const src = path.join(dir, "src.mp4");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=size=320x568:rate=30:duration=2",
    "-f", "lavfi", "-i", "sine=frequency=300:duration=2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", src]);
  const keep = [{ start: 0, end: 0.5 }, { start: 1, end: 2 }];
  const out = path.join(dir, "out.mp4");
  execFileSync("ffmpeg", cutArgs({ input: src, output: out, keep, fps: 30, width: 320, height: 568 }));
  const frames = Number(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v:0",
    "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", out], { encoding: "utf8" }).trim());
  assert.ok(framesMatch(frames, keep, 30), `${frames} vs ${expectedFrames(keep, 30)}`);
  assert.ok(!framesMatch(expectedFrames(keep, 30) - 2, keep, 30));
  assert.ok(!framesMatch(expectedFrames(keep, 30) + 1, keep, 30));
});

test("unsmear moves words Whisper put inside a silence that nothing was said before onto its end", () => {
  // Real speech starts at 0.68; Whisper says 我三 at 0.01–0.26.
  const words = [
    { text: "我", start: 0.01, end: 0.12 }, { text: "三", start: 0.13, end: 0.26 },
    { text: "碰", start: 0.68, end: 1.0 }, { text: "了", start: 1.0, end: 1.2 },
  ];
  const out = unsmear(words, [{ start: 0, end: 0.68 }]);
  assert.ok(out[0].start >= 0.68 && out[1].start > out[0].start);
  assert.ok(out[2].start >= out[1].end);
  assert.ok(out[3].start - out[2].end < 0.01 && out[3].end === 1.2);
});

test("unsmear leaves a silence alone when speech runs right up to it (a dragged tail)", () => {
  const words = [{ text: "好", start: 1, end: 2.4 }, { text: "嗎", start: 2.1, end: 2.5 }];
  assert.deepEqual(unsmear(words, [{ start: 2, end: 3 }]), words);
});

// 2026-11-10 owner review: 「一…一拍之前」. The retake 「一 拍之前…」 is said at
// 6.27s, Whisper starts 「1」 at 6.48s, the retake cut starts there and the
// first 「一」 survives in front of the kept take.
const RETAKE = [
  { text: "个", start: 5.71, end: 5.96 },
  { text: "1", start: 6.48, end: 6.62 },
  { text: "拍", start: 6.62, end: 6.82 },
  { text: "之前", start: 6.84, end: 7.3 },
];
const PAUSES = [{ start: 5.788, end: 6.271 }, { start: 6.525, end: 6.652 }];

test("unlag starts a word that follows a pause where the audio starts, not where Whisper heard it", () => {
  const out = unlag(RETAKE, PAUSES);
  assert.equal(out[1].start, 6.271);
  assert.equal(out[1].end, 6.62);
});

test("unlag leaves a word alone when the word before it is still being said after the pause", () => {
  // 拍 runs 6.62–6.82, across the 6.525–6.652 pause: 之前 is not late.
  const out = unlag(RETAKE, PAUSES);
  assert.equal(out[3].start, 6.84);
  assert.deepEqual(out.slice(2), RETAKE.slice(2));
});

test("unlag does not reach back more than half a second", () => {
  const words = [{ text: "好", start: 2.0, end: 2.2 }];
  assert.deepEqual(unlag(words, [{ start: 1.0, end: 1.4 }]), words);
});

test("unsmear moves a phrase Whisper started inside a silence even when a word ended just before it", () => {
  // 2026-11-10: 影片 ends 0.2 s before the pause; 「4 叫它建」 really starts at its end (26.534).
  const words = [
    { text: "影片", start: 23.74, end: 23.84 },
    { text: "4", start: 24.98, end: 25.07 }, { text: "叫", start: 25.14, end: 25.36 },
    { text: "草", start: 26.6, end: 27.1 },
  ];
  const out = unsmear(words, [{ start: 24.038, end: 26.534 }]);
  assert.equal(out[0].end, 23.84);
  assert.equal(out[1].start, 26.534);
  assert.ok(out[2].start >= out[1].end && out[3].start >= out[2].end);
});

test("unsmear leaves the tail of a phrase inside the silence and moves only what comes after a gap", () => {
  // 指令 was said before the 8.683 pause; Whisper ends 指 at 8.70 and puts 令 at 8.71.
  // The retake 「1 終端機」 starts after the pause; Whisper says 8.92.
  const words = [
    { text: "指", start: 8.66, end: 8.7 }, { text: "令", start: 8.71, end: 8.9 },
    { text: "1", start: 8.92, end: 9.45 }, { text: "中", start: 9.8, end: 9.9 },
  ];
  const out = unsmear(words, [{ start: 8.683, end: 9.73 }]);
  assert.equal(out[1].start, 8.71);
  assert.equal(out[2].start, 9.73);
});

test("unsmear keeps words in order after every silence it moves words out of, not only the last", () => {
  const words = [
    { text: "2", start: 13.88, end: 14.1 }, { text: "打", start: 14.1, end: 14.49 }, { text: "斜", start: 14.49, end: 15.67 },
    { text: "线", start: 15.67, end: 16.9 },
    { text: "影片", start: 23.74, end: 23.84 }, { text: "4", start: 24.98, end: 25.07 }, { text: "叫", start: 26.6, end: 26.8 },
  ];
  const out = unsmear(words, [{ start: 13.723, end: 15.63 }, { start: 24.038, end: 26.534 }]);
  for (let i = 1; i < out.length; i++) assert.ok(out[i].start >= out[i - 1].end - 1e-9, `${out[i].text} starts before ${out[i - 1].text} ends`);
});
