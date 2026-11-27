// phoneSave — a phone showing a post; the bookmark is tapped, fills, and a toast
// says it was saved. props: toast ("已儲存到收藏"), src? (project-relative image on the screen), chip?
import { esc, n } from "../lib.mjs";

const BOOKMARK = (id) => `<svg id="${id}-bm" width="56" height="56" viewBox="0 0 24 24"><path id="${id}-bmp" d="M6 3h12v18l-6-4-6 4z" fill="rgba(255,255,255,0)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`;

export function render(block, ctx) {
  const p = block.props ?? {};
  const id = ctx.id;
  const html =
    `<div class="phone" id="${id}"><div class="scr">` +
    (p.src ? `<img src="${esc(p.src)}" alt="" />` : `<div class="ph-fill"></div>`) +
    `<div class="isl"></div><div class="ph-icons">${BOOKMARK(id)}<div class="ph-rip" id="${id}-rip"></div></div>` +
    `<div class="ph-toast" id="${id}-toast">${esc(p.toast ?? "已儲存到收藏")}</div></div></div>` +
    (p.chip ? `<div class="chip a" id="${id}-chip" style="left:120px;top:1500px;opacity:0">${esc(p.chip)}</div>` : "");
  const t = ctx.t0;
  const tap = t + 0.8;
  const end = ctx.t1 ?? t + 3;
  const js = [
    `tl.fromTo("#${id}", { opacity: 0, y: 260, rotationY: -40, rotationX: 18, scale: 0.8 }, { opacity: 1, y: 0, rotationY: -14, rotationX: 4, scale: 1, duration: 0.55, ease: "expo.out" }, ${n(t - 0.2)});`,
    `tl.to("#${id}-bmp", { attr: { fill: "rgba(255,255,255,1)" }, duration: 0.05 }, ${n(tap)});`,
    `tl.fromTo("#${id}-bm", { scale: 1 }, { scale: 1.45, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.out" }, ${n(tap)});`,
    `tl.fromTo("#${id}-rip", { opacity: 1, scale: 0.3 }, { opacity: 0, scale: 1.6, duration: 0.5, ease: "power2.out" }, ${n(tap)});`,
    `tl.fromTo("#${id}-toast", { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: 0.25, ease: "back.out(2)" }, ${n(tap + 0.1)});`,
    p.chip ? `pop("#${id}-chip", ${n(tap + 0.5)});` : "",
    `tl.to("#${id}", { rotationY: -6, y: -16, duration: ${n(Math.max(0.5, end - t - 0.6))}, ease: "sine.inOut" }, ${n(t + 0.35)});`,
    ctx.t1 == null ? "" : `tl.to(["#${id}"${p.chip ? `, "#${id}-chip"` : ""}], { opacity: 0, y: 80, duration: 0.22, ease: "power2.in" }, ${n(ctx.t1 - 0.12)});`,
  ].join("\n");
  return { html, js };
}

export const css = `
  .phone { position:absolute; left:592px; top:1000px; width:360px; height:680px; border-radius:56px; background:#0c0c0c; opacity:0; box-shadow:0 40px 100px rgba(0,0,0,.45), inset 0 0 0 2px rgba(255,255,255,.12); }
  .phone .scr { position:absolute; left:12px; top:12px; right:12px; bottom:12px; border-radius:46px; overflow:hidden; background:#000; }
  .phone .scr img { position:absolute; left:0; top:0; width:100%; height:100%; object-fit:cover; }
  .ph-fill { position:absolute; inset:0; background:linear-gradient(160deg, color-mix(in srgb, var(--accent) 70%, #000), #111); }
  .phone .isl { position:absolute; left:50%; margin-left:-60px; top:18px; width:120px; height:32px; border-radius:16px; background:#000; z-index:3; }
  .ph-icons { position:absolute; right:16px; top:300px; width:64px; height:64px; display:flex; align-items:center; justify-content:center; z-index:3; }
  .ph-rip { position:absolute; left:-10px; top:-10px; width:84px; height:84px; border-radius:50%; border:4px solid #fff; opacity:0; }
  .ph-toast { position:absolute; left:40px; right:40px; top:76px; padding:14px 0; border-radius:20px; background:rgba(255,255,255,.95); color:var(--ink); text-align:center; font-weight:800; font-size:28px; z-index:4; opacity:0; }
`;
