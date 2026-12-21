# AegisMCP — Autonomous Multi-Chain Risk, Stress-Test & Rebalance Agent

[![Built with CoinStats API](https://img.shields.io/badge/Built%20with-CoinStats%20API-1652F0?style=for-the-badge)](https://coinstats.app/api-docs/)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-0F766E?style=for-the-badge)](https://aegismcp-gamma.vercel.app)
[![Demo Video](https://img.shields.io/badge/Demo%20Video-YouTube-BE123C?style=for-the-badge)](https://youtu.be/BW_N__KAP_A)
[![Track](https://img.shields.io/badge/Track-AI%20%26%20MCP%20Agents-0F766E?style=for-the-badge)](https://coinstats.app/api/hackathon/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0C1A2E?style=for-the-badge)](https://www.typescriptlang.org/)

> **Live Demo**: https://aegismcp-gamma.vercel.app  
> **Demo Video (1m50s)**: https://youtu.be/BW_N__KAP_A  
> **Hackathon Track**: Track 1 — **AI & MCP Agents (Advanced)** | **CoinStats API Hackathon 2027**

**AegisMCP** is an autonomous multi-chain portfolio stress-testing, macro sentiment analysis, and rebalancing workbench—paired with a standalone **Model Context Protocol (MCP) Server**—built natively on top of the **CoinStats Open API v1**.

> **Hackathon Track**: Track 1 — **AI & MCP Agents (Advanced)** | **CoinStats API Hackathon 2027**

---

## Why AegisMCP?

Most crypto portfolio trackers stop at *"What is my net worth right now?"* They cannot tell an investor what breaks during a **-30% BTC flash crash**, an **altcoin liquidity crunch**, or a **stablecoin depeg**—nor do they translate CoinStats macro indicators and breaking news into an executable rebalancing plan.

**AegisMCP solves this in one closed loop:**
1. **Multi-Chain Wallet X-Ray** — Unifies EVM (Ethereum, Arbitrum, Base), Solana, and Bitcoin holdings via CoinStats `/wallet/balances` & `/wallet/transactions`, computing Herfindahl-Hirschman Index (HHI) concentration, weighted beta, and chain exposure.
2. **Interactive Quantitative Stress-Test Lab** — Stress-test any portfolio across 4 crash/rotation scenarios or live custom sliders (`BTC Shock %`, `Alt Beta Cascade`, `Stable Haircut %`), calculating real-time **30-day 95% Parametric VaR**, **Asset P&L Waterfall**, and **Risk Health Score (0–100)**.
3. **Autonomous Rebalance Agent + MCP Protocol Inspector** — Executes a 5-step MCP tool trace combining CoinStats Fear & Greed, BTC Dominance, BTC Rainbow Chart band, and live News Catalysts to produce concrete `SELL` / `BUY` swap orders.
4. **One-Click Before → After Simulation** — Toggle **Simulate Rebalance** to watch Risk Health Score, stressed drawdown, and VaR improve side-by-side, then export the plan as Markdown.
5. **Standalone CoinStats MCP Server (`mcp-server/`)** — Plug AegisMCP directly into **Claude Desktop** or **Cursor** via stdio, alongside CoinStats' official hosted MCP (`https://mcp.coinstats.app/mcp`).

---

## CoinStats Open API v1 Endpoints Integrated

All live calls are proxied securely through Next.js Route Handlers (`src/lib/coinstats/client.ts`) using the `X-API-KEY` header against `https://openapiv1.coinstats.app`, with exponential backoff on `429` responses and full HTTP latency telemetry:

| Endpoint | Usage in AegisMCP |
|---|---|
| `GET /wallet/balances` & `/wallet/balance` | Multi-chain token balances across 120+ blockchains |
| `GET /wallet/transactions` | Recent multi-chain wallet activity feed |
| `GET /wallet/blockchains` | Supported network registry metadata |
| `GET /coins` | Top asset pricing, 24h/7d momentum, market cap & volume |
| `GET /coins/{coinId}/charts` | Historical price series helper |
| `GET /insights/fear-and-greed` | Macro sentiment tilt for rebalance defensive weighting |
| `GET /insights/btc-dominance` | Altcoin rotation & BTC core allocation calibration |
| `GET /insights/rainbow-chart/bitcoin` | Bitcoin cycle valuation band context |
| `GET /markets` | Global market cap, 24h volume & key health verification |
| `GET /news` | Live crypto news catalyst matching against held assets |

> **Honest Data Mode Transparency**: If no `COINSTATS_API_KEY` is provided, AegisMCP runs in a clearly labeled **Demo Snapshot** mode so judges can explore every workflow immediately. Paste any CoinStats API key into the top-right **API Connector** drawer (or `.env.local`) to switch instantly to **Live CoinStats API** calls with real HTTP telemetry.

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Your CoinStats API Key (Optional for Demo Snapshot, Required for Live Mode)
```bash
cp .env.example .env.local
# Edit .env.local and set:
# COINSTATS_API_KEY=your_key_from_openapi_coinstats_app
```

### 3. Run the Web Workbench
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### 4. Run Tests, Typecheck & Production Build
```bash
npm run test
npm run typecheck
npm run mcp:check
npm run build
```

---

## Running the Standalone AegisMCP Server (Claude Desktop / Cursor)

AegisMCP includes a runnable stdio MCP server in [`mcp-server/src/index.ts`](./mcp-server/src/index.ts) built with `@modelcontextprotocol/sdk`.

### Start Locally
```bash
COINSTATS_API_KEY=your_key npm run mcp:dev
```

### Claude Desktop / Cursor MCP Config
```json
{
  "mcpServers": {
    "aegismcp-coinstats": {
      "command": "npx",
      "args": ["tsx", "mcp-server/src/index.ts"],
      "env": {
        "COINSTATS_API_KEY": "<YOUR_COINSTATS_API_KEY>"
      }
    }
  }
}
```

### Exposed MCP Tools
- `coinstats_market_pulse` — Live CoinStats Fear & Greed, BTC Dominance, Rainbow Chart & top coins.
- `coinstats_wallet_xray` — Multi-chain EVM/Solana/BTC wallet balance scan.
- `aegis_stress_test_portfolio` — Deterministic crash drawdown, 95% VaR, HHI & Risk Health Score.
- `aegis_generate_rebalance_plan` — Full macro-calibrated rebalance plan & Markdown execution report.

---

## Project Structure

```text
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── agent/run/route.ts      # Rebalance Agent & MCP Trace API
│   │   │   ├── market-pulse/route.ts   # CoinStats Macro Insights + News Proxy
│   │   │   ├── portfolio/route.ts      # CoinStats Multi-Chain Wallet Proxy
│   │   │   └── verify-key/route.ts     # Live CoinStats API Key Verifier
│   │   ├── globals.css                 # Swiss Quant Desk Design Tokens
│   │   ├── layout.tsx                  # Typography & Metadata
│   │   └── page.tsx                    # SSR Entry Page
│   ├── components/                     # Workbench, Gauges, Stress Chart, MCP Console & Modals
│   └── lib/
│       ├── agent/rebalance-agent.ts    # Autonomous Rebalance Optimizer & Trace Builder
│       ├── coinstats/client.ts         # Typed CoinStats Open API v1 Client + Telemetry
│       ├── coinstats/demo-data.ts      # Clearly-Labeled Demo Snapshot Personas
│       └── risk-engine/quant.ts        # Deterministic VaR, HHI & Stress-Test Engine
├── mcp-server/src/index.ts             # Standalone @modelcontextprotocol/sdk Server
├── docs/                               # Proposal & Design/Development Reports
└── submission/                         # Demo Video, Cover, Subtitles, Script & QA Report
```

---

## License
MIT
