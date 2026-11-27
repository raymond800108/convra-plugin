// Small ffprobe helpers shared by assemble.mjs and qc.mjs.
import { run, probe } from "../../skills/edit/scripts/lib.mjs";

/** Does the file have an audio stream? (Generated b-roll often has none.) */
export async function takeHasAudio(file) {
  const r = await run("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", file]);
  return r.code === 0 && r.stdout.trim() !== "";
}

/** Length of the first video stream (a generated take's audio can be shorter than its picture). */
export async function videoSeconds(file) {
  const r = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=duration", "-of", "csv=p=0", file]);
  const d = Number(r.stdout.trim());
  return Number.isFinite(d) && d > 0 ? d : (await probe(file)).durationSec;
}

/** Length of an audio file. */
export async function audioSeconds(file) {
  const r = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  const d = Number(r.stdout.trim());
  return Number.isFinite(d) ? d : 0;
}
