// typewriter — an input field that types text, then a send button presses.
// props: title, text, button? ("送出"), height?, top?, light?
import { cardMotion, cardShell, esc, js, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const text = String(p.text ?? "");
  const body =
    `<div class="tw-in"><span id="${id}-t"></span><b class="tw-caret"></b></div>` +
    `<div class="chip a tw-btn" id="${id}-b">${esc(p.button ?? "送出")}</div>`;
  const html = cardShell({ id, props: p, height: p.height ?? 360, header: { icon: "⌨", title: p.title ?? "" }, body });
  const dur = Math.min(2.2, Math.max(0.6, text.length * 0.07));
  const t = ctx.t0 + 0.55;
  const js_ = [
    cardMotion(id, ctx),
    `type($("${id}-t"), ${js(text)}, ${n(t)}, ${n(dur)});`,
    `pop("#${id}-b", ${n(t + dur + 0.1)});`,
    `tl.to("#${id}-b", { scale: 0.9, duration: 0.08, yoyo: true, repeat: 1 }, ${n(t + dur + 0.45)});`,
  ].join("\n");
  return { html, js: js_ };
}

export const css = `
  .tw-in { position:absolute; left:36px; right:36px; top:120px; height:110px; border-radius:26px; background:rgba(255,255,255,.94); color:var(--ink); display:flex; align-items:center; padding:0 30px; font-weight:700; font-size:38px; text-shadow:none; white-space:nowrap; overflow:hidden; }
  .tw-caret { display:inline-block; width:4px; height:44px; background:var(--accent); margin-left:6px; }
  .tw-btn { right:36px; bottom:40px; opacity:0; }
`;
