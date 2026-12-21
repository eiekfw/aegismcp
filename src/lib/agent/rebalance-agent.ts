import {
  AgentRunResult,
  MarketPulseData,
  McpToolTraceStep,
  PortfolioAsset,
  PortfolioSnapshot,
  RebalanceOrder,
  RiskProfile,
  StressScenario,
} from "@/lib/types";
import { computeStressTest } from "@/lib/risk-engine/quant";

interface TargetBlueprint {
  btc: number;
  eth: number;
  stablecoin: number;
  l1Major: number;
  defiAlt: number;
  meme: number;
  label: string;
}

const PROFILE_BLUEPRINTS: Record<RiskProfile, TargetBlueprint> = {
  preservation: {
    btc: 32,
    eth: 18,
    stablecoin: 38,
    l1Major: 8,
    defiAlt: 4,
    meme: 0,
    label: "Capital Preservation",
  },
  balanced: {
    btc: 34,
    eth: 24,
    stablecoin: 22,
    l1Major: 12,
    defiAlt: 7,
    meme: 1,
    label: "Balanced Growth",
  },
  alpha: {
    btc: 28,
    eth: 24,
    stablecoin: 12,
    l1Major: 18,
    defiAlt: 15,
    meme: 3,
    label: "Asymmetric Alpha",
  },
};

function applyMacroTilt(
  base: TargetBlueprint,
  fearAndGreed: number,
  btcDominance: number
): TargetBlueprint {
  const tilted = { ...base };
  // In Greed (>70), shift 4% from high-beta alts/memes into stablecoin dry powder
  if (fearAndGreed >= 70) {
    const trimMeme = Math.min(tilted.meme, 1);
    const trimDefi = Math.min(tilted.defiAlt, 3);
    tilted.meme -= trimMeme;
    tilted.defiAlt -= trimDefi;
    tilted.stablecoin += trimMeme + trimDefi;
  } else if (fearAndGreed <= 30) {
    // In Fear (<=30), deploy 4% stablecoin into BTC/ETH core
    const deploy = Math.min(tilted.stablecoin, 4);
    tilted.stablecoin -= deploy;
    tilted.btc += deploy * 0.65;
    tilted.eth += deploy * 0.35;
  }

  // Rising BTC Dominance (>56%) favors BTC core over small-cap DeFi alts
  if (btcDominance >= 56 && tilted.defiAlt >= 2) {
    tilted.defiAlt -= 2;
    tilted.btc += 2;
  }

  return tilted;
}

