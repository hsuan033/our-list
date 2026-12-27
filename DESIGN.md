# ClassPass Design System 分析

> 來源：https://classpass.com/ 與 https://classpass.com/plans（2026-12-26 擷取）
> 方法：在瀏覽器讀取 `:root` 的 CSS 自訂屬性（共 924 個 `--cp-*` token），再加上實際元素的 computed style 和截圖比對。
> 下面的數值都是從網站讀出來的，沒有估算。

---

## 1. 設計風格總覽

| 面向 | 特徵 |
|---|---|
| 整體氣質 | 乾淨、明亮、自信，偏「生活風格 App」而非「健身硬派」 |
| 版面 | 大量留白、置中排版，視覺焦點集中在一個巨大的字和一顆按鈕 |
| 主角 | **超大級 Display 字**（hero 的輪播字最大到 300px），文字本身就是主視覺 |
| 色彩 | 黑白為底 + 一個高飽和的電光藍 `#0055FF`，其餘色彩只出現在行銷插圖 |
| 形狀 | 全面圓角：按鈕是膠囊形（pill），圖片 25px 圓角，卡片 18px 圓角 |
| 影像 | 真實人物運動照片，做成圓角方塊，像拼貼一樣散落在大字周圍 |
| 層次 | 陰影很淡（8–10% 透明度），帶一點品牌藍調 |

**一句話：** 黑白 + 單一電光藍、巨大的圓潤幾何字、膠囊按鈕、圓角照片拼貼。

---

## 2. 色彩 Color

### 2.1 品牌藍 Brand

主色是 `brand-600 #0055FF`（token 名稱 `marketing-classpass`）。

| Token | Hex | 用途 |
|---|---|---|
| `brand-50 / 100` | `#E6F3FF` | 淡藍底（`bg-brand-subtle`、info） |
| `brand-150` | `#D2E9FF` | |
| `brand-200` | `#C0E0FF` | 行銷色 Cryo |
| `brand-250` | `#97CCFE` | 行銷色 Coast |
| `brand-300` | `#71B3FE` | Plans 頁 hero 漸層起點 |
| `brand-350` | `#58A6FF` | |
| `brand-400` | `#008AFF` | 行銷色 Denim |
| `brand-500` | `#0077FF` | |
| **`brand-600`** | **`#0055FF`** | **主色：主按鈕、連結、頂部 banner、focus 框** |
| `brand-700` | `#0032D7` | 主按鈕按下（pressed） |
| `brand-800` | `#0726AA` | |
| `brand-900` | `#130A8F` | 行銷色 Navy |
| `brand-925` | `#0D2554` | |
| `brand-950` | `#050330` | |

### 2.2 中性色 Neutral

| Token | Hex | 語意 |
|---|---|---|
| `neutral-50` | `#FFFFFF` | `bg-primary`、`fg-inverse` |
| `neutral-100` | `#F7F7F7` | `bg-secondary`（Oyster） |
| `neutral-200` | `#EFEFEF` | `bg-tertiary` |
| `neutral-300` | `#E7E7E7` | `border-default`、`bg-disabled` |
| `neutral-400` | `#D6D6D6` | `border-strong`、`fg-disabled` |
| `neutral-600` | `#999999` | `fg-tertiary`、placeholder |
| `neutral-700` | `#676767` | `fg-secondary` |
| `neutral-800` | `#333333` | Charcoal |
| `neutral-900` | `#1A1A1A` | |
| `neutral-950` | `#000000` | `fg-primary`、`bg-inverse`、footer 底色 |

實際網站上的「黑色按鈕」用的是 `#111111`（`mkt-black`），比純黑柔和一點。

### 2.3 語意色 Semantic

| 角色 | 100（淡底） | 500（主） | 600（深） |
|---|---|---|---|
| Success | `#D6F4E0` | `#10954D` | `#0C7A3F` |
| Warning | `#FFFAEE` | `#F9A80A` | `#8A5A00` |
| Danger | `#FCE8E8` | `#CB2323` | `#A11919` |
| Favorite（愛心） | — | `red-700 #EA4747` | — |
| Legal link | — | `#1A0DAB` | — |

### 2.4 行銷色盤 Marketing palette（插圖、活動用）

每個色都有一個好記的名字：

