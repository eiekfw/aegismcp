# CoinStats API Hackathon 2027 — 參賽提案企劃書

> **最終拍板題目**：**AegisMCP** — Autonomous Multi-Chain Risk, Stress-Test & Rebalance Agent powered by CoinStats Open API v1 & Model Context Protocol (MCP)
> **主攻賽道**：**Track 1 — AI & MCP Agents (Advanced)**（同時跨界覆蓋 Track 2 多鏈錢包與 Track 3 風險分析價值）
> **目標獎項**：Track 1 Winner（`$500 USDC` + 1-Year CoinStats API Business Plan 價值 `$11,988/yr`）

---

## 1. 官方規則與評審機制查證

依據 `HACKATHON_BRIEF.md` 與官方網站 (`https://coinstats.app/api/hackathon/`) 查證結果：

| 項目 | 官方規格與要求 | 本專案對應策略 |
|---|---|---|
| **開發期間** | **Jan 19, 2027 – Feb 15, 2027**（線上全球賽，18+，台灣符合資格） | 完整原始碼與提交素材集中管理，嚴格符合開源與自製規範 |
| **總獎金與賽道** | 總價值 `$50,000`；4 條獨立賽道：`AI & MCP Agents`、`Multi-Chain Wallets & Bots`、`DeFi / Prediction Markets & Risk`、`Freestyle` | 鎖定最高契合度且技術含金量最高的 **Track 1: AI & MCP Agents** |
| **評審配分（關鍵！）** | **50% AI-Assisted Review**（程式碼品質、架構設計、**經系統驗證的真實 CoinStats API 呼叫**）＋ **50% CoinStats Team Review**（技術難度、創意與實用性；官方明言 *"useful beats big"*） | 深度串接 **8+ 支 CoinStats Open API v1 端點**＋內建可運作 **MCP Server**＋Live API Telemetry 面板（顯示真實端點、延遲與 HTTP 狀態） |
| **必備繳交項目** | 1. 公開 GitHub Repo（含明確啟動說明）<br>2. README 置入 **"Built with CoinStats API"** Badge 並連結 `https://openapi.coinstats.app/`<br>3. 使用註冊取得的 CoinStats API Key 串接<br>4. 可運作 Demo ＋ **≤ 3 分鐘展示影片** | 網站內建 API Key 安全設定抽屜與後端 Proxy（支援 `.env` 與即時貼上 Key 實測），無 Key 時提供明確標示的 **Demo Snapshot Mode**；影片精準控制在 **105–120 秒**（1920×1080, 30fps, 英文旁白＋字幕） |

---

## 2. 候選題目發想與淘汰評估（6 選 1）

為避免流於普通 AI 聊天機器人或無差異化資產看板（CRUD），團隊發想 6 個候選題目並以 7 大維度評分（每項 1–5 分，滿分 35 分）：

| # | 候選題目 | 賽道 | 核心概念 | 創意獨特性 | 主題契合 | 痛點明確 | 可行性與成本 | 短時展示力 | 評審亮點 | 市場潛力 | 總分 | 結論 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **1** | **AegisMCP** | **Track 1: AI & MCP Agents** | 多鏈投資組合壓力測試、即時新聞催化劑掃描與自主再平衡 Agent 工作台＋可獨立執行之 CoinStats MCP Server | **5** | **5** | **5** | **5** | **5** | **5** | **5** | **35/35** | **🏆 拍板採用** |
| 2 | **WhalePulse Bot** | Track 2: Wallets & Bots | 追蹤多鏈鯨魚地址集群並透過 Telegram/Discord 推播異動警報 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 24/35 | 淘汰：高度依賴外部 Bot Token，評審難以在瀏覽器即時操作，差異化低於 Nansen/Arkham |
| 3 | **YieldGuard** | Track 3: DeFi & Risk | DeFi 流動性池（LP）無常損失與協議風險稽核工具 | 4 | 4 | 4 | 3 | 3 | 4 | 4 | 26/35 | 淘汰：一般評審手邊不易準備多協議 LP 地址驗證，展示張力較窄 |
| 4 | **ChronoCrypto** | Track 4: Freestyle | 將 Fear & Greed、BTC Dominance 與漲跌轉化為生成式氣象與聲景藝術 | 5 | 3 | 2 | 5 | 4 | 3 | 2 | 24/35 | 淘汰：缺乏日常實用性，不符評審「useful beats big」與工程架構重權重 |
| 5 | **TaxLens** | Track 2: Wallets & Bots | 跨鏈交易紀錄匯入與稅損收割（Tax-Loss Harvesting）建議器 | 3 | 4 | 4 | 3 | 3 | 3 | 4 | 24/35 | 淘汰：各地稅法規則複雜且視覺展示較平淡 |
| 6 | **MacroLens** | Track 1 / 3 | 新聞情緒與短線幣價波動關聯分析終端 | 4 | 4 | 3 | 4 | 4 | 3 | 3 | 25/35 | 淘汰：單一維度功能偏窄，改將其核心能力整合為 **AegisMCP** 的「News Catalyst Scanner」模組 |

