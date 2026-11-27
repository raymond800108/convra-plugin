// folderFiles — a folder card; files fly in on arcs (one per name), the count goes up
// and the front flap closes with its label. props: label, files: string[] (1–4), title?, top?, light?
import { cardMotion, cardShell, esc, js, n } from "../lib.mjs";

const COLORS = ["#E5484D", "#3B82F6", "#1E8E52", "#F5A524"];

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const files = (p.files ?? []).slice(0, 4);
  const body =
    `<div class="ff-back"></div><div class="ff-tab"></div>` +
    files.map((f, i) => `<div class="ff-file" style="left:${300 + i * 40}px"><div class="st" style="background:${COLORS[i]}"></div><div class="fl">${esc(f)}</div></div>`).join("") +
    `<div class="ff-front"><span id="${id}-lb">${esc(p.label ?? "")}</span></div>`;
  const html = cardShell({ id, props: p, height: p.height ?? 500, header: { icon: "▤", title: p.title ?? "整理好了", right: `0 個檔案` }, body });
  const span = ctx.t1 == null ? 2 : Math.max(1, (ctx.t1 - ctx.t0) * 0.6);
  const lines = [cardMotion(id, ctx)];
  files.forEach((_, i) => {
    const t = ctx.t0 + 0.6 + (span / Math.max(1, files.length)) * i;
    lines.push(
      `tl.fromTo(arr("#${id} .ff-file")[${i}], { opacity: 0, x: ${i % 2 ? 360 : -360}, y: -200, rotation: ${i % 2 ? 30 : -30} }, { opacity: 1, x: 0, y: 0, rotation: ${-6 + i * 4}, duration: 0.5, ease: "power3.out" }, ${n(t)});`,
      `txt($("${id}-rt"), ${n(t + 0.4)}, ${js(`${i + 1} 個檔案`)});`,
    );
  });
  lines.push(`tl.fromTo("#${id} .ff-front", { rotationX: -40, transformOrigin: "50% 100%" }, { rotationX: 0, duration: 0.35, ease: "back.out(2)" }, ${n(ctx.t0 + 0.6 + span)});`);
  return { html, js: lines.join("\n") };
}

export const css = `
  .ff-back { position:absolute; left:240px; top:150px; width:420px; height:250px; border-radius:30px; background:#5B8DEF; }
  .ff-tab { position:absolute; left:240px; top:120px; width:180px; height:60px; border-radius:22px 22px 0 0; background:#5B8DEF; }
  .ff-file { position:absolute; top:150px; width:150px; height:186px; border-radius:18px; background:#fff; color:var(--ink); box-shadow:0 10px 26px rgba(0,0,0,.22); opacity:0; text-shadow:none; }
  .ff-file .st { position:absolute; left:0; top:0; width:150px; height:36px; border-radius:18px 18px 0 0; }
  .ff-file .fl { position:absolute; left:0; width:150px; top:56px; text-align:center; font-weight:900; font-size:28px; }
  .ff-front { position:absolute; left:226px; top:250px; width:448px; height:212px; border-radius:30px; background:linear-gradient(180deg,#8DB4F7,#6E9CF2); box-shadow:0 -8px 24px rgba(0,0,0,.18); display:flex; align-items:center; justify-content:center; font-weight:900; font-size:40px; }
`;
