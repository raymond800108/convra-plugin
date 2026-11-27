#!/usr/bin/env node
// Build a HyperFrames project from composition.json (see kit/README.md).
//
//   node build.mjs <composition.json> [outDir]
//
// Writes <outDir>/index.html, hyperframes.json, sfx.json and assets/fonts/, and
// prints one JSON line { ok, warnings, durationSec }. A block anchored to a
// sentence that timing.json does not have is skipped with a named warning;
// everything else still builds. An invalid composition is refused with its errors.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { COMPONENTS, parseAnchor, validateComposition } from "../kit/schema.mjs";
import { esc, onAccent, safeJson } from "../kit/lib.mjs";
import { isMain } from "./lib/main.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.join(HERE, "..", "kit");
const FONTS = path.join(HERE, "..", "fonts");
const CARDS = new Set(["flow", "realPhoto", "glassCard", "chat", "taskList", "typewriter", "cursorClick", "folderFiles", "realScreen", "mockCard", "commentCta"]);
const HYPERFRAMES_JSON = {
  $schema: "https://hyperframes.heygen.com/schema/hyperframes.json",
  paths: { blocks: "compositions", components: "compositions/components", assets: "assets" },
  media: { autoProxy: true },
};

let componentCache = null;
async function components() {
  if (componentCache) return componentCache;
  componentCache = {};
  for (const name of COMPONENTS) {
    const file = path.join(KIT, "components", `${name}.mjs`);
    // a plain absolute path works for Node on macOS/Linux and for loaders that do not
    // decode %20 in file URLs (a path with spaces); Windows needs the file URL
    componentCache[name] = await import(process.platform === "win32" ? pathToFileURL(file).href : file);
  }
  return componentCache;
}

/** Resolve an anchor to seconds, or a reason string when timing.json lacks it. */
export function resolveAnchor(anchor, timing) {
  const a = parseAnchor(anchor);
  if (!a) return { error: `bad anchor ${JSON.stringify(anchor)}` };
  let t;
  if (a.kind === "abs") t = a.t;
  else if (a.kind === "S" || a.kind === "E") {
    const s = timing.sent?.[a.id];
    if (!s) return { error: `no sentence "${a.id}"` };
    t = a.kind === "S" ? s.s : s.e;
  } else if (a.kind === "C") {
    const c = timing.chunks?.[a.id];
    if (!c) return { error: `no sentence "${a.id}"` };
    const chunk = c[Math.min(a.k, c.length - 1)];
    if (!chunk) return { error: `no caption chunk ${a.k} in "${a.id}"` };
    t = chunk[1];
    if (a.k >= c.length) return { t: Math.max(0, t + a.offset), note: `chunk ${a.k} of "${a.id}" does not exist (it has ${c.length}); used the last one` };
  } else {
    const seg = timing.segs?.[a.i];
    if (!seg) return { error: `no take ${a.i}` };
    t = seg[0];
  }
  return { t: Math.max(0, t + a.offset) };
}

function copyIfPresent(fromDir, toDir, rel) {
  if (!rel || path.isAbsolute(rel) || rel.includes("..")) return;
  const src = path.join(fromDir, rel);
  const dst = path.join(toDir, rel);
  if (src === dst || !existsSync(src)) return;
  mkdirSync(path.dirname(dst), { recursive: true });
  copyFileSync(src, dst);
}

