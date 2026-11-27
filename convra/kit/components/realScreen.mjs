// realScreen — a real screenshot in a browser window, tilted in 3D, badge 實際畫面.
// Use only for genuine screens the user supplied. props: src (project-relative image), url?, height?, top?
import { CARD_BAND } from "../zones.mjs";
import { esc, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const top = typeof p.top === "number" ? p.top : CARD_BAND.top;
  const height = p.height ?? 520;
  const html =
    `<div class="win" id="${ctx.id}" style="top:${top}px;height:${height}px">` +
    `<div class="bar"><i style="background:#FF5F57"></i><i style="background:#FEBC2E"></i><i style="background:#28C840"></i>` +
    (p.url ? `<span class="url">${esc(p.url)}</span>` : "") +
    `</div><img class="shot" src="${esc(p.src)}" alt="" /><div class="badge real">實際畫面</div></div>`;
  const ry = ctx.side >= 0 ? -10 : 9;
  const js = [
    `enter("#${ctx.id}", ${n(ctx.t0)}, { ry: ${ry} });`,
    `float("#${ctx.id}", ${n(ctx.t0)}, ${ctx.t1 == null ? "null" : n(ctx.t1)}, { ry: ${ry} });`,
    ctx.t1 == null ? "" : `exit("#${ctx.id}", ${n(ctx.t1)});`,
  ].join("\n");
  return { html, js };
}

export const css = `
  .win { position:absolute; left:90px; width:900px; border-radius:30px; overflow:hidden; opacity:0; background:#1a1a1a; box-shadow:0 40px 100px rgba(0,0,0,.45), 0 0 0 2px rgba(255,255,255,.25); }
  .win .bar { position:absolute; left:0; top:0; width:100%; height:52px; background:#2a2826; display:flex; align-items:center; gap:10px; padding-left:22px; z-index:2; }
  .win .bar i { width:16px; height:16px; border-radius:50%; display:block; }
  .win .bar .url { margin-left:24px; padding:6px 22px; border-radius:12px; background:rgba(255,255,255,.12); color:rgba(255,255,255,.8); font-family:"Arch"; font-weight:600; font-size:28px; }
  .win img.shot { position:absolute; left:0; top:52px; width:100%; }
  .win .badge { bottom:auto; top:10px; right:20px; z-index:3; }
`;