| 色系 | 淡 | 中 | 深 |
|---|---|---|---|
| 紅 | Blush `#FFE0E0` | Guava `#FFB2B2` | Poppy `#EA4747` |
| 橘 | Peach `#FFE7CE` | Sunset `#FFBC97` | Tangerine `#EA672E` |
| 黃 | Butter `#FFFAEE` | Lemon `#FFEEAC` | Sunflower `#FBD84F` |
| 綠 | Mint `#D7F2E0` | Seafoam `#9FEBC8` / Clover `#00AF7D` | Forest `#1B4443` |
| 紫 | Lilac `#D2C7E7` | Lavender `#9277C5` | Grape `#583C8C` |
| 粉 | Peony `#FBD4E7` | Bubblegum `#ED8CBD` | Plum `#952E66` |
| 藍 | Sky `#E6F3FF` | Coast `#97CCFE` | Navy `#130A8F` |

完整色階還有 `yellow / orange / red-orange / red / plum / purple / green / cool-green`，每組 100–950。

### 2.5 互動狀態

ClassPass 為按下狀態另外定義了顏色，而不是用 opacity 疊上去：

```css
--cp-color-interaction-brand-600-pressed:   #004EEB;
--cp-color-interaction-neutral-950-pressed: #141414;
--cp-color-interaction-neutral-50-pressed:  #EBEBEB;
--cp-color-opacity-hover-darken:  rgba(0,0,0,.15);
--cp-color-opacity-active-darken: rgba(0,0,0,.40);
--cp-color-opacity-overlay:       rgba(0,0,0,.20);
```

### 2.6 漸層

Plans 頁 hero：

```css
background: linear-gradient(#71B3FE 19.78%, #F7FAFF);
```

從品牌淺藍往下淡到幾乎白，是網站上唯一明顯的漸層。

---

## 3. 字體 Typography

### 3.1 字型

| 角色 | 字型 | 備註 |
|---|---|---|
| Display / 標題 | **Circuit**（`--cp-font-family-display`） | 粗、圓潤的幾何無襯線字，x-height 很高，字距緊。只用 400 字重，本身就夠粗 |
| UI / 內文 | **TT Norms**（CSS 裡叫 `norms`） | 幾何人文無襯線字，400 / 500 / 700 |
| 日文 | Hiragino | 500 / 700 / 800 |

替代字型建議（若沒有授權）：Display 用 **Outfit Bold / Plus Jakarta Sans ExtraBold / General Sans Bold**；內文用 **DM Sans / Inter**。

### 3.2 字級 Token

```
10 · 12 · 14 · 16 · 18 · 20 · 24 · 28 · 32 · 36 · 54 (px)
```

行高 Token：`12 · 16 · 18 · 20 · 22 · 24 · 28 · 32 · 36 · 40 · 44 · 58`

字重：`regular 400` · `medium 500` · `bold 700`

### 3.3 實際使用的字階

| 用途 | 字型 | Size / Line-height | Weight |
|---|---|---|---|
| Hero 輪播大字（fitness、yoga…） | Circuit | 215–300px / 1.0（依字寬自動縮放，填滿版寬） | 400 |
| 頁面 H1（Plans） | Circuit | 60 / 62.4 | 400 |
| Section 標題（Available plans） | Circuit | 42 / 44 | 400 |
| Hero 前導句（One app for） | Circuit | 40 / 40 | 400 |
| 副標 H2 | TT Norms | 24 / 28.8 | 400 |
| FAQ 標題 | TT Norms | 24 / 32 | 500 |
| 大內文 / Hero 說明 | TT Norms | 18 / 24 | 400 |
| 內文 | TT Norms | 16 / 24 | 400 |
| 按鈕 | TT Norms | 16 | 500 |
| 導覽列 | TT Norms | 14 / 20 | 500 |
| 註解、法律說明 | TT Norms | 12 / 20 | 400 |

**規則：**
- 標題一律 Circuit，行高約 1.0–1.05，非常緊。
- 內文行高約 1.5（16/24）。
- 全站 `letter-spacing: normal`，沒有大寫加字距的設計。
- 只有 400 和 500 兩種字重在主要畫面出現。

---

## 4. 間距 Spacing

### 4.1 基礎尺度（4px 為主，加上 2px 與 6px）

| Token | 值 |
|---|---|
| `space-0` | 0 |
| `space-1` | 2px |
| `space-2` | 4px |
| `space-2-5` | 6px |
| `space-3` | 8px |
| `space-4` | 12px |
| `space-5` | 16px |
| `space-6` | 20px |
| `space-7` | 24px |
| `space-8` | 32px |
| `space-9` | 40px |
| `space-10` | 48px |
| `space-11` | 64px |
| `space-12` | 80px |
| `space-13` | 96px |

### 4.2 語意間距

