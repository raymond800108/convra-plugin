import { test } from "node:test";
import assert from "node:assert/strict";
import { contentTypeFor, needsConvert, installHint, isConvraHost, markup, validateDeck, CAROUSEL_SYSTEMS } from "./common.mjs";

test("contentTypeFor maps the upload types Convra accepts", () => {
  assert.equal(contentTypeFor("/a/b.JPG"), "image/jpeg");
  assert.equal(contentTypeFor("x.jpeg"), "image/jpeg");
  assert.equal(contentTypeFor("x.png"), "image/png");
  assert.equal(contentTypeFor("x.webp"), "image/webp");
  assert.equal(contentTypeFor("x.mp4"), "video/mp4");
  assert.equal(contentTypeFor("x.mov"), "video/quicktime");
  assert.equal(contentTypeFor("x.heic"), null);
  assert.equal(contentTypeFor("x.txt"), null);
});

test("needsConvert flags phone formats Convra cannot take", () => {
  assert.equal(needsConvert("IMG_0001.HEIC"), true);
  assert.equal(needsConvert("a.heif"), true);
  assert.equal(needsConvert("a.avif"), true);
  assert.equal(needsConvert("a.tiff"), true);
  assert.equal(needsConvert("a.jpg"), false);
  assert.equal(needsConvert("a.png"), false);
});

test("installHint gives one copy-paste line per platform", () => {
  assert.equal(installHint("darwin", ["ffmpeg"]), "brew install ffmpeg");
  assert.equal(installHint("darwin", ["node", "ffmpeg", "whisper-cpp"]), "brew install node ffmpeg whisper-cpp");
  assert.match(installHint("win32", ["ffmpeg"]), /winget install .*FFmpeg/);
  assert.match(installHint("win32", ["node"]), /winget install .*OpenJS\.NodeJS/);
  assert.equal(installHint("darwin", []), "");
});

test("isConvraHost accepts only Convra's own hosts and its bucket", () => {
  assert.equal(isConvraHost("https://studio.convra.net/x"), true);
  assert.equal(isConvraHost("https://convra.net/x"), true);
  assert.equal(isConvraHost("https://pub-123abc.r2.dev/a.png"), true);
  assert.equal(isConvraHost("https://abc123.r2.cloudflarestorage.com/a?sig"), true);
  assert.equal(isConvraHost("https://convra-media.0d84e548.r2.cloudflarestorage.com/a?sig"), true);
  assert.equal(isConvraHost("https://r2.cloudflarestorage.com.evil.example/a"), false);
  assert.equal(isConvraHost("https://tempfile.aiquickdraw.com/x.png"), true);
  assert.equal(isConvraHost("https://evil.example/convra.net"), false);
  assert.equal(isConvraHost("http://studio.convra.net/x"), false);
  assert.equal(isConvraHost("file:///etc/passwd"), false);
});

test("markup escapes HTML and turns **word** into an accent span", () => {
  assert.equal(markup("別再<亂>生 **AI 圖** 了"), '別再&lt;亂&gt;生 <em>AI 圖</em> 了');
  assert.equal(markup("第一行\n第二行"), "第一行<br>第二行");
  assert.equal(markup('a "b" & c'), "a &quot;b&quot; &amp; c");
  assert.equal(markup("**沒關閉"), "**沒關閉");
});

test("validateDeck accepts a well-formed campaign deck", () => {
  const r = validateDeck({
    system: "campaign",
    brand: { name: "LUMA", accent: "#c48a4e" },
    slides: [
      { layout: "cover", image: "a.png", title: "Generate\nAI Product\nshoot" },
      { layout: "image", image: "b.png" },
      { layout: "cta", image: "c.png", keyword: "大片", lines: ["一", "二", "三"] },
    ],
  });
  assert.deepEqual(r.errors, []);
});

test("validateDeck reports every problem in Chinese, with the slide number", () => {
  assert.ok(validateDeck({ system: "nope", brand: { name: "X", accent: "#112233" }, slides: [] }).errors.some((e) => e.includes("system")));
  const r = validateDeck({
    system: "campaign",
    brand: { accent: "red" },
    slides: [{ layout: "cover" }, { layout: "zzz" }],
  });
  assert.ok(r.errors.some((e) => e.includes("accent")));
  assert.ok(r.errors.some((e) => e.startsWith("第 1 張") && e.includes("image")));
  assert.ok(r.errors.some((e) => e.startsWith("第 2 張") && e.includes("layout")));
});

test("validateDeck caps a carousel at 10 slides (Instagram's limit)", () => {
  const slides = Array.from({ length: 11 }, () => ({ layout: "image", image: "a.png" }));
  const r = validateDeck({ system: "campaign", brand: { name: "X", accent: "#112233" }, slides });
  assert.ok(r.errors.some((e) => e.includes("10")));
});

test("each system declares its layouts and required fields", () => {
  for (const [name, sys] of Object.entries(CAROUSEL_SYSTEMS)) {
    assert.ok(Object.keys(sys.layouts).length >= 3, name);
    for (const [layout, spec] of Object.entries(sys.layouts)) assert.ok(Array.isArray(spec.required), `${name}.${layout}`);
  }
});
