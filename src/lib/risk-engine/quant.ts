import {
  AssetStressImpact,
  ChainExposure,
  PortfolioAsset,
  RiskFlag,
  StressResult,
  StressScenario,
} from "@/lib/types";

export const STRESS_SCENARIOS: StressScenario[] = [
  {
    id: "btc-crash-30",
    name: "BTC -30% Flash Crash",
    shortLabel: "BTC -30% Crash",
    description:
      "Sharp macro liquidation cascade: Bitcoin drops 30%, ETH falls 36%, and leveraged altcoins suffer 1.4x beta amplification.",
    btcShockPct: -30,
    ethShockPct: -36,
    altBetaMultiplier: 1.35,
    stablecoinHaircutPct: 0.5,
  },
  {
    id: "alt-crunch",
    name: "Altcoin Liquidity Crunch",
    shortLabel: "Alt Liquidity Crunch",
    description:
      "BTC Dominance surges +6%: Bitcoin stays modest (-12%) while thin altcoin & meme order books collapse under 1.8x beta shock.",
    btcShockPct: -12,
    ethShockPct: -22,
    altBetaMultiplier: 1.85,
    stablecoinHaircutPct: 0,
  },
  {
    id: "stable-depeg",
    name: "DeFi & Stablecoin Stress",
    shortLabel: "DeFi / Depeg Stress",
    description:
      "Systemic liquidity freeze: DeFi tokens drop sharply, ETH slides -28%, and stablecoin reserves incur a temporary 6% haircut.",
    btcShockPct: -18,
    ethShockPct: -28,
    altBetaMultiplier: 1.5,
    stablecoinHaircutPct: 6,
  },
  {
    id: "risk-on-rotation",
    name: "Macro Risk-On Rally",
    shortLabel: "Risk-On +28%",
    description:
      "Positive upside stress check: Bitcoin rallies +28% with broad L1 and DeFi expansion to measure upside capture vs defense.",
    btcShockPct: 28,
    ethShockPct: 34,
    altBetaMultiplier: 1.25,
    stablecoinHaircutPct: 0,
  },
];

