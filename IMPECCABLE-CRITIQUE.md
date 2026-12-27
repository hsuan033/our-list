⚠️ DEGRADED: single-context（使用者沒有要求開 subagent，所以 Assessment A 和 B 由同一個 context 依序完成；impeccable 的偵測引擎是從 GitHub 下載的預編譯執行檔，我沒有執行）

# Impeccable critique：Our List

- **方法：** 依 [pbakaus/impeccable](https://github.com/pbakaus/impeccable) v4.13.21 的 `critique.md` 和 `critique-rubric.md` 進行
- **目標：** `index.html`（由 `http://localhost:8123/` 提供），390×844 手機尺寸，淺色和深色模式
- **模式：** Operate（使用者來完成任務：記清單、打勾、畫便條）
- **Brief：** `DESIGN.md`（ClassPass 風格）。依 impeccable「The brief wins」原則，brief 指定的東西（黑白加單一藍色、膠囊按鈕、18px 卡片圓角）不算問題
- **日期：** 2026-12-26

---

## Design Health Score

| # | Heuristic | 分數 | 主要問題 → 下一分靠哪些 finding |
|---|---|---|---|
| 1 | Visibility of System Status | 2 | 第一次載入沒有 loading 狀態，斷線、同步中也看不出來 → F3, F4 → 3 |
| 2 | Match System / Real World | 3 | 用語自然（"Tear off"、"Post"），但 24 小時後已完成項目自動消失的規則沒寫出來 → F12 → 4 |
| 3 | User Control and Freedom | 3 | 單筆刪除和撕便條可以復原，但「Clear done」和畫板「Clear」不能 → F10 → 4 |
| 4 | Consistency and Standards | 3 | 單筆刪除有 Undo、整批清除沒有；圖示是 Unicode 字元，不是同一套 → F7, F14 → 4 |
| 5 | Error Prevention | 2 | 一鍵就永久刪除所有已完成項目；畫板清空沒有回頭路 → F10 → 3 |
| 6 | Recognition Rather Than Recall | 3 | 便條分頁在 390px 被切到畫面外 → F6, F12 → 4 |
| 7 | Flexibility and Efficiency | 2 | 項目不能編輯，打錯字只能刪掉重打；新增框在拇指搆不到的頂部 → F9, F11 → 3 |
| 8 | Aesthetic and Minimalist Design | 3 | 整體乾淨；每一行的 ✕ 造成一條雜訊；標題字型是系統字 → F7, F8 → 4 |
| 9 | Error Recovery | 2 | 錯誤直接顯示原始訊息（"Couldn't load: Failed to fetch"），沒有重試 → F4 → 3 |
| 10 | Help and Documentation | 2 | 只有 placeholder 和空狀態的提示；自動清除規則沒說明 → F12 → 3 |
| **總分** | | **25 / 40** | **Acceptable（62%）** |

---

## Design Specificity Verdict

**LLM 評估：** 視覺上很整齊，但**清單畫面是「換得掉」的**。蓋住 "Our List" 這個名字，它就是任何一個套了 ClassPass 外皮的待辦清單 App。這個產品真正的特色是「兩個人共用」，但清單頁完全沒有表現出來：看不出是誰加的、對方剛剛改了什麼。唯一有作者感的是便條牆（手繪、膠帶、主題紙），偏偏它被放在分頁列最後一個，而且在手機上被切掉一半（F6）。

**Deterministic scan：** 無法執行。`impeccable detect` 需要 impeccable 的預編譯引擎，這次沒有下載執行。改用瀏覽器手動量測：
- 對比：用 WCAG 公式算文字和元件邊框
- 尺寸：用 `getBoundingClientRect` 量觸控目標
- 鍵盤：檢查焦點樣式和元素語意
- Console：沒有錯誤

**Visual overlays：** 沒有。偵測腳本沒有注入，所以沒有可信的 overlay。

---

## Overall Impression

套上 ClassPass 風格後，清單頁的層次很清楚：大標題、黑色的選中分頁、浮起的白卡片。但「好看」遮住了幾個實際使用時會出事的地方：
- 最核心的控制項（打勾圈圈）在淺色模式幾乎看不見
- 一鍵就能永久清掉所有已完成項目
- 斷線時只會看到看不懂的錯誤

**最大的機會：** 讓「兩個人一起用」這件事被看見，第一步是把便條牆從被切掉的分頁裡救出來。

---

## What's Working

1. **觸控目標全部到位。** 量過：✕、Clear done、Log out、分頁都是 44px 高，+ 按鈕 48px，整行項目可點區域 56px 高。拇指按得準。
2. **刪除有安全網。** 單筆刪除和撕便條都有帶 Undo 的 toast（`role="status"`，螢幕閱讀器會念出來）。中文輸入法選字時按 Enter 不會誤送出，這個細節很少人做到。
3. **藍色收斂得好。** 藍色只在 + 按鈕、選中分頁的數字、畫板 Post 按鈕上出現，一眼就知道主要動作是什麼。

---

## Priority Issues

**[F1 · P1] 打勾圈圈在淺色模式幾乎看不見**
- **Why it matters：** 圈圈邊框 `#d6d6d6` 放在白底上，對比只有 **1.45 : 1**；深色模式 `#555` 放在 `#1a1a1a` 上是 2.3 : 1。兩個都低於 WCAG 1.4.11 對元件邊框 3 : 1 的要求。這是整個 App 最常按的東西，低視力或在陽光下用手機的人會看不出那裡可以按。
- **Fix：** 未勾選的邊框改成 `#7f7f7f`（`neutral-650`）。白底上是 4.0 : 1，深色 `#1a1a1a` 上約 4.4 : 1。
- **Suggested command：** `$impeccable audit`

**[F6 · P2] 便條分頁在手機上被切掉**
- **Why it matters：** 390px 寬時分頁列超出畫面，"Notes" 只露出一半，也沒有可以往右捲的提示。這是產品最有個性的功能，卻是最難找到的。
- **Fix：** 把 Notes 從清單分頁中拿出來，固定在分頁列右側當一個獨立的按鈕（它本來就不是清單）；或在分頁列右邊加漸層淡出，提示可以捲動。
- **Suggested command：** `$impeccable layout`

**[F4 · P2] 錯誤訊息是原始技術訊息，沒有重試**
- **Why it matters：** 斷線時會看到 "Couldn't load: Failed to fetch"。使用者不知道是自己沒網路、還是東西壞了，也不知道剛剛加的項目有沒有存到。
- **Fix：** 網路錯誤改寫成 "You're offline. We'll sync when you're back."，toast 帶 Retry 按鈕。
- **Suggested command：** `$impeccable clarify`

**[F3 · P2] 第一次載入沒有任何狀態**
- **Why it matters：** 登入後到資料回來之前，清單區是空白的，分頁列只有 "Notes"。在慢網路下看起來像資料不見了。
- **Fix：** 載入時顯示 2 到 3 條灰色骨架列，或在清單區顯示 "Loading…"。
- **Suggested command：** `$impeccable onboard`

---

## Persona Red Flags

**Casey（單手、在超市裡用）**
- 新增框和 + 按鈕在畫面最上方，單手拿 6 吋以上的手機按不到（F11）。在超市邊走邊加東西是這個 App 最常見的情境。
- 想看對方留的便條，分頁列卻被切掉，要先發現可以往右滑（F6）。

**Sam（螢幕閱讀器、低視力）**
- 未勾選的圈圈 1.45 : 1，看不出來（F1）。
- Placeholder "Add to Home…" 是 `#999`，對比 2.85 : 1；輸入框邊框 `#e7e7e7` 只有 1.24 : 1，看不出輸入框在哪（F5）。
- 分頁用了 `role="tab"`，但沒有對應的 `tabpanel` 和左右鍵切換。螢幕閱讀器會說「分頁」，按左右鍵卻沒反應（F14）。
- 做得好的：焦點框是 2px 藍色、清楚；toast 會被念出來。

**Alex（重度使用者）**
- 打錯字不能改，只能刪掉重打（F9）。
- 沒有排序、沒有快捷鍵切換清單。對兩個人的小清單來說可以接受，但改錯字這件事躲不掉。

---

## Minor Observations

- 卡片圓角 18px，比 impeccable craft floor 建議的 12–16px 大；但這是 brief 指定的（ClassPass 方案卡片就是 18px），brief 優先，不算問題。
- Cognitive load：8 項檢查只有 1 項沒過（working memory：要自己記得已完成項目 24 小時後會消失），**屬於低負荷**。每個畫面的選項都在 4 個以內。
- Emotional journey：最高點是畫完便條按 Post；低谷是載入時的空白和斷線時的技術錯誤。結尾不夠好：全部做完、過了 24 小時之後，畫面顯示 "Nothing here yet"，好像這份清單從來沒用過，而不是「全做完了」（F13）。

---

## Questions to Consider

1. 便條真的是一個「分頁」嗎？還是它應該是打開 App 時第一眼看到的東西，例如清單上方一張最新的便條？
2. ClassPass 是行銷網站（Persuade 模式），你的是工具（Operate 模式）。impeccable 認為 Operate 介面「灰底加一個強調色」是品類預設值，不是克制。要不要讓便條紙的顏色（黃、粉、藍、綠）進到清單頁，當成每份清單的顏色？

---

## All Findings

| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| F1 | P1 | 4 / a11y | `style.css` `.item input[type=checkbox]` | 未勾選圈圈邊框對比 1.45 : 1（淺）、2.3 : 1（深），低於 3 : 1 | 邊框改 `#7f7f7f` |
| F3 | P2 | 1 | `app.js` `start()` → `refresh()` | 第一次載入沒有 loading 狀態，清單區空白 | 載入時顯示骨架列或 "Loading…" |
| F4 | P2 | 9 | `app.js` 所有 `toast(\`Couldn't …: ${error.message}\`)` | 直接顯示原始錯誤訊息，沒有重試 | 網路錯誤改成白話並加 Retry |
| F5 | P2 | a11y | `style.css` `.add input`、`#login-form input` | Placeholder 2.85 : 1；輸入框邊框 1.24 : 1（淺色）、約 1.5 : 1（深色） | Placeholder 改 `#767676`；邊框改 `#8a8a8a` 左右（≥ 3 : 1） |
| F6 | P2 | 6 | `#tabs`，390px 寬 | 分頁列溢出，"Notes" 被切掉一半，沒有捲動提示 | Notes 固定在右側當獨立按鈕，或加淡出漸層 |
| F7 | P2 | 4, 8 | `app.js` `del.textContent = '✕'`、`index.html` `＋` | 用 Unicode 字元當圖示（craft floor 列為預設要避免） | 換成同一套筆畫的 inline SVG（x、plus） |
| F8 | P2 | 8 | `style.css` `.top h1`、`.login h1`、`#empty strong` | 標題用系統字型 800 字重（craft floor：「closest installed font is a failure」）。介面已經改英文，Circuit 的替代字型現在可以用了 | 自架 DESIGN.md 列的 Outfit 或 Plus Jakarta Sans，只用在標題 |
| F9 | P2 | 7, 3 | `app.js` `fillList()` | 項目不能編輯，打錯只能刪掉重打 | 點標題進入編輯，Enter 存、Esc 取消 |
| F10 | P2 | 3, 5 | `notes.js` `#pad-clear` | 清空畫板後 Undo 變成不能按，整張畫救不回來 | Clear 也存進復原紀錄，或改成 Undo 可以恢復清空前的筆畫 |
| F11 | P2 | 7 | `#add-form` 在頁面頂部 | 主要動作在拇指搆不到的位置 | 手機上把新增列固定在底部（安全區上方） |
| F12 | P3 | 6, 10 | `#done-section` | 已完成項目 24 小時後自動消失，但畫面沒說 | 在 "Done" 旁加灰色小字 "Clears after 24h" |
| F13 | P3 | 2 | `index.html` `#empty` | 全部做完後也顯示 "Nothing here yet"，像清單沒用過 | 改成 "All clear"，跟 widget 用語一致 |
| F14 | P3 | 4 / a11y | `app.js` `renderTabs()` | `role="tab"` 沒有 `tabpanel` 和方向鍵切換 | 補完 tabs 模式，或拿掉 role 改用 `aria-current` |
| F15 | P3 | 8 | `notes.js` `note-foot` | "Partner · 12/26, 21:04" 在 150px 寬的便條上折成兩行 | 拿掉逗號，或改相對時間（"2h ago"） |

**總計：** 14 個（P0 0 · P1 1 · P2 9 · P3 4）

**後續狀態：**
- **F6 已修：** Notes 移到第一個分頁，也是預設打開的分頁。
- **F16 已移除：** 你決定不標示是誰加的。
- **F2 已移除：** 你決定「Clear done」不需要復原。
- **新增列已改：** 原本看起來像搜尋框，改成跟清單同樣的一行（虛線圓圈 + 文字 + 「Add」按鈕），沒輸入文字前「Add」不能按。這也順便拿掉了 ＋ 這個 Unicode 圖示（F7 的一部分）。

---

## Run Notes

- **Target slug：** 沒有產生（`critique-storage slug` 需要 impeccable 引擎）
- **Ignore list：** `.impeccable/critique/ignore.md` 不存在
- **Assessment independence：** 沒有獨立。同一個 context 先做 A（設計審查）再做 B（瀏覽器量測），所以標 DEGRADED
- **CLI detector：** 沒有執行。`scripts/impeccable` 會執行從 GitHub 下載的預編譯二進位檔，我不執行來源不明的執行檔。改用瀏覽器手動量測對比和尺寸
- **Browser：** 開了新分頁（tab-2），390×844，淺色和深色都看過。資料是我在瀏覽器裡放的假資料，沒有真的登入
- **Dark-mode 對比：** 瀏覽器讀到的是 0.3 秒轉場中途的值，不可信，所以改用 CSS token 直接計算
- **Overlay injection / live-server：** 沒有執行，所以沒有需要清理的
- **Snapshot：** Not saved（需要 impeccable 引擎的 `critique-storage write`）。First run for this target, no trend yet.