export async function buildProject(compositionPath, outDir) {
  const compDir = path.dirname(path.resolve(compositionPath));
  const comp = JSON.parse(readFileSync(compositionPath, "utf8"));
  const v = validateComposition(comp);
  if (!v.ok) throw new Error(`composition.json is invalid:\n- ${v.errors.join("\n- ")}`);
  const timing = JSON.parse(readFileSync(path.join(compDir, comp.timing), "utf8"));
  const dur = Number(timing.dur) || Math.max(0, ...(timing.segs ?? []).map((s) => s[1] ?? 0));
  const mods = await components();
  const warnings = [...v.warnings];

  const hud = [];
  const cam = [];
  const cssByComponent = new Map();
  const blocks = [];
  const sfx = [];
  let side = 1;

  comp.blocks.forEach((b, i) => {
    const at = resolveAnchor(b.at, timing);
    if (at.error) return warnings.push(`skip block ${i} (${b.component}): ${at.error}`);
    if (at.note) warnings.push(`block ${i} (${b.component}): ${at.note}`);
    let t1 = null;
    if (b.until != null) {
      const u = resolveAnchor(b.until, timing);
      if (u.error) return warnings.push(`skip block ${i} (${b.component}): ${u.error}`);
      if (u.note) warnings.push(`block ${i} (${b.component}): ${u.note}`);
      t1 = u.t;
      if (t1 <= at.t) warnings.push(`block ${i} (${b.component}): ends before it starts (until ${t1.toFixed(2)} s ≤ at ${at.t.toFixed(2)} s) — check the anchors`);
    }
    const mod = mods[b.component];
    const ctx = { id: `b${i}`, t0: at.t, t1, side };
    if (CARDS.has(b.component)) side = -side;
    const out = mod.render(b, ctx);
    (mod.layer === "camwrap" ? cam : hud).push(out.html);
    if (mod.css && !cssByComponent.has(b.component)) cssByComponent.set(b.component, mod.css);
    blocks.push(`/* block ${i}: ${b.component} */\n{\n${out.js}\n}`);
    if (typeof mod.sfx === "function") sfx.push(...mod.sfx(b, timing));
    else if (CARDS.has(b.component)) sfx.push({ t: Math.max(0, at.t), sound: "pop", gain: 0.35 });
  });

  const footage = [
    `    <video id="cam" class="clip" src="${esc(comp.footage.cam)}" muted playsinline data-start="0" data-duration="${dur}" data-track-index="1"></video>`,
    ...cam.map((h) => `    ${h}`),
    comp.footage.cut ? `    <video id="cut" class="clip" src="${esc(comp.footage.cut)}" muted playsinline data-start="0" data-duration="${dur}" data-track-index="2"></video>` : "",
  ].filter(Boolean).join("\n");
  const audio = comp.audio?.mix
    ? `  <audio id="mix" src="${esc(comp.audio.mix)}" data-start="0" data-duration="${dur}" data-volume="1" data-track-index="4"></audio>`
    : "";
  const runtime = readFileSync(path.join(KIT, "runtime.js"), "utf8").replace("__BLOCKS__", () => blocks.join("\n\n"));
  const fill = {
    __ACCENT__: comp.accent,
    __ONACCENT__: onAccent(comp.accent),
    __BG__: comp.background ?? "#111111",
    __STYLE__: [...cssByComponent.values()].join("\n"),
    __DUR__: String(dur),
    __FOOTAGE__: footage,
    __AUDIO__: audio,
    __HUD__: hud.map((h) => `    ${h}`).join("\n"),
    __TIMING__: safeJson({ ...timing, dur }),
    __RUNTIME__: runtime,
  };
  const indexHtml = readFileSync(path.join(KIT, "base.html"), "utf8").replace(/__(ACCENT|ONACCENT|BG|STYLE|DUR|FOOTAGE|AUDIO|HUD|TIMING|RUNTIME)__/g, (k) => fill[k]);

  mkdirSync(path.join(outDir, "assets", "fonts"), { recursive: true });
  writeFileSync(path.join(outDir, "index.html"), indexHtml);
  writeFileSync(path.join(outDir, "hyperframes.json"), JSON.stringify(HYPERFRAMES_JSON, null, 2) + "\n");
  writeFileSync(path.join(outDir, "sfx.json"), JSON.stringify(sfx.sort((a, b) => a.t - b.t), null, 1) + "\n");
  for (const f of ["NotoSansTC-Var.ttf", "Archivo-Var.ttf"]) copyFileSync(path.join(FONTS, f), path.join(outDir, "assets", "fonts", f));
  for (const rel of [comp.footage.cam, comp.footage.cut, comp.audio?.mix, ...comp.blocks.map((b) => b.props?.src)]) copyIfPresent(compDir, outDir, typeof rel === "string" ? rel : undefined);
  return { indexHtml, warnings, durationSec: dur, sfx };
}

if (isMain(import.meta.url)) {
  const [compPath, outArg] = process.argv.slice(2);
  if (!compPath) {
    console.log(JSON.stringify({ ok: false, error: "usage", message: "node build.mjs <composition.json> [outDir]" }));
    process.exit(2);
  }
  try {
    const r = await buildProject(compPath, outArg ?? path.dirname(path.resolve(compPath)));
    console.log(JSON.stringify({ ok: true, warnings: r.warnings, durationSec: r.durationSec }));
  } catch (e) {
    console.log(JSON.stringify({ ok: false, error: "build_failed", message: e instanceof Error ? e.message : String(e) }));
    process.exit(1);
  }
}
