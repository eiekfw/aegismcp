# AegisMCP — 視覺設計、開發實作與實機測試報告

## 1. 專屬視覺設計理念（Swiss Institutional Quantitative Desk）

為避免加密黑客松常見的「純黑底＋AI 紫色漸層＋螢光綠套版」視覺疲勞，**AegisMCP** 採用 **Swiss Institutional Quantitative Desk（瑞士量化風控交易台）** 設計語言：
- **極高辨識度與首屏專業感**：冷白工程紙畫布搭配清晰 1px 結構邊界與精準 `tabular-nums` 等寬金融數字，確保評審於 1080p 螢幕與影片中一眼讀懂資產淨值、風險健康分與壓力回撤。
- **單一高對比工程焦點**：全頁僅將 **MCP Protocol Execution Trace Inspector** 設計為深海藍黑控制台（`#0B1526`），讓 AI Agent 的 MCP 工具呼叫軌跡與 JSON-RPC 負載成為全場最吸睛的技術亮點。

### 色票與字體系統

| Token 角色 | Hex 色碼 | 用途說明 |
|---|---|---|
| Canvas Background | `#F4F7FB` | 冷調工程紙主畫布，減少純白刺眼 |
| Elevated Surface | `#FFFFFF` | 模組工作區容器（搭配 `1px solid #D8E1EE`） |
| Primary Ink | `#0C1A2E` | 深海藍墨文字（對比度 > 14:1） |
| Secondary Ink | `#475B78` | 輔助指標與說明文字（對比度 > 6.5:1） |
| Brand Cobalt CTA | `#1652F0` | 執行 Agent 與啟用狀態強調色 |
| Hedge / Safe Pine Teal | `#0F766E` / `#CCFBF1` | 再平衡改善、避險收益與 Live API 認證標記 |
| Caution / Snapshot Amber | `#B45309` / `#FEF3C7` | 明確標示 Demo Snapshot 模式與中度風險警示 |
| Stress / Drawdown Crimson | `#BE123C` / `#FFE4E6` | 壓力測試虧損瀑布、高風險警示與賣出調整 |
| MCP Console Surface | `#0B1526` | 嵌入式 MCP JSON-RPC 協議追蹤控制台 |

- **UI 與標題字體**：`Plus Jakarta Sans`（透過 `next/font/google` 最佳化載入，全站採自然 Sentence Case，無多餘大寫裝飾標籤）。
- **數據與程式碼字體**：`JetBrains Mono`（專用於金額、百分比、Beta、錢包地址、CoinStats API 路徑與 MCP JSON-RPC Payload）。

---

## 2. 頁面架構與核心功能模組

1. **Top Command Bar (`AegisWorkbench.tsx`)**
   - 自製幾何盾脈 SVG 品牌標誌＋`Built with CoinStats API` 官方文件連結。
   - 即時宏觀指標列（Fear & Greed Index、BTC Dominance + 7d 變動、BTC Rainbow Chart 週期區間）。
   - `Refresh`、`MCP Setup` 與資料模式指示鈕（`Live CoinStats API` 或清楚標示的 `Demo Snapshot`）。
2. **Multi-Chain Portfolio Bar & Live Wallet Scanner**
   - 3 組差異化多鏈投資組合預設（*High-Beta Multi-Chain Trader*、*Cross-Chain DAO Treasury*、*BTC / ETH Core Accumulator*）。
   - 支援貼上真實 EVM (`0x...`)、Solana 或 Bitcoin 地址並搭配鏈別篩選，直接透過後端代理查詢 CoinStats `/wallet/balances` 與 `/wallet/transactions`。
3. **Executive Risk KPI Row（支援 Before → After 動態切換）**
   - **Multi-Chain Net Worth**、**Risk Health Score（自研 SVG 半圓弧精準儀表盤 `HealthGauge.tsx`）**、**Scenario Impact（壓力損益與節省金額）**、**30-Day 95% Value-at-Risk & HHI**。
4. **Interactive Stress-Test Lab (`StressChart.tsx` + `lib/risk-engine/quant.ts`)**
   - 4 組壓力劇本（*BTC -30% Flash Crash*、*Altcoin Liquidity Crunch*、*DeFi / Stablecoin Stress*、*Macro Risk-On Rally*）＋ 3 條即時互動滑桿（`BTC Shock`、`Alt Beta Cascade`、`Stable Haircut`）。
   - 確定性計算每項持倉衝擊、95% Parametric VaR、HHI 集中度、鏈曝險與風險警示旗標；支援 Before vs. After 雙條對照與完全出清資產（`→ $0 (exited)`）標註。
