import { describe, expect, it } from "vitest";
import { getDemoMarketPulse, getDemoPortfolio } from "@/lib/coinstats/demo-data";
import { classifyAsset } from "@/lib/coinstats/client";
import { computeStressTest, STRESS_SCENARIOS } from "@/lib/risk-engine/quant";
import { runRebalanceAgent } from "@/lib/agent/rebalance-agent";

describe("AegisMCP Quant Risk Engine & Rebalance Agent", () => {
  it("classifies crypto assets into accurate risk buckets", () => {
    expect(classifyAsset("BTC").category).toBe("btc");
    expect(classifyAsset("stETH").category).toBe("eth");
    expect(classifyAsset("USDC").category).toBe("stablecoin");
    expect(classifyAsset("PEPE").category).toBe("meme-high-beta");
    expect(classifyAsset("SOL").category).toBe("l1-major");
    expect(classifyAsset("ARB").category).toBe("defi-alt");
  });

  it("computes severe drawdown and low health score for High-Beta portfolio in BTC -30% crash", () => {
    const portfolio = getDemoPortfolio("defi-degen");
    const crash = STRESS_SCENARIOS[0];
    const result = computeStressTest(portfolio.assets, crash, 74);

    expect(result.totalBeforeUsd).toBeGreaterThan(100000);
    expect(result.totalAfterUsd).toBeLessThan(result.totalBeforeUsd);
    expect(result.totalDrawdownPct).toBeLessThan(-35);
    expect(result.healthScore).toBeLessThan(60);
    expect(result.var95Usd).toBeGreaterThan(0);
    expect(result.hhiNormalized).toBeGreaterThan(1000);
    expect(result.riskFlags.some((f) => f.severity === "critical")).toBe(true);
  });

  it("improves Risk Health Score and reduces drawdown after Autonomous Rebalance Agent runs", () => {
    const portfolio = getDemoPortfolio("defi-degen");
    const pulse = getDemoMarketPulse();
    const crash = STRESS_SCENARIOS[0];

    const run = runRebalanceAgent({
      portfolio,
      marketPulse: pulse,
      scenario: crash,
      riskProfile: "balanced",
    });

    expect(run.trace.length).toBe(5);
    expect(run.orders.some((o) => o.action === "SELL")).toBe(true);
    expect(run.orders.some((o) => o.action === "BUY")).toBe(true);
    expect(run.afterStress.healthScore).toBeGreaterThan(run.beforeStress.healthScore);
    expect(run.projectedHealthGain).toBeGreaterThan(15);
    expect(Math.abs(run.afterStress.totalDrawdownPct)).toBeLessThan(
      Math.abs(run.beforeStress.totalDrawdownPct)
    );
    expect(run.markdownReport).toContain("AegisMCP Risk & Rebalance Execution Plan");
  });

  it("applies macro Fear & Greed tilt cleanly across regimes", () => {
    const portfolio = getDemoPortfolio("defi-degen");
    const crash = STRESS_SCENARIOS[0];

    const greedPulse = getDemoMarketPulse();
    greedPulse.fearAndGreed.value = 82;

    const fearPulse = getDemoMarketPulse();
    fearPulse.fearAndGreed.value = 22;

    const greedRun = runRebalanceAgent({
      portfolio,
      marketPulse: greedPulse,
      scenario: crash,
      riskProfile: "balanced",
    });
    const fearRun = runRebalanceAgent({
      portfolio,
      marketPulse: fearPulse,
      scenario: crash,
      riskProfile: "balanced",
    });

    expect(greedRun.afterStress.stablecoinPct).toBeGreaterThan(
      fearRun.afterStress.stablecoinPct
    );
  });
});
