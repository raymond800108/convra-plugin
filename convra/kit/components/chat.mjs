// chat — a chat card: the user's bubble, typing dots, then the AI's reply.
// props: me, ai, title?, height?, top?, light?
import { cardMotion, cardShell, esc, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const body =
    `<div class="bubble me" id="${id}-me" style="right:40px;top:120px">${esc(p.me)}</div>` +
    `<div class="dots" id="${id}-dots" style="left:40px;top:250px"><i></i><i></i><i></i></div>` +
    `<div class="bubble ai" id="${id}-ai" style="left:40px;top:250px">${esc(p.ai)}</div>`;
  const html = cardShell({ id, props: p, height: p.height ?? 420, header: { icon: "✉", title: p.title ?? "對話" }, body });
  const t = ctx.t0;
  const reply = ctx.t1 == null ? t + 1.6 : Math.min(t + 1.6, t + (ctx.t1 - t) * 0.55);
  const js = [
    cardMotion(id, ctx),
    `pop("#${id}-me", ${n(t + 0.35)});`,
    `tl.fromTo("#${id}-dots", { opacity: 0 }, { opacity: 1, duration: 0.15 }, ${n(t + 0.7)});`,
    `arr("#${id}-dots i").forEach((d, i) => tl.to(d, { y: -10, duration: 0.18, yoyo: true, repeat: 3, ease: "sine.inOut" }, ${n(t + 0.75)} + i * 0.09));`,
    `out("#${id}-dots", ${n(reply - 0.05)}, 0.08);`,
    `pop("#${id}-ai", ${n(reply)});`,
  ].join("\n");
  return { html, js };
}

export const css = `
  .bubble { position:absolute; max-width:760px; padding:22px 30px; border-radius:30px; font-weight:700; font-size:33px; box-shadow:0 8px 24px rgba(0,0,0,.14); opacity:0; text-shadow:none; }
  .bubble.me { background:var(--accent); color:var(--on-accent); border-bottom-right-radius:10px; }
  .bubble.ai { background:rgba(255,255,255,.94); color:var(--ink); border-bottom-left-radius:10px; }
  .dots { position:absolute; display:flex; gap:12px; padding:24px 30px; border-radius:30px; background:rgba(255,255,255,.94); border-bottom-left-radius:10px; opacity:0; }
  .dots i { width:16px; height:16px; border-radius:50%; background:#9a918a; display:block; }
`;
