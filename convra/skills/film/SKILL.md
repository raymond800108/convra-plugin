---
name: film
description: Use when footage has to be generated for an approved plan — "開始生影片", "生主持人講話的片段", "做旁白", "生產品空鏡", "重生第 2 段", "generate the takes / voice-over" — or when /convra:create hands off after gate 2. Generates talking-host takes with native voice (Wan 3.0 segments or one Seedance take), silent b-roll plus one voice-over, or a two-voice dialogue, all through Convra credits, then checks every take (faces, outfit, props, on-screen text, every line spoken, voice consistency) before anything is finished.
---

# /convra:film — generate and check footage

Makes the takes the plan needs, then proves they are usable. Prompt pattern:
`references/prompt-template.md`; why footage looks fake: `references/realism.md`.

**Talk to the user in Traditional Chinese (Taiwan)**, or in their language if they
write in another. Short messages.

**Paths:** `<skill base>` is this skill's base directory (shown when the skill loads); `<plugin>` = `<skill base>/../..` — the plugin's root folder, where `scripts/` and `kit/` live. Always quote paths: they often contain spaces.

## Hard rules

- Only after gate 2 (the user approved the script **and** the itemised quote in
  `/convra:create`). Quote again if anything changed.
- Every charged call: call without `confirm` first, tell the user the credits, pass
  `confirm: true` only after their yes. **Never regenerate in a loop.** A bad take
  means: quote that one take, ask, regenerate that one only.
- QC before `/convra:finish`, always.
- Generated media links are temporary: download every result into `<project>/takes/`
  as soon as it is ready.
- If a tool is missing, `convra.account.status` → `missingForPlugin` → reconnect
  (`/mcp` → convra → Authenticate). If a tool's schema looks wrong (for example
  `confirm` is rejected), suggest a new conversation; long chats keep an old tool list.
  If `missingForPlugin` is empty but `convra.voice.generate` (or another Convra tool
  this skill uses) is not among your tools, the list is old too: ask for a new
  conversation.

## Mode 1 — host talking, native voice (explainers)

1. Write `<project>/prompts/take-N.txt` for each host beat with the seven-part
   template. Every take references `[host outfit card, scene A or B]`.
2. Prices: `convra.video.generate` without `confirm`, with `video_model`
   (`wan-3.0`, or `seedance-2-5` for one ≤ 30 s take), `duration`, `resolution`
   (`1080p`), `aspect_ratio` `9:16`, `reference_images`. Sum the takes and show one total.
3. After the yes, submit all takes (one `confirm: true` call each). Tell the user
   Wan takes about 15 minutes. Collect with `convra.job.wait` (kind `video`) and
   download each to `<project>/takes/take-N.mp4`.

## Mode 2 — faceless shots + one voice-over

1. Silent shots: `convra.video.generate` per shot (any model; product shots can use
   the product photo as `first_frame_url` or reference). Quote, confirm, download.
   **Not for a proof film**: a proof shows the real product and the real process
   only through the user's own footage — never generate product shots for it. No
   real footage → suggest the tutorial format instead.
2. Voice: `convra.voice.list` → pick with the user (play the `previewUrl`s; for
   Mandarin, a voice whose languages include `zh`). Then **one**
   `convra.voice.generate` call for the whole script — lines generated separately
   drift in tone. Quote, confirm, download to `<project>/takes/vo.mp3`.

## Mode 3 — two voices

`convra.voice.generate` with `dialogue: [{voice, text}, …]` (ElevenLabs voices
only, one file) over b-roll or two-host shots.

## Music

If `convra.music.generate` is available (`convra.account.status` / the tool list),
quote and make one bed of the film's length. It may come back `pending` with a
`taskId`: collect it with `convra.job.wait` (kind `music`) and download it to
`<project>/takes/music.mp3`. If it is not, finish without music or
with a track the user supplies **and confirms they have the rights to**. Never
download music from the web.

## QC (free, mandatory)

Write `<project>/takes.json` (the format `assemble.mjs` reads):

```json
{
  "takes": [{ "file": "takes/take-1.mp4", "seg": 1 }, { "file": "takes/take-2.mp4", "seg": 2 }],
  "script": [{ "id": "o1", "text": "…", "chunks": ["…", "*…"] }]
}
```

```bash
node "<plugin>/scripts/qc.mjs" "<project>/takes.json" "<project>/qc"
# voice-over mode (silent shots): the lines are checked in the voice file
node "<plugin>/scripts/qc.mjs" "<project>/takes.json" "<project>/qc" --voice "<project>/takes/vo.mp3"
```

If QC says speech recognition did not run (`failedTranscripts`), fix that first
(`/convra:setup`) and run QC again — never regenerate because of it.

- Open **every** `qc/sheet-N.jpg` at full size and check:
  - the same face as the host card in every frame;
  - the outfit is right, and so is the prop;
  - no on-screen text or logos;
  - the framing stays chest-up.
- `missing` lists lines not heard: decide whether it is a mishearing (brand names
  often are — ask the user to listen) or a line really missing (quote and regenerate
  that take).
- `drift` out of range: let the user listen first; regenerate only if it really
  sounds like a different person. In range: copy the `factors` into each take's
  `pitch` in `takes.json`.

Tell the user what passed and what needs a decision, then hand off to `/convra:finish`.
