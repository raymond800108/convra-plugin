---
name: host-reel
description: Use when the user wants a ~30-second reel with their own AI host talking to camera about their business, made the same way every time — "/convra:host-reel", "做一支 AI 主持人短片", "做一支證明片", "做一支教學片", "像 Convra 官方帳號那種毛玻璃講解片,但用我的主持人", "學院第 3 章 BOSS 作品", "幫我的店做一支主持人介紹片". One command from start to an Instagram draft: host → script checked by Convra's recipe → storyboard → itemised quote → cards → video → automatic check → edit, captions and frosted-glass motion on this computer → draft. Proof format (成品 → 過程 → 換算 → 下一步, needs the user's real result and process footage) or tutorial format (question → 2–3 steps → close).
---

# /convra:host-reel — AI-host reel, start to draft

One command. The user's own AI host talks about their business for ~30 s; the
picture, captions and frosted-glass cards come out the same way every time,
because Convra's recipe (`convra.host.plan`) decides the look, the prompts and the
screen layout. You conduct; you do not invent prompts or layouts.

**Talk to the user in Traditional Chinese (Taiwan)**, or in their language if they
write in another (the film itself is Mandarin with Traditional captions in v1).
Short messages, one question at a time.

**Paths:** `<skill base>` is this skill's base directory (shown when the skill loads); `<plugin>` = `<skill base>/../..` — the plugin's root folder, where `scripts/` and `kit/` live. Always quote paths: they often contain spaces.

## Hard rules

- **Two gates before any credit moves**: gate 1 = the storyboard board, gate 2 = the
  itemised quote from `convra.host.plan`. Every charged call after that is one the
  user already approved in that quote; if anything changes the price, quote again.
- **Use the recipe's output as given**: card prompts, take prompts, references,
  `script` and `composition`. Never rewrite them; fix the *script* and plan again.
- **The host is fictional**: one made with `/convra:host`, or a Convra ready-made
  creator. Never a real person's face — not the user's, not a celebrity's, not a
  friend's, not a photo from the web or someone from a reference video.
- **A proof film needs the user's own real footage** of the result and of the
  process. Generated frames never show the product. No real footage → offer the
  tutorial format instead.
- The draft caption always includes the recipe's `disclosure` line (the host is AI).
  Never publish; only `/convra:post` makes a draft the user publishes in Convra.
- Never loop paid regenerations: a bad card or take → quote that one, ask, redo once.
- A missing Convra tool → `convra.account.status`; if `missingForPlugin` is not
  empty, the user reconnects (輸入 `/mcp` → convra → Authenticate,權限全部勾選);
  if a tool rejects arguments its description lists, start a new conversation.
  If `missingForPlugin` is empty but `convra.host.plan` (or another Convra tool this
  skill uses) is not among your tools, this conversation holds an old tool list:
  「這個對話記住的是舊的工具清單。請開一個新對話,再輸入 `/convra:host-reel`。」

## 0. Before anything is spent (free)

1. `node "<plugin>/scripts/doctor.mjs"` — Node, ffmpeg, whisper-cpp. Missing → the
   fix line from `/convra:setup`, then continue.
2. `convra.account.status`: show `summary`. Then say both of these up front:
   - `canDraft: false` → 「這個帳號現在不能存 IG 草稿(要專業版或有效的學院通行證)。影片還是可以做,做好存在你的電腦。」
   - roughly how many credits a film takes (720p ≈ 800) against their balance.
3. `<project>` = a new folder next to the user's files: `<slug>-host-reel-<date>/`,
   where `<slug>` is the shop name in plain lowercase ASCII letters, digits and
   hyphens (例 `xiaodao-soap`) — never paste the brand name itself into a path.

## 1. The host (free unless a new one is made)

`convra.brand.get` → note its `brandId` and its `characters`. Each character's own
`voice` is the host's voice description (not the brand's `voice` block, which is the
brand's tone of writing). With one that has a `portraitUrl` **and** a `voice`: use it
(name it, and ask "用阿凱嗎?" if there are several). Remember the chosen
character's `id` as `<character_id>` and the brand as `<brand_id>`.
- No voice yet → agree one line with the user (例:「二十多歲台灣女生,中音,說話帶笑」)
  and save it: `convra.brand.update_item` `{brand_id: <brand_id>, kind: "character", id: <character_id>, voice}`.
  Reuse that saved line word for word in every later film; never write a new one.
- No host at all → follow `/convra:host` section A (its own quote), including the
  voice line, then come back here.

## 2. Format, business, footage (free)

Ask in one message:
- what the film should make a viewer do (one sentence);
- **proof** (they have real photos/videos of the finished product AND of making it)
  or **tutorial**;
- `business`: beauty | food | handmade | fashion | cafe | service | other.

Proof: ask for the two files now (a result photo/video, a process photo/video) and
note whether each is an image or a video.

## 3. Script → recipe (free)

