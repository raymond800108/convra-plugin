// flow — two nodes joined by a line that draws itself: "A does this ━ B does that".
// The explainer's workhorse for "use two tools together", "before → after", "input → output".
// props: from: {label, sub?}, to: {label, sub?}, title?, height?, top?, light?
import { cardMotion, cardShell, esc, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const node = (side, d) =>
    `<div class="fl-node ${side}" id="${id}-${side}"><div class="fl-dot">${esc(String(d?.label ?? "").slice(0, 8))}</div>${d?.sub ? `<div class="fl-sub">${esc(d.sub)}</div>` : ""}</div>`;
  const body =
    `<div class="fl-link"><i id="${id}-ln"></i></div>` +
    node("a", p.from) +
    node("b", p.to);
  const html = cardShell({ id, props: p, height: p.height ?? 380, header: p.title ? { icon: "⇄", title: p.title } : null, body, extraClass: "fl" });
  const t = ctx.t0;
  const js = [
    cardMotion(id, ctx),
    `pop("#${id}-a", ${n(t + 0.35)}, 0, 0.3);`,
    `tl.fromTo("#${id}-ln", { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: "power2.inOut" }, ${n(t + 0.6)});`,
    `pop("#${id}-b", ${n(t + 0.95)}, 0, 0.3);`,
    `tl.fromTo("#${id}-ln", { boxShadow: "0 0 0px var(--accent)" }, { boxShadow: "0 0 26px var(--accent)", duration: 0.4, yoyo: true, repeat: 1 }, ${n(t + 1.1)});`,
  ].join("\n");
  return { html, js };
}

export const css = `
  .fl .fl-link { position:absolute; left:250px; right:250px; top:178px; height:12px; border-radius:6px; background:rgba(255,255,255,.25); }
  .fl .fl-link i { position:absolute; inset:0; border-radius:6px; background:var(--yel); transform-origin:0 50%; transform:scaleX(0); display:block; }
  .fl-node { position:absolute; top:96px; width:220px; display:flex; flex-direction:column; align-items:center; gap:14px; opacity:0; }
  .fl-node.a { left:60px; }
  .fl-node.b { right:60px; }
  .fl-dot { width:176px; height:176px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-family:"Arch","TC"; font-weight:900; font-size:40px; text-align:center; line-height:1.05; padding:12px; box-shadow:0 14px 40px rgba(0,0,0,.35); text-shadow:none; }
  .fl-node.a .fl-dot { background:var(--accent); color:var(--on-accent); }
  .fl-node.b .fl-dot { background:#151515; color:#fff; border:3px solid rgba(255,255,255,.7); }
  .fl-sub { font-weight:800; font-size:32px; white-space:nowrap; }
`;