---

## 3. 最終拍板專案：`AegisMCP`

### 3.1 產品定位與核心價值
- **產品名稱**：**AegisMCP**
- **副標**：*Autonomous Multi-Chain Risk, Stress-Test & Rebalance Agent — Built with CoinStats API*
- **解決的核心痛點**：
  加密資產持有者與 Web3 投資團隊的資金普遍分散在 Ethereum、Arbitrum、Base、Solana、Bitcoin 等多條鏈上。傳統資產追蹤器只回答「**我現在有多少錢**」，卻無法回答攸關生死的 3 個問題：
  1. **抗壓脆弱度**：如果 BTC 閃崩 -30%、BTC.D 飆升吸乾山寨幣、或單一公鏈發生流動性衝擊，我的跨鏈總資產會回撤多少？95% 風險值（VaR）與集中度（HHI）有多危險？
  2. **宏觀與新聞盲區**：目前市場處於 Extreme Fear 還是 Extreme Greed？BTC Rainbow Chart 在哪個估值區間？剛爆發的加密新聞對我手中哪幾個倉位有直接衝擊？
  3. **可執行行動**：既然有風險，我該**具體賣出哪些超配高波動幣種、轉進哪些防禦性／核心資產**，調整後的健康分數與最大回撤會改善多少？

### 3.2 目標受眾
1. **跨鏈活躍投資人與 DeFi 用戶**：同時在 EVM、Solana、BTC 持有資產，需要一鍵壓力測試與再平衡計畫。
2. **AI Agent 開發者（Claude Desktop / Cursor / Codex 使用者）**：希望直接安裝具備量化風險計算與再平衡工具的 CoinStats MCP Server，讓自家 AI 助理擁有「投資風控大腦」。
3. **小型加密基金與 DAO Treasury 管理者**：需要定期對金庫進行風險健檢與情境模擬。

### 3.3 最大特色與競品差異（為何不是普通聊天機器人或一般儀表板）
1. **量化壓力測試引擎 × 自主 Agent 雙核心**：不是把幣價塞進 LLM 聊天框，而是將真實 CoinStats 多鏈持倉、歷史波動率、相關性係數、Fear & Greed、BTC Dominance 與新聞事件輸入**確定性量化風控與再平衡引擎**，並透過多步驟 Agent Pipeline 執行分析。
2. **可視化 MCP Tool-Call Protocol Inspector**：評審在網頁點擊「Run Aegis Risk Agent」時，可即時看見 Agent 依序呼叫每一支 MCP Tool（如 `coinstats_get_wallet_balances`、`coinstats_get_fear_and_greed`、`coinstats_get_btc_dominance`、`coinstats_get_news`、`aegis_compute_stress_matrix`、`aegis_synthesize_rebalance_plan`），完整呈現 JSON-RPC 請求/回應摘要、資料來源（Live CoinStats API 或標示清楚的 Demo Snapshot）與毫秒級延遲。
3. **Before vs. After 一鍵模擬套用**：Agent 產出精確的「目標配比與賣/買轉換步驟清單」後，評審可一鍵點擊 **Simulate Rebalance**，親眼看到**風險健康分（如 48 → 84）**、**壓力回撤（如 -41.8% → -22.4%）**與**資產相關性風險**即時改善的視覺對比！
4. **真材實料可獨立運行的 CoinStats MCP Server (`mcp-server/`)**：除了網頁工作台，本 Repo 還內建標準 `@modelcontextprotocol/sdk` MCP Server，支援 stdio 模式直連 Claude Desktop / Cursor，並於網頁提供一鍵複製設定檔（同時整合官方 Hosted MCP `https://mcp.coinstats.app/mcp` 指引）。

---

## 4. 評審得分對齊分析