| Token | 值 | 用途 |
|---|---|---|
| `inset-screen` | 20px | 手機版畫面左右邊距 |
| `inset-native` | 16px | |
| `inset-card-small` | 12px | 小卡內距 |
| `inset-card-medium` | 24px | 卡片內距（Plans 卡片實際就是 24px） |
| `gap-card` | 12px | 卡片之間 |
| `gap-stack-xs / s / m / l` | 4 / 8 / 12 / 20px | 垂直堆疊 |
| `gap-inline-s / m / l / xl` | 0 / 2 / 4 / 8px | 水平排列 |
| `stack-heading-top / bottom` | 32 / 12px | 標題上下 |
| `stack-block` | 24px | 區塊之間 |

---

## 5. 圓角 Radius

| Token | 值 | 語意 token |
|---|---|---|
| `radius-regular` | 3px | |
| `radius-medium` | 5px | `shape-radius-control`（checkbox 等） |
| `radius-large` | 8px | `shape-radius-field`（輸入框） |
| `radius-huge` | 12px | `shape-radius-card` |
| `radius-huge-plus` | 16px | `shape-radius-banner` |
| `radius-mega` | 24px | `shape-radius-notification` |
| `radius-mega-plus` | 32px | |
| `radius-giga` | 40px | `shape-radius-modal`、`phone` |
| `radius-giga-plus` | 64px | |
| `radius-round` | 80px | `shape-radius-pill` |

實際網站：
- 按鈕 `border-radius: 9999px`（膠囊）
- Hero 照片 25px
- Plans 卡片 18px

---

## 6. 陰影 Elevation

```css
--cp-elevation-raised:   0 1px 3px 0 rgba(0,0,0,.10);   /* 小元件浮起 */
--cp-elevation-floating: 0 2px 12px 0 rgba(0,0,0,.09);  /* 浮動元件 */
```

實際使用：
- 頂部導覽列：`0 2px 10px rgba(0,0,0,.08)`
- Plans 卡片：`0 5px 16px rgba(1,85,254,.10)`，**用品牌藍當陰影色**，在淺藍背景上看起來更乾淨。

陰影一律柔和、偏大的模糊、低透明度，不用硬邊陰影。

---

## 7. 版面 Layout

### 7.1 斷點

| Token | 值 |
|---|---|
| `breakpoint-medium` | 600px |
| `breakpoint-expanded` | 840px |
| `breakpoint-large` | 1200px |
| `breakpoint-extra-large` | 1600px |

### 7.2 內容最大寬度

`compact 393px` · `medium 720px` · `expanded 1024px` · `large 1200px`

### 7.3 圖片比例

`square 1/1` · `standard 3/2` · `wide 16/9`；Hero 拼貼照片約 185×225（≈ 4:5 直式）。

### 7.4 版面特色
- Hero 全部置中：前導句 → 超大字 → 一句說明 → 兩顆按鈕。
- 照片方塊以不規則位置散落在大字四周，部分超出畫面邊緣，營造動感。
- Footer 純黑底、白字，5 欄連結 + App Store 徽章 + 社群圖示。

---

## 8. 元件 Components

### 8.1 按鈕 Button

尺寸（高度）：

| Size | 高 | 左右 padding |
|---|---|---|
| xs | 24px | — |
| sm | 32px | 12px |
| md | 40px | 16px |
| lg | 48px | 24px |

實際樣式：

| 變體 | 背景 | 文字 | 邊框 | 用在 |
|---|---|---|---|---|
| **Primary（品牌）** | `#0055FF` | `#FFF` | 1px `#0055FF` | 導覽列「Get 1 month free」、「Try for free」 |
| **Neutral primary（黑）** | `#111111` | `#FFF` | 1px `#111111` | Hero 主 CTA |
| **Neutral outline** | transparent | `#111111` | 1px `#111111` | Hero 次要 CTA |
| Default secondary | `#FFF` | `#000` | 1px `neutral-300` | 一般次要按鈕 |
| Tertiary | transparent | `#000` | — | 文字按鈕，按下時 `bg-tertiary` |
| Destructive | `#CB2323` | `#FFF` | — | 刪除 |

共通規則：
```css
.btn {
  border-radius: 9999px;
  font: 500 16px/1 "TT Norms", sans-serif;
  padding: 12px 16px 10px;   /* md；上多 2px 是為了修正字型的視覺置中 */
  transition: color .3s, background-color .3s, border-color .3s;
}
.btn--lg { padding: 16px 16px 14px; height: 48px; }
```
手機版按鈕滿寬（`buttonWidth-mobileFull`）。

### 8.2 導覽列 Nav
- 高 64px（app 內 token 是 56px），白底，`position: sticky`，底部柔和陰影。
- 左邊小寫字標 `classpass`，右邊連結 14px / 500，每個連結左右 padding 8px。
- 下拉選單用 24px 的 chevron 圖示。
- 最右邊是藍色膠囊 CTA。

