// mockCard — an illustrative card for something that is NOT a real screen. Always
// carries the 示意 badge (a mock without it would read as a faked screenshot).
// props: title, lines?: string[], icon?, height?, top?, light?
import { cardMotion, cardShell, esc, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const lines = (p.lines ?? []).slice(0, 4);
  const height = p.height ?? Math.max(300, 160 + lines.length * 80);
  const rows = lines
    .map((l, i) => `<div class="mk-pane" style="top:${116 + i * 80}px"><b>${i + 1}</b>${esc(l)}</div>`)
    .join("");
  const html = cardShell({ id: ctx.id, props: p, height, header: { icon: p.icon ?? "▢", title: p.title ?? "" }, body: rows, badge: "demo" });
  return { html, js: [cardMotion(ctx.id, ctx), lines.length ? `pop("#${ctx.id} .mk-pane", ${n(ctx.t0 + 0.4)}, 0.15, 0.7);` : ""].join("\n") };
}

export const css = `
  .mk-pane { position:absolute; left:36px; right:36px; height:64px; border-radius:20px; background:rgba(255,255,255,.92); color:var(--ink); display:flex; align-items:center; gap:16px; padding:0 22px; font-weight:700; font-size:32px; opacity:0; text-shadow:none; white-space:nowrap; overflow:hidden; }
  .mk-pane b { font-family:"Arch"; font-weight:900; color:var(--accent); }
`;
