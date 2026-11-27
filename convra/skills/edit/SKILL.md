---
name: edit
description: Use when the user wants a raw talking-head / selfie / 對鏡講話 video edited into a finished reel — "幫我剪這支", "把講錯的剪掉", "/convra:edit video.mp4", "剪成 reel 加字幕", "加動畫", "換一種風格" — one take in, one polished 9:16 reel out, with mistakes and silences removed, word-timed animated captions, the user's own screenshots / product photos floating in, and one of 16 motion-graphics worlds (3D showroom, comic book, cartoon co-host, particles, synthwave, kinetic type, news channel, retro TV, film trailer, pixel RPG, whiteboard, paper collage, Bauhaus, paper theatre, phone UI, isometric town). Runs on the user's machine; the plan comes from Convra.
---

# /convra:edit — 講話片自動剪

One raw take in, one finished reel out, in one of 16 動態 worlds (default
「漫畫分格」). Each world is a different place, not a different colour: a 3D
room, a comic book, a cartoon co-host, a news channel, a pixel game… The user's
own screenshots, product photos or screen recordings arrive in that world's own
way at the moments the talk is about them, step headings and
info cards fill the rest, captions animate word by word in time with the voice,
every scene change gets a hit, and a music bed and sound effects are mixed in. The heavy work
(transcription, cutting, rendering) runs on this machine; Convra decides what to
cut, which line gets which screen, and builds the composition. This skill is the conductor — do not do
Convra's part yourself.

**Talk to the user in Traditional Chinese (Taiwan).** Keep messages short.

## Hard rules

- Never invent cuts, effects or captions. Everything shown to the user comes
  from a Convra tool result.
- **Never call `convra.edit.compose` before the user approves the summary.**
- Tell the user the credit cost **before** each charged call (analysis, compose).
- Show the plan summary **verbatim** — it is already written for the user.
- If a tool returns `ok: false`, relay its `message` and stop that step. Do not
  retry a charged call in a loop.
- The scripts live in this skill's base directory under `scripts/`. Run them
  with `node`, never edit them.

## Steps

### 0. Find the video

The user names a file (or drops one in). Resolve it to an absolute path.
`WORK` = a folder next to it: `<video dir>/<video name>-convra-edit/`.

### 1. Prepare (this machine, free)

```bash
node "<skill base>/scripts/prepare.mjs" "<video>" "<WORK>"
```

It prints one JSON line. First run downloads the speech model (a few hundred MB,
a minute or two) — tell the user 「第一次會下載語音辨識模型,大概一兩分鐘」.

- `missing_tools` → say what is missing and run `/convra:setup` (it checks the
  machine and gives the exact install line for macOS or Windows); stop here.
- Add `--lang en` (or ja, ko…) if the video is not Mandarin.

### 2. Begin + upload (free)

Call `convra.edit.begin` with `duration_sec` and `analysis_bytes` from step 1.
`plan_required` → tell them this is a Pro feature and give the upgrade link; stop.

Upload exactly as the result says:

```bash
curl -sfT "<WORK>/analysis.json" -H "Content-Type: application/json" "<uploadUrl>"
```

### 3. Analyse (charged)

Say: 「分析要 <creditsForAnalysis> 點,成片合成再 20 點。開始分析嗎?」 On yes,
call `convra.edit.plan {edit_id}`. Show `summary` verbatim, then ask:

> 這樣剪可以嗎?可以說「第 2 段留著」「畫面 3 拿掉」,或直接說「好」。

The summary ends with 「可以放你自己的畫面 N 處」: moments where a real picture
makes the reel (the app they talk about, the product, the result). **Ask for
them** in one line — 「第 1 處(終端機指令)有截圖或錄影嗎?丟路徑給我就好,沒有也沒關係」.
Real screens are what make these reels work; never use stock images or images
from the web, and never generate fake app screens.

### 4. Revise until the user says 好 (free)

Map what they say onto `convra.edit.revise`:

