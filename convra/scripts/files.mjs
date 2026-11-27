#!/usr/bin/env node
// Moving files between this machine and Convra, the same way on macOS and Windows.
//
//   node files.mjs prepare <image> <workdir>   → {file, contentType, bytes}   (HEIC etc. → JPEG, long edge ≤ 2048)
//   node files.mjs info <file>                 → {file, contentType, bytes}
//   node files.mjs put <file> <uploadUrl>      → {ok}                          (the presigned PUT from convra.media.upload_begin)
//   node files.mjs get <url> <dest>            → {ok, file, bytes}             (Convra results only)
//
// Prints exactly one JSON line; exit code 0 even on failure (ok:false + message).

import { spawn } from "node:child_process";
import { createReadStream, mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { contentTypeFor, isConvraHost, needsConvert } from "./common.mjs";

const out = (o) => {
  process.stdout.write(JSON.stringify(o) + "\n");
  process.exit(0);
};
const fail = (error, message) => out({ ok: false, error, message });

function run(cmd, args) {
  return new Promise((resolve) => {
    let stderr = "";
    const p = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"] });
    p.stderr.on("data", (d) => (stderr += d));
    p.on("error", (e) => resolve({ code: -1, stderr: String(e) }));
    p.on("close", (code) => resolve({ code, stderr }));
  });
}

function info(file) {
  let st;
  try {
    st = statSync(file);
  } catch {
    return fail("not_found", `找不到檔案:${file}`);
  }
  const contentType = contentTypeFor(file);
  if (!contentType) return fail("unsupported_type", `Convra 收 jpg / png / webp / mp4 / mov / webm,這個檔案是 ${path.extname(file) || "沒有副檔名"}`);
  return { ok: true, file: path.resolve(file), contentType, bytes: st.size };
}

async function prepare(file, workdir) {
  try {
    statSync(file);
  } catch {
    return fail("not_found", `找不到檔案:${file}`);
  }
  mkdirSync(workdir, { recursive: true });
  const base = path.basename(file, path.extname(file)).replace(/[^\w一-鿿-]+/g, "_") || "image";
  const dest = path.join(workdir, `${base}.jpg`);
  // Phone photos are 12–48 MP; the image model works from ~2K anyway.
  const scale = "scale='if(gt(iw,ih),min(2048,iw),-2)':'if(gt(iw,ih),-2,min(2048,ih))'";
  if (needsConvert(file) || statSync(file).size > 8 * 1024 * 1024) {
    let r = await run("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", scale, "-frames:v", "1", "-q:v", "2", dest]);
    if (r.code !== 0 && process.platform === "darwin") {
      // Some HEIC variants (tiled, HDR gain maps) need Apple's own decoder.
      r = await run("sips", ["-s", "format", "jpeg", "-Z", "2048", file, "--out", dest]);
    }
    if (r.code !== 0) return fail("convert_failed", `這張照片轉不成 JPEG,請先另存成 JPG 再試。(${r.stderr.slice(-200).trim()})`);
    return info(dest);
  }
  return info(file);
}

async function put(file, url) {
  const meta = info(file);
  if (!meta.ok) return meta;
  if (!/^https:\/\//.test(url)) return fail("bad_url", "上傳網址要是 https");
  const res = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": meta.contentType, "Content-Length": String(meta.bytes) },
    body: Readable.toWeb(createReadStream(file)),
    duplex: "half",
  }).catch((e) => ({ ok: false, status: 0, statusText: String(e) }));
  if (!res.ok) return fail("upload_failed", `上傳失敗(${res.status} ${res.statusText}),網址可能過期,請重新開始上傳。`);
  return { ok: true, file: meta.file, bytes: meta.bytes, contentType: meta.contentType };
}

async function get(url, dest) {
  if (!isConvraHost(url)) return fail("not_convra", `只下載 Convra 的成品網址:${url}`);
  const res = await fetch(url).catch((e) => ({ ok: false, status: 0, statusText: String(e) }));
  if (!res.ok) return fail("download_failed", `下載失敗(${res.status}),稍後再試。`);
  const buf = Buffer.from(await res.arrayBuffer());
  mkdirSync(path.dirname(path.resolve(dest)), { recursive: true });
  writeFileSync(dest, buf);
  return { ok: true, file: path.resolve(dest), bytes: buf.length };
}

const [cmd, a, b] = process.argv.slice(2);
if (cmd === "info" && a) out(info(a));
else if (cmd === "prepare" && a && b) out(await prepare(a, b));
else if (cmd === "put" && a && b) out(await put(a, b));
else if (cmd === "get" && a && b) out(await get(a, b));
else fail("usage", "用法:files.mjs prepare|info|put|get …");
