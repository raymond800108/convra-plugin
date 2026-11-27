# Convra for Claude Code

你的一人行銷部,裝在 Claude Code 裡。用你的 Convra 帳號和點數,做出跟 Convra 官方帳號同一個水準的內容:從一個想法(或一支參考 reel)到 IG 草稿。

| 指令 | 做什麼 | 點數 |
| --- | --- | --- |
| `/convra:setup` | 檢查電腦、連上 Convra 帳號、看點數和品牌 | 免費 |
| `/convra:host-reel` | 一個指令做完 30 秒 AI 主持人短片(證明片或教學片):主持人 → 腳本 → 分鏡 → 報價 → 生片 → 剪輯 → IG 草稿,每次做出來都一樣 | 720p 約 800 點 |
| `/convra:create` | 一個想法或一支參考 reel → 你自己的企劃、腳本、分鏡板、逐項報價 | 企劃免費 |
| `/convra:host` | 建立你自己的虛構 AI 主持人(同一張臉,每支片換衣服換場景) | 每張圖約 15–27 |
| `/convra:film` | 生主持人講話片段、產品空鏡、旁白,自動驗收 | 照報價(影片依模型 × 秒數) |
| `/convra:finish` | 剪接、逐字字幕、毛玻璃動畫、混音,輸出 IG 格式 | 免費(在你電腦上跑) |
| `/convra:shoot 商品照.jpg` | 手機商品照 → 整組商業棚拍(可加模特) | 每張 15 |
| `/convra:carousel` | IG 輪播:產品 campaign 或教學版面,套品牌色 | 排版免費;補拍每張 15 |
| `/convra:edit 影片.mp4` | 講話原始檔 → 剪掉講錯和停頓、逐字動畫字幕、放進你的截圖/商品照,16 種動態世界任選(3D、漫畫、卡通、新聞台、像素遊戲…)的直式 reel | 分析每分鐘 2(最少 10)+ 合成 20 |
| `/convra:post` | 把成品變成一筆 IG 草稿,你在 Convra 確認後才發 | 免費(專業版) |

每次要扣點之前都會先報價,你說好才開始。失敗的會自動退點。

## 安裝

需要 [Claude Code](https://claude.com/claude-code)(終端機版,或 Claude 桌面 app 的 Code 分頁)。

在 Claude Code 裡輸入:

```
/plugin marketplace add raymond800108/convra-plugin
/plugin install convra@convra
```

然後輸入 `/convra:setup`。它會:

1. 檢查電腦缺什麼(Node 22、ffmpeg;剪片另外要語音辨識 whisper-cpp),缺的話給你一行安裝指令。
   - macOS:`brew install node ffmpeg whisper-cpp`
   - Windows:`winget install --id OpenJS.NodeJS.LTS -e` 和 `winget install --id Gyan.FFmpeg -e`
2. 帶你連上 Convra 帳號:輸入 `/mcp` → **convra** → **Authenticate**,在瀏覽器登入後按允許。
3. 告訴你剩幾點、有沒有品牌,然後建議第一個可以試的東西。

## 一支 AI 主持人講解片怎麼做

1. `/convra:create`:說你想做什麼(或丟一支參考 reel),它會寫腳本、自評、出分鏡板給你看,再給你逐項報價。
2. `/convra:host`:第一次建立你的虛構主持人;之後每支片換衣服、換兩個真實場景。
3. `/convra:film`:生影片片段(主持人自己開口講),生完自動檢查每句有沒有講到、臉和聲音有沒有跑掉。
4. `/convra:finish`:剪接、字幕、動畫、混音,在你的電腦上輸出成品。
5. `/convra:post`:做成一筆 IG 草稿,你在 Convra 確認後才發。

每一筆要扣點的動作都會先報價,你說好才開始;失敗的會自動退點。主持人一律是虛構的,外掛不會用任何真人的臉。

## 建議的環境

- macOS(這一版只支援 Mac)、Node 22、ffmpeg、whisper-cpp(`/convra:setup` 會檢查並給你安裝指令)。
- 有獨立顯示晶片的 Mac 渲染比較快;毛玻璃特效在舊電腦上很慢的話,`/convra:finish` 會改用輕量版卡片。

## 你的檔案在哪裡

- 商品照、輪播、影片都存在**你的電腦**上(原始照片旁邊的 `convra-…` 資料夾)。
- 生成的照片也會放進你的 Convra 雲端空間;剪片和排版在你的電腦上跑,影片不會上傳,除非你要做成 IG 草稿。

## 限制

- 只能在 Claude Code 裡完整使用(終端機版,或 Claude 桌面 app 的 Code 分頁)。claude.ai 網頁版用 Convra 連接器可以拍商品照、做草稿,但不能剪片或排版(那需要在你的電腦上跑)。
- 講話片:3 秒到 10 分鐘,輸出 1080×1920 直式。更長的請用 Convra 網站的「長片切短片」。
- 剪講話片目前是專業版功能;IG 草稿與排程也是專業版功能。
