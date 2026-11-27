// Caption timing from what was actually said.
//
// The script is Traditional Chinese (and may mix in Latin words); Whisper hears
// Simplified with its own word boundaries and the odd wrong character. Matching
// is done on a folded, character-level token stream with a longest-common-
// subsequence alignment; unmatched script tokens are interpolated between their
// matched neighbours, so a misheard word moves nothing else. A line with too few
// matched tokens is reported as a miss (with interpolated times), never a crash.

// Traditional → Simplified for characters common in marketing speech. Folding
// both sides to Simplified makes 這/这, 選/选 … compare equal.
const PAIRS =
  "這这選选個个還还煩烦惱恼兩两寫写們们說说話话來来時时會会對对為为麼么後后開开關关學学習习問问題题經经過过現现發发" +
  "點点錢钱買买賣卖貨货產产業业務务員员費费價价廣广告告銷销網网頁页視视頻频聽听讀读記记錄录給给讓让從从與与幾几" +
  "樣样實实際际體体驗验應应該该設设計计質质優优勢势簡简單单難难題题變变級级線线連连結结邊边裡里場场裝装態态認认識识" +
  "覺觉愛爱傳传動动畫画風风長长張张擇择則则創创團团隊队務务專专門门標标準准據据機机構构種种類类圖图檔档資资訊讯號号" +
  "碼码錯错誤误這这條条約约雜杂誌志晚晚飯饭餐餐廳厅館馆紅红綠绿藍蓝黃黄顏颜色色燈灯電电腦脑頭头臉脸髮发氣气溫温" +
  "熱热涼凉鬆松緊紧輕轻穩稳舊旧廠厂區区縣县鄉乡鎮镇灣湾臺台東东車车雲云陽阳陰阴雞鸡魚鱼鳥鸟麵面飲饮廚厨衛卫" +
  "護护夠够總总數数據据額额補补貼贴單单雙双順顺項项顧顾慮虑歡欢樂乐親亲愛爱戀恋婦妇媽妈爺爷孫孙夢梦醫医療疗藥药" +
  "週周歲岁鐘钟錶表鏡镜鞋鞋襪袜褲裤織织紙纸筆笔書书報报寶宝貝贝寵宠物物鬧闹靜静聲声響响讚赞誰谁討讨論论請请謝谢" +
  "嗎吗啟启壞坏換换護护驗验評评級级獎奖勵励領领導导將将軍军戰战爭争勝胜敗败歷历史史紀纪錄录劃划辦办參参與与" +
  "塊块隻只兒儿鍵键試试紙纸豬猪鍋锅湯汤燒烧賺赚貴贵減减運运購购訂订確确團团櫃柜縮缩擺摆蓋盖滿满潤润膚肤髮发洗洗盤盘餅饼醬酱鹹咸甜甜";
const T2S = new Map();
for (let i = 0; i + 1 < PAIRS.length; i += 2) if (PAIRS[i] !== PAIRS[i + 1]) T2S.set(PAIRS[i], PAIRS[i + 1]);

const CJK = /[㐀-鿿豈-﫿]/;
const LATIN = /[A-Za-z0-9]+/y;

