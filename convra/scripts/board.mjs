#!/usr/bin/env node
// Storyboard board for gate 1: snapshot a built HyperFrames project at up to 9
// beats and tile them 3×3, read left→right, top→bottom (beat 1 top-left).
//
//   node board.mjs <projectDir> <times.json | "1.2,4.5,9"> <out.jpg>
//
// times.json may be [1.2, 4.5, …] or [{t: 1.2, label: "hook"}, …].
import { mkdirSync, readdirSync, readFileSync, existsSync, rmSync } from "node:fs";
import path from "node:path";
import { run } from "../skills/edit/scripts/lib.mjs";

const HF = ["-y", "hyperframes@0.9.17"];
const done = (o) => { console.log(JSON.stringify(o)); process.exit(o.ok ? 0 : 1); };
const [projectArg, timesArg, outArg] = process.argv.slice(2);
if (!projectArg || !timesArg || !outArg) done({ ok: false, error: "usage", message: "node board.mjs <projectDir> <times.json|1,2,3> <out.jpg>" });

const project = path.resolve(projectArg);
const raw = existsSync(timesArg) ? JSON.parse(readFileSync(timesArg, "utf8")) : timesArg.split(",").map(Number);
const beats = raw.map((x) => (typeof x === "number" ? { t: x } : x)).filter((b) => Number.isFinite(b.t)).slice(0, 9);
if (!beats.length) done({ ok: false, error: "no_times", message: "give 1–9 times" });

const snapDir = path.join(project, "board-snaps");
rmSync(snapDir, { recursive: true, force: true }); // our own scratch folder: stale frames would mix into the board
mkdirSync(snapDir, { recursive: true });
const r = await run("npx", [...HF, "snapshot", ".", "--at", beats.map((b) => b.t).join(","), "-o", snapDir], { cwd: project });
const shots = existsSync(snapDir) ? readdirSync(snapDir).filter((f) => /^frame-\d+-at-.*\.(png|jpe?g)$/i.test(f)).sort().slice(0, beats.length).map((f) => path.join(snapDir, f)) : [];
if (!shots.length) done({ ok: false, error: "snapshot_failed", message: r.stderr.split("\n").filter(Boolean).slice(-3).join(" / ") });

const ins = shots.flatMap((f) => ["-i", f]);
// no drawtext: many ffmpeg builds lack it. Beats read left→right, top→bottom; a thin frame separates them.
const cells = shots.map((_, i) => `[${i}:v]scale=360:640,drawbox=x=0:y=0:w=360:h=640:color=0x111111:t=4[c${i}]`);
while (cells.length % 3) cells.push(`color=c=0x111111:s=360x640:d=1[c${cells.length}]`);
const n = cells.length;
const layout = Array.from({ length: n }, (_, i) => `${(i % 3) * 360}_${Math.floor(i / 3) * 640}`).join("|");
const fc = `${cells.join(";")};${Array.from({ length: n }, (_, i) => `[c${i}]`).join("")}xstack=inputs=${n}:layout=${layout}[out]`;
mkdirSync(path.dirname(path.resolve(outArg)), { recursive: true });
const x = await run("ffmpeg", ["-v", "error", "-y", ...ins, "-filter_complex", fc, "-map", "[out]", "-frames:v", "1", path.resolve(outArg)]);
if (x.code !== 0) done({ ok: false, error: "tile_failed", message: x.stderr.slice(-300) });
done({ ok: true, board: path.resolve(outArg), beats: shots.length });