Write the lines in the brand's voice, following `<plugin>/skills/create/references/craft.md` §2–5:

| Format | Segments (one line each) |
| --- | --- |
| proof | 1 成品 — open with the finished result · 2 過程 — how it is made · 3 換算 — the numbers (cost, price, time) · 4 下一步 — name + one comment keyword |
| tutorial | 1 a question or conflict that is answered at once · 2–3 one step each ("what you give it → what it does") · last: name + one comment keyword |

Speech, not bullet points; ~150–170 syllables for 30 s. Then:

`convra.host.plan` `{brand_id: <brand_id>, character_id: <character_id>, format, business, segments, cta_keyword, real_media?, topic?, step_titles?}`
(720p, split takes are the defaults). `ok: false` → show `problems` in plain words,
fix the lines with the user, plan again. Save the whole result as `<project>/plan.json`.

## 4. Gate 1 — storyboard (free)

```bash
node "<plugin>/scripts/placeholder.mjs" "<project>/plan-beats.json" "<project>/hf"
```

`plan-beats.json` = `{ "beats": [{ "id": "s1", "seconds": <take 1 seconds>, "lines": [<script[0]>] }, …] }`
from `plan.json` (single take: split its seconds across the lines by length).
Write `plan.composition` to `<project>/hf/composition.json` **unchanged**, then:

```bash
node "<plugin>/scripts/build.mjs" "<project>/hf/composition.json"
node "<plugin>/scripts/board.mjs" "<project>/hf" "<one time inside each segment>" "<project>/board.jpg"
```

Show the board, the lines with seconds, the outfit and the two places (`plan.look`).
Changes → back to step 3.

## 5. Gate 2 — the quote

Show `plan.quote.items` and `total` against the balance:
「這支片總共 N 點(換裝卡、兩張場景卡、M 段影片),你目前有 X 點。開始嗎?」
Nothing below runs without a yes.

## 6. Cards

For each of `plan.cards`: `convra.image.generate` with its `prompt`, `model`,
`resolution`, `aspect_ratio` and `image_input` (outfit card only). Collect with
`convra.job.wait`. Look at each at full size:
- outfit card: the same face as the host, all four cells, empty hands;
- scenes: a real-looking place, no people, no lettering, no glow.

One redo at most per card (quote it). Show the three to the user; on their OK call
`convra.host.save_look` with `plan.saveLook` and `brand_id: plan.brandId`.

## 7. Takes

For each of `plan.takes`: `convra.video.generate` with `video_model: "wan-3.0"`,
its `prompt`, `duration` = `seconds`, `resolution`, `aspect_ratio`, and
`reference_images` = the card URLs named in `references`, in that order. One take
at a time: call it without `confirm` (the price must match that take in gate 2),
then at once with `confirm: true`, and only then move to the next take — two takes
of the same length share one quote, so quoting them all first makes the second
confirm fail. When all are submitted, tell the user Wan takes about 15 minutes, collect with `convra.job.wait`
(kind `video`), download to `<project>/takes/take-N.mp4`.

## 8. Check (free, mandatory)

`<project>/takes.json` = `{ "takes": [{ "file": "takes/take-1.mp4", "seg": 1 }, …], "script": <plan.script> }`.

```bash
node "<plugin>/scripts/qc.mjs" "<project>/takes.json" "<project>/qc"
```

Same rules as `/convra:film`: every sheet at full size; `missing` lines are either a
mishearing (ask the user to listen) or a real miss (quote that take, ask, redo once);
in-range `drift.factors` go into each take's `pitch`.

## 9. Edit, motion, export (free)

```bash
node "<plugin>/scripts/assemble.mjs" "<project>/takes.json" "<project>/hf"
```

Proof: copy the user's files to the exact `plan.realMedia[].path` names inside
`<project>/hf/` (convert a phone video with `ffmpeg -i <file> -c:v libx264 -an <path>`,
a HEIC/WebP photo with `node "<plugin>/scripts/files.mjs" prepare <file> <dir>`).
Keep `composition.json` as written in step 4, then:

```bash
node "<plugin>/scripts/build.mjs" "<project>/hf/composition.json"
cd "<project>/hf" && npx -y hyperframes@0.9.17 check --json
cd "<project>/hf" && PRODUCER_BROWSER_GPU_MODE=hardware npx -y hyperframes@0.9.17 render . -q high -o renders/raw.mp4
node "<plugin>/scripts/mix.mjs" "<project>/hf" "<project>/hf/renders/raw.mp4" "<project>/final.mp4"
```

0 errors and 0 build warnings before rendering. Slow render → add `"light": true`
to the card blocks' props and render again (the only layout change allowed).

## 10. Draft

Give the user `final-phone.mp4`. On their OK and `canDraft: true`: `/convra:post`
with `final.mp4` and a caption that ends with `plan.disclosure`. Tell them where the
draft is and that they publish it in Convra.
