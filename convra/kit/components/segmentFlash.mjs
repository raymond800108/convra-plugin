// segmentFlash — a warm white flash (and a whoosh in the mix) at every take
// boundary in timing.json `segs`. One block per film; `at` is ignored.
// props: strength? (0–1, default 0.75)
import { n } from "../lib.mjs";

export function render(block) {
  const s = Math.max(0, Math.min(1, block.props?.strength ?? 0.75));
  const js = [
    `(TM.segs || []).slice(1).forEach(([a]) => {`,
    `  tl.fromTo("#flash", { opacity: 0 }, { opacity: ${n(s)}, duration: 0.06, ease: "none" }, a - 0.03);`,
    `  tl.to("#flash", { opacity: 0, duration: 0.3, ease: "power2.out" }, a + 0.03);`,
    `});`,
  ].join("\n");
  return { html: "", js };
}

/** Sound cues for the mix (read by build.mjs into sfx.json). */
export function sfx(block, timing) {
  return (timing.segs ?? []).slice(1).map(([a]) => ({ t: Math.max(0, a - 0.15), sound: "whoosh", gain: 0.55 }));
}
