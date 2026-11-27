// glassCard — a frosted 3D card with a header and lines that pop in one by one.
// props: title, icon?, right? (pill on the right), lines?: string[], height?, top?, light?, tone? ("accent")
import { cardMotion, cardShell, esc, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const lines = (p.lines ?? []).slice(0, 5);
  const height = p.height ?? Math.max(300, 150 + lines.length * 78);
  const rows = lines
    .map((l, i) => `<div class="gc-row" id="${ctx.id}-r${i}" style="top:${118 + i * 78}px"><i></i>${esc(l)}</div>`)
    .join("");
  const html = cardShell({ id: ctx.id, props: p, height, header: { icon: p.icon ?? "✦", title: p.title ?? "", right: p.right }, body: rows });
  const js = [
    cardMotion(ctx.id, ctx),
    lines.length ? `pop("#${ctx.id} .gc-row", ${n(ctx.t0 + 0.45)}, 0.18, 0.6);` : "",
  ].join("\n");
  return { html, js };
}

export const css = `
  .gc-row { position:absolute; left:40px; right:40px; height:64px; display:flex; align-items:center; gap:18px; font-weight:700; font-size:36px; opacity:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .gc-row i { width:16px; height:16px; border-radius:50%; background:var(--accent); flex:none; box-shadow:0 0 0 6px color-mix(in srgb, var(--accent) 30%, transparent); }
`;
