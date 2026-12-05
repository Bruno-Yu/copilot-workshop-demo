# 逐步解說:怎麼做、難點在哪、背後的邏輯

這份文件記錄 Claude Code 實際走完五關的過程。你自己練習時(`copilot-workshop-practice`),可以每做完一關再回來對照。

---

## 0. 先搞懂整個「關卡機」怎麼運作

```
Use this template 建 repo
  └─ 產生 Initial commit → 觸發 Step 0
       └─ 開 Exercise issue(#1),貼出 Step 1 教材

你 push 指定的檔案 ──► Step N workflow(on: push, paths: …)
  ├─ 檢查檔案「存不存在」(skills/exercise-toolkit 的 file-exists)
  ├─ 在 #1 留言:Passed ✅,接著貼出 Step N+1 教材
  └─ 把自己停用(gh workflow disable),避免重複觸發
```

| 關卡 | 觸發的 paths | 過關條件(只檢查存在,不看內容) |
| :-: | :--- | :--- |
| 1 | `index.html` `styles.css` `app.js` | `index.html`、`app.js` 存在 |
| 2 | `CHANGELOG.md` | `CHANGELOG.md` 存在 |
| 3 | `.vscode/mcp.json` | 存在;**過關後機器人會開 3 張 issue**(2 bug + 1 enhancement) |
| 4 | `.github/copilot-instructions.md`、`.github/prompts/**` | 兩個檔案都存在 |
| 5 | `PORTFOLIO.md` | 存在,並檢查成就條件 |

**這帶出三個重點:**

1. **機器人只看檔案在不在** —— 所以 `solutions/` 複製過去一樣能過。過關 ≠ 學會,真正的驗收要你自己在瀏覽器確認。
2. **一定要 `git pull --rebase` 再 push** —— 機器人有時會 commit 回 `main`,不先拉下來就會被拒絕。
3. **為什麼你原本 fork 的那份跑不動**:Step 0 有 `if: !github.event.repository.is_template`,template repo 本身不跑;fork 又預設停用 Actions、關閉 Issues。所以要用 **Use this template** 另建新 repo。

---

## Step 1:Agent Mode —— 一段話生出 App

**做了什麼**:照提示詞規格建 `index.html` / `styles.css` / `app.js`。

**背後的邏輯**

- **單一資料來源 + 整份重畫**:`todos` 陣列是唯一的狀態,任何操作都是「改陣列 → `saveTodos()` → `render()`」。不在 DOM 上直接加減元素,就不會出現「畫面和資料不一致」。
- **事件委派**:勾選和刪除的監聽器只掛在 `<ul>` 上,用 `event.target.closest('.todo-item')` 找是哪一筆。因為每次都會重畫,掛在每個 `<li>` 上的監聽器會跟著消失。
- **用 `<form>` 包輸入框**:Enter 鍵自動送出,不用另外處理 keydown。
- **`loadTodos()` 包 try/catch**:localStorage 被手動改壞(例如存了非 JSON)時回傳空陣列,而不是讓整個 App 白畫面。

**難點 / 坑**

- **XSS**:使用者輸入 `<b>買牛奶</b>` 時,如果用 `innerHTML` 就會被當成 HTML 解析。這裡一律用 `textContent`(Step 4 的規則也明文要求)。測試裡專門放了這個情境。
- **空白輸入**:要 `trim()` 之後再判斷,只檢查 `value === ''` 擋不住「幾個空白」。
- **給 agent 的提示詞要完整**:教材刻意寫很長,因為免費版額度有限。一次講清楚,比來回修正十次省。

---

## Step 2:多檔修改 + 反悔

**做了什麼**:深色模式 + 篩選(三個檔案一起改)→ 故意弄壞 → 救回來 → 寫 `CHANGELOG.md`。

**背後的邏輯**

