import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, copyFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildProject } from "./build.mjs";
import { COMPONENTS } from "../kit/schema.mjs";

const FIX = new URL("../kit/test-fixtures/", import.meta.url);
const tmp = () => mkdtempSync(path.join(tmpdir(), "convra-kit-"));

/** A project folder holding timing.json and a composition with these blocks. */
function project(blocks, extra = {}) {
  const dir = tmp();
  copyFileSync(new URL("timing.json", FIX), path.join(dir, "timing.json"));
  const c = { version: 1, size: [1080, 1920], accent: "#FF6A00", background: "#111111",
    footage: { cam: "assets/video/cam.mp4" }, timing: "timing.json", blocks, ...extra };
  writeFileSync(path.join(dir, "composition.json"), JSON.stringify(c));
  return path.join(dir, "composition.json");
}

const SAMPLE_PROPS = {
  glassCard: { title: "重點", lines: ["一", "二"] },
  chat: { me: "幫我寫文案", ai: "好,這是三個版本" },
  taskList: { title: "進度", tasks: ["寫初稿", "挑毛病", "定稿"] },
  typewriter: { title: "輸入", text: "幫我做一支 reel" },
  cursorClick: { title: "按這裡", button: "＋ 新增" },
  phoneSave: { toast: "已儲存" },
  folderFiles: { label: "素材", files: ["A", "B", "C"] },
  stepRoad: { steps: ["第一步", "第二步"], active: 0 },
  heroWords: { top: "AI", left: "兩個", right: "一起" },
  realScreen: { src: "assets/img/screen.png", url: "convra.net" },
  mockCard: { title: "示意畫面", lines: ["一行"] },
  lowerThird: { name: "Mia", role: "品牌主持人" },
  commentCta: { keyword: "一起用", reply: "私訊給你了" },
  dmDrop: { from: "Mia", text: "完整步驟在這裡" },
  segmentFlash: {},
  captions: {},
  flow: { from: { label: "Claude", sub: "負責寫" }, to: { label: "GPT", sub: "負責挑" } },
  realPhoto: { src: "assets/real/result.jpg", label: "成品" },
};

test("a missing anchor id becomes a skip warning, not an error", async () => {
  const { warnings } = await buildProject(project([
    { component: "lowerThird", at: "S:a", props: { name: "x" } },
    { component: "glassCard", at: "S:zz", props: { title: "x" } },
  ]), tmp());
  assert.match(warnings[0], /^skip block 1 \(glassCard\): no sentence "zz"/);
});

test("build is deterministic", async () => {
  const f = project([{ component: "glassCard", at: "S:a", until: "E:b", props: SAMPLE_PROPS.glassCard }]);
  assert.equal((await buildProject(f, tmp())).indexHtml, (await buildProject(f, tmp())).indexHtml);
});

