---
name: setup
description: Use first, when someone has just installed the Convra plugin or something Convra-related does not work — "/convra:setup", "設定 Convra", "第一次用", "裝好了然後呢", "Convra 連不上", "沒有 convra 工具". Checks this machine, connects the Convra account, shows credits and brands, and points to a first result in a few minutes.
---

# /convra:setup — 第一次設定

Goal: in about five minutes the user knows their machine is ready, their Convra
account is connected, how many credits they have, and what to try first.

**Talk to the user in Traditional Chinese (Taiwan). Short messages, no jargon.**
Never ask for or type a password, API key or card number — when one is needed,
the user types it themselves.

## 1. Check this machine (free, changes nothing)

```bash
node "<skill base>/../../scripts/doctor.mjs"
```

One JSON line. Show `checks` as a short checklist (✅ / ❌ + `name`).

- Everything ok → step 2.
- `fix` is non-empty → show it in a code block and say what it installs.
  On macOS offer to run it for them (`brew install …` needs no password once
  Homebrew exists); if a note says Homebrew itself is missing, the user must
  run that line in their own terminal (it asks for the computer password).
  On Windows, `winget` may ask for admin approval — the user clicks yes.
  After installing, run doctor again.
- `notes` → show each one as is.
- whisper-cpp missing only matters for `/convra:edit` (talking-head videos).
  Say so; do not block the rest of setup on it.

## 2. Connect the Convra account

Call `convra.account.status`.

- It works → show `summary` exactly as given. If `missingForPlugin` is not empty,
  this connection was authorised without some permissions the plugin needs (an old
  connection, or boxes left unticked). Say:

  > 這次連線少了幾個外掛要用的權限。請輸入 `/mcp`,選 **convra** → **Authenticate**
  > 重新連一次,權限全部勾著,好了跟我說。

  Then call `convra.account.status` again. When it is empty, go to step 3.
- If `missingForPlugin` is empty but `convra.host.plan` or `convra.voice.generate` is
  not among your tools, the permissions are fine and this conversation holds an old
  tool list (common after a Convra update) — say the old-tool-list line below.
- Reconnected and a Convra tool is **still** missing, or a tool rejects arguments
  its description lists (for example `confirm`): this conversation is holding an old
  tool list. Say:

  > 這個對話記住的是舊的工具清單。請開一個新對話,再輸入 `/convra:setup`。
- The tool does not exist, or returns an auth error → say:

  > 還沒連上你的 Convra 帳號。請在這裡輸入 `/mcp`,選 **convra** → **Authenticate**,
  > 瀏覽器會打開 Convra 登入頁,登入後按「允許」(全部權限都勾著)。好了跟我說一聲。

  No Convra account yet → https://studio.convra.net (Google 或 LINE 登入,免費註冊).
  When they say it is done, call `convra.account.status` again.

## 3. Brand

Call `convra.brand.list`.

- At least one brand → name the one with `active: true` (the brand they work in
  on convra.net) and describe its colours in words, and say the Convra commands
  use it. Several brands → list the names in one line.
- None → recommend creating one (free, 2 minutes): https://studio.convra.net/onboarding
  — paste the website or upload a few product photos. Commands still work
  without it; results are just less on-brand.

## 3b. Host (only if they want videos with a presenter)

If `convra.brand.list_characters` has no host and they want talking-host videos,
mention `/convra:host`: it builds their own fictional AI presenter once (about 4–5
images, quoted first) and keeps the same face in every film. Don't start it unasked.

## 4. Optional: get video editing ready now

Only if they want `/convra:edit` and whisper-cpp is installed:

> 做影片第一次要下載語音辨識模型和出圖用的瀏覽器(約 600 MB),也會先準備好動畫音效。要現在先下載嗎?
> 這樣第一次做片就不用等。

On yes: `node "<skill base>/../../scripts/doctor.mjs" --warm` (can take several
minutes; say so before starting).

## 5. What to try first

Show this menu, then suggest the first line: the cheapest real result is one
studio shot from a phone photo (15 點).

| 指令 | 做什麼 | 點數 |
| --- | --- | --- |
| `/convra:shoot 商品照.jpg` | 手機商品照 → 整組商業棚拍 | 每張 15(先拍一張主視覺 15) |
| `/convra:carousel` | 做一組 IG 輪播(campaign 或教學版面) | 排版免費,生圖每張 15 |
| `/convra:host-reel` | 一個指令做完一支 30 秒 AI 主持人短片(證明片或教學片),到 IG 草稿 | 720p 約 800 點,先逐項報價 |
| `/convra:create` | 從一個想法或一支參考 reel,做出你自己的內容企劃、腳本和報價 | 企劃免費,生成照報價 |
| `/convra:host` | 建立你自己的虛構 AI 主持人(每支片同一張臉、換衣服換場景) | 每張圖約 15–27 |
| `/convra:film` | 生主持人講話片段、產品空鏡、旁白,並自動驗收 | 照報價(影片依模型 × 秒數) |
| `/convra:finish` | 剪接、逐字字幕、毛玻璃動畫、混音,輸出 IG 格式 | 免費(在你電腦上跑) |
| `/convra:edit 影片.mp4` | 你自己拍的講話原始檔 → 剪好的直式 reel(16 種動態世界) | 分析每分鐘 2(最少 10)+ 合成 20 |
| `/convra:post` | 把成品變成 IG 草稿,你在 Convra 按發佈 | 免費(專業版功能) |

End with: 「想先試哪一個?丟一張商品照給我,我們從一張主視覺開始。」
