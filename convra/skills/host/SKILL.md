---
name: host
description: Use when the user needs an on-camera AI host for their content — "幫我建一個主持人", "我要一個固定的 AI 角色講話", "換一套衣服", "換場景", "主持人要一直長一樣", "create my AI host / presenter / spokesperson" — or when /convra:create hands off a plan whose beats have a host. Creates the user's own fictional, face-locked host once (portrait → four-view sheet → brand character), then for every film makes a new outfit card and two real-place scene plates.
---

# /convra:host — your fictional AI host

One face, kept identical across every film; a new outfit and new places each time.
Rules and prompt patterns: `references/host-rules.md` — read it before writing any prompt.

**Talk to the user in Traditional Chinese (Taiwan)**, or in their language if they
write in another. Short messages.

## Hard rules

- **Fictional hosts only.** Never use or recreate a real person's face — not the
  user's, not a celebrity's, not anyone's from a photo or a reference reel. If asked,
  say: 「為了避免冒用真人肖像,外掛只幫你建立虛構的主持人。我們可以照你想要的感覺做一個。」
  and offer to create one.
- Age is always written as twenties or older.
- Quote before every `convra.image.generate` call. The tool returns its price when
  called without `confirm`; tell the user the credits first and wait for a yes.
- Look at every generated image at full size before using it: same face as the
  sheet, nothing extra in the hands, no text or logos.
- If a Convra tool is missing or behaves oddly, call `convra.account.status`; if it
  lists `missingForPlugin`, tell the user to reconnect (輸入 `/mcp` → convra →
  Authenticate). Otherwise suggest a new conversation.

## Files

`<project>` is the user's content folder. The host lives one level up so every film
shares it:

- `convra-host/host.json` — `{ characterId, name, sheetUrl, portraitUrl }`
- `convra-host/looks.md` — one row per film (outfit, colour, two places)
- `<project>/refs/host.json`, `refs/sceneA.json`, `refs/sceneB.json` — `{ url }` for this film

## A. First time: create the host

1. Check `convra.brand.list_characters` and `convra-host/host.json`. If a host
   exists, skip to B.
2. Ask in one message: name, the feeling (warm / sharp / funny…), roughly what they
   look like, which language they speak. Propose a portrait prompt
   (`references/host-rules.md`), show it, and quote 4 candidates.
3. On yes: four `convra.image.generate` calls (nano-banana-2, 2K). Use
   `convra.job.wait` for any still pending. The user picks one.
4. Quote and make the four-view sheet (image-to-image, `image_input: [picked url]`,
   1:1). Check every cell; redo once if the face differs.
5. Agree how the host sounds, in one line, with the user (例:「二十多歲台灣女生,
   中音,說話帶笑」) — every talking-host video uses it word for word, so the voice
   stays alike across films.
6. `convra.brand.add_character` with name, `portrait_url` = the sheet, descriptor =
   one line, `voice` = that line. Write `convra-host/host.json`. Tell the user the
   host is saved in their brand on Convra too. An older host without a voice: set it
   with `convra.brand.update_item` `{kind: "character", id, voice}`.

## B. Every film: outfit + two places

1. Read `looks.md`. Propose an outfit (top, bottom, shoes, one accessory, a
   contrasting main colour) and two kinds of place not used before, matching the
   plan's beats (somewhere to sit, a prop to hold).
2. Quote three images (outfit card + 2 scenes) and wait for a yes.
3. Generate:
   - outfit card: image-to-image from the sheet, 1:1, 2K;
   - two scene plates: text-to-image each, 9:16, 2K.
4. Check each at full size, using the checks in `references/host-rules.md`. If a
   scene has lettering, quote and run one clean-up pass.
5. Write `refs/*.json`, add the row to `looks.md`, and show the three images to the
   user before `/convra:film`.

To use local photos as references (for example the user's product), upload them
first with `convra.media.upload_begin` / `convra.media.upload_commit` and use the URL
it returns. **Not in a proof film** (`/convra:host-reel` proof format): there the
product appears only in the user's own real footage, so it is never a reference for
the cards or the video, and the scene plates stay free of it.