function buildRebalancedAssets(
  currentAssets: PortfolioAsset[],
  totalUsd: number,
  targetBlueprint: TargetBlueprint,
  marketPulse: MarketPulseData
): { rebalancedAssets: PortfolioAsset[]; orders: RebalanceOrder[] } {
  const btcPrice =
    marketPulse.topCoins.find((c) => c.symbol === "BTC")?.priceUsd ?? 96400;
  const ethPrice =
    marketPulse.topCoins.find((c) => c.symbol === "ETH")?.priceUsd ?? 3420;

  // Ensure BTC, ETH, USDC exist as rebalance anchor instruments
  const working: PortfolioAsset[] = currentAssets.map((a) => ({ ...a }));
  const ensureCore = (
    symbol: string,
    coinId: string,
    name: string,
    chain: string,
    chainId: string,
    priceUsd: number,
    category: PortfolioAsset["category"],
    beta: number,
    annualVolPct: number,
    iconColor: string
  ) => {
    if (!working.some((a) => a.category === category)) {
      working.push({
        coinId,
        symbol,
        name,
        chain,
        chainId,
        amount: 0,
        priceUsd,
        valueUsd: 0,
        weightPct: 0,
        change24hPct: 0,
        change7dPct: 0,
        category,
        beta,
        annualVolPct,
        iconColor,
      });
    }
  };

  ensureCore("BTC", "bitcoin", "Bitcoin", "Bitcoin", "bitcoin", btcPrice, "btc", 1.0, 48, "#EA580C");
  ensureCore("ETH", "ethereum", "Ethereum", "Ethereum", "ethereum", ethPrice, "eth", 1.18, 62, "#4F46E5");
  ensureCore("USDC", "usd-coin", "USD Coin", "Base", "base", 1.0, "stablecoin", 0.02, 1.5, "#0369A1");

  // Distribute each category's target weight proportionally among existing assets in that bucket
  const categoryTargetMap: Record<PortfolioAsset["category"], number> = {
    btc: targetBlueprint.btc,
    eth: targetBlueprint.eth,
    stablecoin: targetBlueprint.stablecoin,
    "l1-major": targetBlueprint.l1Major,
    "defi-alt": targetBlueprint.defiAlt,
    "meme-high-beta": targetBlueprint.meme,
  };

  // Reallocate unused buckets (e.g., if portfolio has no l1-major or defi-alt) cleanly into BTC/ETH/USDC
  let leftoverWeight = 0;
  for (const cat of Object.keys(categoryTargetMap) as PortfolioAsset["category"][]) {
    const members = working.filter((a) => a.category === cat);
    if (members.length === 0) {
      leftoverWeight += categoryTargetMap[cat];
      categoryTargetMap[cat] = 0;
    }
  }
  if (leftoverWeight > 0) {
    categoryTargetMap.btc += leftoverWeight * 0.45;
    categoryTargetMap.eth += leftoverWeight * 0.35;
    categoryTargetMap.stablecoin += leftoverWeight * 0.2;
  }

  const targetWeights = new Map<string, number>();

  for (const cat of Object.keys(categoryTargetMap) as PortfolioAsset["category"][]) {
    const members = working.filter((a) => a.category === cat);
    if (members.length === 0) continue;
    const catTarget = categoryTargetMap[cat];
    const catCurrentUsd = members.reduce((s, a) => s + a.valueUsd, 0);

    for (const m of members) {
      const share =
        catCurrentUsd > 0 ? m.valueUsd / catCurrentUsd : 1 / members.length;
      targetWeights.set(`${m.coinId}:${m.chainId}`, Number((catTarget * share).toFixed(2)));
    }
  }

  // Normalize rounding drift to exactly 100%
  const weightSum = Array.from(targetWeights.values()).reduce((s, v) => s + v, 0);
  const usdcKey = working.find((a) => a.category === "stablecoin");
  if (usdcKey && Math.abs(100 - weightSum) > 0.01) {
    const k = `${usdcKey.coinId}:${usdcKey.chainId}`;
    targetWeights.set(k, Number(((targetWeights.get(k) ?? 0) + (100 - weightSum)).toFixed(2)));
  }

  const orders: RebalanceOrder[] = [];
  const rebalancedAssets: PortfolioAsset[] = [];

  for (const asset of working) {
    const key = `${asset.coinId}:${asset.chainId}`;
    const targetWeightPct = Math.max(0, targetWeights.get(key) ?? 0);
    const currentWeightPct =
      totalUsd > 0 ? Number(((asset.valueUsd / totalUsd) * 100).toFixed(2)) : 0;
    const deltaWeightPct = Number((targetWeightPct - currentWeightPct).toFixed(2));
    const targetUsd = Number(((totalUsd * targetWeightPct) / 100).toFixed(2));
    const deltaUsd = Number((targetUsd - asset.valueUsd).toFixed(2));

    const action: RebalanceOrder["action"] =
      Math.abs(deltaWeightPct) < 1.0 ? "HOLD" : deltaUsd < 0 ? "SELL" : "BUY";

    let rationale = "Within target band; keep position steady.";
    if (action === "SELL" && asset.category === "meme-high-beta") {
      rationale = "Trim extreme-beta meme volatility to protect downside tail risk.";
    } else if (action === "SELL" && asset.category === "defi-alt") {
      rationale = "Reduce single-altcoin drawdown amplification and unlock overhang.";
    } else if (action === "SELL" && asset.category === "l1-major") {
      rationale = "Lock partial L1 gains to compress correlated beta exposure.";
    } else if (action === "SELL") {
      rationale = "Re-center weight to improve portfolio HHI diversification.";
    } else if (action === "BUY" && asset.category === "stablecoin") {
      rationale = "Expand defensive USDC reserve for VaR reduction and dip liquidity.";
    } else if (action === "BUY" && asset.category === "btc") {
      rationale = "Strengthen lower-volatility BTC anchor while BTC Dominance trends higher.";
    } else if (action === "BUY" && asset.category === "eth") {
      rationale = "Rebuild liquid ETH core allocation across L1/L2 settlement.";
    } else if (action === "BUY") {
      rationale = "Bring position up to target risk-budget weight.";
    }

    orders.push({
      coinId: asset.coinId,
      symbol: asset.symbol,
      name: asset.name,
      chain: asset.chain,
      category: asset.category,
      action,
      currentWeightPct,
      targetWeightPct,
      deltaWeightPct,
      deltaUsd,
      rationale,
    });

    if (targetUsd > 1) {
      rebalancedAssets.push({
        ...asset,
        valueUsd: targetUsd,
        amount: asset.priceUsd > 0 ? Number((targetUsd / asset.priceUsd).toFixed(6)) : asset.amount,
        weightPct: targetWeightPct,
      });
    }
  }

  orders.sort((a, b) => Math.abs(b.deltaUsd) - Math.abs(a.deltaUsd));
  rebalancedAssets.sort((a, b) => b.valueUsd - a.valueUsd);

  return { rebalancedAssets, orders };
}

