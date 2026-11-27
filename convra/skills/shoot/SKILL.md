---
name: shoot
description: Use when the user wants product photos made from a product picture — "/convra:shoot photo.jpg", "幫我拍商品照", "這張手機照變棚拍", "商業棚拍", "做一組產品照", "模特拿著我的產品" — one product photo (a phone snapshot is fine) in, a commercial studio set out (hero, detail, and with a model if wanted), via Convra's 商業棚拍.
---

# /convra:shoot — 商品照 → 商業棚拍

One product photo in, a finished studio set out, saved next to the photo and in
the user's Convra library. Convra writes every prompt and locks the product;
your job is to pick sensible defaults, quote, and check the results.

**Talk to the user in Traditional Chinese (Taiwan). Short messages.**

## Hard rules

- **Quote before charging.** Always `dry_run: true` first, tell the user the
  credits, and wait for yes. Never retry a charged call in a loop.
- Never write image prompts yourself and never call other image tools instead —
  this command is 商業棚拍 only.
- Show every `ok:false` `message` as is. `insufficient_credits` → show the
  message and `topUpUrl`, suggest `only: "hero"` (15 點) if they have ≥ 15.
- The user's product photo is theirs: upload it only for this job.

## 1. Account

Call `convra.account.status`; show `summary` in one line. If the tool is
missing or unauthorised → tell them to run `/convra:setup` and stop.

## 2. The product photo

The user gives a file path (or drags one in) or an https URL.

Local file:
```bash
node "<skill base>/../../scripts/files.mjs" prepare "<photo>" "<OUT>"
```
`OUT` = `<photo dir>/convra-shoot-<YYYYMMDD-HHmm>/`. This converts iPhone HEIC
and shrinks huge photos to a JPEG. Then:

1. `convra.media.upload_begin {filename, content_type, bytes}` (values from the line above)
2. `node "<skill base>/../../scripts/files.mjs" put "<file>" "<uploadUrl>"`
3. `convra.media.upload_commit {assetId}` → its `url` is the product URL.

**Look at the photo yourself** (read the image). Note what the product is, its
colours, and whether it is a drink.

## 3. Propose, don't interrogate

Send ONE message with your recommendation; the user can just say 好:

> 我會這樣拍:**<產品>**,棚景 **<backdrop 中文>**,**<模特 or 只拍產品>**,共 N 張、N×15 點。
> 要換的話說「換酒紅絲絨」「加 Annie 拿著」「只拍一張先看看」。

Choices (map Chinese to the tool):

| 欄位 | 選項 |
| --- | --- |
| `backdrop` | `neutral-grey` 淺灰棚(預設,什麼都配)· `burgundy-velvet` 酒紅絲絨(精品、香氛、珠寶)· `pink-stone-window` 粉色石窗(美妝、甜點、女性向)· `moodboard` 用他給的情緒板圖 |
| `model` | `none` 只拍產品(預設)· `annie` 女模特 · `joon` 男模特 · `custom` 用他給的 1–3 張同一人照片(`face_image_urls`,先照步驟 2 上傳) |
| `kind` | `drink` 飲料(多倒飲/上桌鏡位)· `general` 其他 |

Pick the backdrop whose colour sits closest to the active brand's colours
(`convra.brand.list`, the brand with `active: true`; colours may be words). Leave `product_description` out — the model reads the
photo. (Seen in testing: a Chinese product name written there was printed onto
the label as an extra line.) Only if the photo is ambiguous, describe the object
in plain English — material, shape, colour — never names or label text. Optional extras the user can give:
`contents_url` (單顆/內容物照片), `prepared_url` (使用中/沖泡後照片),
`set_dressing` (想加的道具).

## 4. Quote → shoot

Call `convra.studio.commercial` with `dry_run: true`; tell them
「這組 <shotCount> 張,<credits> 點。開始拍嗎?」. On yes, call it again without
`dry_run`. Then `convra.job.wait {taskId, kind: "image"}` for every shot (they
run in parallel; call wait for each). `pending` → wait again. `failed` → that
shot is refunded automatically; say so.

## 5. Save and check every shot

For each `assetUrl`:
```bash
node "<skill base>/../../scripts/files.mjs" get "<assetUrl>" "<OUT>/<NN>-<shot key>.jpg"
```
Then **open each file full-size and check it** before showing the user:
- the product looks like their product (shape, colour, and **the label has exactly
  the same text as their photo — no extra or missing lines**; compare them),
- hands and faces look natural,
- no real brand logos or random text that is not on their product.

Tell the user the folder path, list each shot in one line, and flag any shot
that failed your check (they decide whether to reshoot it — reshooting costs
15 點 a shot; use `only: "hero"` for the hero).

Mention once that the shots are also in their Convra library (the `notice`
from `job.wait` says how much storage is left — show it).

## 6. Next

Offer, in one line: 「要把這組做成 IG 輪播(`/convra:carousel`),或直接變成 IG 草稿(`/convra:post`)嗎?」
