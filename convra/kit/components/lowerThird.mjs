// lowerThird — the host's name plate sliding in from the left.
// props: name, role?, top? (default 1360)
import { esc, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const html =
    `<div class="lt" id="${id}" style="top:${p.top ?? 1360}px"><div class="lt-bar"></div>` +
    `<div class="lt-name">${esc(p.name)}</div>${p.role ? `<div class="lt-role">${esc(p.role)}</div>` : ""}</div>`;
  const js = [
    `tl.fromTo("#${id}", { opacity: 0, x: -140 }, { opacity: 1, x: 0, duration: 0.45, ease: "expo.out" }, ${n(ctx.t0)});`,
    `tl.fromTo("#${id} .lt-bar", { scaleY: 0 }, { scaleY: 1, duration: 0.3, ease: "expo.out", transformOrigin: "50% 100%" }, ${n(ctx.t0 + 0.1)});`,
    ctx.t1 == null ? "" : `tl.to("#${id}", { opacity: 0, x: -60, duration: 0.2 }, ${n(ctx.t1 - 0.2)});`,
  ].join("\n");
  return { html, js };
}

export const css = `
  .lt { position:absolute; left:70px; padding:18px 34px 18px 44px; border-radius:24px; background:rgba(20,16,12,.62); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); border:2px solid rgba(255,255,255,.4); opacity:0; }
  .lt-bar { position:absolute; left:16px; top:18px; bottom:18px; width:8px; border-radius:4px; background:var(--accent); }
  .lt-name { font-weight:900; font-size:52px; white-space:nowrap; }
  .lt-role { font-weight:600; font-size:30px; opacity:.85; white-space:nowrap; }
`;
