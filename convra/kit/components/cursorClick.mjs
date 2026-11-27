// cursorClick — a cursor glides to a button inside the card, clicks with a ripple,
// and a result chip pops. props: title, button, result?, height?, top?, light?
import { cardMotion, cardShell, esc, n } from "../lib.mjs";

const CURSOR = `<svg width="64" height="64" viewBox="0 0 64 64"><path d="M10 6 L10 50 L22 39 L31 58 L39 54 L30 36 L46 36 Z" fill="#fff" stroke="#1d1a17" stroke-width="3" stroke-linejoin="round"/></svg>`;

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const body =
    `<div class="cc-btn" id="${id}-btn">${esc(p.button ?? "＋ 新增")}</div>` +
    (p.result ? `<div class="chip g" id="${id}-res" style="left:36px;bottom:40px;opacity:0">${esc(p.result)}</div>` : "") +
    `<div class="cc-rip" id="${id}-rip"></div>` +
    `<div class="cc-cur" id="${id}-cur" style="left:600px;top:150px">${CURSOR}</div>`;
  const html = cardShell({ id, props: p, height: p.height ?? 380, header: { icon: "☝", title: p.title ?? "" }, body });
  const t = ctx.t0 + 1.0;
  const js = [
    cardMotion(id, ctx),
    `click($("${id}-cur"), $("${id}-rip"), 300, 170, ${n(t)}, [220, 160]);`,
    `tl.to("#${id}-btn", { scale: 0.93, duration: 0.08, yoyo: true, repeat: 1 }, ${n(t)});`,
    p.result ? `pop("#${id}-res", ${n(t + 0.3)});` : "",
  ].join("\n");
  return { html, js };
}

export const css = `
  .cc-btn { position:absolute; left:120px; top:130px; padding:20px 40px; border-radius:999px; border:3px dashed rgba(255,255,255,.95); background:rgba(20,16,12,.42); font-weight:800; font-size:36px; white-space:nowrap; }
  .cc-cur { position:absolute; width:64px; height:64px; z-index:20; opacity:0; }
  .cc-rip { position:absolute; width:78px; height:78px; border-radius:50%; border:5px solid rgba(255,255,255,.95); opacity:0; }
`;
