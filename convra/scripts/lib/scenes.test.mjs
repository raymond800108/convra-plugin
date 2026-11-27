import { test } from "node:test";
import assert from "node:assert/strict";
import { beatsFrom, parseSceneTimes } from "./scenes.mjs";

const STDERR = [
  "[Parsed_showinfo_1 @ 0x12a80a7d0] n:   0 pts:1200000 pts_time:1.2     duration:  40000 duration_time:0.04    fmt:yuv420p",
  "frame=  100 fps=0.0 q=-0.0 size=N/A time=00:00:04.00",
  "[Parsed_showinfo_1 @ 0x12a80a7d0] n:   1 pts:3470000 pts_time:3.47    duration:  40000 duration_time:0.04    fmt:yuv420p",
  "[Parsed_showinfo_1 @ 0x12a80a7d0] n:   2 pts:7900000 pts_time:7.9     duration:  40000 duration_time:0.04    fmt:yuv420p",
].join("\n");

test("parseSceneTimes reads every showinfo pts_time", () => {
  assert.deepEqual(parseSceneTimes(STDERR), [1.2, 3.47, 7.9]);
});

test("beatsFrom with no words gives beats with empty text", () => {
  const b = beatsFrom([1.2, 3.47], 5, []);
  assert.deepEqual(b, [{ start: 0, end: 1.2, text: "" }, { start: 1.2, end: 3.47, text: "" }, { start: 3.47, end: 5, text: "" }]);
});

test("beatsFrom assigns each word to the beat containing its start", () => {
  const b = beatsFrom([2], 4, [{ text: "你好", start: 0.5, end: 1 }, { text: "世界", start: 1.9, end: 2.4 }, { text: "!", start: 3, end: 3.2 }]);
  assert.equal(b[0].text, "你好世界");
  assert.equal(b[1].text, "!");
});

test("cuts closer than 0.3 s merge into one", () => {
  assert.equal(beatsFrom([1.0, 1.1, 2.0], 3, []).length, 3);
});
