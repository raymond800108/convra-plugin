#!/usr/bin/env node
// deck.json → 1080×1350 PNG slides + a contact sheet, on this machine (free).
//
//   node render-carousel.mjs <deck.json> <outdir>
//
// Prints one JSON line: {ok, slides:[abs png paths], sheet, warnings} or {ok:false, error, message|errors}.
// Uses the headless Chrome HyperFrames downloads; the fonts ship with the plugin.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { markup, validateDeck } from "../../../scripts/common.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FONTS = path.resolve(HERE, "../../../fonts");
const HF = "hyperframes@0.9.17";
const W = 1080, H = 1350;
const win = process.platform === "win32";

const out = (o) => {
  process.stdout.write(JSON.stringify(o) + "\n");
  process.exit(0);
};

function run(cmd, args, timeoutMs = 120000) {
  return new Promise((resolve) => {
    let stdout = "", stderr = "";
    const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], shell: win && cmd.startsWith("npx") });
    const t = setTimeout(() => p.kill(), timeoutMs);
    p.stdout.on("data", (d) => (stdout += d));
    p.stderr.on("data", (d) => (stderr += d));
    p.on("error", (e) => { clearTimeout(t); resolve({ code: -1, stdout, stderr: String(e) }); });
    p.on("close", (code) => { clearTimeout(t); resolve({ code, stdout, stderr }); });
  });
}

const [deckPath, outDir] = process.argv.slice(2);
if (!deckPath || !outDir) out({ ok: false, error: "usage", message: "用法:render-carousel.mjs <deck.json> <outdir>" });
let deck;
try {
  deck = JSON.parse(readFileSync(deckPath, "utf8"));
} catch (e) {
  out({ ok: false, error: "bad_deck", message: `deck.json 讀不了:${String(e).slice(0, 200)}` });
}
const { errors } = validateDeck(deck);
if (errors.length) out({ ok: false, error: "invalid_deck", errors });

