# Convra motion kit

Frosted-glass motion graphics for a 1080×1920 talking-host reel, built from
data. You describe the reel in `composition.json`; `scripts/build.mjs` turns it
into a HyperFrames project; `npx hyperframes@0.9.17 render` turns that into video.

```
node <plugin>/scripts/build.mjs <project>/composition.json        # → index.html, hyperframes.json, sfx.json
npx hyperframes@0.9.17 check --json                               # run inside <project>: 0 errors before rendering
npx hyperframes@0.9.17 snapshot . --at 1.2,4.8,9.5                # look at frames at full size
npx hyperframes@0.9.17 render . -q high -o renders/raw.mp4
node <plugin>/scripts/mix.mjs <project> renders/raw.mp4 final.mp4  # voice + music + sfx, −14 LUFS, IG export
```

## composition.json

```json
{
  "version": 1,
  "size": [1080, 1920],
  "accent": "#FF6A00",
  "background": "#111111",
  "footage": { "cam": "assets/video/cam.mp4", "cut": "assets/video/cut.webm" },
  "timing": "timing.json",
  "blocks": [
    { "component": "captions", "at": 0 },
    { "component": "segmentFlash", "at": 0 },
    { "component": "heroWords", "at": 0.1, "until": "E:o1", "props": { "top": "AI", "left": "兩個", "right": "一起" } },
    { "component": "glassCard", "at": "S:n1", "until": "E:n2", "props": { "title": "第一步", "lines": ["丟給它", "它寫初稿"] } }
  ]
}
```

- **accent / background**: `#RRGGBB`. Use the brand's colours from `convra.brand.get`.
  The text colour on accent surfaces is picked automatically for contrast.
- **footage.cam**: the edited host video from `scripts/assemble.mjs`.
  **footage.cut** (optional): the host cut out (`npx hyperframes remove-background`), so `heroWords` sit behind the host.
- **timing**: `timing.json` from `scripts/assemble.mjs`:
  `{ sent: {id: {s, e}}, chunks: {id: [[text, start, end], …]}, segs: [[start, end], …], dur }`.
- **audio.mix** (optional): a pre-mixed track to play inside the composition. Normally leave it
  out and let `mix.mjs` add voice, music and sfx after rendering.

### Anchors (`at`, `until`)

| Anchor | Means |
| --- | --- |
| `S:n1` / `E:n1` | sentence `n1` starts / ends |
| `C:n1:2` | caption chunk 2 of `n1` starts (anchor a beat to the word it shows) |
| `SEG:1` | take 1 starts |
| `3.5` | 3.5 seconds |
| `…+0.3` / `…-0.2` | any anchor, shifted |

Never hard-code seconds you read off a prompt: anchor to the words. A block whose
sentence id is missing from `timing.json` is skipped with a warning
(`skip block 3 (glassCard): no sentence "n9"`). Fix the id, don't ignore it.

## Components

| Component | Props | What it does |
| --- | --- | --- |
| `captions` | `top?`, `size?` | Word-timed captions from `chunks`. `*` lights the rest of a chunk in yellow. One per film. |
| `segmentFlash` | `strength?` | A warm flash and whoosh at each take boundary. One per film. |
| `heroWords` | `top`, `left?`, `right?`, `heroTop?` | Giant opening words behind the host. |
| `stepRoad` | `steps[]`, `active`, `title?` | Step title pill and step road. Use one block per step. |
| `flow` | `from {label, sub?}`, `to {label, sub?}`, `title?` | Two nodes joined by a line that draws itself — "A writes, B checks", before → after. |
| `glassCard` | `title`, `lines[]?`, `icon?`, `right?` | 3D glass card; lines pop in one by one. |
| `mockCard` | `title`, `lines[]?` | An illustrative card, always badged **示意**. |
| `realScreen` | `src`, `url?` | A real screenshot in a window, badged **實際畫面**. Only for genuine screens. |
| `realPhoto` | `src` (.jpg/.png/.mp4/.mov), `label?` | The user's own photo or video (the real product, the real process), badged **實際畫面**; a video plays as a timed clip. |
| `chat` | `me`, `ai`, `title?` | User bubble, typing dots, AI reply. |
| `taskList` | `title`, `tasks[]` (≤4) | Bars fill to 100 % with checks; the header counts `n / N 完成`. |
| `typewriter` | `title`, `text`, `button?` | An input types the text, then the button presses. |
| `cursorClick` | `title`, `button`, `result?` | A cursor glides in, clicks with a ripple; the result pops. |
| `folderFiles` | `label`, `files[]` (≤4) | Files fly into a folder; the flap closes. |
| `phoneSave` | `toast?`, `src?`, `chip?` | A phone; the bookmark is tapped and a "saved" toast appears. |
| `lowerThird` | `name`, `role?` | The host's name plate. |
| `commentCta` | `keyword`, `prompt?`, `reply?` | The comment box types the keyword; the author replies. |
| `dmDrop` | `from`, `text` | A DM notification drops in. |

Every card component also takes `top` (y; default 1140), `height`, `light: true`
(no backdrop blur, for slow machines) and `tone: "accent"`.

## Safe zones (enforced)

- **Face** x 330–750, y 350–950: no card may start above y 950. `build` refuses it.
- **Captions** at y 1000. Cards start at y ≥ 1140 (default) and end by 1680.
- **Titles and road** at y 132 / 238.
- **Bottom 240 px** stays clear for Instagram's UI.

## Rules that keep it from looking cheap

- Something moves every 1–2 seconds. Alternate cards left and right; the build
  alternates the tilt for you.
- Hold every line long enough to read: about 0.5 s plus 0.3 s a word, and at
  least 2 s for the closing line. `hyperframes check` warns you; act on it.
- Real screens are badged 實際畫面 and mock UI is badged 示意. Never fake an app screen.
- Text never goes under 28 px.