test("the brand accent reaches the CSS", async () => {
  const { indexHtml } = await buildProject(project([]), tmp());
  assert.match(indexHtml, /--accent:\s*#FF6A00/);
});

test("every component renders and the built page keeps its placeholders filled", async () => {
  const blocks = COMPONENTS.map((c, i) => ({ component: c, at: i % 2 ? "S:b" : "S:a", until: "E:c", props: SAMPLE_PROPS[c] }));
  const out = tmp();
  const { indexHtml, warnings } = await buildProject(project(blocks), out);
  assert.deepEqual(warnings, []);
  assert.doesNotMatch(indexHtml, /__[A-Z]+__/);
  assert.ok(existsSync(path.join(out, "hyperframes.json")));
  assert.ok(existsSync(path.join(out, "assets/fonts/NotoSansTC-Var.ttf")));
});

test("mockCard renders the 示意 badge and realScreen the 實際畫面 badge", async () => {
  const { indexHtml } = await buildProject(project([
    { component: "mockCard", at: "S:a", props: SAMPLE_PROPS.mockCard },
    { component: "realScreen", at: "S:b", props: SAMPLE_PROPS.realScreen },
  ]), tmp());
  assert.match(indexHtml, /class="badge demo">示意</);
  assert.match(indexHtml, /class="badge real">實際畫面</);
});

test("light: true drops the backdrop blur class", async () => {
  const { indexHtml } = await buildProject(project([{ component: "glassCard", at: "S:a", props: { ...SAMPLE_PROPS.glassCard, light: true } }]), tmp());
  assert.match(indexHtml, /class="card light/);
});

test("an invalid composition throws with its errors", async () => {
  await assert.rejects(buildProject(project([{ component: "spinner", at: "S:a", props: {} }]), tmp()), /spinner/);
});

test("user text is escaped", async () => {
  const { indexHtml } = await buildProject(project([{ component: "glassCard", at: "S:a", props: { title: "<script>x</script>" } }]), tmp());
  assert.doesNotMatch(indexHtml, /<script>x<\/script>/);
  assert.ok(readFileSync(path.join(path.dirname(project([])), "timing.json")));
});

test("text on the accent is dark for a bright accent and white for a dark one", async () => {
  assert.match((await buildProject(project([]), tmp())).indexHtml, /--on-accent:\s*#1d1a17/);
  assert.match((await buildProject(project([], { accent: "#1E3A8A" }), tmp())).indexHtml, /--on-accent:\s*#ffffff/);
});

test("no kit text is set below the 28 px phone floor", async () => {
  const { indexHtml } = await buildProject(project(COMPONENTS.map((c) => ({ component: c, at: "S:a", props: SAMPLE_PROPS[c] }))), tmp());
  const sizes = [...indexHtml.matchAll(/font-size:\s*(\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(sizes.length > 0);
  assert.deepEqual(sizes.filter((s) => s < 28), []);
});

test("flow draws two nodes and a link", async () => {
  const { indexHtml } = await buildProject(project([{ component: "flow", at: "S:a", until: "E:b", props: SAMPLE_PROPS.flow }]), tmp());
  assert.match(indexHtml, /class="fl-node a"[^>]*>[\s\S]*Claude/);
  assert.match(indexHtml, /class="fl-link"/);
});

test("the CLI runs when started through a symlinked path (macOS /var → /private/var)", async () => {
  const { symlinkSync, mkdtempSync: mk } = await import("node:fs");
  const { spawnSync } = await import("node:child_process");
  const { fileURLToPath } = await import("node:url");
  const link = path.join(mk(path.join(tmpdir(), "convra-link-")), "plugin");
  symlinkSync(path.resolve(fileURLToPath(new URL("..", import.meta.url))), link);
  const comp = project([{ component: "captions", at: 0 }]);
  for (const script of ["scripts/build.mjs", "kit/sfx/make-sfx.mjs"]) {
    const args = script.includes("sfx") ? [path.join(link, script), mk(path.join(tmpdir(), "sfx-"))] : [path.join(link, script), comp, tmp()];
    const r = spawnSync(process.execPath, args, { encoding: "utf8" });
    assert.match(r.stdout, /"ok":true/, `${script}: ${r.stdout}${r.stderr}`);
  }
});

test("text containing </script> cannot close the inline script", async () => {
  const dir = tmp();
  writeFileSync(path.join(dir, "timing.json"), JSON.stringify({ sent: { a: { s: 0, e: 1 } }, chunks: { a: [["hi</script><script>alert(1)</script>", 0, 1]] }, segs: [[0, 2]], dur: 2 }));
  writeFileSync(path.join(dir, "composition.json"), JSON.stringify({ version: 1, size: [1080, 1920], accent: "#FF6A00", footage: { cam: "c.mp4" }, timing: "timing.json",
    blocks: [{ component: "captions", at: 0 }, { component: "typewriter", at: "S:a", props: { title: "t", text: "x</script><b>y" } }] }));
  const { indexHtml } = await buildProject(path.join(dir, "composition.json"), tmp());
  assert.equal(indexHtml.match(/<\/script>/gi).length, 2, "only the GSAP tag and the runtime tag close");
});

test("a non-numeric layout prop is refused, not pasted into style", async () => {
  await assert.rejects(
    buildProject(project([{ component: "lowerThird", at: "S:a", props: { name: "x", top: "1\"><img src=x onerror=alert(2)>" } }]), tmp()),
    /top must be a number/,
  );
});

test("timing.json without dur still drives the painter for the whole film", async () => {
  const dir = tmp();
  writeFileSync(path.join(dir, "timing.json"), JSON.stringify({ sent: { a: { s: 0, e: 1 } }, chunks: { a: [["一", 0, 1]] }, segs: [[0, 4.5]] }));
  writeFileSync(path.join(dir, "composition.json"), JSON.stringify({ version: 1, size: [1080, 1920], accent: "#FF6A00", footage: { cam: "c.mp4" }, timing: "timing.json", blocks: [] }));
  const { indexHtml } = await buildProject(path.join(dir, "composition.json"), tmp());
  assert.match(indexHtml, /"dur":4\.5/);
});

test("a caption-chunk anchor past the last chunk and an until before at are named, not silent", async () => {
  const { warnings } = await buildProject(project([
    { component: "glassCard", at: "C:a:9", props: { title: "x" } },
    { component: "glassCard", at: "E:b", until: "S:a", props: { title: "y" } },
  ]), tmp());
  assert.ok(warnings.some((w) => /block 0 .*chunk 9.*has 2/.test(w)), warnings.join(" | "));
  assert.ok(warnings.some((w) => /block 1 .*ends before it starts/.test(w)), warnings.join(" | "));
});

test("realPhoto shows the user's own photo or video with the 實際畫面 badge; a video is a timed clip", async () => {
  const { indexHtml } = await buildProject(project([
    { component: "realPhoto", at: "S:a", until: "E:a", props: { src: "assets/real/result.jpg", label: "成品" } },
    { component: "realPhoto", at: "S:b", until: "E:b", props: { src: "assets/real/process.mp4", label: "過程" } },
  ]), tmp());
  assert.match(indexHtml, /<img[^>]+src="assets\/real\/result\.jpg"/);
  assert.match(indexHtml, /<video[^>]+src="assets\/real\/process\.mp4"[^>]+data-start="2\.6"[^>]+data-duration="2\.5"/);
  // the renderer finds media by id — a video without one renders frozen
  assert.match(indexHtml, /<video id="b1-media"[^>]+src="assets\/real\/process\.mp4"/);
  assert.equal((indexHtml.match(/class="badge real">實際畫面</g) || []).length, 2);
});

test("realPhoto stays below the captions by default", async () => {
  const { CARD_BAND } = await import("../kit/zones.mjs");
  const { indexHtml } = await buildProject(project([{ component: "realPhoto", at: "S:a", props: { src: "assets/real/result.jpg" } }]), tmp());
  const top = Number(indexHtml.match(/class="rp" id="b0" style="top:(\d+)px/)[1]);
  assert.ok(top >= CARD_BAND.top, `top ${top}`);
});
