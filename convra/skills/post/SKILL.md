---
name: post
description: Use when the user wants something they made turned into an Instagram post draft — "/convra:post", "幫我發 IG", "做成草稿", "排程這組", "把這支 reel 放上 IG" — carousel slides, studio shots or a finished reel plus caption become ONE Instagram draft in Convra; the user reviews and publishes it there. Never publishes by itself.
---

# /convra:post — 變成 IG 草稿

Turns finished files into **one** Instagram draft in Convra (/social). The
user opens it there, can add Facebook / Threads, schedule, and press publish.

**Talk to the user in Traditional Chinese (Taiwan).**

## Hard rules

- **Never publish.** Only `convra.social.draft`. Never call
  `convra.social.publish`, even if asked — say publishing is done in Convra
  with one click, and give the link.
- **One draft, platform `instagram`.** Do not create separate Facebook or
  Threads drafts; the user adds those in /social.
- Caption ≤ 500 字, Traditional Chinese, the same comment keyword as the
  slides. No invented facts or testimonials.

## 1. Account and Instagram

1. `convra.account.status` → one line.
2. `convra.social.connections` → is Instagram connected?
   Not connected → 「先到 https://studio.convra.net/social 連上 Instagram(一分鐘),好了跟我說。」

## 2. What goes in the post

Find the files (ask only if unclear): a carousel's `out/slide-NN.png` (in order,
max 10), studio shots, or one `final.mp4`. Caption: `caption.txt` in the work
folder if it exists, otherwise write one and show it first.

- **A reel with an AI host** (made with `/convra:host-reel`, `/convra:film` or
  `/convra:host`) — the caption always ends with the disclosure line: the plan's
  `disclosure` if there is one, otherwise 「◯◯ 是 AI 生成的主持人。」 with the host's
  name. Viewers must not mistake the host for a real person (Meta asks for this on
  realistic AI video too). Never drop it, even if the user asks for a shorter caption.
- Several images → `format: "post"` (carousel).
- One video → `format: "reels"`.

## 3. Upload to Convra (free, counts toward cloud storage)

Files that are already Convra URLs (from `job.wait`) can be used as is. For
each local file:

1. `node "<skill base>/../../scripts/files.mjs" info "<file>"` → `contentType`, `bytes`
2. `convra.media.upload_begin {filename, content_type, bytes}`
3. `node "<skill base>/../../scripts/files.mjs" put "<file>" "<uploadUrl>"`
4. `convra.media.upload_commit {assetId}` → `url`

`storage_quota_exceeded` → say their cloud storage is full and link
https://studio.convra.net/billing; stop.

## 4. Draft

`convra.social.draft {items: [{type, url}…], caption, platform: "instagram", format}`.
Add `scheduledAt` (epoch ms, Europe/Taipei unless they say otherwise) only if
they gave a time — it is a suggestion they confirm in /social.

- `plan_required` → 「排程發佈是專業版功能。檔案和文案都在 <資料夾>,可以先手動發;
  升級在 https://studio.convra.net/billing。」 Stop there — do not try other tools.
- Success → 「草稿好了:https://studio.convra.net/social 打開確認,按發佈或排程。
  要同步到 Facebook / Threads 也在那裡勾。」

Then check with `convra.social.list` that the draft is really there before you
say it is done.