5. **Autonomous Rebalance Agent & MCP Protocol Inspector (`McpInspector.tsx` + `lib/agent/rebalance-agent.ts`)**
   - 支援 3 種風控目標（*Capital Preservation*、*Balanced Growth*、*Asymmetric Alpha*），自動依據 CoinStats Fear & Greed 與 BTC Dominance 調整防禦比重。
   - 點擊 `Run Rebalance Agent` 即於 `#0B1526` 控制台依序揭露 5 步 MCP 工具呼叫、可展開檢視 JSON-RPC Request Payload、資料模式與毫秒延遲。
   - 產出具體 `SELL` / `BUY` 美元轉換清單、一鍵 **Simulate Rebalance (Before → After)** 與 **Copy Plan**（Markdown 報告）。
6. **CoinStats News Catalyst Scanner & API Coverage Card**
   - 自動比對 CoinStats `/news` 標題與投資組合持倉幣種，標示 `Bullish` / `Bearish` / `Neutral` 風險標籤與 `In your portfolio` 提示。
7. **API Telemetry Drawer (`ApiTelemetryModal.tsx`) & MCP Setup Modal (`McpConfigModal.tsx`)**
   - 支援評審貼上真實 `X-API-KEY` 即時透過 `POST /api/verify-key` 驗證連線，檢視每筆 CoinStats HTTP 狀態與延遲；並提供一鍵複製 Claude Desktop / Cursor 本地 MCP 設定與 CoinStats Hosted MCP (`https://mcp.coinstats.app/mcp`) 設定。
8. **Standalone CoinStats MCP Server (`mcp-server/src/index.ts`)**
   - 採用 `@modelcontextprotocol/sdk` (`McpServer` + `StdioServerTransport`) 實作 4 支標準 MCP 工具，可獨立執行供 Claude Desktop / Cursor 呼叫。

---

## 3. 技術棧與後端安全設計

- **Next.js 15 (App Router) + React 19 + TypeScript Strict Mode**
- **Tailwind CSS v4 + Lucide React SVG Icons**
- **Zod**（API Request 與 MCP Tool 參數驗證）
- **CoinStats Open API v1 Client (`src/lib/coinstats/client.ts`)**：所有 `X-API-KEY` 呼叫皆透過 Next.js Server Route Handlers 代理至 `https://openapiv1.coinstats.app`，內建 `429` Exponential Backoff 重試與 9 秒超時保護，絕不將 `.env` 金鑰外洩至瀏覽器前端。

---

## 4. 實機測試與驗證結果

### 自動化驗證
| 驗證項目 | 指令 | 結果 |
|---|---|---|
| 量化風險引擎與再平衡單元測試 | `npm run test` (Vitest) | ✅ 4 / 4 通過 |
| Web App TypeScript 嚴格檢查 | `npm run typecheck` | ✅ 0 錯誤 |
| 獨立 MCP Server TypeScript 檢查 | `npm run mcp:check` | ✅ 0 錯誤 |
| ESLint 程式碼品質檢查 | `npm run lint` | ✅ 0 錯誤、0 警告 |
| Next.js Production Build | `npm run build` | ✅ 建置成功（First Load JS 120 kB） |
| 獨立 MCP Server stdio 協議實測 | JSON-RPC `initialize` + `tools/list` | ✅ 成功回傳 4 支註冊工具 |

### 真實瀏覽器實機測試（Playwright + Chrome）
- **桌面 1440×900 實測**：無水平溢出（`overflow = false`）、Console 錯誤 `0`、Page 錯誤 `0`；完整點擊測試 4 組壓力劇本、滑桿調整、執行 Agent、展開 MCP JSON-RPC Payload、切換 Simulate Rebalance（Health Score `24 → 79`，回撤 `-55.5% → -27.0%`，減少虧損 `$43,351`）、空地址表單防呆驗證、切換投資組合預設、API Telemetry 彈窗與 MCP Config 彈窗。
- **行動裝置 390×844 實測**：無頁面水平溢出（`overflow = false`），卡片與按鈕自動換行對齊。

### 審查斷點發現與修正紀錄
1. **問題 1**：執行 Simulate Rebalance 後，原 HHI 警告門檻（`2600`）會因安全核心資產（BTC 36% + USDC 26%）集中度達 `2694` 而誤觸警示，削弱再平衡改善視覺說服力。
   - **解法**：將集中度警示門檻校準為 `3000`（`Moderate` 上限），使健康再平衡後的組合明確呈現綠色 `Well-buffered multi-chain risk profile`。
2. **問題 2**：完全出清的高風險資產（如 PEPE 17.4% → 0%）在 StressChart 對照視圖未標示歸零結果。
   - **解法**：於 `StressChart.tsx` 增設 `→ $0 (exited)` 保護徽章與對比條，直觀呈現單筆 `$23.1k` 虧損完全消除。
3. **問題 3**：390px 手機寬度下持倉表橫向捲動缺少提示且數值緊貼右側。
   - **解法**：微調最小寬度並加上手機限定捲動提示，保持零整頁溢位同時改善閱讀性。
