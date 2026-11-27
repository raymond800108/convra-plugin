# Host rules — one fictional face, a new outfit and new places every film

## Why these rules

AI video looks fake for a few specific, repeatable reasons: the face drifts between
shots, the places look rendered, the host stands empty-handed reading lines. Every
rule below removes one of those.

## Creating the host (once)

**Portrait prompt** — one plain sentence, 25–40 words: who (fictional, age stated),
hair, one clothing line, where. Positive descriptions only.

> A friendly Taiwanese woman in her late twenties with shoulder-length dark hair, wearing a simple oatmeal knit sweater, smiling at the camera in a small sunlit café. Photo taken on a phone.

- Always write an age of "twenties" or older. A bare "girl" comes back as a teenager,
  and a minor next to alcohol, nightlife or beauty claims is refused by platforms.
- Never name or describe a real person, a celebrity, or someone from a reference reel.
- Generate 3–4 candidates (`convra.image.generate`, nano-banana-2), the user picks one.

**Four-view sheet** — image-to-image from the picked portrait:

> The same person from the reference photo, same face, same hair. A 2x2 character sheet: front close-up smiling at the camera, side profile, upper-body outfit detail, back view. Plain light grey background. Hands are empty.

Check at full size: the same face in all four cells; nothing extra in the hands.
Save the sheet as the brand character (`convra.brand.add_character`, name +
portrait_url + a one-line descriptor). Every later image references the sheet.

## Each film: outfit card (image-to-image from the sheet)

> The same person from the reference photos, same face, same hair. A 2x2 character sheet in the same layout. They now wear {top}, {bottom}, {shoes}, {one accessory}. Plain light grey background. Hands are empty.

- Change **only the clothes**. Never write anything about the face, make-up, skin
  or expression ("no make-up", "freckles", "bare skin") — the face changes and the
  user says it no longer looks like their host.
- Always include the bottom half and shoes, or the back view invents them.
- Pick a main colour that contrasts with the scenes (mustard × mint tiles; cobalt ×
  red brick).
- Never reuse an outfit from `looks.md`.

## Each film: two scene plates (text-to-image, separately)

> Inside an old neighbourhood bakery on a sunny morning: wooden shelves of bread, a small round table with two stools, a glass counter, a slow ceiling fan. No people.

- One plain sentence, 25–40 words: the place, the furniture, ordinary light, `No people.`
- Two **different real kinds of place** the audience recognises (a market stall /
  a riverside bench; a shop inside / its arcade at dusk). One day, one dusk, or one
  inside, one outside, so the A/B cut is obvious.
- Ordinary light only: "sunny afternoon", "at dusk", "warm light from the shop".
  Never: golden glow, glowing, sunlight streaming, amber, cinematic, dreamy — those
  read as an AI interior render.
- Something to sit on and something to hold or use (a stool, a cup, a laptop with a
  plain lid) — the video prompt needs them for the poses and props.
- Signs, menus and packaging grow fake letters: zoom in; if there is text, one
  image-to-image pass: "The same place, but with no signs, no lettering, no writing anywhere."
- Never reuse a kind of place from `looks.md`.

## looks.md

```
| date | film | outfit (top / bottom / shoes / accessory) | main colour | place A | place B |
```

Read it before choosing; add a row as soon as the cards are approved.