- **深色模式只覆寫變數**:`:root[data-theme="dark"] { --color-bg: …; }`。因為 Step 1 所有顏色都用 CSS 變數,深色模式不用動任何一條既有規則 —— 這就是 Step 1 要求「顏色用 CSS 變數」的回報。
- **主題的三種狀態**:手動選深色 / 手動選淺色 / **沒選過(跟隨系統)**。「沒選過」= localStorage 裡沒有值。所以只有在「使用者按按鈕」時才寫入,不能在初始化時就把系統值寫進去,否則以後系統切換就不會跟著變。
- **計數不受篩選影響**:`render()` 用 `getVisibleTodos()` 畫清單,但計數用完整的 `todos` 算 —— 兩者刻意分開。
- **選中狀態用 `aria-pressed` 當唯一來源**:CSS 用 `.btn-filter[aria-pressed="true"]` 上色,螢幕閱讀器也讀同一個屬性,不會有「樣式說選中、無障礙資訊說沒選中」的分歧。

**難點 / 坑**

- **重新整理時閃一下淺色(FOUC)**:`app.js` 在 `<body>` 最後才載入,這之前畫面已經用淺色畫過一次。解法是在 `<head>` 放一小段同步 script,先決定 `data-theme` 再繪製。
- **還原的陷阱(教材沒講清楚)**:教材順序是「A 存檔 → B 加功能 → C 弄壞 → D 救回」。但 **B 做完沒 commit 的話,用 `git restore .`(方法三)會連 B 一起丟掉**,只有 VS Code 的 Restore Checkpoint 能精準回到「C 之前」。所以示範裡先把 B commit 掉,再弄壞。原則:**每次請 agent 做「大動作」之前,先 commit。**
- **`git clean -fd` 只在 AI 新建了檔案時才需要**。這次的破壞只有「修改 + 刪除已追蹤的檔案」,`git restore .` 就夠了。(你的 bash-guard 會擋 `git clean -f`,要手動執行。)
- **已 push 的不要 `reset --hard`**,改用 `git revert`,不改寫共享的歷史。

**實測**:弄壞後「重新整理後資料還在」失敗、刪除按鈕找不到;`git restore .` 之後 20/20 通過。

---

## Step 3:MCP —— 讓 AI 走出你的電腦

**做了什麼**:建 `.vscode/mcp.json`,接 Microsoft Learn 和 GitHub 兩個 MCP server。

**背後的邏輯**

- MCP 是「AI 的通用插座」:VS Code 讀 `mcp.json` → 連到 server → 把 server 提供的**工具**加進 Agent 的工具清單 → 模型自己決定何時呼叫。
- 這次用 MCP 協定直接打 Learn server 驗證:`initialize` 拿到 `Microsoft Learn MCP Server`,`tools/list` 有 `microsoft_docs_search`、`microsoft_docs_fetch`、`microsoft_code_sample_search` 三個工具,`tools/call` 搜尋也真的回傳了 learn.microsoft.com 的連結。
- **GitHub MCP 要 OAuth**,只能在 VS Code 裡按 Start 授權,示範沒辦法在終端機代做。

**難點 / 坑**

- **MCP 能查到什麼,取決於 server 收錄什麼**。用 Learn MCP 查「CSS prefers-color-scheme」,回來的是 Windows 系統色、Fluent UI design tokens —— 因為它只收微軟自家文件,通用的 Web 標準不是它的強項。選 MCP server 要看資料範圍。
- **這關只要檔案存在就過**。公司網路擋住 GitHub MCP 也沒關係,Step 4 有不用 MCP 的替代做法。
- **深色配色對比度**:實際用 WCAG 公式算過,淺色、深色主題的文字、次要文字、按鈕、刪除鍵全部 ≥ 4.5:1(AA)。唯一例外是「已完成」項目刻意加了 `opacity: 0.7` 淡化,對比度會低於 AA —— 這是設計取捨,要更嚴格可以拿掉 opacity、只留刪除線。

---

## Step 4:Agentic Workflow —— 把流程寫成劇本

**做了什麼**:建 `copilot-instructions.md`(規則)和 `fix-issue.prompt.md`(劇本),照劇本修 issue #2 並開 PR #5。

**背後的邏輯:兩個檔案分工**

| 檔案 | 角色 | 何時生效 |
| :--- | :--- | :--- |
| `.github/copilot-instructions.md` | 專案**規則**(不用 React、用 textContent…) | 每次對話**自動**帶入 |
| `.github/prompts/fix-issue.prompt.md` | 任務**劇本**(讀 issue → 計畫 → 分支 → 改 → 驗證 → PR) | 在 Chat 打 `/fix-issue issueNumber=N` 時 |

