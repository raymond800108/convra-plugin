// captions — word-timed karaoke captions at chest level, built from timing.json
// `chunks` (2–6 characters each). A `*` in a chunk lights what follows in the
// accent yellow, larger. One block per film; `at` is ignored.
// props: top? (default CAPTION_TOP), size? (default 84)
import { CAPTION_TOP } from "../zones.mjs";
import { n } from "../lib.mjs";

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const html = `<div class="caps" id="${id}" style="--cap-top:${p.top ?? CAPTION_TOP}px;--cap-size:${p.size ?? 84}px"></div>`;
  const js = [
    `{ const root = $("${id}");`,
    `  Object.keys(TM.chunks || {}).forEach((sid) => (TM.chunks[sid] || []).forEach(([text, a, b]) => {`,
    `    const d = document.createElement("div"); d.className = "cap";`,
    `    const k = text.indexOf("*");`,
    `    if (k === 0) { d.classList.add("em"); d.textContent = text.slice(1); }`,
    `    else if (k > 0) { d.textContent = text.slice(0, k); const em = document.createElement("em"); em.textContent = text.slice(k + 1); d.appendChild(em); }`,
    `    else d.textContent = text;`,
    `    root.appendChild(d);`,
    `    tl.fromTo(d, { opacity: 0, scale: 0.72, y: 26 }, { opacity: 1, scale: 1, y: 0, duration: 0.16, ease: "back.out(3)" }, a);`,
    `    tl.to(d, { opacity: 0, duration: 0.05 }, Math.max(a + 0.2, b - 0.05));`,
    `  })); }`,
  ].join("\n");
  void n;
  return { html, js };
}

export const css = `
  .caps { position:absolute; left:0; top:0; width:1080px; height:1920px; pointer-events:none; }
  .cap { position:absolute; left:0; width:1080px; top:var(--cap-top); text-align:center; font-weight:900; font-size:var(--cap-size); letter-spacing:1px; white-space:nowrap;
         color:#fff; -webkit-text-stroke:12px rgba(16,12,10,.62); paint-order:stroke fill; opacity:0; text-shadow:0 6px 24px rgba(0,0,0,.35); }
  .cap em { font-style:normal; color:var(--yel); font-size:calc(var(--cap-size) * 1.19); }
  .cap.em { color:var(--yel); font-size:calc(var(--cap-size) * 1.19); }
`;
