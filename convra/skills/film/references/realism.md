# Why AI footage looks fake — and the fix for each

| Symptom the user reports | Cause | Fix |
| --- | --- | --- |
| 「很假 / 很 AI」 | Scene plates too pretty (glow, staged, showroom); empty hands; adjective-only emotions; grain or a big zoom in post | Ordinary places and light; a prop per take; micro-actions tied to lines; no grain, no zoom > 1.1 |
| 「不像同一個人」 | The host card was redrawn instead of image-to-image from the sheet; the prompt touched face or make-up | Outfit cards only ever change clothes; always reference the sheet |
| 「每段聲音不一樣」 | One take written with more energy; or takes generated with different voice lines | Identical voice line in every take, even intensity; QC drift check; pitch correction only within ×0.93–1.08 |
| 「像在唸稿」 | Bullet-point lines; under 5 syllables per second | Rewrite as speech; cut lines instead of speeding up |
| 「節奏好慢」 | Host walks in; long first beat; nothing moves on screen | First word by 0.2 s; something moves every 1–2 s (cards, steps, flashes) |
| Framing drifts to a wide shot | Standing pose; no framing line | Seated, "camera fixed at chest height, chest-up medium close-up" |
| Letters or logos in the picture | Signs, menus, packaging in the scene; prop with a brand | Plain props; check the cards at full size; one clean-up pass |

The two-gate rule exists because a wrong take costs real credits: catch it on the
storyboard or in the script, not after rendering.
