// stepRoad — the step title pill at the top plus the step road (one chip per step),
// the active step lit in the accent colour. Use one block per step: same `steps`,
// different `active`. props: steps: string[], active: number, title? (defaults to the active step)
import { ROAD_TOP, TITLE_TOP } from "../zones.mjs";
import { esc, n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const steps = (p.steps ?? []).slice(0, 6);
  const active = Math.max(0, Math.min(steps.length - 1, p.active ?? 0));
  const title = p.title ?? steps[active] ?? "";
  const html =
    `<div class="sr-tt" id="${id}-tt" style="top:${TITLE_TOP}px"><div class="pill"><span class="k">STEP ${active + 1}</span><span class="bar"></span><span>${esc(title)}</span></div></div>` +
    `<div class="sr-road" id="${id}" style="top:${ROAD_TOP}px">` +
    steps.map((s, i) => `<div class="r${i === active ? " on" : i < active ? " done" : ""}"><b>${i + 1}</b>${esc(s)}</div>`).join("") +
    `</div>`;
  const js = [
    `tl.fromTo(["#${id}-tt", "#${id}"], { opacity: 0, y: -24 }, { opacity: 1, y: 0, duration: 0.35, ease: "expo.out" }, ${n(ctx.t0)});`,
    `tl.fromTo("#${id} .r.on", { scale: 0.7 }, { scale: 1.08, duration: 0.3, ease: "back.out(3)" }, ${n(ctx.t0 + 0.2)});`,
    ctx.t1 == null ? "" : `tl.to(["#${id}-tt", "#${id}"], { opacity: 0, y: -16, duration: 0.2 }, ${n(ctx.t1 - 0.2)});`,
  ].join("\n");
  return { html, js };
}

export const css = `
  .sr-tt { position:absolute; left:0; width:1080px; text-align:center; opacity:0; white-space:nowrap; }
  .sr-tt .pill { display:inline-flex; align-items:center; gap:18px; padding:16px 38px 18px; border-radius:999px; background:rgba(20,16,12,.55); border:2px solid rgba(255,255,255,.45); backdrop-filter:blur(18px); -webkit-backdrop-filter:blur(18px); font-size:46px; font-weight:700; }
  .sr-tt .k { font-family:"Arch"; font-weight:900; color:var(--yel); }
  .sr-tt .bar { width:3px; height:40px; background:rgba(255,255,255,.6); border-radius:2px; }
  .sr-road { position:absolute; left:0; width:1080px; display:flex; justify-content:center; gap:12px; opacity:0; }
  .sr-road .r { padding:8px 20px 10px; border-radius:999px; font-size:28px; font-weight:800; background:rgba(20,16,12,.58); border:1.5px solid rgba(255,255,255,.4); color:rgba(255,255,255,.75); white-space:nowrap; }
  .sr-road .r b { font-family:"Arch"; font-weight:900; margin-right:8px; }
  .sr-road .r.on { background:var(--accent); color:var(--on-accent); border-color:#fff; }
  .sr-road .r.done { color:rgba(255,255,255,.95); }
`;
