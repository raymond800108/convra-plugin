// dmDrop — a direct-message notification dropping in from the top.
// props: from, text, top? (default 104)
import { esc, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const html =
    `<div class="dm" id="${id}" style="top:${p.top ?? 104}px"><div class="dm-ic">✉</div>` +
    `<div class="dm-tx"><b>${esc(p.from)}</b><span>${esc(p.text)}</span></div><div class="dm-now">現在</div></div>`;
  const js = [
    `tl.fromTo("#${id}", { opacity: 0, y: -160 }, { opacity: 1, y: 0, duration: 0.45, ease: "back.out(1.6)" }, ${n(ctx.t0)});`,
    ctx.t1 == null ? "" : `tl.to("#${id}", { opacity: 0, y: -120, duration: 0.25, ease: "power2.in" }, ${n(ctx.t1 - 0.25)});`,
  ].join("\n");
  return { html, js };
}

export const css = `
  .dm { position:absolute; left:60px; width:960px; padding:24px 30px; border-radius:34px; background:rgba(245,242,238,.96); color:var(--ink); display:flex; align-items:center; gap:22px; box-shadow:0 24px 60px rgba(0,0,0,.35); opacity:0; }
  .dm-ic { width:76px; height:76px; border-radius:20px; background:var(--accent); color:var(--on-accent); display:flex; align-items:center; justify-content:center; font-size:40px; flex:none; }
  .dm-tx { display:flex; flex-direction:column; gap:4px; min-width:0; }
  .dm-tx b { font-size:34px; font-weight:900; }
  .dm-tx span { font-size:30px; font-weight:600; opacity:.8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .dm-now { margin-left:auto; font-size:28px; opacity:.55; flex:none; }
`;
