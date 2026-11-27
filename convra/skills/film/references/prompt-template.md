# Talking-host video prompt — seven parts

One prompt per take (`<project>/prompts/take-N.txt`). Keep the part names and their
order. Write it in the language the host speaks (Traditional Chinese for a
Mandarin host); keep brand names in their original spelling (Claude, Convra).

```
【整體】一支{地區}{性別}對著手機鏡頭講話的教學短影音,{秒數} 秒,直式 9:16 滿版,不要黑邊。像朋友幫他用手機拍的街頭紀錄:{時段},他{坐在◯◯的◯◯上 / 坐在◯◯桌前,桌上◯◯},鏡頭固定在胸口高度,構圖是胸口以上的中近景,頭頂上方留一點空間,背景看得到{場景卡裡兩三樣認得出的東西}。{口音},講話像真人在跟朋友聊天:口語、輕鬆、有語氣起伏,句子之間只換一口氣就接下去,語速偏快,不是朗讀,不是播音腔。

【人物】使用 Image1 作為主持人:{年齡,至少二十多歲},{髮型},{服裝卡上的衣服,連下身},{配件}。每一個畫面都保持同一張臉、同一個髮型、同一套衣服。畫面裡只有他一個人。他的聲音:{固定的一句聲音描述,每段一字不差}。他一直看著鏡頭講話,表情生動,手勢自然,{這段的道具}。{綁在某句的道具動作:講到「◯◯」時低頭看一眼筆電、在鍵盤上敲一下,馬上抬頭看回鏡頭。}畫面裡沒有手機、手機架或補光燈。

【場景與道具】使用 Image2 作為場景:{場景卡內容},{一般的光線}。畫面裡不能出現任何可以辨識的字、數字或商標。{這段桌上多的東西}。

【情緒鎖】{一句情境:像在跟朋友分享一個好用的小撇步}:{2–3 個綁在某一句的具體小動作:講到「不用選」時笑著搖頭;講到「兩步」時比出兩根手指}。

【時間軸】
0–2.8s|「{第一句}」
…
{最後一句結束}–{秒數}s|說完停在笑臉。

【聲音】全片人聲只有他講的上面這幾句,不要增加任何其他對白、旁白或背景人聲。完全沒有配樂。環境音只有很輕的{這個場景的環境音}。

【質感】真實的手機拍攝畫質,皮膚有毛孔和自然的細節,衣服布料有真實的紋理,自然光,不要電影感打光,不要美顏磨皮。不要字幕,不要任何文字。
```

## Rules (each one fixed a rejected film)

- **The voice description is identical in every take**, and every take has about the
  same emotional intensity. One take written "very excited" comes back 40 Hz higher
  and sounds like a different person.
- **Never** write "very energetic, big expressions, raised eyebrows". It produces a
  wide-mouthed presenter face in every frame. Write the friend-chat sentence above.
- **A prop or an action in every take** (a microphone, typing once on a laptop, a
  spoon or cup gesture, a step towards the camera and a wave). Empty hands reading
  lines is the "AI presenter" look.
- **Micro-actions are tied to a line** ("when she says 「◯◯」…"), not adjectives.
- **Seated + "camera fixed at chest height, chest-up medium close-up"**. Standing
  takes drift to waist or wide shots; don't fix that with a big zoom later.
- **The first word lands within 0.2 s.** The host is already in place — never walking in.
- The timeline is a rhythm hint only; real timing comes from `assemble.mjs`.
- Laptops and props are plain: "the back of the laptop is plain, with no logo".
- End each take "stopping on a smile"; the last take ends with a wave.
- No camera brands, no film stock, no negative lists beyond the few kept above.

## Takes for a ~30 s explainer

| Take | Place | Pose / prop | Content | Seconds |
| --- | --- | --- | --- | --- |
| 1 | A | seated, holding a small mic or a cup | hook question → flip → "N steps" | ~7 |
| 2 | B | seated, laptop on a side table, types once | step 1 (the densest) | ~11 |
| 3 | A | seated at a table with a local snack or drink | step 2 + the strongest line | ~7 |
| 4 | B, "the lights are brighter now" | standing, steps closer, waves | name + one CTA | ~7 |