| 評審維度 | 對應設計與得分亮點 |
|---|---|
| **50% AI-Assisted Review：Verified CoinStats API Usage** | 後端實作完整的 typed `CoinStatsClient`，覆蓋 **9 支真實 Open API v1 端點**：`/coins`、`/coins/{coinId}/charts`、`/wallet/blockchains`、`/wallet/balances`、`/wallet/balance`、`/wallet/transactions`、`/insights/fear-and-greed`、`/insights/btc-dominance`、`/insights/rainbow-chart/{coinId}`、`/news`、`/markets`。支援 `.env` (`COINSTATS_API_KEY`) 與網頁即時輸入 Key 驗證，並提供 API Telemetry 稽核紀錄。 |
| **50% AI-Assisted Review：Code Quality & Architecture** | 採用 Next.js App Router + TypeScript Strict Mode + 模組化 `lib/coinstats/`、`lib/risk-engine/`、`lib/agent/`、`mcp-server/` 分層架構，包含自動化單元測試（Vitest）驗證風險演算法與 API Client 錯誤處理（401 / 429 Exponential Backoff / Schema Normalization）。 |
| **50% CoinStats Team Review：Technical Difficulty & Creativity** | 將「多鏈持倉聚合＋歷史波動率估算＋相關性壓力測試＋新聞催化劑比對＋MCP Agent 自主再平衡」整合進單一高密度卻極度清晰的專業工作台，並附帶可獨立執行的 MCP Server。 |
| **50% CoinStats Team Review：Utility ("Useful beats big")** | 每個按鈕與滑桿都直接產出可操作洞見：輸入錢包地址或選取預設投資組合 → 拖曳市場衝擊情境 → 執行 Agent → 一鍵模擬再平衡 → 匯出 Markdown 執行計畫或 MCP Config，60 秒內完成端到端閉環。 |

---

## 5. 技術選型與系統架構

### 5.1 技術棧
- **Frontend & BFF Server**：**Next.js 15 (App Router) + React 19 + TypeScript**（單一命令啟動，後端 Route Handlers 安全代理 CoinStats API，絕不將 `.env` API Key 暴露於瀏覽器前端 bundle）。
- **Styling & Visual System**：Tailwind CSS v4 + 自訂設計 Token（**Swiss Quantitative Desk Light Theme**，冷白工程紙背景 `#F6F8FB`、深海藍墨字 `#0F1B2D`、精準鈷藍 `#1D4ED8`、避險青綠 `#0D9488`、警示琥珀 `#D97706`、回撤緋紅 `#DC2626`，搭配深色 `#0E1726` MCP Protocol Console；字體 `Plus Jakarta Sans` + `JetBrains Mono`）。
- **Data Visualization**：自研高精準 SVG 互動圖表（風險健康儀表盤、壓力測試 Before/After Equity Curve 瀑布與情境比較圖、多鏈與資產權重視覺分佈條、Fear & Greed / BTC Dominance 宏觀指標組），零過重依賴且於 1080p 渲染極致銳利。
- **Standalone MCP Server**：`mcp-server/`（TypeScript + `@modelcontextprotocol/sdk`），實作標準 MCP Tools 並複用 CoinStats API 與量化風控邏輯。
- **Testing & QA**：Vitest（風險引擎與 API normalization 測試）＋ TypeScript 嚴格檢查 ＋ ESLint ＋ 真實瀏覽器（Playwright）全流程實測。

