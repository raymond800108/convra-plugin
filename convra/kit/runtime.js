// Convra motion kit runtime — inlined into index.html by scripts/build.mjs.
//
// One paused GSAP timeline (`tl`) drives everything, so HyperFrames can seek
// to any frame. Text that changes over time is never written in a callback:
// it is registered with track()/type()/count()/txt() and one painter derives
// it from tl.time() — any seek (forward, backward, one frame) shows the right
// text.
//
// TM is timing.json: { sent: {id: {s, e}}, chunks: {id: [[text, start, end], …]},
// segs: [[start, end], …], dur }.
/* global gsap, TM */
(function () {
  const $ = (id) => document.getElementById(id);
  const arr = (sel) => gsap.utils.toArray(sel);
  const tl = gsap.timeline({ paused: true });

  // ---------- 3D glass motion ----------
  gsap.set(".card, .win, .phone", { transformPerspective: 1500, transformOrigin: "50% 50%" });
  gsap.set(".shine", { xPercent: -180, skewX: -18 });
  function enter(sel, t, o = {}) {
    const ry = o.ry ?? -9, rx = o.rx ?? 5;
    tl.fromTo(sel, { opacity: 0, y: o.y ?? 160, x: o.x ?? 0, rotationX: rx + 26, rotationY: ry - 26, scale: 0.86 },
                   { opacity: 1, y: 0, x: 0, rotationX: rx, rotationY: ry, scale: 1, duration: 0.62, ease: "expo.out" }, t);
    const sh = document.querySelector(sel + " .shine");
    if (sh) tl.fromTo(sh, { xPercent: -180 }, { xPercent: 360, duration: 1.0, ease: "power2.inOut" }, t + 0.18);
  }
  function float(sel, t0, t1, o = {}) {
    if (t1 == null || t1 - t0 < 1.2) return;
    tl.to(sel, { rotationY: (o.ry ?? -9) + 6, rotationX: (o.rx ?? 5) - 2, y: -14, duration: t1 - t0 - 0.9, ease: "sine.inOut" }, t0 + 0.65);
  }
  function exit(sel, t, o = {}) {
    tl.to(sel, { opacity: 0, y: o.y ?? -70, rotationY: "+=28", scale: 0.92, duration: 0.26, ease: "power2.in" }, t - 0.26);
  }
  function card(sel, t0, t1, o = {}) { enter(sel, t0, o); if (o.float !== false) float(sel, t0, t1, o); if (t1 != null) exit(sel, t1, o); }
  function pop(sel, t, stag = 0.08, from = 0.5) {
    arr(sel).forEach((e, i) => tl.fromTo(e, { opacity: 0, scale: from }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2.8)" }, t + i * stag));
  }
  function out(sel, t, d = 0.18) { tl.to(sel, { opacity: 0, duration: d, ease: "power1.in" }, t); }

  // ---------- seek-safe text ----------
  const TRACKS = new Map();
  function track(el, t0, fn) {
    if (!el) return;
    if (!TRACKS.has(el)) TRACKS.set(el, { init: el.textContent, list: [] });
    TRACKS.get(el).list.push([t0, fn]);
  }
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const txt = (el, t0, s) => track(el, t0, () => s);
  function type(el, str, t, dur) { track(el, t, (T) => str.slice(0, Math.round(clamp01((T - t) / dur) * str.length))); }
  function count(el, a, b, t, dur, fmt = (v) => String(v)) {
    track(el, t, (T) => { const p = clamp01((T - t) / dur), e = 1 - (1 - p) * (1 - p); return fmt(Math.round(a + (b - a) * e)); });
  }
  function paint() {
    const T = tl.time();
    TRACKS.forEach((v, el) => {
      let s = v.init;
      for (const [t0, fn] of v.list) if (T >= t0) s = fn(T);
      if (el.textContent !== s) el.textContent = s;
    });
  }

  // ---------- cursor ----------
  function click(cur, rip, x, y, t, from) {
    tl.fromTo(cur, { opacity: 0, x: from[0], y: from[1] }, { opacity: 1, x: 0, y: 0, duration: 0.01 }, t - 0.5);
    tl.fromTo(cur, { x: from[0], y: from[1] }, { x: x - parseFloat(cur.style.left), y: y - parseFloat(cur.style.top), duration: 0.42, ease: "power3.inOut" }, t - 0.45);
    tl.to(cur, { scale: 0.8, duration: 0.07, yoyo: true, repeat: 1, transformOrigin: "10% 10%" }, t - 0.03);
    if (rip) { tl.set(rip, { left: x - 39, top: y - 39 }, t); tl.fromTo(rip, { opacity: 1, scale: 0.3 }, { opacity: 0, scale: 1.4, duration: 0.45, ease: "power2.out" }, t); }
  }

  const K = { $, arr, tl, enter, float, exit, card, pop, out, track, txt, type, count, click, TM };

  // ---------- blocks (one function per composition block, in order) ----------
  __BLOCKS__

  // the painter runs on every render of the timeline, over the whole film
  tl.fromTo({ p: 0 }, { p: 0 }, { p: 1, duration: TM.dur, ease: "none", onUpdate: paint }, 0);
  paint();
  window.__timelines = window.__timelines || {};
  window.__timelines["main"] = tl;
  void K;
})();