const CHAIN_COLOR_MAP: Record<string, string> = {
  Ethereum: "#4F46E5",
  Solana: "#0D9488",
  Arbitrum: "#2563EB",
  Base: "#0284C7",
  Bitcoin: "#EA580C",
  Polygon: "#7C3AED",
  Optimism: "#DC2626",
  BSC: "#CA8A04",
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function computeAssetShockPct(
  asset: PortfolioAsset,
  scenario: StressScenario
): number {
  switch (asset.category) {
    case "btc":
      return scenario.btcShockPct;
    case "eth":
      return scenario.ethShockPct;
    case "stablecoin":
      return -Math.abs(scenario.stablecoinHaircutPct);
    case "l1-major": {
      const raw =
        scenario.btcShockPct < 0
          ? scenario.btcShockPct * asset.beta * (0.65 + 0.35 * scenario.altBetaMultiplier)
          : scenario.btcShockPct * asset.beta * 1.05;
      return clamp(Number(raw.toFixed(2)), -88, 140);
    }
    case "defi-alt": {
      const raw =
        scenario.btcShockPct < 0
          ? scenario.btcShockPct * asset.beta * (0.55 + 0.45 * scenario.altBetaMultiplier)
          : scenario.btcShockPct * asset.beta * 1.12;
      return clamp(Number(raw.toFixed(2)), -92, 160);
    }
    case "meme-high-beta": {
      const raw =
        scenario.btcShockPct < 0
          ? scenario.btcShockPct * asset.beta * (0.5 + 0.55 * scenario.altBetaMultiplier)
          : scenario.btcShockPct * asset.beta * 1.25;
      return clamp(Number(raw.toFixed(2)), -95, 220);
    }
  }
}

export function computeStressTest(
  assets: PortfolioAsset[],
  scenario: StressScenario,
  fearAndGreedValue = 65
): StressResult {
  const totalBeforeUsd = assets.reduce((sum, a) => sum + a.valueUsd, 0);
  if (totalBeforeUsd <= 0 || assets.length === 0) {
    return {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      totalBeforeUsd: 0,
      totalAfterUsd: 0,
      totalPnlUsd: 0,
      totalDrawdownPct: 0,
      var95Usd: 0,
      var95Pct: 0,
      hhiNormalized: 0,
      hhiRating: "Diversified",
      annualVolatilityPct: 0,
      weightedBeta: 0,
      stablecoinPct: 0,
      healthScore: 0,
      healthGrade: "Critical",
      assetImpacts: [],
      chainExposure: [],
      riskFlags: [],
    };
  }

  // Compute asset-level shocks
  const preImpacts = assets.map((asset) => {
    const shockPct = computeAssetShockPct(asset, scenario);
    const afterUsd = Math.max(0, asset.valueUsd * (1 + shockPct / 100));
    const pnlUsd = afterUsd - asset.valueUsd;
    return {
      coinId: asset.coinId,
      symbol: asset.symbol,
      name: asset.name,
      chain: asset.chain,
      category: asset.category,
      beforeUsd: Number(asset.valueUsd.toFixed(2)),
      afterUsd: Number(afterUsd.toFixed(2)),
      pnlUsd: Number(pnlUsd.toFixed(2)),
      shockPct: Number(shockPct.toFixed(2)),
      weightBeforePct: Number(((asset.valueUsd / totalBeforeUsd) * 100).toFixed(2)),
      weightAfterPct: 0,
    };
  });

  const totalAfterUsd = preImpacts.reduce((sum, a) => sum + a.afterUsd, 0);
  const totalPnlUsd = totalAfterUsd - totalBeforeUsd;
  const totalDrawdownPct = (totalPnlUsd / totalBeforeUsd) * 100;

  const assetImpacts: AssetStressImpact[] = preImpacts
    .map((a) => ({
      ...a,
      weightAfterPct:
        totalAfterUsd > 0 ? Number(((a.afterUsd / totalAfterUsd) * 100).toFixed(2)) : 0,
    }))
    .sort((a, b) => a.pnlUsd - b.pnlUsd);

  // Concentration (HHI on 0-10000 scale)
  const hhiRaw = assets.reduce((sum, a) => {
    const w = a.valueUsd / totalBeforeUsd;
    return sum + w * w;
  }, 0);
  const hhiNormalized = Math.round(hhiRaw * 10000);
  const hhiRating: StressResult["hhiRating"] =
    hhiNormalized >= 3000 ? "Concentrated" : hhiNormalized >= 1900 ? "Moderate" : "Diversified";

  // Weighted beta and correlated portfolio volatility
  const weightedBeta = assets.reduce(
    (sum, a) => sum + (a.valueUsd / totalBeforeUsd) * a.beta,
    0
  );

  // Use average intra-crypto correlation rho = 0.72 for non-stables, 0.05 for stables
  let varianceSum = 0;
  for (let i = 0; i < assets.length; i++) {
    const wi = assets[i].valueUsd / totalBeforeUsd;
    const vi = assets[i].annualVolPct / 100;
    for (let j = 0; j < assets.length; j++) {
      const wj = assets[j].valueUsd / totalBeforeUsd;
      const vj = assets[j].annualVolPct / 100;
      const rho =
        i === j
          ? 1
          : assets[i].category === "stablecoin" || assets[j].category === "stablecoin"
            ? 0.05
            : 0.72;
      varianceSum += wi * wj * vi * vj * rho;
    }
  }
  const annualVolatilityPct = Math.sqrt(Math.max(0, varianceSum)) * 100;

  // 30-day 95% Parametric VaR
  const monthlyVol = annualVolatilityPct / 100 / Math.sqrt(12);
  const var95Pct = clamp(monthlyVol * 1.645 * 100, 0.5, 92);
  const var95Usd = totalBeforeUsd * (var95Pct / 100);

  // Chain exposure
  const chainMap = new Map<string, number>();
  for (const a of assets) {
    chainMap.set(a.chain, (chainMap.get(a.chain) ?? 0) + a.valueUsd);
  }
  const chainExposure: ChainExposure[] = Array.from(chainMap.entries())
    .map(([chain, valueUsd]) => ({
      chain,
      valueUsd: Number(valueUsd.toFixed(2)),
      weightPct: Number(((valueUsd / totalBeforeUsd) * 100).toFixed(1)),
      color: CHAIN_COLOR_MAP[chain] || "#475569",
    }))
    .sort((a, b) => b.valueUsd - a.valueUsd);

  // Category weights
  const stablecoinPct = assets
    .filter((a) => a.category === "stablecoin")
    .reduce((s, a) => s + (a.valueUsd / totalBeforeUsd) * 100, 0);
  const memePct = assets
    .filter((a) => a.category === "meme-high-beta")
    .reduce((s, a) => s + (a.valueUsd / totalBeforeUsd) * 100, 0);
  const highBetaPct = assets
    .filter((a) => a.category === "defi-alt" || a.category === "meme-high-beta")
    .reduce((s, a) => s + (a.valueUsd / totalBeforeUsd) * 100, 0);
  const coreBtcEthPct = assets
    .filter((a) => a.category === "btc" || a.category === "eth")
    .reduce((s, a) => s + (a.valueUsd / totalBeforeUsd) * 100, 0);

  // Baseline downside stress for health score (always measure against a -30% BTC crash benchmark so health stays comparable even during upside scenarios)
  const benchmarkCrash = STRESS_SCENARIOS[0];
  const benchmarkAfter = assets.reduce((sum, a) => {
    const s = computeAssetShockPct(a, benchmarkCrash);
    return sum + a.valueUsd * (1 + s / 100);
  }, 0);
  const benchmarkDrawdownAbs = Math.abs(
    ((benchmarkAfter - totalBeforeUsd) / totalBeforeUsd) * 100
  );

  // Composite Risk Health Score (0-100)
  let score = 96;
  // Penalize heavy benchmark crash drawdown
  score -= Math.max(0, (benchmarkDrawdownAbs - 16) * 1.15);
  // Penalize high concentration
  score -= Math.max(0, (hhiNormalized - 1800) / 110);
  // Penalize insufficient stablecoin dry powder (< 15%)
  if (stablecoinPct < 15) score -= (15 - stablecoinPct) * 0.95;
  // Penalize meme overweight (> 6%)
  if (memePct > 6) score -= (memePct - 6) * 1.05;
  // Macro greed sensitivity: holding high beta in Greed (>70) adds tail vulnerability
  if (fearAndGreedValue >= 70 && highBetaPct > 35) {
    score -= (highBetaPct - 35) * 0.28;
  }
  // Reward solid BTC/ETH core anchor
  if (coreBtcEthPct >= 40) score += 4;

  const healthScore = Math.round(clamp(score, 12, 96));
  const healthGrade: StressResult["healthGrade"] =
    healthScore >= 78
      ? "Strong"
      : healthScore >= 60
        ? "Guarded"
        : healthScore >= 45
          ? "Fragile"
          : "Critical";

  // Actionable risk flags
  const riskFlags: RiskFlag[] = [];
  if (benchmarkDrawdownAbs >= 38) {
    riskFlags.push({
      id: "flag-tail-drawdown",
      severity: "critical",
      title: `Severe tail drawdown (-${benchmarkDrawdownAbs.toFixed(1)}% in BTC -30% shock)`,
      detail:
        "High-beta altcoins amplify market drops faster than your core assets can cushion.",
    });
  }
  if (memePct >= 10) {
    riskFlags.push({
      id: "flag-meme",
      severity: "critical",
      title: `Speculative meme weight at ${memePct.toFixed(1)}%`,
      detail:
        "Meme assets carry >120% annualized volatility and steep liquidity slippage during stress.",
    });
  }
  if (stablecoinPct < 12) {
    riskFlags.push({
      id: "flag-buffer",
      severity: "warning",
      title: `Thin stablecoin buffer (${stablecoinPct.toFixed(1)}%)`,
      detail:
        "Holding under 12% in stable reserves limits dry powder for dip buying and increases VaR.",
    });
  }
  if (chainExposure[0] && chainExposure[0].weightPct > 55) {
    riskFlags.push({
      id: "flag-chain",
      severity: "warning",
      title: `Single-chain concentration: ${chainExposure[0].chain} (${chainExposure[0].weightPct}%)`,
      detail:
        "Over half of portfolio value resides on one chain, elevating bridge and network congestion exposure.",
    });
  }
  if (hhiNormalized >= 3000) {
    riskFlags.push({
      id: "flag-hhi",
      severity: "warning",
      title: `Concentrated HHI (${hhiNormalized})`,
      detail:
        "Top 1–2 holdings dominate variance; capping single altcoin positions below 15% reduces idiosyncratic shock.",
    });
  }
  if (riskFlags.length === 0) {
    riskFlags.push({
      id: "flag-healthy",
      severity: "ok",
      title: "Well-buffered multi-chain risk profile",
      detail:
        "Core BTC/ETH anchor, stable reserve, and balanced chain spread keep 95% VaR within healthy bounds.",
    });
  }

  return {
    scenarioId: scenario.id,
    scenarioName: scenario.name,
    totalBeforeUsd: Number(totalBeforeUsd.toFixed(2)),
    totalAfterUsd: Number(totalAfterUsd.toFixed(2)),
    totalPnlUsd: Number(totalPnlUsd.toFixed(2)),
    totalDrawdownPct: Number(totalDrawdownPct.toFixed(2)),
    var95Usd: Number(var95Usd.toFixed(2)),
    var95Pct: Number(var95Pct.toFixed(2)),
    hhiNormalized,
    hhiRating,
    annualVolatilityPct: Number(annualVolatilityPct.toFixed(1)),
    weightedBeta: Number(weightedBeta.toFixed(2)),
    stablecoinPct: Number(stablecoinPct.toFixed(1)),
    healthScore,
    healthGrade,
    assetImpacts,
    chainExposure,
    riskFlags,
  };
}