### 5.2 系統架構圖

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    AegisMCP Web Workbench (Next.js)                     │
│  [Wallet X-Ray] [Stress-Test Lab] [Agent & MCP Trace] [Rebalance Diff]  │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTP JSON (/api/*) + optional x-coinstats-key
┌───────────────────────────────▼─────────────────────────────────────────┐
│                Next.js API Route Layer (Server Proxy)                   │
│  /api/portfolio   /api/market-pulse   /api/agent/run   /api/health      │
│  ┌─────────────────────┐  ┌──────────────────────┐  ┌────────────────┐  │
│  │  CoinStatsClient    │  │  Quant Risk Engine   │  │ Rebalance      │  │
│  │  (Retry + Telemetry)│  │  (VaR, HHI, Shocks)  │  │ Agent Pipeline │  │
│  └──────────┬──────────┘  └──────────────────────┘  └────────────────┘  │
└─────────────┼───────────────────────────────────────────────────────────┘
              │ X-API-KEY (Live Mode) / Explicit Demo Snapshot Fallback
              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│         CoinStats Open API v1 (https://openapiv1.coinstats.app)         │
│  /coins  /coins/{id}/charts  /wallet/balances  /wallet/blockchains      │
│  /wallet/transactions  /insights/fear-and-greed  /insights/btc-dominance│
│  /insights/rainbow-chart/{id}  /news  /markets                          │
└─────────────────────────────────────────────────────────────────────────┘
              ▲
              │ Same CoinStats API Key / OAuth Hosted MCP
┌─────────────┴───────────────────────────────────────────────────────────┐
│        Standalone AegisMCP Server (mcp-server/src/index.ts)             │
│  Exposes 6 MCP tools over stdio for Claude Desktop, Cursor & Codex      │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 6. 功能規劃與開發優先順序

### MVP 必做功能（P0 — 全部實作並實測）
1. **Live CoinStats API Connector & Telemetry Drawer**：支援透過 `.env` 或 UI 抽屜輸入真實 `X-API-KEY`，即時測試連線、切換 `Live CoinStats API` / `Demo Snapshot`（明確標示來源），並檢視所有近期 API 呼叫紀錄（Endpoint、HTTP Status、Latency ms、Data Mode）。
2. **Multi-Chain Wallet X-Ray**：支援輸入任意 EVM / Solana / BTC 地址（含鏈別選擇），亦提供 3 組逼真情境預設（*DeFi High-Beta Degen*、*Cross-Chain Treasury*、*BTC/ETH Core Builder*）讓評審一鍵載入；即時呈現總資產淨值、多鏈分佈、24h/7d 變動、HHI 集中度、預估年化波動率與 Beta。
3. **Interactive Market Pulse Strip**：整合 CoinStats `/markets`、`/insights/fear-and-greed`、`/insights/btc-dominance`、`/insights/rainbow-chart/bitcoin` 與 `/news`，提供宏觀風控脈絡與持倉相關新聞催化劑標籤（Bullish / Bearish / Neutral Risk Tag）。
4. **Quantitative Stress-Test Lab**：提供 4 種一鍵市場衝擊劇本（*BTC -30% Flash Crash*、*Altcoin Liquidity Crunch*、*Stablecoin Depeg Event*、*Macro Risk-On Rotation*）＋可微調的 **BTC Shock / Altcoin Beta Multiplier / Stablecoin Haircut** 滑桿，即時計算 **Portfolio Drawdown (%)**、**Dollar Loss ($)**、**95% 30-Day VaR**、**各幣種虧損瀑布圖**與 **Risk Health Score (0–100)**。
5. **Autonomous Rebalance Agent & Live MCP Protocol Trace**：選擇風險偏好（*Capital Preservation* / *Balanced Growth* / *Asymmetric Alpha*），點擊執行後逐階段展示 MCP Tool 呼叫軌跡、JSON Payload 預覽、宏觀風險診斷、目標配比對比表與具體轉換清單（Sell / Buy USD 與預計降低之回撤）。
6. **One-Click "Simulate Rebalance" Before/After Comparison**：套用 Agent 建議後，整個壓力測試曲線、Risk Health Score、HHI 集中度與 VaR 立即切換為 Before vs. After 對照視圖，並可一鍵匯出 Markdown 報告。

### 加分功能（P1 — 本次一併實作）
7. **Standalone CoinStats MCP Server (`mcp-server/`) + One-Click IDE Config Exporter**：內建可編譯執行的 MCP Server 原始碼，並在網頁提供 **MCP Setup Modal**（支援 Claude Desktop、Cursor 及 CoinStats Hosted MCP `https://mcp.coinstats.app/mcp` 一鍵複製 JSON 設定）。
8. **Built with CoinStats API 合規 README + 測試套件**：完整英文 `README.md`（含官方規定 Badge、架構圖、API 端點清單、快速啟動與 MCP Server 使用指南）與 Vitest 單元測試。

---

## 7. 最終展示最佳操作動線（目標 105–115 秒影片）

1. **0:00–0:14（Hook 與品牌定位）**：首屏呈現 **AegisMCP** 清晰視覺與價值主張——指出多鏈投資人看不見「組合斷裂點」的痛點，展示頂部即時宏觀條（Fear & Greed、BTC Dominance、Rainbow Band）與 CoinStats API 串接狀態。
2. **0:14–0:34（Multi-Chain Wallet X-Ray）**：切換高風險多鏈投資組合（或輸入 EVM/Solana 錢包地址），立即展現 5 條鏈資產聚合、高集中度（HHI）警示與 CoinStats 新聞催化劑掃描。
3. **0:34–0:55（Interactive Stress-Test Lab）**：點擊 **BTC -30% Flash Crash** 情境並微調 Altcoin Shock 滑桿，即時看見總淨值衝擊瀑布圖、95% VaR 飆升與 Risk Health Score 掉進紅區。
4. **0:55–1:22（Autonomous Rebalance Agent + MCP Trace）**：切換風險目標為 **Balanced Growth**，點擊 **Run Rebalance Agent**；實時展示深色 MCP Protocol Inspector 依序呼叫 6 支 CoinStats / Aegis 工具與 JSON-RPC 結果，產出具體賣買再平衡清單。
5. **1:22–1:42（Before vs. After 模擬對比＋MCP Server 匯出）**：點擊 **Simulate Rebalance**，直觀見證 Risk Health Score 大幅提升、壓力回撤砍半；點開 **MCP Integration & API Telemetry** 展示真實 CoinStats 端點追蹤與 Claude/Cursor MCP Config 匯出。
6. **1:42–1:55（總結與品牌收尾）**：總結 AegisMCP 如何以 CoinStats Open API v1 + MCP 打造真正實用的多鏈風控與再平衡大腦，收束於乾淨品牌畫面。
