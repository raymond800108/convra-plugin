---
name: finish
description: Use when generated takes have passed QC and the reel needs editing and motion graphics — "剪起來", "加動畫字幕", "做成成品", "加毛玻璃卡片", "出片", "render it" — or when /convra:film hands off. Cuts the takes into one host video, times captions to the real voice, adds frosted-glass motion cards from the kit (step road, chat, flow diagram, real screens, comment CTA…) in the brand's colours, checks every beat, renders with HyperFrames on this machine, mixes voice, music and sound effects to −14 LUFS and exports for Instagram. Also builds the placeholder composition for /convra:create's storyboard gate.
---

# /convra:finish — motion, captions, mix, export

Everything here runs on the user's computer and is free. The kit and its
components: `<plugin>/kit/README.md` — read it before writing a composition.

**Talk to the user in Traditional Chinese (Taiwan)**, or in their language if they
write in another. Short messages.

**Paths:** `<skill base>` is this skill's base directory (shown when the skill loads); `<plugin>` = `<skill base>/../..` — the plugin's root folder, where `scripts/` and `kit/` live. Always quote paths: they often contain spaces.

## Hard rules

- Only footage that passed `/convra:film` QC.
- Never edit `index.html`; change `composition.json` and rebuild.
- Anchor every block to the words it illustrates (`S:` / `E:` / `C:` anchors), never
  to seconds guessed from a prompt.
- `hyperframes check` must show 0 errors and the build 0 skip warnings before rendering.
- Real screens come only from the user (badged 實際畫面); illustrative cards use
  `mockCard` (badged 示意). Never fake a screen, a result or a testimonial.
- Nothing here costs credits. If something needs a quote (a missing voice-over, music),
  go back to `/convra:film`. If a tool is missing: `convra.account.status` →
  reconnect (`/mcp` → convra → Authenticate) or start a new conversation.

## Steps

### 1. Assemble the takes

Put the pitch factors from QC into `takes.json`, then:

```bash
node "<plugin>/scripts/assemble.mjs" "<project>/takes.json" "<project>/hf"
```

It writes `hf/assets/video/cam.mp4`, `hf/assets/audio/vo.wav` and `hf/timing.json`.
Speed 1.1 and zoom 1.07 are the defaults — don't push them (the script refuses
speed > 1.15 and zoom > 1.1). `misses` lists lines it could not place: check them
against `qc/` before going on.

Voice-over mode (silent shots + one voice file): add `--voice`, and captions are
timed to the voice-over:

```bash
node "<plugin>/scripts/assemble.mjs" "<project>/takes.json" "<project>/hf" --voice "<project>/takes/vo.mp3"
```

If it says the voice-over is longer than the picture, add a shot (or shorten the
voice-over) before going on — the end would be cut.

### 2. Optional opening cut-out (free)

For hero words behind the host:

```bash
cd "<project>/hf" && npx -y hyperframes@0.9.17 remove-background assets/video/cam.mp4 -o assets/video/cut.webm --quality best
```

Cut only the opening seconds if the machine is slow (`ffmpeg -t <seconds>` first).

### 3. Write `hf/composition.json`

Use the brand colours from `convra.brand.get` as `accent` / `background`. Build
from the plan's beats:
- `captions` and `segmentFlash` once;
- `heroWords` for the opening (2–8 Latin letters on top, two Chinese characters each side);
- `stepRoad` once per step;
- one card per idea: `flow` for "A does this ━ B does that", `taskList` for a
  sequence, `chat` / `typewriter` / `cursorClick` for doing something, `realScreen`
  for the user's real screenshots, `glassCard` / `mockCard` for a point;
- `lowerThird` when the host says their name;
- `commentCta` + `dmDrop` for the comment keyword (the keyword the host says).

Something should move every 1–2 seconds. Alternate cards; keep closing lines on
screen ≥ 2 s. A gate-1 storyboard uses the same composition over a placeholder clip.

### 4. Build, check, look

```bash
node "<plugin>/scripts/build.mjs" "<project>/hf/composition.json"
cd "<project>/hf" && npx -y hyperframes@0.9.17 check --json
node "<plugin>/scripts/board.mjs" "<project>/hf" "<start,middle,end of each beat>" "<project>/check-board.jpg"
```

Fix every build warning — `skip block` (a wrong sentence id), `ends before it
starts`, `chunk … does not exist` — and every check error. Read
`craft` warnings (text held too briefly, text under 28 px) and fix the ones that
matter. Look at the board at full size: nothing over the face, captions readable,
cards inside the frame.

### 5. Render and mix

```bash
cd "<project>/hf" && PRODUCER_BROWSER_GPU_MODE=hardware npx -y hyperframes@0.9.17 render . -q high -o renders/raw.mp4
node "<plugin>/scripts/mix.mjs" "<project>/hf" "<project>/hf/renders/raw.mp4" "<project>/final.mp4" [--music "<project>/takes/music.mp3"]
```

A 30-second reel usually renders in 1–10 minutes. If it takes much longer, rebuild
with `"light": true` on the cards (no backdrop blur) and render again.

`mix.mjs` writes `final.mp4` (H.264 Main, AAC, −14 LUFS, faststart) and
`final-phone.mp4` (720p).

### 6. Hand over

Give the user `final-phone.mp4` to watch, and list any words they should check by
ear (brand names whisper may have misheard). On their OK, offer `/convra:post`
(one Instagram draft) or `convra.media.upload_begin` / `upload_commit` (100 MB cap)
to keep it in their Convra cloud space.
