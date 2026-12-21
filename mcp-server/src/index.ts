#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  fetchMarketPulse,
  fetchWalletPortfolio,
  resolveApiKey,
} from "../../src/lib/coinstats/client";
import { computeStressTest, STRESS_SCENARIOS } from "../../src/lib/risk-engine/quant";
import { runRebalanceAgent } from "../../src/lib/agent/rebalance-agent";

const server = new McpServer({
  name: "aegismcp-coinstats-agent",
  version: "1.0.0",
});

server.tool(
  "coinstats_market_pulse",
  "Fetch live CoinStats macro insights (Fear & Greed Index, BTC Dominance, BTC Rainbow Chart band, global market cap, and top coins).",
  {},
  async () => {
    const apiKey = resolveApiKey();
    const pulse = await fetchMarketPulse(apiKey);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              mode: pulse.mode,
              fearAndGreed: pulse.fearAndGreed,
              btcDominance: pulse.btcDominance,
              rainbowChart: pulse.rainbowChart,
              globalMarket: pulse.globalMarket,
              topCoins: pulse.topCoins.slice(0, 6),
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  "coinstats_wallet_xray",
  "Scan a multi-chain wallet address (EVM, Solana, Bitcoin) via CoinStats Open API v1 or inspect a preset portfolio snapshot.",
  {
    address: z.string().optional().describe("Wallet address (0x..., Solana pubkey, or BTC address)"),
    connectionId: z
      .string()
      .optional()
      .describe("Optional chain filter such as ethereum, arbitrum, base, solana, bitcoin"),
    presetId: z
      .enum(["defi-degen", "dao-treasury", "core-builder"])
      .optional()
      .describe("Demo preset if no live wallet address or API key is supplied"),
  },
  async ({ address, connectionId, presetId }) => {
    const apiKey = resolveApiKey();
    const portfolio = await fetchWalletPortfolio({
      apiKey,
      address,
      connectionId,
      presetId,
    });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              mode: portfolio.mode,
              label: portfolio.label,
              address: portfolio.address,
              totalValueUsd: portfolio.totalValueUsd,
              chainsScanned: portfolio.chainsScanned,
              assets: portfolio.assets,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  "aegis_stress_test_portfolio",
  "Run a deterministic multi-chain crash & beta-shock stress test (VaR 95%, HHI concentration, Risk Health Score 0-100).",
  {
    address: z.string().optional(),
    presetId: z.enum(["defi-degen", "dao-treasury", "core-builder"]).optional(),
    scenarioId: z
      .enum(["btc-crash-30", "alt-crunch", "stable-depeg", "risk-on-rotation"])
      .default("btc-crash-30"),
  },
  async ({ address, presetId, scenarioId }) => {
    const apiKey = resolveApiKey();
    const [portfolio, pulse] = await Promise.all([
      fetchWalletPortfolio({ apiKey, address, presetId }),
      fetchMarketPulse(apiKey),
    ]);
    const scenario =
      STRESS_SCENARIOS.find((s) => s.id === scenarioId) ?? STRESS_SCENARIOS[0];
    const stress = computeStressTest(
      portfolio.assets,
      scenario,
      pulse.fearAndGreed.value
    );
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              mode: portfolio.mode,
              scenario: scenario.name,
              healthScore: stress.healthScore,
              healthGrade: stress.healthGrade,
              totalBeforeUsd: stress.totalBeforeUsd,
              totalAfterUsd: stress.totalAfterUsd,
              totalDrawdownPct: stress.totalDrawdownPct,
              var95Usd: stress.var95Usd,
              hhiNormalized: stress.hhiNormalized,
              weightedBeta: stress.weightedBeta,
              riskFlags: stress.riskFlags,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  "aegis_generate_rebalance_plan",
  "Execute the full AegisMCP autonomous rebalancing agent calibrated to CoinStats Fear & Greed, BTC Dominance, news catalysts, and user risk mandate.",
  {
    address: z.string().optional(),
    presetId: z.enum(["defi-degen", "dao-treasury", "core-builder"]).optional(),
    riskProfile: z.enum(["preservation", "balanced", "alpha"]).default("balanced"),
    scenarioId: z
      .enum(["btc-crash-30", "alt-crunch", "stable-depeg", "risk-on-rotation"])
      .default("btc-crash-30"),
  },
  async ({ address, presetId, riskProfile, scenarioId }) => {
    const apiKey = resolveApiKey();
    const [portfolio, marketPulse] = await Promise.all([
      fetchWalletPortfolio({ apiKey, address, presetId }),
      fetchMarketPulse(apiKey),
    ]);
    const scenario =
      STRESS_SCENARIOS.find((s) => s.id === scenarioId) ?? STRESS_SCENARIOS[0];
    const result = runRebalanceAgent({
      portfolio,
      marketPulse,
      scenario,
      riskProfile,
    });
    return {
      content: [
        {
          type: "text",
          text: result.markdownReport,
        },
      ],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("AegisMCP Server fatal error:", err);
  process.exit(1);
});