const CN_DIGIT = { 零: 0, 〇: 0, 一: 1, 二: 2, 兩: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const CN_UNIT = { 十: 10, 百: 100, 千: 1000 };
const CN_NUM = /[零〇一二兩两三四五六七八九十百千萬万]+/y;

/** A run of Chinese numerals as a number: 四十 → 40, 一百二 → 120 (spoken shorthand), 三百零五 → 305, 兩萬 → 20000. */
export function chineseNumber(run) {
  let total = 0, section = 0, num = 0, lastUnit = 1, sawZero = false, prevWasUnit = false;
  for (const ch of run) {
    if (ch in CN_DIGIT) {
      if (CN_DIGIT[ch] === 0) sawZero = true;
      num = CN_DIGIT[ch];
      prevWasUnit = false;
    } else if (ch in CN_UNIT) {
      section += (num || 1) * CN_UNIT[ch];
      num = 0;
      lastUnit = CN_UNIT[ch];
      prevWasUnit = true;
    } else {
      total += (section + num || 1) * 10000;
      section = 0;
      num = 0;
      lastUnit = 10000;
      prevWasUnit = true;
    }
  }
  // 一百二 / 兩千五: a lone digit right after 百/千 is the next place down
  if (num && !sawZero && !prevWasUnit && lastUnit >= 100 && run.length >= 3) num *= lastUnit / 10;
  return total + section + num;
}

/** Folded tokens with the original text each came from: one per CJK character, one per Latin/number word.
 *  Numbers fold to "#<value>" whether written 四十 or 40, so a transcript that writes digits still matches. */
export function tokensWithRaw(s) {
  const out = [];
  const str = String(s ?? "");
  for (let i = 0; i < str.length; ) {
    const ch = str[i];
    CN_NUM.lastIndex = i;
    const cn = CN_NUM.exec(str);
    if (cn && /[十百千萬万]/.test(cn[0]) || (cn && cn[0].length > 1 && [...cn[0]].every((c) => c in CN_DIGIT))) {
      out.push({ tok: `#${chineseNumber(cn[0])}`, raw: cn[0] });
      i += cn[0].length;
      continue;
    }
    if (CJK.test(ch)) {
      out.push({ tok: T2S.get(ch) ?? ch, raw: ch });
      i++;
      continue;
    }
    LATIN.lastIndex = i;
    const m = LATIN.exec(str);
    if (m) {
      out.push({ tok: /^\d+$/.test(m[0]) ? `#${Number(m[0])}` : m[0].toLowerCase(), raw: m[0] });
      i += m[0].length;
    } else i++;
  }
  return out;
}

/** Folded tokens of a string: one per CJK character, one per Latin/number word. */
export function tokens(s) {
  return tokensWithRaw(s).map((t) => t.tok);
}

/** Split Whisper words into folded tokens, each with an evenly shared slice of the word's time. */
function heardTokens(words) {
  const out = [];
  for (const w of words) {
    const t = tokens(w.text);
    if (!t.length) continue;
    const d = (w.end - w.start) / t.length;
    t.forEach((tok, k) => out.push({ tok, start: w.start + k * d, end: w.start + (k + 1) * d }));
  }
  return out;
}

/** Longest-common-subsequence pairs (indices into a and b). */
function lcsPairs(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  }
  const pairs = [];
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

/**
 * lines: [{ id, text, chunks: string[] }] (a `*` in a chunk marks emphasis and is kept in the output text).
 * words: [{ text, start, end }] as transcribed from the finished cut.
 * → { timing: { sent: {id: {s, e}}, chunks: {id: [[text, s, e]]} }, misses: id[] }
 */
export function alignScript(lines, words, { minMatched = 0.4 } = {}) {
  const st = []; // script tokens: { tok, line, chunk }
  lines.forEach((l, li) => (l.chunks ?? [l.text]).forEach((c, ci) => tokens(c).forEach((tok) => st.push({ tok, li, ci }))));
  const heard = heardTokens(words);
  const time = new Array(st.length).fill(null);
  for (const [i, j] of lcsPairs(st.map((x) => x.tok), heard.map((x) => x.tok))) time[i] = { start: heard[j].start, end: heard[j].end, matched: true };

  // interpolate unmatched tokens between matched neighbours (monotonic)
  const known = time.map((t, i) => (t ? i : -1)).filter((i) => i >= 0);
  const first = heard[0]?.start ?? 0;
  const last = heard[heard.length - 1]?.end ?? 0;
  for (let i = 0; i < time.length; i++) {
    if (time[i]) continue;
    const p = known.filter((k) => k < i).pop();
    const q = known.find((k) => k > i);
    const a = p == null ? first : time[p].end;
    const b = q == null ? last : time[q].start;
    const gapFrom = p == null ? -1 : p;
    const gapTo = q == null ? time.length : q;
    const slots = gapTo - gapFrom - 1;
    const k = i - gapFrom - 1;
    const d = Math.max(0, b - a) / Math.max(1, slots);
    time[i] = { start: a + k * d, end: a + (k + 1) * d, matched: false };
  }

  const sent = {};
  const chunks = {};
  const misses = [];
  lines.forEach((l, li) => {
    const idx = st.map((x, i) => (x.li === li ? i : -1)).filter((i) => i >= 0);
    const list = l.chunks ?? [l.text];
    chunks[l.id] = list.map((c, ci) => {
      const ii = idx.filter((i) => st[i].ci === ci);
      if (!ii.length) return null;
      return [c, round(time[ii[0]].start), round(time[ii[ii.length - 1]].end)];
    }).filter(Boolean);
    if (!idx.length) return;
    sent[l.id] = { s: round(time[idx[0]].start), e: round(time[idx[idx.length - 1]].end) };
    const matched = idx.filter((i) => time[i].matched).length / idx.length;
    if (matched < minMatched) misses.push(l.id);
  });
  return { timing: { sent, chunks }, misses };
}

const round = (x) => Math.round(x * 1000) / 1000;

/** Keep a pitch correction inside ×0.93–×1.08; beyond that the voice should be regenerated, not stretched. */
export function clampPitch(f) {
  if (typeof f !== "number" || !Number.isFinite(f)) return 1.0;
  return Math.min(1.08, Math.max(0.93, f));
}

/**
 * ffmpeg audio chain for one take: resample to 48 kHz FIRST (asetrate assumes
 * it), shift pitch with tempo kept, apply the speed, then pad / trim to exactly
 * the picture's length (`durationSec`, after speed) — a short audio track would
 * push every later take's voice early once the takes are concatenated.
 */
export function takeAudioFilter({ pitch = 1, speed = 1, durationSec }) {
  const p = clampPitch(pitch);
  const shift = p !== 1 ? `asetrate=48000*${p},aresample=48000,atempo=${(1 / p).toFixed(5)},` : "";
  const d = Math.round(durationSec * 1000) / 1000;
  return `aresample=48000,${shift}atempo=${speed},aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${d},atrim=0:${d}`;
}

/** Seconds of picture a take contributes: the trim, clamped to the clip's real length. */
export function trimmedSeconds(trim, videoSeconds) {
  if (!Array.isArray(trim)) return videoSeconds;
  const a = Math.max(0, Number(trim[0]) || 0);
  const b = Math.min(videoSeconds, Number(trim[1]) || videoSeconds);
  return Math.max(0, b - a);
}

/** Spoken weight of a chunk: a CJK character 1, a Latin word 2. */
function syllables(text) {
  return Math.max(1, tokensWithRaw(text).reduce((n, t) => n + (/^[a-z0-9]+$/.test(t.tok) ? 2 : 1), 0));
}

/**
 * Estimated timing for a storyboard (gate 1), before any footage exists:
 * each beat's lines share the beat's seconds by syllables, leaving a little air
 * at the start and end of every beat. Same shape as assemble.mjs writes.
 */
export function planTiming(plan) {
  const beats = plan?.beats ?? [];
  const segs = segsFrom(beats.map((b) => Math.max(0.5, Number(b.seconds) || 0)));
  const sent = {};
  const chunks = {};
  beats.forEach((b, i) => {
    const [a, z] = segs[i];
    const lead = Math.min(0.2, (z - a) * 0.05);
    const tail = Math.min(0.4, (z - a) * 0.08);
    const lines = b.lines ?? [];
    const pieces = lines.flatMap((l) => (l.chunks ?? [l.text]).map((c) => ({ id: l.id, c, w: syllables(c) })));
    const total = pieces.reduce((n, p) => n + p.w, 0) || 1;
    const span = z - a - lead - tail;
    let t = a + lead;
    for (const p of pieces) {
      const d = (span * p.w) / total;
      (chunks[p.id] ??= []).push([p.c, round(t), round(t + d)]);
      t += d;
    }
    for (const l of lines) {
      const c = chunks[l.id];
      if (c?.length) sent[l.id] = { s: c[0][1], e: c[c.length - 1][2] };
    }
  });
  return { sent, chunks, segs, dur: segs.length ? segs[segs.length - 1][1] : 0 };
}

/** Take lengths in seconds → [[start, end], …] on the finished timeline. */
export function segsFrom(lengths) {
  let t = 0;
  return lengths.map((d) => {
    const seg = [round(t), round(t + d)];
    t += d;
    return seg;
  });
}