export function runRebalanceAgent(params: {
  portfolio: PortfolioSnapshot;
  marketPulse: MarketPulseData;
  scenario: StressScenario;
  riskProfile: RiskProfile;
}): AgentRunResult {
  const { portfolio, marketPulse, scenario, riskProfile } = params;
  const beforeStress = computeStressTest(
    portfolio.assets,
    scenario,
    marketPulse.fearAndGreed.value
  );

  const baseBlueprint = PROFILE_BLUEPRINTS[riskProfile];
  const tiltedBlueprint = applyMacroTilt(
    baseBlueprint,
    marketPulse.fearAndGreed.value,
    marketPulse.btcDominance.percentage
  );

  const { rebalancedAssets, orders } = buildRebalancedAssets(
    portfolio.assets,
    portfolio.totalValueUsd,
    tiltedBlueprint,
    marketPulse
  );

  const afterStress = computeStressTest(
    rebalancedAssets,
    scenario,
    marketPulse.fearAndGreed.value
  );

  const heldSymbols = new Set(portfolio.assets.map((a) => a.symbol.toUpperCase()));
  const matchedCatalysts = marketPulse.news.filter((n) =>
    n.relatedSymbols.some((s) => heldSymbols.has(s.toUpperCase()))
  );

  const projectedHealthGain = afterStress.healthScore - beforeStress.healthScore;
  const projectedDrawdownReductionPct = Number(
    (Math.abs(beforeStress.totalDrawdownPct) - Math.abs(afterStress.totalDrawdownPct)).toFixed(2)
  );

  const mode = portfolio.mode === "live" || marketPulse.mode === "live" ? "live" : "demo-snapshot";

  const macroDiagnosis = `Fear & Greed is ${marketPulse.fearAndGreed.value} (${marketPulse.fearAndGreed.classification}), BTC Dominance sits at ${marketPulse.btcDominance.percentage}% (${marketPulse.btcDominance.change7dPct >= 0 ? "+" : ""}${marketPulse.btcDominance.change7dPct}% 7d), and BTC Rainbow valuation is in "${marketPulse.rainbowChart.bandName}". ${
    marketPulse.fearAndGreed.value >= 70
      ? "Elevated sentiment favors trimming speculative beta and building defensive stablecoin reserves."
      : marketPulse.fearAndGreed.value <= 30
        ? "Fear regime favors deploying excess stables gradually into BTC/ETH core positions."
        : "Balanced macro regime supports disciplined single-asset risk caps."
  }`;

  const sellCount = orders.filter((o) => o.action === "SELL").length;
  const buyCount = orders.filter((o) => o.action === "BUY").length;

  const executiveSummary = `For the ${baseBlueprint.label} mandate under "${scenario.name}", AegisMCP recommends ${sellCount} trims and ${buyCount} core/defensive additions. Risk Health improves from ${beforeStress.healthScore}/100 (${beforeStress.healthGrade}) to ${afterStress.healthScore}/100 (${afterStress.healthGrade}), cutting stressed drawdown from ${beforeStress.totalDrawdownPct.toFixed(1)}% to ${afterStress.totalDrawdownPct.toFixed(1)}% and reducing 30-day 95% VaR by $${Math.max(0, beforeStress.var95Usd - afterStress.var95Usd).toLocaleString("en-US", { maximumFractionDigits: 0 })}.`;

  const trace: McpToolTraceStep[] = [
    {
      stepIndex: 1,
      toolName: "coinstats_get_wallet_balances",
      server: "coinstats-mcp",
      endpoint: "GET /wallet/balances",
      durationMs: portfolio.telemetry[0]?.latencyMs ?? 14,
      status: "ok",
      mode: portfolio.mode,
      requestPayload: {
        address: portfolio.address,
        chains: portfolio.chainsScanned,
      },
      responseSummary: `Aggregated ${portfolio.assets.length} positions totaling $${portfolio.totalValueUsd.toLocaleString("en-US")} across ${portfolio.chainsScanned.length} chains.`,
    },
    {
      stepIndex: 2,
      toolName: "coinstats_get_insights_macro",
      server: "coinstats-mcp",
      endpoint: "GET /insights/fear-and-greed + /btc-dominance + /rainbow-chart/bitcoin",
      durationMs: marketPulse.telemetry[0]?.latencyMs ?? 12,
      status: "ok",
      mode: marketPulse.mode,
      requestPayload: {
        coinId: "bitcoin",
        includeDominance: true,
        includeRainbowBand: true,
      },
      responseSummary: `F&G=${marketPulse.fearAndGreed.value} (${marketPulse.fearAndGreed.classification}) · BTC.D=${marketPulse.btcDominance.percentage}% · Band="${marketPulse.rainbowChart.bandName}"`,
    },
    {
      stepIndex: 3,
      toolName: "coinstats_get_news_catalysts",
      server: "coinstats-mcp",
      endpoint: "GET /news?limit=8",
      durationMs: marketPulse.telemetry[3]?.latencyMs ?? 11,
      status: "ok",
      mode: marketPulse.mode,
      requestPayload: {
        filterSymbols: Array.from(heldSymbols),
        limit: 8,
      },
      responseSummary: `Matched ${matchedCatalysts.length} portfolio-relevant headlines (${matchedCatalysts.filter((n) => n.sentiment === "bearish").length} bearish risk alerts).`,
    },
    {
      stepIndex: 4,
      toolName: "aegis_compute_stress_matrix",
      server: "aegis-quant-mcp",
      endpoint: "local://quant/stress-test",
      durationMs: 6,
      status: "ok",
      mode,
      requestPayload: {
        scenario: scenario.id,
        btcShockPct: scenario.btcShockPct,
        altBetaMultiplier: scenario.altBetaMultiplier,
      },
      responseSummary: `Baseline Health ${beforeStress.healthScore}/100 · Drawdown ${beforeStress.totalDrawdownPct.toFixed(1)}% · 95% VaR $${beforeStress.var95Usd.toLocaleString("en-US", { maximumFractionDigits: 0 })} · HHI ${beforeStress.hhiNormalized}.`,
    },
    {
      stepIndex: 5,
      toolName: "aegis_synthesize_rebalance_plan",
      server: "aegis-quant-mcp",
      endpoint: "local://agent/rebalance-optimizer",
      durationMs: 9,
      status: "ok",
      mode,
      requestPayload: {
        riskProfile,
        macroTiltApplied: true,
        targetBuckets: {
          btc: Number(tiltedBlueprint.btc.toFixed(1)),
          eth: Number(tiltedBlueprint.eth.toFixed(1)),
          stablecoin: Number(tiltedBlueprint.stablecoin.toFixed(1)),
        },
      },
      responseSummary: `Generated ${sellCount} SELL & ${buyCount} BUY orders · Projected Health ${afterStress.healthScore}/100 (+${projectedHealthGain} pts).`,
    },
  ];

  const orderLines = orders
    .filter((o) => o.action !== "HOLD")
    .map(
      (o) =>
        `| ${o.action} | ${o.symbol} (${o.chain}) | ${o.currentWeightPct.toFixed(1)}% | ${o.targetWeightPct.toFixed(1)}% | ${o.deltaUsd >= 0 ? "+" : "-"}$${Math.abs(o.deltaUsd).toLocaleString("en-US", { maximumFractionDigits: 0 })} | ${o.rationale} |`
    )
    .join("\n");

  const markdownReport = `# AegisMCP Risk & Rebalance Execution Plan
- **Portfolio**: ${portfolio.label} (${portfolio.address})
- **Total Value**: $${portfolio.totalValueUsd.toLocaleString("en-US")}
- **Data Mode**: ${mode === "live" ? "Live CoinStats Open API v1" : "Demo Snapshot"}
- **Mandate**: ${baseBlueprint.label}
- **Stress Scenario**: ${scenario.name}

## Macro Diagnosis (CoinStats Insights)
${macroDiagnosis}

## Impact Summary (Before → After)
- **Risk Health Score**: ${beforeStress.healthScore}/100 (${beforeStress.healthGrade}) → **${afterStress.healthScore}/100 (${afterStress.healthGrade})**
- **Scenario Drawdown**: ${beforeStress.totalDrawdownPct.toFixed(1)}% → **${afterStress.totalDrawdownPct.toFixed(1)}%**
- **30-Day 95% VaR**: $${beforeStress.var95Usd.toLocaleString("en-US", { maximumFractionDigits: 0 })} → **$${afterStress.var95Usd.toLocaleString("en-US", { maximumFractionDigits: 0 })}**
- **Portfolio Beta**: ${beforeStress.weightedBeta} → **${afterStress.weightedBeta}**

## Concrete Rebalance Orders
| Action | Asset | Current | Target | Delta (USD) | Rationale |
|---|---|---:|---:|---:|---|
${orderLines}
`;

  return {
    runId: `aegis-${Date.now().toString(36)}`,
    timestamp: new Date().toISOString(),
    mode,
    riskProfile,
    macroDiagnosis,
    executiveSummary,
    matchedCatalysts,
    trace,
    orders,
    rebalancedAssets,
    beforeStress,
    afterStress,
    projectedHealthGain,
    projectedDrawdownReductionPct,
    markdownReport,
    telemetry: [...portfolio.telemetry, ...marketPulse.telemetry],
  };
}
