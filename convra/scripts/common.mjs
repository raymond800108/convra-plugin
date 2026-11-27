// Pure helpers shared by the Convra plugin's scripts. No dependencies:
// Node 22 and ffmpeg are all a customer installs.

import path from "node:path";

const TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
};

/** The Content-Type Convra's upload accepts for this file, or null. */
export function contentTypeFor(file) {
  return TYPES[path.extname(file).toLowerCase()] ?? null;
}

/** Phone and camera formats that must become a JPEG before upload. */
export function needsConvert(file) {
  return [".heic", ".heif", ".avif", ".tif", ".tiff", ".bmp", ".gif"].includes(path.extname(file).toLowerCase());
}

const WINGET = {
  node: "OpenJS.NodeJS.LTS",
  ffmpeg: "Gyan.FFmpeg",
  git: "Git.Git",
};

/** One line the customer can paste to install what is missing. */
export function installHint(platform, missing) {
  if (missing.length === 0) return "";
  if (platform === "darwin") return `brew install ${missing.join(" ")}`;
  if (platform === "win32") {
    return missing
      .filter((m) => WINGET[m])
      .map((m) => `winget install --id ${WINGET[m]} -e`)
      .join(" && ");
  }
  return `sudo apt install ${missing.map((m) => (m === "node" ? "nodejs" : m)).join(" ")}`;
}

/** Hosts the scripts may download Convra results from. */
export function isConvraHost(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  const h = u.hostname;
  return (
    h === "convra.net" ||
    h.endsWith(".convra.net") ||
    /^pub-[a-z0-9]+\.r2\.dev$/.test(h) ||
    /^([a-z0-9-]+\.)?[a-z0-9]+\.r2\.cloudflarestorage\.com$/.test(h) ||
    // Kie's result CDN: job.wait hands these out before the copy to R2 lands.
    h === "tempfile.aiquickdraw.com" ||
    h.endsWith(".aiquickdraw.com")
  );
}

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Slide copy → HTML: escaped, `**詞**` becomes the accent colour, newlines break. */
export function markup(text) {
  return esc(text ?? "")
    .replace(/\*\*([^*\n]+)\*\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");
}

/**
 * The owner-approved carousel systems (convra-ig-brand-carousel), rebuilt in
 * HTML so they render with the Chrome HyperFrames already downloads.
 *   campaign — 產品 campaign 六連 (system A): big type over full-bleed photos.
 *   guide    — 教學輪播 (system B): cream paper, a lesson per slide, dark CTA.
 */
export const CAROUSEL_SYSTEMS = {
  campaign: {
    layouts: {
      cover: { required: ["image", "title"] },
      "image-title": { required: ["image", "title"] },
      image: { required: ["image"] },
      cta: { required: ["image", "keyword", "lines"] },
    },
  },
  guide: {
    layouts: {
      cover: { required: ["image", "title"] },
      point: { required: ["title"] },
      dark: { required: ["title"] },
      cta: { required: ["title", "keyword"] },
    },
  },
};

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Every problem with a deck, in Chinese, so the agent can fix them in one go. */
export function validateDeck(deck) {
  const errors = [];
  const sys = CAROUSEL_SYSTEMS[deck?.system];
  if (!sys) errors.push(`system 只能是 ${Object.keys(CAROUSEL_SYSTEMS).join(" | ")}`);
  if (!deck?.brand?.name) errors.push("brand.name 必填(浮水印與報頭用)");
  if (!HEX.test(deck?.brand?.accent ?? "")) errors.push("brand.accent 要是 #RRGGBB 色碼");
  for (const k of ["ink", "paper"]) {
    if (deck?.brand?.[k] !== undefined && !HEX.test(deck.brand[k])) errors.push(`brand.${k} 要是 #RRGGBB 色碼`);
  }
  const slides = Array.isArray(deck?.slides) ? deck.slides : [];
  if (slides.length < 2) errors.push("至少 2 張");
  if (slides.length > 10) errors.push("Instagram 輪播最多 10 張");
  slides.forEach((s, i) => {
    const n = `第 ${i + 1} 張`;
    const spec = sys?.layouts?.[s?.layout];
    if (!spec) {
      if (sys) errors.push(`${n}:layout 只能是 ${Object.keys(sys.layouts).join(" | ")}`);
      return;
    }
    for (const f of spec.required) {
      const v = s[f];
      if (v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0)) errors.push(`${n}:缺 ${f}`);
    }
  });
  return { errors };
}
