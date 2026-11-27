---
name: carousel
description: Use when the user wants an Instagram carousel / 輪播 / 多圖貼文 — "/convra:carousel", "做一組 IG 輪播", "幫我做 campaign 六連", "做一篇教學輪播", "把這組照片排成輪播" — Convra's proven layouts (a product campaign set, or a teaching post), with their own photos or Convra studio shots, brand colours, copy and caption, rendered on this machine.
---

# /convra:carousel — IG 輪播

Two layout systems that Convra's own account (@convra_ai) publishes with:

- **campaign** — 產品 campaign:滿版大圖 + 大字封面 + 純圖 + 留言關鍵字收尾。用在「讓人看到產品有多好看」。
- **guide** — 教學輪播:封面一句反常識的鉤子 → 每張教一件事(圖卡 + 一句重點)→ 深色總結 + 留言關鍵字。用在「讓人收藏、留言」。

Layout is free (runs here). Photos cost only when Convra generates them.

**Talk to the user in Traditional Chinese (Taiwan). All slide copy is
Traditional Chinese first** (English only for short display words like
"The Product").

## Hard rules

- **No invented facts.** No fake reviews, testimonials, DM screenshots, sales
  numbers or statistics. If a number is not something the user told you or
  something anyone can check, leave it out.
- **No real brands** other than the user's own — no logos, no competitor names.
- Any mock app screen must say 「示意」.
- Quote credits before generating photos; never retry charged calls in a loop.
- **Review every slide full-size before showing it** (open each PNG, not the
  sheet). Text must not cover a face, eyes, hands or the product. Fix and
  re-render until clean — rendering is free.

## 1. Account and brand

`convra.account.status` → one line. `convra.brand.list` → use the brand with
`active: true` (else the only one, else ask). Brand colour: the first
*chromatic* entry of `colors.accent` (skip black / white / gray). Entries may be
words ("muted mauve") — convert to a close `#RRGGBB` yourself. No brand or no
colour → `#C48A4E`. Missing tools → `/convra:setup`.

## 2. Understand the post (one message)

Ask only what you cannot infer: what it is about, which system (suggest one),
and which photos. Propose the whole plan in ONE message the user can approve:

> 我建議做 **教學輪播 7 張**:封面「別再…」→ 5 張重點 → 收尾留言「<關鍵字>」。
> 圖用你給的 4 張 + 用 Convra 補拍 2 張(30 點)。可以嗎?

- Keyword: short (2–4 字), easy to type, matches the post. The user's IG
  auto-DM (if any) must use the same word.
- 6–8 slides is the sweet spot; Instagram allows 10.

## 3. Photos

- **User's own photos** — local paths are fine for layout. They must be
  uploaded later only if they want an IG draft (`/convra:post` does that).
- **Need studio shots of their product** → run the `/convra:shoot` flow
  (`convra.studio.commercial`, 15 點/張, quote first) and download the results
  into the work folder.
- Never use stock photos or images from the web.

## 4. Write deck.json

Work folder: `<where the photos are>/convra-carousel-<YYYYMMDD-HHmm>/`. Image
paths may be relative to deck.json or https URLs from Convra.

```json
{
  "system": "guide",
  "brand": { "name": "LUMA", "accent": "#C48A4E", "tagline": "" },
  "slides": [
    { "layout": "cover", "image": "hero.jpg", "title": "別再把金飾\n拍得**很廉價**了", "subtitle": "四個細節，手機照也能變棚拍", "titlePosition": "top" },
    { "layout": "point", "eyebrow": "01 · 光", "title": "先決定**光從哪裡來**", "body": "側光讓質地出來，正面光只會把金屬拍平。", "images": [{ "image": "a.jpg", "caption": "側光" }, { "image": "b.jpg", "caption": "正面光" }] },
    { "layout": "dark", "eyebrow": "重點", "title": "精準，\n不是**自由發揮**", "body": "每一張都寫清楚：誰、在哪、做什麼。" },
    { "layout": "cta", "title": "四個細節\n整理好了", "images": ["a.jpg", "b.jpg", "c.jpg"], "keyword": "金飾", "promise": "留言就私訊你完整做法", "ps": "P.S. 追蹤 @你的帳號" }
  ]
}
```

| system | layout | 必填 | 選填 |
| --- | --- | --- | --- |
| campaign | `cover` | image, title(3 行最好看,第 2 行最大) | badge, titlePosition `top`/`bottom`, titleSize `l`/`m`/`s`, tone `light`/`dark` |
| campaign | `image-title` | image, title(2 行,如 `The\n**Product**`) | titlePosition `tl`/`tr`/`bl`/`br`, titleSize, tone |
| campaign | `image` | image | — |
| campaign | `cta` | image, keyword, lines(3 行,第 1 行會反白) | ps, cardPosition `bottom`/`top` |
| guide | `cover` | image, title | subtitle, titlePosition, tone, pill |
| guide | `point` | title | eyebrow, body, images(1–3,可帶 caption), pill |
| guide | `dark` | title | eyebrow, body, images |
| guide | `cta` | title, keyword | images, promise, ps |

Copy rules: `**詞**` = brand colour. Titles ≤ 2 lines of ≤ 9 字. Body ≤ 2
lines. Full-width Chinese punctuation(,。、「」). `tone: "dark"` when the
photo behind the title is light.

## 5. Render (free) and review

```bash
node "<skill base>/scripts/render-carousel.mjs" "<WORK>/deck.json" "<WORK>/out"
```

- `ok:false` + `errors` → fix deck.json (they are in Chinese, with slide numbers).
- `warnings` → a missing image; fix the path.
- Then open **every** `out/slide-NN.png` full-size. Text on a face / product /
  eyes → move it (`titlePosition`), make it smaller (`titleSize: "m"` or `"s"`),
  shorten it, or pick another photo. A product standing in the centre of the
  photo usually needs `titleSize: "s"`. The CTA card covering the product or a
  face → `cardPosition: "top"` or another photo. Light
  photo behind white text → `tone: "dark"`. Re-render until every slide is
  clean. Only then show the user `out/sheet.jpg` and the folder path.

## 6. Caption

Write the IG caption (Traditional Chinese, ≤ 500 字, short paragraphs, the
same CTA keyword, 3–5 hashtags). Save it to `<WORK>/caption.txt` and show it.

## 7. Next

「要變成 IG 草稿嗎?(`/convra:post`,你在 Convra 確認後才會發)」