| They say | Call with |
| --- | --- |
| 第 N 段留著 / 不要剪 | `restore: [N]` |
| 畫面 N 拿掉 / 那段不要卡片 | `remove_scenes: [N]` |
| 這裡也剪掉(they give a time range) | `cut: [{start, end}]` in source seconds |
| 第 N 個特效拿掉 | `remove_effects: [N]` |
| 第 N 個特效換成… | `swap_effects: [{id: N, effectId, params}]` — pick from `availableEffects` in the last plan result; params use the speaker's own words |
| 第 N 處素材用 <file> | `broll: [{id: N, file: "broll-N.<ext>"}]` (ext = mp4, mov, jpg or png) and remember `<file>` for step 6. HEIC / WebP / huge photos: first `node "<skill base>/../../scripts/files.mjs" prepare "<file>" "<WORK>"` and use the JPEG it prints |
| 第 N 處不要放素材 | `broll: [{id: N, file: null}]` |
| 字幕「X」改成「Y」(講錯字、聽錯字) | `fix_captions: [{find: "X", replace: "Y"}]` — X exactly as the caption shows it |
| 卡片／視窗上的「X」改成「Y」 | `fix_screen_text: [{find: "X", replace: "Y"}]` |
| 結尾留言關鍵字改成「Y」 | `cta_keyword: "Y"` — must be a word the speaker says |

Before showing the summary, read its 字幕修正 list yourself: a 「修正」 that
turns a word into a different-sounding word, or repeats its neighbour, is the
recogniser guessing — point it out and suggest the right text. The user hears
the video; ask them when you are not sure what was said.

Show the new summary each time. If the result has `notApplied`, say what was
not applied and why in one line.

### 5. Pick the look, then compose (charged)

The plan result has `motionStyles` (id, name, blurb). Recommend ONE that fits
the talk and offer the rest in one compact list (name — blurb), e.g.:

> 風格我建議 **漫畫分格**(人一直看得到、節奏最熱鬧)。也可以換:3D 展示廳、卡通搭檔、
> 粒子星雲、霓虹隧道、動態字海、新聞快報、復古客廳、電影預告、遊戲任務、白板手繪、
> 剪貼拼貼、包浩斯、紙劇場、手機世界、等角小鎮。

How to pick (one line on why):
- AI 工具 / 軟體 / 科技 → 3D 展示廳、霓虹隧道、粒子星雲、手機世界(App、社群操作)
- 教學 / 步驟 / 知識 → 白板手繪、新聞快報、遊戲任務(N 步驟、闖關感)、等角小鎮(一步蓋一棟)
- 帶貨 / 觀點 / 強烈主張 → 動態字海、漫畫分格
- 品牌形象 / 質感 → 電影預告、包浩斯
- 親子 / 生活 / 輕鬆 → 卡通搭檔、紙劇場、剪貼拼貼、復古客廳

The 3D worlds (3D 展示廳、霓虹隧道) render slower on machines without a graphics
chip; if a render is very slow, offer a 2D world instead.

Then 「合成要 20 點,開始嗎?」 and call `convra.edit.compose {edit_id, motion_style}`.
Changing only the look later is another compose (20 點 — say so first); the
same look again is free. The older looks still exist when the user asks for
them by name: `caption_style: "studio"` (工作室紙卡) or `karaoke | pop | clean | none`
(classic captions + effects).

### 6. Render (this machine, free)

```bash
node "<skill base>/scripts/render.mjs" "<video>" "<bundleUrl>" "<WORK>" \
  --broll broll-1.mp4="/abs/path/they/gave.mp4"
```

One `--broll name=path` per entry in `brollNeeded`.
Rendering takes one to two minutes for a 30-second reel; the music and sound
effects are mixed in at the end and the file is exported for Instagram
(−14 LUFS, H.264). On `ok: true`, give the user the path to `final.mp4`.

`bundle_unreachable` after an hour → call compose again (charged again; say so first).

### 7. Offer to save it to Convra (optional)

「要不要放進 Convra 的雲端空間?」 On yes, use `convra.media.upload_begin` /
`convra.media.upload_commit` with `final.mp4` (100 MB cap).
