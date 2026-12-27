⚠️ DEGRADED: single-context（沒有開 subagent，Assessment A 和 B 由同一個 context 依序完成；impeccable 的偵測引擎沒有安裝，也沒有執行）

# Impeccable critique：畫便條的畫板

- **方法：** 跟 [IMPECCABLE-CRITIQUE.md](IMPECCABLE-CRITIQUE.md) 一樣，依 [pbakaus/impeccable](https://github.com/pbakaus/impeccable) v4.13.21 的 `critique.md` 和 `critique-rubric.md` 進行
- **目標：** `#pad` 對話框（Sticky notes 分頁按「Draw a note」打開），375×812 手機尺寸，demo 模式
- **重點：** 你要看的是**互動（interaction）、視覺層次（hierarchy）、使用流程（UX）**。所以這份只看淺色模式；對比數字和無障礙的問題放到最後的附註，不列進主要問題
- **模式：** Operate（使用者來完成任務：選紙、畫、貼上）
- **Brief：** 你這幾輪定下的方向：天空藍背景、粉彩文件夾、所有字和 CTA 統一深藍 `#22305c`、便利貼四個角 2px。依「The brief wins」原則，這些不算問題
- **不算問題的決定：** 畫板沒有「Clear」按鈕，是你之前決定拿掉的
- **日期：** 2026-12-27

---

## Design Health Score

| # | Heuristic | 分數 | 主要問題 → 下一分靠哪些 finding |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | 有「Posting…」狀態，草稿會留著；但貼上後沒有任何「貼好了」的回饋，貼上前也看不到最後的樣子 → D1, D9 → 4 |
| 2 | Match System / Real World | 3 | 紙、膠帶、主題紙都很像真的便利貼；但畫板的正方形跟牆上的便條不一樣大 → D1 → 4 |
| 3 | User Control and Freedom | 3 | 有 Undo，關掉不會弄丟草稿；但點遮罩關不掉，也沒有 Redo → D8 → 4 |
| 4 | Consistency and Standards | 2 | 停用的 Post 跟「+」長得不一樣；筆粗的圓點長得像另一種顏色 → D2, D5 → 3 |
| 5 | Error Prevention | 2 | 畫在角落會被 ✕ 和膠帶蓋住，畫板上沒有提示 → D1 → 3 |
| 6 | Recognition Rather Than Recall | 3 | 三排工具都是看得到的色塊，但哪一排是做什麼的要自己猜 → D5, D6 → 4 |
| 7 | Flexibility and Efficiency | 2 | 最常按的 Undo 和 Post 都在畫面頂端，畫的時候拇指要一直往上伸 → D3, D4 → 3 |
| 8 | Aesthetic and Minimalist Design | 2 | 一打開最醒目的是按不下去的 Post；三個藍色選取框同時搶注意力 → D2, D7 → 3 |
| 9 | Error Recovery | 2 | 「too many strokes」寫得很好；但網路錯誤直接顯示原始訊息，沒說草稿還在 → D10 → 3 |
| 10 | Help and Documentation | 3 | 畫畫不太需要說明；空白畫板可以有一句很淡的提示 → 4 |
| **總分** | | **25 / 40** | **Acceptable（63%）** |

---

## Design Specificity Verdict

**LLM 評估：** 紙本身是**有個性的**：七張紙的縮圖（尤其是 stage、toast、retro window）很可愛，也是這個 App 最「你們」的地方。但畫板的結構是通用繪圖 App 的排法：上面一排「取消／復原／送出」，中間畫布，下面兩排色點。它沒有利用「這是一張便利貼」這件事。真正的便利貼是先挑一張紙、寫完、撕下來貼上；現在的畫板是先看到兩顆按鈕，紙放在最後一排。

**Deterministic scan：** 無法執行，impeccable 沒有安裝。改用瀏覽器量測：按鈕和工具的位置與大小（`getBoundingClientRect`），並實際用滑鼠畫一筆、貼上，量它在牆上的位置。

**Visual overlays：** 沒有。

---

## Overall Impression

流程本身很短：打開、畫、貼上，三步就完成。關掉不會弄丟草稿，牆上的按鈕還會變成「Keep drawing」，這是很好的細節。

問題集中在三件事：
- **看到的跟得到的不一樣（D1）：** 畫在畫板角落的東西，貼上去會被 ✕ 和膠帶蓋住，整張畫也會縮小。
- **層次顛倒（D2, D7）：** 打開畫板時，最醒目的是一顆按不下去的 Post；畫的時候，最搶眼的是三個藍色選取框，不是畫本身。
- **常用的按鈕放在最難按的地方（D3, D4）：** 畫的時候最常按 Undo，畫完要按 Post，兩個都在畫面最上面。下面拇指按得到的地方，放的是一次選好就不太改的顏色和紙。

**最大的機會：** 把畫板當成一張便利貼來設計：先挑紙，畫的時候看得到膠帶和 ✕ 會在哪裡，常按的按鈕放在拇指旁邊。

---

## What's Working

1. **流程很短，沒有多餘的步驟。** 不用命名、不用選誰看，畫完就能貼。對兩個人之間的小紙條來說，這是對的。
2. **草稿不會不見。** 按 Close 或 Esc 會留著還沒貼上的畫，牆上的按鈕變成「Keep drawing」。送出中會鎖住 Undo 和 Post，顯示「Posting…」，不會重複貼。
3. **主題紙讓人想畫。** stage、toast、retro window 的縮圖就是成品的樣子，選了馬上換到畫板上，回饋很即時。

---

## Priority Issues

**[D1 · P1] 畫板上看到的，跟貼到牆上的不一樣**
- **Why it matters：** 我在畫板上從右上角往左下畫一條線，貼上去之後，線的頂端剛好跑到 ✕ 底下。量過：
  - 畫板是 319×319px 的完整正方形
  - 牆上的便條是 160×160px，但畫只放在上面 160×132px（底部要放頭像和日期），所以整張畫縮成 83%，左右還多出空白
  - ✕ 蓋住右上角 41×41px，大約是寬度的四分之一
  - 膠帶蓋住上面中間 60×20px

  畫的人要貼上去才知道哪裡被蓋住，而且貼上去就不能改了，只能撕掉重畫。這是整個畫板最會讓人失望的地方。
- **Fix：** 讓畫板就是那張便條：
  - 畫布下面留一條放頭像和日期的地方，跟牆上一樣
  - 右上角放一個很淡的 ✕ 影子，上面中間放膠帶
  - 這樣畫的時候就知道哪裡不要畫，畫多大貼上去就多大
- **Suggested command：** `$impeccable layout`

**[D2 · P2] 一打開，最醒目的是一顆按不下去的 Post**
- **Why it matters：** 空白畫板時，Post 是停用的，整顆按鈕變成 40% 透明，看起來是一顆灰紫色的大膠囊。旁邊的 Close 是米色實心膠囊，Undo 是米色圓形。三顆按鈕的份量差不多，而最重的那顆偏偏不能按。
  使用者第一眼看到的不是「這裡可以畫」，而是三顆按鈕。畫布反而變成背景。
- **Fix：**
  - Post 停用時改用跟「+」一樣的淺灰底（`--disabled-bg` / `--disabled-fg`），讓它退到後面；畫了第一筆之後再變成深藍
  - Close 拿掉米色底，只留文字，或改成一個 ✕ 圖示
  - 這樣層次是：畫布 → 工具 → 畫完才出現的 Post
- **Suggested command：** `$impeccable polish`

**[D3 · P2] Post 在單手最難按到的位置**
- **Why it matters：** Post 在右上角。單手拿 6 吋以上的手機，右上角是拇指最搆不到的地方。畫完要換手或用另一隻手才能貼上。畫便條本來就是隨手的事，在沙發上、在路上，單手的情況很常見。
- **Fix：** 把 Post 移到畫面底部，做成跟牆上「Draw a note」一樣寬的大按鈕。剛好接在工具下面，畫完往下按就貼上了。頂端只留 Close。
- **Suggested command：** `$impeccable layout`

**[D4 · P2] 畫的時候最常按的 Undo，離畫和拇指都很遠**
- **Why it matters：** 畫畫的節奏是「畫一筆、不滿意、復原、再畫」。Undo 在頂端正中間，每次復原手指都要從畫布往上跨過去，再回來畫。下面拇指按得到的位置，放的卻是選好就很少改的顏色和紙。最常按的東西在最遠的地方。
- **Fix：** 把 Undo 放到工具列裡，跟顏色在同一排的最左邊或最右邊，貼近拇指。頂端只留 Close。
- **Suggested command：** `$impeccable layout`

**[D5 · P2] 筆粗的兩個圓點，看起來像另外兩種顏色**
- **Why it matters：** 第一排左邊是四個筆色（黑、紅、藍、綠），右邊是兩個深藍色的圓點，分別代表細和粗。但它們長得跟筆色一樣，都是圓點，又排在同一排。第一次用的人會以為那是「深藍色的筆」，點下去才發現是改粗細。而且不管選什麼顏色，這兩個圓點永遠是深藍色，看不出現在的筆長怎樣。
- **Fix：** 粗細改成兩條不同粗細的短線，或用現在的筆色畫的圓點，並跟筆色之間留明顯的間隔或分隔線，讓人一眼知道「左邊是顏色，右邊是粗細」。
- **Suggested command：** `$impeccable clarify`

**[D6 · P2] 三排工具沒有層次，最重要的「紙」被放在最後**
- **Why it matters：** 下面的工具其實分三種重要性：
  - **紙：** 決定整張便條長什麼樣子，通常是第一個決定，而且主題紙（stage、toast）就是這個 App 最可愛的地方
  - **筆色：** 畫的時候會換
  - **粗細：** 很少換

  但現在三種長得一樣大、一樣重，紙還排在最後一排、最下面。這跟真的寫便利貼的順序相反：真的是先挑一張紙，才開始寫。
- **Fix：** 把紙放到畫布上面，做成一排可以左右滑的小紙張，選中的那張稍微浮起來。筆色和粗細留在下面，靠近拇指，畫的時候用。
- **Suggested command：** `$impeccable layout`

---

## Persona Red Flags

**Casey（單手、隨手畫一張）**
- Post 在右上角，單手按不到（D3）。
- 畫錯要復原，也要伸到頂端（D4）。
- 顏色和紙在下面，拇指按得到，這點很好；但這兩樣是最少按的。

**Jordan（第一次用的 partner）**
- 打開看到三顆按鈕，最醒目的那顆按不下去，不確定要從哪裡開始（D2）。
- 點右邊的深藍圓點，以為是換顏色，結果是換粗細（D5）。
- 畫了一個大大的愛心，貼上去右上角被 ✕ 切掉一塊（D1）。

**Alex（常常畫）**
- 想換紙要每次滑到最下面那排（D6）。
- 按太多次 Undo 沒辦法 Redo（D8）。
- 細筆在牆上只剩 1.3px，寫的字貼上去會斷斷續續（D11）。

---

## Minor Observations

- **選取框太多（D7）：** 筆色、粗細、紙三排各有一個藍色選取框，畫的時候畫面上同時有三個藍圈在搶注意力。而且這個藍色 `#3a76c4` 是舊的品牌藍，跟你統一後的深藍不同。可以改成深藍，或用比較安靜的方式表示選中（例如稍微放大、浮起來）。
- **點遮罩關不掉（D8）：** 點畫板外面的灰色遮罩沒有反應，只能按 Close 或 Esc。手機上的人習慣點外面關掉。因為草稿會保留，點外面關掉是安全的。
- **貼上後沒有回饋（D9）：** 按 Post 後畫板直接關掉，新便條出現在牆的左上角，沒有任何動畫或「貼好了」的提示。如果牆上便條很多，可能不會注意到。可以讓新的便條「啪」一下貼上去。
- **貼上失敗時沒說草稿還在（D10）：** 網路斷掉時會看到「Couldn't post: Failed to fetch」，畫的人不知道畫有沒有不見。改成「Couldn't post. Your drawing is still here, try again.」
- **細筆在牆上太細（D11）：** 細筆在畫板上約 3px，到牆上只剩 1.3px（`notes.js:14` `WIDTHS` 的 10）。調到 14 左右，牆上約 1.8px。
- **焦點落在 Close（D12）：** 畫板打開時焦點在 Close 上，我量到 Close 外面有藍色焦點框，讓 Close 看起來像被選中。這次是用程式點開的，**真的用手指點會不會出現還需要在手機上確認**。
- **畫板圓角（D13）：** 畫板是 8px，牆上便條是 2px。如果照 D1 讓畫板變成便條的樣子，順便改成 2px。
- **遮罩顏色（D14）：** 40% 黑色蓋在天空藍上變成灰灰的，可以改成帶深藍的遮罩。
- Cognitive load：8 項檢查只有 1 項沒過（working memory：要自己記得 ✕ 和膠帶會在哪裡，見 D1），**屬於低負荷**。
- Emotional journey：最高點是選到主題紙；最低點是貼上去才發現畫被蓋住（D1）。結尾很平淡：貼上後沒有任何慶祝或回饋（D9）。

---

## Questions to Consider

1. 如果畫板長得就跟牆上的便條一模一樣（2px 的角、上面有膠帶、底部有你的頭像和今天的日期），還需要「Post」這個字嗎？會不會「Stick it」更像在貼便利貼？
2. 紙要不要變成第一步？例如打開時先看到一排紙，選了一張才進入畫的畫面。還是維持現在「一打開就能畫，預設黃色」比較快？

---

## All Findings

| ID | P | 類別 | Where | What | Fix |
|---|---|---|---|---|---|
| D1 | P1 | UX | `notes.js` `noteCard()`、`style.css` `.note-del`、`.note::before`、`.note > .ink` | 畫板是完整正方形；牆上畫縮成 83%，右上角被 ✕ 蓋住、上面中間被膠帶蓋住 | 畫板做成便條的樣子，標出 ✕、膠帶、底部資訊的位置 |
| D2 | P2 | Hierarchy | `style.css` `.pad button:disabled`、`.pad .ghost` | 空白時最醒目的是停用的 Post；三顆按鈕份量一樣，畫布變背景 | Post 停用用淺灰；Close 只留文字 |
| D3 | P2 | Interaction | `index.html` `.pad-bar` | Post 在右上角，單手最難按 | Post 移到底部，做成全寬大按鈕 |
| D4 | P2 | Interaction | `index.html` `#pad-undo` | 最常按的 Undo 在頂端，離畫和拇指都遠 | Undo 放進下面的工具列 |
| D5 | P2 | Interaction | `notes.js` `renderTools()`、`style.css` `.width-swatch` | 粗細的圓點長得像深藍色的筆，跟筆色排在同一排 | 改成粗細短線、用目前筆色，並跟筆色分開 |
| D6 | P2 | Hierarchy | `index.html` `#pad-papers` | 紙是最重要的選擇，卻排在最後一排，跟其他工具一樣重 | 紙放到畫布上面，做成可滑動的一排小紙 |
| D7 | P3 | Hierarchy | `style.css` `.swatch[aria-pressed="true"]::before` | 三個藍色選取框同時出現；藍色是舊的品牌藍 | 改深藍或用放大／浮起表示選中 |
| D8 | P3 | Interaction | `notes.js` `pad` | 點遮罩關不掉；沒有 Redo | 點遮罩關閉（草稿會保留） |
| D9 | P3 | UX | `notes.js` `#pad-save` | 貼上後沒有回饋 | 新便條加一個貼上去的小動畫 |
| D10 | P3 | UX | `notes.js` `fail(\`Couldn't post: ${error.message}\`)` | 失敗時沒說草稿還在 | 白話說明並讓人重試 |
| D11 | P3 | UX | `notes.js:14` `WIDTHS` | 細筆在牆上只剩 1.3px | 細筆調到 14 左右 |
| D12 | P3 | Interaction | `#pad` `showModal()` | 打開時焦點框在 Close 上（需在手機上確認） | 確認後把焦點放到畫布，或不顯示框 |
| D13 | P3 | Consistency | `style.css` `.pad-surface` | 畫板圓角 8px，便條 2px | 改 2px |
| D14 | P3 | Hierarchy | `style.css` `.pad::backdrop` | 黑色遮罩蓋在天空藍上變灰 | 帶深藍的遮罩 |

**總計：** 14 個（P0 0 · P1 1 · P2 5 · P3 8）

**後續狀態：**
- **D1 已修：** 畫板就是牆上那張便條的放大版：一樣有膠帶、右上角淡淡的 ✕、底部的頭像和日期。量過畫板和牆上的位置，筆畫和 ✕ 的相對位置一樣（誤差 0.001 以內）
- **D2 已修：** Close 只剩文字；Post 停用時改成跟「+」一樣的淺灰
- **D3 已修：** Post 移到最下面，整排寬
- **D4 已修：** Undo 移到工具列最右邊
- **D5 已修：** 粗細改成用現在筆色畫的兩條斜線，跟筆色之間有分隔線
- **D6 已修：** 紙移到畫板上面，方形 2px 角，選中的那張浮起來

---

## 附註：對比和無障礙（這次不列為主要問題）

- 紙的色塊跟米白背景對比 1.13–1.32 : 1，外框 1.58 : 1，低於 WCAG 1.4.11 的 3 : 1
- 停用的 Post 白字 2.37 : 1、停用的 Undo 圖示 2.18 : 1（停用元件 WCAG 沒有要求）
- 做得好的：主要的字和按鈕對比都很夠（Close 10.6 : 1、Post 12.8 : 1）；所有按鈕都是 44px 高；三排工具都有群組標籤，每個色塊有名字和 `aria-pressed`
- 深色模式這次不看

---

## Run Notes

- **Target slug：** 沒有產生（需要 impeccable 引擎）
- **Ignore list：** `.impeccable/critique/ignore.md` 不存在
- **Assessment independence：** 沒有獨立。同一個 context 先看設計，再做瀏覽器量測，所以標 DEGRADED
- **CLI detector：** 沒有執行，impeccable 沒有安裝
- **Browser：** 開了新的背景分頁，375×812，淺色模式，demo 模式（假資料，沒有真的登入）。用滑鼠在畫板上畫了一筆並貼上，再量它在牆上的位置。測完已關掉分頁
- **點遮罩關閉：** 看程式碼確認的，`notes.js` 沒有處理點遮罩的事件
- **Snapshot：** Not saved（需要 impeccable 引擎）。First run for this target, no trend yet.
