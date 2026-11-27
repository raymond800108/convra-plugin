---
name: create
description: Use when the user wants to make any piece of content and has not said exactly how — "幫我做一支…", "我想拍一支講解片", "做一支像這支的 reel", "照這支參考片做我的版本", "這週要發什麼", "幫我想腳本", "make a reel about…" — from an idea or a reference reel to an approved plan (concept, script, storyboard, itemised credit quote), then hands off to /convra:host, /convra:film, /convra:finish and /convra:post. Also when the user pastes a reference video to learn its structure.
---

# /convra:create — idea → approved plan

The conductor for any content request. You turn the user's goal (or a reference
reel) into **their own** piece, using `references/craft.md`. Then you make the
pieces with the other Convra skills. You decide the structure; Convra's tools make
the media.

**Talk to the user in Traditional Chinese (Taiwan)**, or in their language if they
write in another. Keep messages short. Plain words, no jargon.

**Paths:** `<skill base>` is this skill's base directory (shown when the skill loads); `<plugin>` = `<skill base>/../..` — the plugin's root folder, where `scripts/` and `kit/` live. Always quote paths: they often contain spaces.

## Hard rules

- **Two gates, in order.** Gate 1 is the storyboard board image. Gate 2 is the final
  script plus the itemised credit quote. Nothing that costs credits runs before the
  user says yes at gate 2. A change after gate 2 that changes the cost needs a new quote.
- Quote every charged call before making it; Convra's tools return a quote when
  called without `confirm`. Never pass `confirm: true` until the user agreed to that
  exact price in this chat.
- The host is the user's own **fictional** AI host (`/convra:host`). Never a real
  person's face, never a celebrity, never someone from the reference reel.
- A reference reel gives **structure only** — never its words, people, visuals or
  CTA keyword.
- Never fake an app screen, a testimonial, a review or a result. Mock cards are
  badged 示意; real screens come from the user and are badged 實際畫面.
- If a Convra tool is missing or its schema looks wrong, call
  `convra.account.status`: when it lists `missingForPlugin`, tell the user to
  reconnect (輸入 `/mcp` → convra → Authenticate,權限全部勾選); otherwise ask them
  to start a new conversation (long chats keep an old tool list).

## Steps

### 1. Intake (free)

Call `convra.brand.get` (active brand) — voice, colours, products, characters.
Ask only what is still missing, in one message:
- what this piece is for (who should do what after watching);
- which product or offer;
- how long, roughly (default ~30 s);
- whether they have a reference reel.

Place it in **one layer** (reach / bridge / convert, `references/craft.md` §1) and
say which in one line.

### 2. Reference reel (optional, free)

If they give a video file (or one they downloaded themselves):

```bash
node "<plugin>/scripts/breakdown.mjs" "<video>" "<project>/reference"
```

Look at `sheet.jpg` at full size and read `breakdown.json`. Write down the
structure in a short table (beat, seconds, what happens, shot type, motion), then
say what you will keep (structure) and what will be theirs (everything else).
`<project>` = a folder next to the user's files: `<name>-convra/`.

### 3. Concept and script

Write `<project>/script.md`:
- **A. Concept** — one sentence.
- **B. Why it works** — up to three sentences.
- **C. Script** — a table: beat · seconds · shot (host / b-roll / product / screen) · line · motion.
- **D. CTA** — one, from the story; the keyword must be a word the host says.
- **E. Alternative ending.**
- **Self-score** (8 axes, `references/craft.md` §6). **Any axis under 4 → rewrite first.**

Count syllables against seconds: ≥ 5 per second in the finished cut. Real screens
the user must supply go in a list at the end ("第 2 段需要你 App 的截圖").

### 4. Production plan → `<project>/plan.json`

```json
{
  "goal": "…", "layer": "convert", "brandId": "…", "hostId": "…",
  "beats": [
    { "id": "b1", "seconds": 7, "shot": "host", "scene": "A", "prop": "a cup",
      "lines": [{ "id": "o1", "text": "…", "chunks": ["…", "*…"] }], "model": "wan-3.0" }
  ],
  "screensNeeded": [{ "beat": "b2", "what": "a screenshot of …" }],
  "quote": { "items": [{ "tool": "convra.image.generate", "what": "host outfit card", "credits": 27 }], "total": 0 }
}
```

Choosing how each beat is made:
- **Host talking, native voice** — `wan-3.0` takes ≤ 12 s each (cheapest; the
  default for explainers), or one `seedance-2-5` take ≤ 30 s when the voice must
  not change at all. Two real places alternated A/B/A/B; a prop in every take.
- **Faceless with voice-over** — silent shots from `convra.video.generate`, plus one
  `convra.voice.generate` call for the whole script.
- **Screens / product** — the user's real files, placed by `/convra:finish`.

Caption chunks are 2–6 characters; a `*` marks the word to light up.

### 5. Gate 1 — storyboard (free)

Make placeholder footage and estimated timing from `plan.json`, write
`hf/composition.json` the way `/convra:finish` step 3 describes, build it and tile
the board:

```bash
node "<plugin>/scripts/placeholder.mjs" "<project>/plan.json" "<project>/hf"
node "<plugin>/scripts/build.mjs" "<project>/hf/composition.json"
node "<plugin>/scripts/board.mjs" "<project>/hf" "<up to 9 times, one per beat>" "<project>/board-v1.jpg"
```

`placeholder.mjs` prints each beat's start time — pick board times inside each
beat. The motion is real; the picture is a plain colour until the takes exist.

Show the board and one line per beat. Revise until they approve.

### 6. Gate 2 — script and quote (free)

Get real prices: call each tool **without** `confirm` (`convra.video.generate`
with model, seconds and resolution; `convra.image.generate`;
`convra.voice.generate`). Fill `plan.json.quote`, then show:
- the final lines with seconds;
- the prompts, in plain words;
- the real screens they need to supply;
- the itemised quote and the total, plus their balance (`convra.account.status`).

Say: 「這樣總共 N 點,你目前有 M 點。可以開始嗎?」

### 7. Hand off

For a ~30 s AI-host proof or tutorial film, `/convra:host-reel` does all of the
steps below in one go with Convra's fixed recipe — suggest it when that is what the
user wants.

After a yes: `/convra:host` (if no host or a new outfit is needed) →
`/convra:film` → `/convra:finish` → `/convra:post`. Keep `plan.json` updated;
each skill reads it.

## References

- `references/craft.md` — the rules (layers, timing, lines, CTA, self-score, reference use).
- `references/examples.md` — three worked plans (explainer, voiced ad, from a reference).
