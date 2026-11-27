// realPhoto — the user's own photo or video (the real product, the real process),
// framed and badged 實際畫面. A video plays as a timed clip for the block's span.
// Never for generated or stock footage. props: src (project-relative .jpg/.png/.mp4/.mov),
// label? (a chip, e.g. 成品 / 過程), top?, height?
import { CARD_BAND } from "../zones.mjs";
import { esc, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const top = typeof p.top === "number" ? p.top : CARD_BAND.top;
  const height = typeof p.height === "number" ? p.height : CARD_BAND.maxBottom - CARD_BAND.top;
  const src = String(p.src ?? "");
  const isVideo = /\.(mp4|mov|webm)$/i.test(src);
  const dur = ctx.t1 == null ? 3 : Math.max(0.5, ctx.t1 - ctx.t0);
  const media = isVideo
    ? `<video id="${id}-media" class="clip rp-media" src="${esc(src)}" muted playsinline data-start="${n(ctx.t0)}" data-duration="${n(dur)}" data-media-start="0" data-track-index="3"></video>`
    : `<img class="rp-media" src="${esc(src)}" alt="" />`;
  const html =
    `<div class="rp" id="${id}" style="top:${top}px;height:${height}px">${media}` +
    (p.label ? `<div class="chip a rp-label">${esc(p.label)}</div>` : "") +
    `<div class="badge real">實際畫面</div></div>`;
  const ry = ctx.side >= 0 ? -8 : 7;
  const js = [
    `enter("#${id}", ${n(ctx.t0)}, { ry: ${ry} });`,
    `float("#${id}", ${n(ctx.t0)}, ${ctx.t1 == null ? "null" : n(ctx.t1)}, { ry: ${ry} });`,
    p.label ? `pop("#${id} .rp-label", ${n(ctx.t0 + 0.35)});` : "",
    ctx.t1 == null ? "" : `exit("#${id}", ${n(ctx.t1)});`,
  ].join("\n");
  return { html, js };
}

export const css = `
  .rp { position:absolute; left:110px; width:860px; border-radius:36px; overflow:hidden; opacity:0; background:#111; box-shadow:0 40px 100px rgba(0,0,0,.45), 0 0 0 3px rgba(255,255,255,.7); }
  .rp .rp-media { position:absolute; left:0; top:0; width:100%; height:100%; object-fit:cover; }
  .rp .rp-label { left:24px; top:22px; opacity:0; }
  .rp .badge { bottom:auto; top:22px; right:24px; }
`;