const deckDir = path.dirname(path.resolve(deckPath));
const warnings = [];
/** An image reference → a URL Chrome can load: https as-is, local paths as file://. */
function src(ref, n) {
  if (/^https:\/\//.test(ref)) return ref;
  const abs = path.resolve(deckDir, ref);
  if (!existsSync(abs)) warnings.push(`第 ${n} 張:找不到圖片 ${ref}`);
  return pathToFileURL(abs).href;
}
const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// ── tokens ──────────────────────────────────────────────────────────────────
const b = deck.brand;
const T = {
  accent: b.accent,
  ink: b.ink ?? "#38241C",
  paper: b.paper ?? "#F2EDE4",
  dark: b.dark ?? "#341F17",
  name: b.name,
  tagline: b.tagline ?? "",
};

const CSS = `
@font-face { font-family: "TC"; src: url("${pathToFileURL(path.join(FONTS, "NotoSansTC-Var.ttf")).href}"); font-weight: 100 900; }
@font-face { font-family: "Arch"; src: url("${pathToFileURL(path.join(FONTS, "Archivo-Var.ttf")).href}"); font-weight: 100 900; font-stretch: 62% 125%; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${W}px; height: ${H}px; overflow: hidden; }
body { font-family: "Arch", "TC", sans-serif; color: ${T.ink}; background: ${T.paper}; position: relative;
  -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision; }
em { font-style: normal; color: ${T.accent}; }
.bg { position: absolute; inset: 0; background-size: cover; background-position: center; }
.shade { text-shadow: 0 2px 18px rgba(0,0,0,.28), 0 1px 3px rgba(0,0,0,.22); }
.big { font-family: "Arch", "TC"; font-weight: 900; font-stretch: 88%; line-height: .98; letter-spacing: -0.01em; }
.tc { font-family: "TC"; }
.marks i { position: absolute; width: 46px; height: 46px; border-color: rgba(255,255,255,.92); border-style: solid; border-width: 0; }
.marks i:nth-child(1) { left: 38px; top: 38px; border-left-width: 3px; border-top-width: 3px; }
.marks i:nth-child(2) { right: 38px; top: 38px; border-right-width: 3px; border-top-width: 3px; }
.marks i:nth-child(3) { left: 38px; bottom: 38px; border-left-width: 3px; border-bottom-width: 3px; }
.marks i:nth-child(4) { right: 38px; bottom: 38px; border-right-width: 3px; border-bottom-width: 3px; }
.wm { position: absolute; right: 70px; top: 64px; font-weight: 800; font-stretch: 80%; font-size: 30px; letter-spacing: .14em;
  text-transform: uppercase; color: #fff; }
.foot { position: absolute; left: 104px; bottom: 92px; font-size: 22px; line-height: 1.25; font-weight: 600; letter-spacing: .08em;
  text-transform: uppercase; color: rgba(255,255,255,.92); }
.badges { position: absolute; right: 70px; top: 66px; display: flex; gap: 12px; }
.badge { font-family: "Arch"; font-weight: 800; font-stretch: 74%; font-size: 26px; letter-spacing: .1em; text-transform: uppercase;
  padding: 10px 20px; border-radius: 999px; }
.pill { position: absolute; right: 72px; bottom: 70px; font-family: "TC"; font-weight: 700; font-size: 30px; padding: 14px 30px;
  border-radius: 999px; background: #fff; color: ${T.ink}; border: 2px solid rgba(0,0,0,.08); }
.mast { position: absolute; left: 0; right: 0; top: 48px; text-align: center; font-family: "Arch"; font-weight: 760; font-stretch: 80%;
  font-size: 26px; letter-spacing: .22em; text-transform: uppercase; }
.card { background: #fff; padding: 14px; border-radius: 10px; box-shadow: 0 16px 40px rgba(56,36,28,.16), 0 2px 6px rgba(56,36,28,.08); }
.card > div { width: 100%; height: 100%; background-size: cover; background-position: center; border-radius: 4px; }
.cap { font-family: "TC"; font-weight: 700; font-size: 26px; margin-top: 12px; text-align: center; }
.chip { display: inline-block; background: ${T.accent}; color: #fff; padding: 2px 18px 6px; border-radius: 14px; margin: 0 6px; }
[data-fit] { overflow: visible; }
`;

const FIT = `<script>
document.fonts.ready.then(() => {
  // Shrink only what is really too big for its box: glyphs poke a little out
  // of the line box, so compare against max-height, not the auto height.
  for (const el of document.querySelectorAll("[data-fit]")) {
    const cs = getComputedStyle(el);
    const maxH = parseFloat(cs.maxHeight) || Infinity;
    const maxW = parseFloat(cs.maxWidth) || el.clientWidth;
    let s = parseFloat(cs.fontSize);
    while ((el.scrollHeight > maxH + 2 || el.scrollWidth > maxW + 2) && s > 18) {
      s -= 2; el.style.fontSize = s + "px";
    }
  }
  document.body.dataset.ready = "1";
});
</script>`;

const page = (body, bg = T.paper) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body style="background:${bg}">${body}${FIT}</body></html>`;

const marks = `<div class="marks"><i></i><i></i><i></i><i></i></div>`;
const foot = (s) => (s ? `<div class="foot shade">${markup(s)}</div>` : "");

// ── campaign (system A) ─────────────────────────────────────────────────────
function campaign(s, n, last) {
  const img = `<div class="bg" style="background-image:url('${attr(src(s.image, n))}')"></div>`;
  const tone = s.tone === "dark" ? T.ink : "#fff";
  const shade = s.tone === "dark" ? "" : "shade";
  if (s.layout === "cover") {
    const top = s.titlePosition === "top";
    const lines = String(s.title).split("\n");
    const k = { s: 0.62, m: 0.8, l: 1 }[s.titleSize] ?? 1;
    const html = lines
      .map((l, i) => `<div style="font-size:${Math.round((i === 1 && lines.length === 3 ? 150 : 126) * k)}px">${markup(l)}</div>`)
      .join("");
    return page(`${img}${marks}
      <div class="badges"><span class="badge" style="background:${T.accent};color:#fff">${attr(T.name)}</span>${
        s.badge ? `<span class="badge" style="background:${T.dark};color:#fff">${attr(s.badge)}</span>` : ""}</div>
      <div class="big ${shade}" data-fit style="position:absolute;left:70px;right:70px;${top ? "top:150px" : "bottom:150px"};max-height:620px;color:${tone};font-size:126px">${html}</div>
      ${foot(T.tagline)}`);
  }
  if (s.layout === "image-title") {
    const pos = { tl: "left:70px;top:130px", tr: "right:70px;top:130px;text-align:right", bl: "left:70px;bottom:130px", br: "right:70px;bottom:130px;text-align:right" }[s.titlePosition ?? "tl"] ?? "left:70px;top:130px";
    return page(`${img}${marks}<div class="wm shade">${attr(T.name)}</div>
      <div class="big ${shade}" data-fit style="position:absolute;${pos};max-width:860px;max-height:420px;color:${tone};font-size:${Math.round(104 * ({ s: 0.62, m: 0.8, l: 1 }[s.titleSize] ?? 1))}px">${markup(s.title)}</div>
      ${foot(T.tagline)}`);
  }
  if (s.layout === "image") {
    return page(`${img}${marks}<div class="wm shade">${attr(T.name)}</div>${foot(T.tagline)}`);
  }
  // cta
  const lines = (s.lines ?? []).slice(0, 3)
    .map((l, i) => `<div style="margin-top:10px">${i === 0 ? `<span style="background:${T.accent};color:#fff;padding:2px 12px">${markup(l)}</span>` : markup(l)}</div>`)
    .join("");
  return page(`${img}${marks}<div class="wm shade">${attr(T.name)}</div>
    <div style="position:absolute;left:60px;right:60px;${s.cardPosition === "top" ? "top:130px" : "bottom:60px"};background:${T.paper};border-radius:32px;padding:46px 54px 44px">
      <div class="tc" data-fit style="font-weight:900;font-size:78px;line-height:1.15;max-height:200px">留言<span class="chip">${attr(s.keyword)}</span></div>
      <div class="tc" data-fit style="font-weight:700;font-size:38px;line-height:1.45;margin-top:18px;max-height:240px">${lines}</div>
      ${s.ps ? `<div class="tc" style="font-weight:500;font-size:26px;margin-top:20px;opacity:.75">${markup(s.ps)}</div>` : ""}
    </div>`);
}

// ── guide (system B) ────────────────────────────────────────────────────────
// Content flows top-down in one column; images take whatever height is left.
function cardRow(images, n) {
  const list = (images ?? []).slice(0, 3);
  if (!list.length) return "";
  return `<div style="flex:1;min-height:0;display:flex;gap:28px;margin-top:12px">${list.map((im) => {
    const ref = typeof im === "string" ? im : im.image;
    const cap = typeof im === "string" ? "" : im.caption ?? "";
    return `<div style="flex:1;display:flex;flex-direction:column;min-width:0">
      <div class="card" style="flex:1;min-height:0"><div style="background-image:url('${attr(src(ref, n))}')"></div></div>
      ${cap ? `<div class="cap">${markup(cap)}</div>` : ""}</div>`;
  }).join("")}</div>`;
}

function guide(s, n, last) {
  const swipe = last ? "" : `<div class="pill">${markup(s.pill ?? "往右滑 →")}</div>`;
  const col = (inner, color = T.ink, center = false) =>
    `<div style="position:absolute;left:72px;right:72px;top:140px;bottom:${last ? 80 : 170}px;display:flex;flex-direction:column;gap:26px;${center ? "justify-content:center;" : ""}color:${color}">${inner}</div>`;
  const eyebrow = s.eyebrow ? `<div class="tc" style="font-weight:700;font-size:32px;color:${T.accent}">${markup(s.eyebrow)}</div>` : "";
  if (s.layout === "cover") {
    const img = `<div class="bg" style="background-image:url('${attr(src(s.image, n))}')"></div>`;
    const dark = s.tone === "dark";
    const tone = dark ? T.ink : "#fff";
    const top = s.titlePosition === "top";
    const block = `<div class="tc" data-fit style="font-weight:900;font-size:118px;line-height:1.14;max-height:560px">${markup(s.title)}</div>
      ${s.subtitle ? `<div class="tc" style="font-weight:600;font-size:38px;margin-top:18px">${markup(s.subtitle)}</div>` : ""}`;
    return page(`${img}<div class="mast ${dark ? "" : "shade"}" style="color:${tone}">${attr(T.name)}</div>
      <div class="${dark ? "" : "shade"}" style="position:absolute;left:70px;right:70px;${top ? "top:130px" : "bottom:170px"};color:${tone}">${block}</div>
      <div class="pill" style="left:72px;right:auto">${markup(s.pill ?? "往右滑 →")}</div>`);
  }
  if (s.layout === "point") {
    return page(`<div class="mast">${attr(T.name)}</div>${col(`${eyebrow}
      <div class="tc" data-fit style="font-weight:800;font-size:76px;line-height:1.22;max-height:290px">${markup(s.title)}</div>
      ${s.body ? `<div class="tc" data-fit style="font-weight:500;font-size:36px;line-height:1.55;opacity:.86;max-height:170px">${markup(s.body)}</div>` : ""}
      ${cardRow(s.images, n)}`)}${swipe}`);
  }
  if (s.layout === "dark") {
    return page(`<div class="mast" style="color:${T.paper}">${attr(T.name)}</div>${col(`${eyebrow}
      <div class="tc" data-fit style="color:#fff;font-weight:900;font-size:92px;line-height:1.2;max-height:460px">${markup(s.title)}</div>
      ${s.body ? `<div class="tc" data-fit style="color:${T.paper};font-weight:500;font-size:38px;line-height:1.6;opacity:.9;max-height:300px">${markup(s.body)}</div>` : ""}
      ${cardRow(s.images, n)}`, T.paper, !(s.images ?? []).length)}${swipe}`, T.dark);
  }
  // cta (dark)
  return page(`<div class="mast" style="color:${T.paper}">${attr(T.name)}</div>${col(`
    <div class="tc" data-fit style="color:#fff;font-weight:900;font-size:84px;line-height:1.2;max-height:320px">${markup(s.title)}</div>
    ${cardRow(s.images, n)}
    <div class="tc" style="color:#fff;font-weight:900;font-size:68px;margin-top:10px">留言<span class="chip">${attr(s.keyword)}</span></div>
    ${s.promise ? `<div class="tc" data-fit style="color:${T.paper};font-weight:600;font-size:38px;line-height:1.5;max-height:130px">${markup(s.promise)}</div>` : ""}
    ${s.ps ? `<div class="tc" style="color:${T.paper};opacity:.7;font-weight:500;font-size:28px">${markup(s.ps)}</div>` : ""}`, T.paper)}`, T.dark);
}

// ── render ──────────────────────────────────────────────────────────────────
const outAbs = path.resolve(outDir);
const htmlDir = path.join(outAbs, "html");
mkdirSync(htmlDir, { recursive: true });

const npx = win ? "npx.cmd" : "npx";
const bp = await run(npx, ["-y", HF, "browser", "path"], 180000);
let chrome = bp.stdout.trim().split("\n").pop();
if (bp.code !== 0 || !chrome || !existsSync(chrome)) {
  const e = await run(npx, ["-y", HF, "browser", "ensure"], 600000);
  const again = await run(npx, ["-y", HF, "browser", "path"], 60000);
  chrome = again.stdout.trim().split("\n").pop();
  if (e.code !== 0 || !chrome || !existsSync(chrome)) {
    out({ ok: false, error: "no_browser", message: "出圖用的瀏覽器下載失敗。先跑 /convra:setup,或檢查網路後再試。" });
  }
}

const slides = [];
for (let i = 0; i < deck.slides.length; i++) {
  const s = deck.slides[i];
  const n = i + 1;
  const last = i === deck.slides.length - 1;
  const html = deck.system === "campaign" ? campaign(s, n, last) : guide(s, n, last);
  const htmlFile = path.join(htmlDir, `slide-${String(n).padStart(2, "0")}.html`);
  writeFileSync(htmlFile, html);
  const png = path.join(outAbs, `slide-${String(n).padStart(2, "0")}.png`);
  const r = await run(chrome, [
    "--headless", "--disable-gpu", "--hide-scrollbars", "--no-sandbox", "--force-device-scale-factor=1",
    "--allow-file-access-from-files", "--virtual-time-budget=15000", "--run-all-compositor-stages-before-draw",
    `--window-size=${W},${H}`, `--screenshot=${png}`, pathToFileURL(htmlFile).href,
  ], 120000);
  if (r.code !== 0 || !existsSync(png)) out({ ok: false, error: "render_failed", message: `第 ${n} 張出圖失敗:${r.stderr.slice(-300)}` });
  slides.push(png);
}

// Contact sheet for a quick look — the full-size slides are what gets reviewed.
const sheet = path.join(outAbs, "sheet.jpg");
const cols = Math.min(5, slides.length), rows = Math.ceil(slides.length / cols);
const inputs = slides.flatMap((p) => ["-i", p]);
const scaled = slides.map((_, i) => `[${i}:v]scale=324:405[s${i}]`).join(";");
const pad = Array.from({ length: cols * rows - slides.length }, (_, k) => `color=c=white:s=324x405:d=1[p${k}]`).join(";");
const all = [...slides.map((_, i) => `[s${i}]`), ...Array.from({ length: cols * rows - slides.length }, (_, k) => `[p${k}]`)].join("");
const filter = `${scaled}${pad ? ";" + pad : ""};${all}xstack=inputs=${cols * rows}:layout=${Array.from({ length: cols * rows }, (_, k) => `${(k % cols) * 324}_${Math.floor(k / cols) * 405}`).join("|")}[out]`;
const sh = await run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", filter, "-map", "[out]", "-frames:v", "1", "-q:v", "3", sheet], 60000);
out({ ok: true, slides, sheet: sh.code === 0 ? sheet : null, warnings });
