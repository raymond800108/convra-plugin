// taskList — rows whose bars fill 0→100 % with a check, header counts "n / N 完成".
// props: title, tasks: string[] (1–4), icon?, height?, top?, light?
import { cardMotion, cardShell, esc, js, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const tasks = (p.tasks ?? []).slice(0, 4);
  const id = ctx.id;
  const rows = tasks
    .map((t, i) => `<div class="task" style="top:${118 + i * 104}px"><div class="nm">${esc(t)}</div><div class="tr"><div class="tf"></div></div><div class="pc">0%</div><div class="ok">✓</div></div>`)
    .join("");
  const html = cardShell({ id, props: p, height: p.height ?? 150 + tasks.length * 104, header: { icon: p.icon ?? "⚙", title: p.title ?? "", right: `0 / ${tasks.length} 完成` }, body: rows });
  const span = ctx.t1 == null ? 2.4 : Math.max(1.2, (ctx.t1 - ctx.t0) * 0.7);
  const step = span / Math.max(1, tasks.length);
  const lines = [cardMotion(id, ctx)];
  tasks.forEach((_, i) => {
    const t = ctx.t0 + 0.5 + i * step;
    const d = Math.max(0.5, step * 0.8);
    lines.push(
      `{ const r = arr("#${id} .task")[${i}];`,
      `  tl.fromTo(r, { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: 0.25, ease: "expo.out" }, ${n(t - 0.1)});`,
      `  tl.fromTo(r.querySelector(".tf"), { scaleX: 0 }, { scaleX: 1, duration: ${n(d)}, ease: "power2.inOut" }, ${n(t)});`,
      `  count(r.querySelector(".pc"), 0, 100, ${n(t)}, ${n(d)}, (v) => v + "%");`,
      `  out(r.querySelector(".pc"), ${n(t + d)}, 0.05);`,
      `  tl.fromTo(r.querySelector(".ok"), { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(3)" }, ${n(t + d)});`,
      `  txt($("${id}-rt"), ${n(t + d)}, ${js(`${i + 1} / ${tasks.length} 完成`)}); }`,
    );
  });
  return { html, js: lines.join("\n") };
}

export const css = `
  .task { position:absolute; left:36px; width:828px; height:104px; opacity:0; }
  .task .nm { position:absolute; left:0; top:10px; font-weight:800; font-size:34px; white-space:nowrap; }
  .task .tr { position:absolute; left:0; top:64px; width:700px; height:16px; border-radius:8px; background:rgba(255,255,255,.3); overflow:hidden; }
  .task .tf { position:absolute; left:0; top:0; width:700px; height:16px; border-radius:8px; background:#fff; transform-origin:0 50%; transform:scaleX(0); }
  .task .pc { position:absolute; left:724px; top:44px; font-family:"Arch"; font-weight:800; font-size:30px; }
  .task .ok { left:744px; top:22px; opacity:0; }
`;
