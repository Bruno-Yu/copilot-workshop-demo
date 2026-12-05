![工作坊完成徽章](https://img.shields.io/badge/GitHub_Copilot_實戰工作坊-已完成-1F883D?style=for-the-badge&logo=githubcopilot&logoColor=white)

# 待辦清單 Web App(示範版)

GitHub Copilot 實戰工作坊的**參考完成版**。五個關卡由 Claude Code 代為操作完成,用來對照與學習;
每一步怎麼做、難點在哪、背後的邏輯,寫在 [WALKTHROUGH.md](WALKTHROUGH.md)。

> 這不是用 VS Code Copilot Chat 做的 —— 程式碼、MCP 設定、劇本執行都由 Claude Code 在終端機完成,
> 流程與產出和工作坊要求一致,但「在 Copilot Chat 裡按 Keep / Restore Checkpoint」這類 UI 操作沒有實際走過。

## 🌐 線上展示

**https://bruno-yu.github.io/copilot-workshop-demo/**

## ✨ 功能

- 新增待辦(按鈕或 Enter),空白內容不會新增
- 勾選完成 / 取消完成,完成的項目加刪除線並淡化
- 刪除單筆
- 「未完成:N 項」永遠以全部資料計算,不受篩選影響
- 全部 / 未完成 / 已完成篩選,**重新整理後保留上次的篩選**(issue #2)
- 篩選結果為空時,明確說明「只是被篩選隱藏」(issue #3)
- 深色模式:記住手動選擇;沒選過就跟隨作業系統,且系統切換時即時跟著變
- 資料存在 `localStorage`;置中卡片式版面,支援手機

## 🛠 技術

| 項目 | 內容 |
| :--- | :--- |
| 前端 | HTML、CSS、原生 JavaScript,無框架、無套件、無建置流程 |
| 資料 | 瀏覽器 `localStorage`(`todos`、`todo-theme`、`todo-filter`) |
| 主題 | `:root` CSS 變數 + `[data-theme="dark"]` 覆寫 + `prefers-color-scheme` |
| 部署 | GitHub Pages(`main` 分支根目錄) |
| 驗證 | Playwright 瀏覽器自動化檢查 24 項(每關的完成檢查 + 兩個 issue 的回歸測試) |

## 🤖 開發方式

| 關卡 | 能力 | 產出 |
| :--- | :--- | :--- |
| 1 | Agent Mode | `index.html`、`styles.css`、`app.js` |
| 2 | 多檔修改 + 還原 | 深色模式、篩選、`CHANGELOG.md`;實際弄壞再用 `git restore` 救回 |
| 3 | MCP | `.vscode/mcp.json`(Microsoft Learn + GitHub);實際呼叫過 Learn MCP 的搜尋工具 |
| 4 | Agentic Workflow | `.github/copilot-instructions.md`、`.github/prompts/fix-issue.prompt.md`;照劇本修 #2 開 PR #5 |
| 5 | 結業 | 合併 PR #5、#6,開啟 Pages |

## 📚 學到什麼

- 需求寫得完整,agent 一次到位的機率高;把「規則」放進 `copilot-instructions.md` 就不用每次重講
- 還原要先有存檔點:沒 commit 的變更,`git restore` 會連好的一起丟掉
- MCP 讓模型能查即時資料,但查得到什麼取決於 server 收錄的範圍
- 把「修 issue」寫成劇本後,第二次幾乎零成本 —— 但劇本的每一步仍需要人驗收