### 8.3 公告 Banner
- 高 48px，`#0055FF` 底、白字 16px / 500，置中，右邊有關閉 ×。
- 進場動畫：從上往下滑入（`slideInDown`）。

### 8.4 方案卡片 Plan card
```css
.plan-card {
  background: #fff;
  border-radius: 18px;
  padding: 24px;
  box-shadow: 0 5px 16px rgba(1,85,254,.10);
  width: 267px;
}
```
- 上方小字「52 credits」（medium），下方大價格「£69」（Circuit 粗體大字）+ 小字「/mo」。
- 「DEFAULT」標籤：淡藍底（`brand-150` 左右）、全大寫小字、膠囊形。
- 以輪播呈現，兩側圓形白底箭頭按鈕（`icon-button-floating`），下方圓點指示器。

### 8.5 輸入框 Input
| 屬性 | 值 |
|---|---|
| 高度 | sm 32 / md 40 / lg 48px |
| 左右 padding | 12px |
| 圓角 | 8px |
| 邊框 | `neutral-300`；focus 改 `brand-600`；錯誤 `danger-500` |
| Placeholder | `neutral-600` |
| Hover 背景 | `bg-tertiary` |

### 8.6 Focus
```css
outline: 2px solid var(--cp-border-focus); /* #0055FF */
outline-offset: 2px;
```

### 8.7 圖示 Icon
尺寸：12 / 16 / 20 / 24 / 40 / 80px，線條簡潔、單色。

### 8.8 圖表 Chart（產品內）
系列色：`#0055FF` → `#10954D` → `#6C3FCC` → `#FBD84F` → `#F9A80A`；格線 `neutral-300`，標籤 `neutral-700`。

---

## 9. 動態 Motion
- 通用 transition：`.3s`，作用在 color、background-color、border-color。
- Hero 文字輪播：fitness → wellness → beauty → gyms → Pilates → facials → HIIT → yoga → cycling → boxing → nails，用 opacity 切換（非作用中的字 `opacity: 0`），每個字的 font-size 依字寬計算，讓每個字都剛好填滿同一個寬度。
- Banner 滑入。
- 沒有誇張的彈跳或視差，整體動態很克制。

---

## 10. 可直接套用的 CSS 變數（精簡版）

```css
:root {
  /* Color */
  --brand: #0055FF;
  --brand-pressed: #0032D7;
  --brand-subtle: #E6F3FF;
  --brand-light: #71B3FE;
  --ink: #000000;
  --ink-soft: #111111;
  --fg-secondary: #676767;
  --fg-tertiary: #999999;
  --bg: #FFFFFF;
  --bg-secondary: #F7F7F7;
  --bg-tertiary: #EFEFEF;
  --border: #E7E7E7;
  --border-strong: #D6D6D6;
  --success: #10954D;
  --warning: #F9A80A;
  --danger: #CB2323;

  /* Type */
  --font-display: "Circuit", "Outfit", "Plus Jakarta Sans", sans-serif;
  --font-sans: "TT Norms", "DM Sans", "Inter", sans-serif;

  /* Space (4px base) */
  --s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 20px;
  --s-6: 24px; --s-8: 32px; --s-10: 40px; --s-12: 48px; --s-16: 64px; --s-20: 80px;

  /* Radius */
  --r-control: 5px;
  --r-field: 8px;
  --r-card: 12px;   /* 行銷頁卡片實際用 18px */
  --r-image: 25px;
  --r-pill: 9999px;

  /* Shadow */
  --shadow-raised: 0 1px 3px rgba(0,0,0,.10);
  --shadow-floating: 0 2px 12px rgba(0,0,0,.09);
  --shadow-brand: 0 5px 16px rgba(1,85,254,.10);

  /* Motion */
  --ease-fast: .3s;
}
```

---

## 11. 設計原則（從觀察歸納）

1. **用一個字說話**：Hero 不放長標語，而是一個巨大的單字，透過輪播說明服務範圍。
2. **一個強調色就夠**：除了電光藍，畫面上幾乎只有黑白；藍色只給最重要的行動。
3. **處處圓角**：按鈕膠囊、照片和卡片大圓角，讓整體感覺友善、柔軟。
4. **黑白主 CTA 搭配藍色全域 CTA**：導覽列的藍色按鈕是全站固定入口，頁內主 CTA 用黑色避免搶色。
5. **輕陰影、淡漸層**：層次靠留白和極淡的陰影，不靠邊框或重陰影。
6. **Token 分三層**：基礎色階（`color-brand-600`）→ 語意（`fg-primary`、`bg-brand`）→ 元件（`button-default-primary-bg`），方便換主題。
