// composition.json — the data that describes one reel for scripts/build.mjs.
//
// {
//   "version": 1,
//   "size": [1080, 1920],
//   "accent": "#RRGGBB", "background": "#RRGGBB",
//   "footage": { "cam": "assets/video/cam.mp4", "cut": "assets/video/cut.webm" },
//   "timing": "timing.json",
//   "audio": { "mix": "assets/audio/mix.wav" },
//   "blocks": [{ "component": "glassCard", "at": "S:n1", "until": "E:n2", "props": { … } }]
// }
//
// Anchors: "S:<id>" sentence start · "E:<id>" sentence end · "C:<id>:<k>" caption
// chunk k start · "SEG:<i>" take i start · a number of seconds. Any anchor may end
// with an offset such as "+0.3" or "-0.2".
import { CARD_BAND, FACE } from "./zones.mjs";

export const COMPONENTS = [
  "captions",
  "chat",
  "commentCta",
  "cursorClick",
  "dmDrop",
  "flow",
  "folderFiles",
  "glassCard",
  "heroWords",
  "lowerThird",
  "mockCard",
  "phoneSave",
  "realPhoto",
  "realScreen",
  "segmentFlash",
  "stepRoad",
  "taskList",
  "typewriter",
];

/** Components drawn as a card in the card band; a `top` above the face line is refused. */
const CARD_COMPONENTS = new Set(["flow", "realPhoto", "glassCard", "chat", "taskList", "typewriter", "cursorClick", "folderFiles", "realScreen", "mockCard", "commentCta"]);

/** Props that go into layout (style / timing) must be real numbers; lists must be lists of text. */
const NUMERIC_PROPS = ["top", "height", "size", "heroTop", "strength", "active"];
const LIST_PROPS = ["lines", "tasks", "files", "steps"];

const ANCHOR = /^(?:(S|E):([A-Za-z0-9_-]+)|C:([A-Za-z0-9_-]+):(\d+)|SEG:(\d+))([+-]\d+(?:\.\d+)?)?$/;
const HEX = /^#[0-9A-Fa-f]{6}$/;

/** Parse an anchor; null when malformed. */
export function parseAnchor(a) {
  if (typeof a === "number" && Number.isFinite(a) && a >= 0) return { kind: "abs", t: a, offset: 0 };
  if (typeof a !== "string") return null;
  const m = a.trim().match(ANCHOR);
  if (!m) return null;
  const offset = m[6] ? Number(m[6]) : 0;
  if (m[1]) return { kind: m[1], id: m[2], offset };
  if (m[3]) return { kind: "C", id: m[3], k: Number(m[4]), offset };
  return { kind: "SEG", i: Number(m[5]), offset };
}

export function validateComposition(c) {
  const errors = [];
  const warnings = [];
  if (!c || typeof c !== "object") return { ok: false, errors: ["composition must be an object"], warnings };
  if (c.version !== 1) errors.push("version must be 1");
  if (!Array.isArray(c.size) || c.size[0] !== 1080 || c.size[1] !== 1920) errors.push("size must be [1080, 1920]");
  if (!HEX.test(c.accent ?? "")) errors.push(`accent must be #RRGGBB, got ${JSON.stringify(c.accent)}`);
  if (c.background != null && !HEX.test(c.background)) errors.push(`background must be #RRGGBB, got ${JSON.stringify(c.background)}`);
  if (!c.footage || typeof c.footage.cam !== "string") errors.push("footage.cam (path of the edited host video) is required");
  if (typeof c.timing !== "string") errors.push("timing (path of timing.json) is required");
  if (!Array.isArray(c.blocks)) errors.push("blocks must be an array");

  (Array.isArray(c.blocks) ? c.blocks : []).forEach((b, i) => {
    const where = `block ${i}${b?.component ? ` (${b.component})` : ""}`;
    if (!b || !COMPONENTS.includes(b.component)) {
      errors.push(`${where}: unknown component ${JSON.stringify(b?.component)} — use one of ${COMPONENTS.join(", ")}`);
      return;
    }
    if (!parseAnchor(b.at)) errors.push(`${where}: bad anchor at=${JSON.stringify(b.at)} (S:id, E:id, C:id:k, SEG:i or seconds, optional ±offset)`);
    if (b.until != null && !parseAnchor(b.until)) errors.push(`${where}: bad anchor until=${JSON.stringify(b.until)}`);
    const p = b.props ?? {};
    if (typeof p !== "object" || Array.isArray(p)) errors.push(`${where}: props must be an object`);
    for (const k of NUMERIC_PROPS) {
      if (k === "top" && b.component === "heroWords") {
        if (p.top != null && typeof p.top !== "string") errors.push(`${where}: top (the hero word) must be text`);
        continue;
      }
      if (p[k] != null && !(typeof p[k] === "number" && Number.isFinite(p[k]))) errors.push(`${where}: ${k} must be a number, got ${JSON.stringify(p[k])}`);
    }
    for (const k of LIST_PROPS) {
      if (p[k] != null && !(Array.isArray(p[k]) && p[k].every((x) => typeof x === "string"))) errors.push(`${where}: ${k} must be a list of strings`);
    }
    if (CARD_COMPONENTS.has(b.component) && typeof p.top === "number") {
      if (p.top < FACE.y1) errors.push(`${where}: top ${p.top} puts the card over the host's face (face zone ends at y ${FACE.y1}; cards start at ${CARD_BAND.top})`);
      else if (p.top < CARD_BAND.top) warnings.push(`${where}: top ${p.top} overlaps the caption band (cards start at ${CARD_BAND.top})`);
    }
  });
  return { ok: errors.length === 0, errors, warnings };
}
