// heroWords — the opening's giant words, drawn BEHIND the host (between the video
// and the cut-out). Needs footage.cut (npx hyperframes remove-background); without
// it the words sit on top. props: top (Latin word, ≤ 8 letters reads best),
// left? / right? (2 CJK characters each, flanking the face), heroTop? (y, default 225)
import { esc, n } from "../lib.mjs";

export const layer = "camwrap";

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const top = String(p.top ?? "");
  const size = Math.min(198, Math.floor(1188 / Math.max(1, top.length)));
  const y = p.heroTop ?? 225;
  const span = (s) => [...String(s ?? "")].map((c) => `<span>${esc(c)}</span>`).join("");
  const html =
    `<div class="hero" id="${id}">` +
    `<div class="w1" style="top:${y}px;font-size:${size}px">${span(top)}</div>` +
    (p.left ? `<div class="w2 w2a" style="top:${y + 250}px">${span(p.left)}</div>` : "") +
    (p.right ? `<div class="w2 w2b" style="top:${y + 250}px">${span(p.right)}</div>` : "") +
    `</div>`;
  const h0 = ctx.t0;
  const h1 = ctx.t1 ?? h0 + 2.5;
  const js = [
    `arr("#${id} .w1 span").forEach((s, i) => tl.fromTo(s, { opacity: 0, y: 120, scale: 1.6, rotationX: -70, transformPerspective: 800 }, { opacity: 1, y: 0, scale: 1, rotationX: 0, duration: 0.5, ease: "expo.out" }, ${n(h0)} + i * 0.05));`,
    `arr("#${id} .w2 span").forEach((s, i) => tl.fromTo(s, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.34, ease: "back.out(2.6)" }, ${n(h0 + 0.4)} + i * 0.07));`,
    `tl.to("#${id}", { scale: 1.06, duration: ${n(Math.max(0.3, h1 - h0))}, ease: "none", transformOrigin: "50% 40%" }, ${n(h0)});`,
    `tl.to("#${id}", { opacity: 0, y: -40, duration: 0.25, ease: "power2.in" }, ${n(h1)});`,
  ].join("\n");
  return { html, js };
}

export const css = `
  .hero { position:absolute; left:0; top:0; width:1080px; height:1920px; z-index:2; pointer-events:none; }
  .hero .w1 { position:absolute; left:0; width:1080px; text-align:center; font-family:"Arch"; font-weight:900; font-stretch:112%; line-height:1; letter-spacing:2px; color:#fff; white-space:nowrap; text-shadow:0 6px 0 rgba(20,40,70,.35), 0 18px 50px rgba(10,30,60,.45); }
  .hero span { display:inline-block; opacity:0; }
  .hero .w2 { position:absolute; font-weight:900; font-size:142px; line-height:1.05; color:var(--yel); letter-spacing:8px; white-space:nowrap; -webkit-text-stroke:8px rgba(40,26,10,.55); paint-order:stroke fill; }
  .hero .w2a { left:0; width:370px; text-align:right; }
  .hero .w2b { left:722px; width:358px; text-align:left; }
`;
