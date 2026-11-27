// Scene cuts and beats of a reference reel.

/** Times (s) of the frames ffmpeg's `select='gt(scene,X)',showinfo` let through. */
export function parseSceneTimes(stderr) {
  return [...String(stderr).matchAll(/showinfo[^\n]*?pts_time:\s*([\d.]+)/g)].map((m) => Number(m[1])).filter(Number.isFinite);
}

/**
 * Beats between cuts, each with the words whose start falls inside it.
 * Cuts closer than `minGap` seconds to the previous one are merged (flashes,
 * whip pans and glitches register as several cuts).
 */
export function beatsFrom(sceneTimes, durationSec, words, { minGap = 0.3 } = {}) {
  const cuts = [];
  for (const t of [...sceneTimes].sort((a, b) => a - b)) {
    if (t <= 0 || t >= durationSec) continue;
    if (cuts.length && t - cuts[cuts.length - 1] < minGap) continue;
    cuts.push(t);
  }
  const edges = [0, ...cuts, durationSec];
  const beats = [];
  for (let i = 0; i + 1 < edges.length; i++) beats.push({ start: edges[i], end: edges[i + 1], text: "" });
  for (const w of words) {
    const b = beats.find((x, i) => w.start >= x.start && (w.start < x.end || i === beats.length - 1));
    if (b) b.text += String(w.text).trim();
  }
  return beats;
}