劇本的關鍵設計是**第 2 步「提出計畫並等待確認」** —— 把人放在迴圈裡,AI 不會一路衝到 PR 才讓你看到它想做什麼。

**照劇本修 #2 的實際過程**

1. 讀 issue:重新整理後篩選跳回「全部」,要求存進 localStorage,不合法的值要回退成「全部」
2. 計畫:只改 `app.js`;加 `todo-filter` key;`setFilter` 時寫入;啟動時 `setFilter(loadFilter())`
3. `git switch -c fix/issue-2`
4. 修改:`loadFilter()` 用 `VALID_FILTERS.includes(saved)` 驗證 —— **不信任 localStorage 的內容**,使用者或其他程式都可能改它
5. 驗證:新增兩項測試,並**先拿修正前的 `main` 跑一次確認它會失敗**,證明測試真的抓得到這個 bug,不是怎麼跑都會過
6. commit `fix: … (#2)`、push
7. 開 PR,內文有 `Closes #2`、計畫、修改內容、驗證步驟

**難點 / 坑**

- **劇本要手動貼,不要叫 agent 寫**:裡面的 `${input:issueNumber}` 是 VS Code 的變數語法,agent 常常「好心」把它換成具體數字。示範裡直接複製並用 `cmp` 比對,確認一字不差。
- **檔案 commit 到錯的分支**:如果在 `fix/issue-N` 分支上建了這兩個檔案,切回 `main` 後會找不到。示範的做法是**先在 `main` commit 規則和劇本,再開 fix 分支**,就不會遇到這個坑。
- **初始化順序**:原本最後一行是 `render()`,改成 `setFilter(loadFilter())` —— 因為 `setFilter` 同時負責更新按鈕狀態和重畫,只呼叫 `render()` 的話清單對了、按鈕反白卻是錯的。

---

## Step 5:結業

**做了什麼**

- **合併 PR #5**(YOLO 的條件:合併一個沒經過他人審查的 PR)→ `Closes #2` 讓 issue 自動關閉
- **再用同一份劇本修 #3、開 PR #6 並合併**(Pull Shark 需要 2 個合併的 PR)
  - #3 的本質是 **UX 問題不是資料問題**:「已完成」篩選下取消勾選,項目「消失」只是因為它不再符合篩選。修法是讓空狀態的提示說明「其他 N 筆只是被篩選隱藏,切換到『全部』就看得到」,並加 `aria-live` 讓螢幕閱讀器唸出
- **開 GitHub Pages**:`main` / `(root)` → https://bruno-yu.github.io/copilot-workshop-demo/ (實測 200、CSS 載入、能新增、無 JS 錯誤)
- **PORTFOLIO.md**:如實寫明是 Claude Code 代做的示範

**難點 / 坑**

- **測試腳本自己的坑**:Playwright 的 `uncheck()` 點完會確認勾選框變成未勾選,但這個 App 會整份重畫,元素在「已完成」篩選下又直接消失,於是一直等到逾時。改成 `click()` 就好 —— **測試失敗時,要先分辨是程式壞了還是測試寫錯了。**
- **成就只算公開 repo**,而且不是即時出現。
- **完成登記沒有代填**:那是在主辦方 repo 開一張公開 issue、填你的個人資料,要你自己決定要不要填、填什麼。

---

## 示範沒有涵蓋的(你練習時要自己體驗)

- VS Code Chat 裡的 **Keep / Undo / Restore Checkpoint** 按鈕
- MCP server 的 **Start** CodeLens 和 GitHub OAuth 授權
- 在 Chat 打 `/fix-issue` 叫出劇本、回「同意,請開始」
- issue #4(清除已完成)刻意留著沒修,可以拿來練第三次劇本

## 驗證紀錄

`scratchpad` 裡的 Playwright 腳本逐項跑過每關的完成檢查,最終 24/24 通過:

- Step 1:10 項(空狀態、空白輸入、新增、XSS、計數、刪除線、重新整理保存、刪除、無 JS 錯誤)
- Step 2:+10 項(三種篩選、計數不受篩選影響、aria-pressed、深色切換、記住偏好、跟隨系統)
- issue #2:+2 項(重新整理保留篩選、不合法值回退)—— 修正前會失敗
- issue #3:+2 項(空狀態提示、說明是被篩掉)—— 修正前會失敗
