// Helpers shared by the kit components (not a component itself).
import { CARD_BAND } from "./zones.mjs";

function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Text colour for the brand accent: white or ink, whichever reads better (WCAG ratio). */
export function onAccent(hex) {
  const L = lum(hex);
  const white = 1.05 / (L + 0.05);
  const ink = (L + 0.05) / (lum("#1d1a17") + 0.05);
  return white >= ink ? "#ffffff" : "#1d1a17";
}

/** HTML-escape user text. */
export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** A number rounded for embedding in generated JS (deterministic output). */
export function n(x) {
  return Number.isFinite(x) ? Number(x.toFixed(3)) : 0;
}

/**
 * JSON for embedding inside an inline <script>: `<` is escaped so text such as
 * "</script>" can never close the tag, and U+2028/2029 cannot end a JS string.
 */
export function safeJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

/** JS string literal, safe inside an inline <script>. */
export function js(s) {
  return safeJson(String(s ?? ""));
}

/** The glass card shell every card component uses. */
export function cardShell({ id, props, height, header, body, badge, extraClass = "" }) {
  const top = typeof props.top === "number" ? props.top : CARD_BAND.top;
  const cls = ["card", props.light ? "light" : "", props.tone === "accent" ? "accent" : "", extraClass].filter(Boolean).join(" ");
  const hd = header
    ? `<div class="hd">${header.icon ? `<div class="ic">${esc(header.icon)}</div>` : ""}<span>${esc(header.title)}</span>${header.right ? `<span class="rt" id="${id}-rt">${esc(header.right)}</span>` : ""}</div>`
    : "";
  const bd = badge === "demo" ? `<div class="badge demo">示意</div>` : badge === "real" ? `<div class="badge real">實際畫面</div>` : "";
  return `<div class="${cls}" id="${id}" style="top:${top}px;height:${height}px"><div class="shine"></div>${hd}${body}${bd}</div>`;
}

/** Standard card motion: enter with a tilt (alternating sides), float, exit. */
export function cardMotion(id, ctx, extra = {}) {
  const ry = (ctx.side >= 0 ? -9 : 8) * (extra.flip ? -1 : 1);
  return `card("#${id}", ${n(ctx.t0)}, ${ctx.t1 == null ? "null" : n(ctx.t1)}, { ry: ${ry} });`;
}
