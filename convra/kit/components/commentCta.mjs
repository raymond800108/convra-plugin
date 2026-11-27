// commentCta — a comment box types the keyword the host asks for, then the
// author's reply pops. props: keyword, prompt? ("留言"), reply?, height?, top?, light?
import { cardMotion, cardShell, esc, js, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const kw = String(p.keyword ?? "");
  const body =
    `<div class="cta-kw">${esc(p.prompt ?? "留言")}<b>「<span id="${id}-kw"></span>」</b></div>` +
    `<div class="cta-in"><span id="${id}-in"></span><b class="tw-caret"></b></div>` +
    (p.reply ? `<div class="cta-rep" id="${id}-rep"><i>作者</i>${esc(p.reply)}</div>` : "");
  const html = cardShell({ id, props: p, height: p.height ?? (p.reply ? 460 : 340), header: { icon: "💬", title: "留言" }, body, extraClass: "cta" });
  const t = ctx.t0;
  const js_ = [
    cardMotion(id, ctx),
    `txt($("${id}-kw"), ${n(t)}, ${js(kw)});`,
    `type($("${id}-in"), ${js(kw)}, ${n(t + 0.6)}, ${n(Math.max(0.3, kw.length * 0.12))});`,
    p.reply ? `pop("#${id}-rep", ${n(t + 1.2 + kw.length * 0.12)});` : "",
  ].join("\n");
  return { html, js: js_ };
}

export const css = `
  .cta-kw { position:absolute; left:40px; top:110px; font-weight:800; font-size:44px; white-space:nowrap; }
  .cta-kw b { color:var(--yel); }
  .cta-in { position:absolute; left:36px; right:36px; top:190px; height:100px; border-radius:26px; background:rgba(255,255,255,.94); color:var(--ink); display:flex; align-items:center; padding:0 30px; font-weight:800; font-size:40px; text-shadow:none; }
  .cta-rep { position:absolute; left:36px; right:36px; top:318px; padding:22px 28px; border-radius:24px; background:color-mix(in srgb, var(--accent) 85%, #000); font-weight:700; font-size:32px; opacity:0; }
  .cta-rep i { font-style:normal; margin-right:14px; padding:2px 12px; border-radius:8px; background:rgba(255,255,255,.25); font-size:28px; }
`;
