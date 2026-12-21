"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRightLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gauge,
  KeyRound,
  Layers,
  Newspaper,
  Play,
  Plug,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  AgentRunResult,
  ApiTelemetryEntry,
  MarketPulseData,
  PortfolioSnapshot,
  RiskProfile,
  StressScenario,
} from "@/lib/types";
import { DEMO_PRESETS } from "@/lib/coinstats/demo-data";
import { computeStressTest, STRESS_SCENARIOS } from "@/lib/risk-engine/quant";
import { HealthGauge } from "@/components/HealthGauge";
import { StressChart } from "@/components/StressChart";
import { McpInspector } from "@/components/McpInspector";
import { ApiTelemetryModal } from "@/components/ApiTelemetryModal";
import { McpConfigModal } from "@/components/McpConfigModal";

interface AegisWorkbenchProps {
  initialPortfolio: PortfolioSnapshot;
  initialMarketPulse: MarketPulseData;
}

const RISK_PROFILES: {
  id: RiskProfile;
  label: string;
  targetNote: string;
}[] = [
  { id: "preservation", label: "Capital Preservation", targetNote: "38% stables · Low VaR" },
  { id: "balanced", label: "Balanced Growth", targetNote: "58% BTC/ETH · 22% stables" },
  { id: "alpha", label: "Asymmetric Alpha", targetNote: "Higher L1/DeFi · Capped memes" },
];

const CHAIN_OPTIONS = [
  { id: "all", label: "All 120+ Chains" },
  { id: "ethereum", label: "Ethereum" },
  { id: "arbitrum-wallet", label: "Arbitrum" },
  { id: "base-wallet", label: "Base" },
  { id: "polygon-wallet", label: "Polygon" },
  { id: "optimism-wallet", label: "Optimism" },
  { id: "binancesmartchain", label: "BNB Smart Chain" },
  { id: "avalanche-wallet", label: "Avalanche" },
  { id: "solana", label: "Solana" },
  { id: "bitcoin", label: "Bitcoin" },
];

function formatUsd(val: number, decimals = 0): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(val);
}

export function AegisWorkbench({
  initialPortfolio,
  initialMarketPulse,
}: AegisWorkbenchProps) {
  const [portfolio, setPortfolio] = useState<PortfolioSnapshot>(initialPortfolio);
  const [marketPulse, setMarketPulse] = useState<MarketPulseData>(initialMarketPulse);
  const [selectedPreset, setSelectedPreset] = useState<string>(initialPortfolio.id);
  const [walletInput, setWalletInput] = useState<string>("");
  const [chainFilter, setChainFilter] = useState<string>("all");
  const [walletError, setWalletError] = useState<string | null>(null);
  const [loadingPortfolio, setLoadingPortfolio] = useState<boolean>(false);
  const [refreshingPulse, setRefreshingPulse] = useState<boolean>(false);

  // Stress testing state
  const [scenario, setScenario] = useState<StressScenario>(STRESS_SCENARIOS[0]);

  // Agent & MCP state
  const [riskProfile, setRiskProfile] = useState<RiskProfile>("balanced");
  const [agentRun, setAgentRun] = useState<AgentRunResult | null>(null);
  const [isAgentRunning, setIsAgentRunning] = useState<boolean>(false);
  const [traceVisibleCount, setTraceVisibleCount] = useState<number>(0);
  const [simulateRebalance, setSimulateRebalance] = useState<boolean>(false);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  // API key & telemetry
  const [apiKey, setApiKey] = useState<string>("");
  const [telemetry, setTelemetry] = useState<ApiTelemetryEntry[]>([
    ...initialPortfolio.telemetry,
    ...initialMarketPulse.telemetry,
  ]);
  const [apiModalOpen, setApiModalOpen] = useState<boolean>(false);
  const [mcpModalOpen, setMcpModalOpen] = useState<boolean>(false);

  const dataMode =
    portfolio.mode === "live" || marketPulse.mode === "live" ? "live" : "demo-snapshot";

  const currentStress = useMemo(
    () => computeStressTest(portfolio.assets, scenario, marketPulse.fearAndGreed.value),
    [portfolio.assets, scenario, marketPulse.fearAndGreed.value]
  );

  const rebalancedStress = useMemo(() => {
    if (!agentRun) return null;
    return computeStressTest(
      agentRun.rebalancedAssets,
      scenario,
      marketPulse.fearAndGreed.value
    );
  }, [agentRun, scenario, marketPulse.fearAndGreed.value]);

  const activeStress =
    simulateRebalance && rebalancedStress ? rebalancedStress : currentStress;

  const heldSymbolSet = useMemo(
    () => new Set(portfolio.assets.map((a) => a.symbol.toUpperCase())),
    [portfolio.assets]
  );

  const orderByKey = useMemo(() => {
    const map = new Map<string, AgentRunResult["orders"][number]>();
    if (agentRun) {
      for (const o of agentRun.orders) {
        map.set(`${o.coinId}:${o.chain.toLowerCase()}`, o);
        map.set(o.symbol.toUpperCase(), o);
      }
    }
    return map;
  }, [agentRun]);

  function pushTelemetry(entries: ApiTelemetryEntry[]) {
    setTelemetry((prev) => [...entries, ...prev].slice(0, 30));
  }

  async function handleSelectPreset(presetId: string) {
    setSelectedPreset(presetId);
    setWalletError(null);
    setLoadingPortfolio(true);
    setSimulateRebalance(false);
    setAgentRun(null);
    setTraceVisibleCount(0);

    try {
      const res = await fetch(`/api/portfolio?preset=${encodeURIComponent(presetId)}`, {
        headers: apiKey ? { "x-coinstats-key": apiKey } : undefined,
      });
      const data = (await res.json()) as PortfolioSnapshot;
      setPortfolio(data);
      pushTelemetry(data.telemetry);
    } finally {
      setLoadingPortfolio(false);
    }
  }

  async function handleScanWallet(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = walletInput.trim();
    if (!trimmed) {
      setWalletError("Enter an EVM (0x...), Solana, or Bitcoin wallet address to scan.");
      return;
    }
    if (!apiKey && dataMode !== "live") {
      setWalletError(
        "Connect a CoinStats API key via the top-right API Connector to query live addresses, or explore the 3 presets below."
      );
      return;
    }

    setWalletError(null);
    setLoadingPortfolio(true);
    setSimulateRebalance(false);
    setAgentRun(null);
    setTraceVisibleCount(0);

    try {
      const qs = new URLSearchParams({
        address: trimmed,
        connectionId: chainFilter,
        preset: selectedPreset,
      });
      const res = await fetch(`/api/portfolio?${qs.toString()}`, {
        headers: { "x-coinstats-key": apiKey },
      });
      const data = (await res.json()) as PortfolioSnapshot;
      setPortfolio(data);
      pushTelemetry(data.telemetry);
      if (data.liveWarning) {
        setWalletError(data.liveWarning);
      }
    } catch {
      setWalletError("Network error while querying CoinStats wallet endpoint.");
    } finally {
      setLoadingPortfolio(false);
    }
  }

  async function handleRefreshPulse(overrideKey?: string) {
    const keyToUse = overrideKey !== undefined ? overrideKey : apiKey;
    setRefreshingPulse(true);
    try {
      const res = await fetch("/api/market-pulse", {
        headers: keyToUse ? { "x-coinstats-key": keyToUse } : undefined,
      });
      const data = (await res.json()) as MarketPulseData;
      setMarketPulse(data);
      pushTelemetry(data.telemetry);
    } finally {
      setRefreshingPulse(false);
    }
  }

  async function handleRunAgent() {
    setIsAgentRunning(true);
    setSimulateRebalance(false);
    setTraceVisibleCount(0);

    try {
      const res = await fetch("/api/agent/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(apiKey ? { "x-coinstats-key": apiKey } : {}),
        },
        body: JSON.stringify({
          presetId: selectedPreset,
          address:
            walletInput.trim() && (apiKey || dataMode === "live")
              ? walletInput.trim()
              : undefined,
          connectionId: chainFilter,
          riskProfile,
          scenario,
        }),
      });
      const result = (await res.json()) as AgentRunResult;
      setAgentRun(result);
      pushTelemetry(result.telemetry);

      // Reveal MCP tool calls sequentially for clear protocol observability
      for (let i = 1; i <= result.trace.length; i++) {
        await new Promise((r) => setTimeout(r, 170));
        setTraceVisibleCount(i);
      }
    } finally {
      setIsAgentRunning(false);
    }
  }

  async function handleSaveApiKey(newKey: string) {
    const res = await fetch("/api/verify-key", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: newKey }),
    });
    const payload = (await res.json()) as {
      ok: boolean;
      error?: string;
      telemetry?: ApiTelemetryEntry[];
    };
    if (payload.telemetry) {
      pushTelemetry(payload.telemetry);
    }
    if (payload.ok) {
      setApiKey(newKey);
      setWalletError(null);
      await handleRefreshPulse(newKey);
      return { ok: true };
    }
    return { ok: false, error: payload.error };
  }

  function handleClearApiKey() {
    setApiKey("");
    setWalletError(null);
    void handleRefreshPulse("");
    void handleSelectPreset(selectedPreset);
  }

  function handleCopyMarkdown() {
    if (!agentRun) return;
    navigator.clipboard.writeText(agentRun.markdownReport);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 1800);
  }

  const fgVal = marketPulse.fearAndGreed.value;
  const fgPillColor =
    fgVal >= 70
      ? "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]"
      : fgVal <= 30
        ? "bg-[#FFE4E6] text-[#BE123C] border-[#FECDD3]"
        : "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]";

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-[#0C1A2E]">
      {/* Top Institutional Command Bar */}
      <header className="sticky top-0 z-30 border-b border-[#D8E1EE] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand Identity */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0C1A2E] text-white shadow-xs">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2L4 5.5v6.2c0 5.1 3.4 9.5 8 10.8 4.6-1.3 8-5.7 8-10.8V5.5L12 2z" />
                <path d="M8 12.2h2.2l1.3-2.8 2 5.1 1.2-2.3H16" stroke="#60A5FA" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-[#0C1A2E]">
                  AegisMCP
                </span>
                <a
                  href="https://coinstats.app/api-docs/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[#D8E1EE] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#475B78] transition-colors hover:border-[#1652F0] hover:text-[#1652F0]"
                >
                  Built with CoinStats API
                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                </a>
              </div>
              <p className="hidden text-xs text-[#475B78] sm:block">
                Autonomous multi-chain risk, stress-test &amp; rebalance workbench
              </p>
            </div>
          </div>

          {/* Live Macro Insights Strip */}
          <div className="hidden items-center gap-2 xl:flex">
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${fgPillColor}`}
              title="CoinStats /insights/fear-and-greed"
            >
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fear &amp; Greed:</span>
              <span className="font-mono font-semibold tabular-nums">
                {marketPulse.fearAndGreed.value} ({marketPulse.fearAndGreed.classification})
              </span>
            </div>
            <div
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EE] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#0C1A2E]"
              title="CoinStats /insights/btc-dominance"
            >
              <span className="text-[#475B78]">BTC.D:</span>
              <span className="font-mono font-semibold tabular-nums">
                {marketPulse.btcDominance.percentage}%
              </span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  marketPulse.btcDominance.change7dPct >= 0
                    ? "text-[#0F766E]"
                    : "text-[#BE123C]"
                }`}
              >
                {marketPulse.btcDominance.change7dPct >= 0 ? "+" : ""}
                {marketPulse.btcDominance.change7dPct}%
              </span>
            </div>
            <div
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1EE] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#0C1A2E]"
              title="CoinStats /insights/rainbow-chart/bitcoin"
            >
              <span className="text-[#475B78]">BTC Cycle:</span>
              <span className="font-medium">{marketPulse.rainbowChart.bandName}</span>
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRefreshPulse()}
              aria-label="Refresh CoinStats market pulse"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8E1EE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#475B78] transition-colors hover:bg-[#F8FAFC] hover:text-[#0C1A2E]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshingPulse ? "animate-spin text-[#1652F0]" : ""}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setMcpModalOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8E1EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#0C1A2E] transition-colors hover:border-[#0C1A2E] hover:bg-[#F8FAFC]"
            >
              <Plug className="h-3.5 w-3.5 text-[#1652F0]" aria-hidden="true" />
              MCP Setup
            </button>

            <button
              type="button"
              onClick={() => setApiModalOpen(true)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                dataMode === "live"
                  ? "border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E] hover:bg-[#CCFBF1]"
                  : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7]"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dataMode === "live" ? "Live CoinStats API" : "Demo Snapshot"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6">
        {/* Portfolio Selector & Live Wallet Scanner Bar */}
        <section
          aria-label="Portfolio selection and multi-chain wallet scanner"
          className="rounded-xl border border-[#D8E1EE] bg-white p-4"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Curated Demo Personas */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#1652F0]" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#0C1A2E]">
                  Multi-chain portfolio presets
                </span>
                <span className="text-xs text-[#64748B]">
                  (Instant risk profiles or scan your own wallet)
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {DEMO_PRESETS.map((preset) => {
                  const active = selectedPreset === preset.id && portfolio.mode === "demo-snapshot";
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => void handleSelectPreset(preset.id)}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-[#1652F0] bg-[#EFF6FF] text-[#1652F0]"
                          : "border-[#D8E1EE] bg-[#F8FAFC] text-[#475B78] hover:border-[#94A3B8] hover:text-[#0C1A2E]"
                      }`}
                    >
                      <span>{preset.label}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          preset.badge === "High Risk"
                            ? "bg-[#FFE4E6] text-[#BE123C]"
                            : preset.badge === "Moderate"
                              ? "bg-[#FEF3C7] text-[#B45309]"
                              : "bg-[#CCFBF1] text-[#0F766E]"
                        }`}
                      >
                        {preset.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Wallet Scanner Form */}
            <form
              onSubmit={handleScanWallet}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <label htmlFor="wallet-address-input" className="sr-only">
                Wallet address to scan via CoinStats API
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="wallet-address-input"
                  type="text"
                  value={walletInput}
                  onChange={(e) => setWalletInput(e.target.value)}
                  placeholder="0x... / Solana / BTC address"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] py-2 pl-8.5 pr-3 font-mono text-xs text-[#0C1A2E] placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#1652F0] focus:bg-white focus:outline-none sm:w-64"
                />
              </div>
              <select
                aria-label="Blockchain filter"
                value={chainFilter}
                onChange={(e) => setChainFilter(e.target.value)}
                className="cursor-pointer rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 text-xs font-medium text-[#0C1A2E] focus:border-[#1652F0] focus:bg-white focus:outline-none"
              >
                {CHAIN_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={loadingPortfolio}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0C1A2E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] disabled:opacity-50"
              >
                {loadingPortfolio ? "Scanning..." : "Scan Wallet"}
              </button>
            </form>
          </div>

          {walletError && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{walletError}</span>
              </div>
              <button
                type="button"
                onClick={() => setApiModalOpen(true)}
                className="shrink-0 cursor-pointer font-semibold text-[#1652F0] underline-offset-2 hover:underline"
              >
                Connect API Key
              </button>
            </div>
          )}
        </section>

        {/* Active Rebalance Simulation Banner */}
        {simulateRebalance && agentRun && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#5EEAD4] bg-[#F0FDFA] px-4 py-3 text-xs text-[#0F766E]">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span>
                <strong>Rebalance Simulation Active:</strong> Showing projected risk metrics after
                applying AegisMCP&apos;s{" "}
                <strong className="capitalize">{agentRun.riskProfile}</strong> allocation. Health
                Score{" "}
                <strong className="font-mono">
                  {currentStress.healthScore} → {activeStress.healthScore}
                </strong>{" "}
                and stressed drawdown{" "}
                <strong className="font-mono">
                  {currentStress.totalDrawdownPct.toFixed(1)}% →{" "}
                  {activeStress.totalDrawdownPct.toFixed(1)}%
                </strong>
                .
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSimulateRebalance(false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#0F766E]/30 bg-white px-2.5 py-1 font-semibold text-[#0F766E] transition-colors hover:bg-[#CCFBF1]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Return to current portfolio
            </button>
          </div>
        )}

        {/* Executive Risk KPI Strip */}
        <section
          aria-label="Portfolio risk summary metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {/* KPI 1: Total Multi-Chain Value */}
          <div className="rounded-xl border border-[#D8E1EE] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#475B78]">
              <span>Multi-chain net worth</span>
              <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#0C1A2E]">
                {portfolio.chainsScanned.length} chains
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-bold tracking-tight text-[#0C1A2E] tabular-nums">
                {formatUsd(portfolio.totalValueUsd)}
              </span>
              <span
                className={`inline-flex items-center font-mono text-xs font-semibold tabular-nums ${
                  portfolio.change24hPct >= 0 ? "text-[#0F766E]" : "text-[#BE123C]"
                }`}
              >
                {portfolio.change24hPct >= 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {portfolio.change24hPct >= 0 ? "+" : ""}
                {portfolio.change24hPct.toFixed(2)}% (24h)
              </span>
            </div>
            <p className="mt-1.5 truncate font-mono text-[11px] text-[#64748B]">
              {portfolio.label} · {portfolio.address}
            </p>
          </div>

          {/* KPI 2: Risk Health Score Gauge */}
          <div className="rounded-xl border border-[#D8E1EE] bg-white p-4">
            <div className="mb-1.5 flex items-center justify-between text-xs text-[#475B78]">
              <span>Risk health score</span>
              <span className="font-mono text-[11px] text-[#64748B]">
                Beta {activeStress.weightedBeta}x
              </span>
            </div>
            <HealthGauge
              score={activeStress.healthScore}
              grade={activeStress.healthGrade}
              baselineScore={currentStress.healthScore}
              isSimulated={simulateRebalance}
            />
          </div>

          {/* KPI 3: Active Stress Impact */}
          <div className="rounded-xl border border-[#D8E1EE] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#475B78]">
              <span>Scenario impact</span>
              <span className="truncate font-medium text-[#0C1A2E]">
                {scenario.shortLabel}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span
                className={`font-mono text-2xl font-bold tracking-tight tabular-nums ${
                  activeStress.totalPnlUsd >= 0 ? "text-[#0F766E]" : "text-[#BE123C]"
                }`}
              >
                {activeStress.totalPnlUsd >= 0 ? "+" : ""}
                {formatUsd(activeStress.totalPnlUsd)}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                  activeStress.totalDrawdownPct >= 0
                    ? "bg-[#CCFBF1] text-[#0F766E]"
                    : "bg-[#FFE4E6] text-[#BE123C]"
                }`}
              >
                {activeStress.totalDrawdownPct >= 0 ? "+" : ""}
                {activeStress.totalDrawdownPct.toFixed(1)}%
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#475B78]">
              Post-shock equity:{" "}
              <span className="font-mono font-semibold text-[#0C1A2E] tabular-nums">
                {formatUsd(activeStress.totalAfterUsd)}
              </span>
              {simulateRebalance && rebalancedStress && (
                <span className="ml-1.5 font-mono font-semibold text-[#0F766E] tabular-nums">
                  (Saved {formatUsd(Math.max(0, rebalancedStress.totalAfterUsd - currentStress.totalAfterUsd))})
                </span>
              )}
            </p>
          </div>

          {/* KPI 4: 30-Day 95% VaR & HHI */}
          <div className="rounded-xl border border-[#D8E1EE] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#475B78]">
              <span>30-day 95% Value-at-Risk</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                  activeStress.hhiRating === "Diversified"
                    ? "bg-[#CCFBF1] text-[#0F766E]"
                    : activeStress.hhiRating === "Moderate"
                      ? "bg-[#FEF3C7] text-[#B45309]"
                      : "bg-[#FFE4E6] text-[#BE123C]"
                }`}
              >
                HHI {activeStress.hhiNormalized}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-bold tracking-tight text-[#0C1A2E] tabular-nums">
                -{formatUsd(activeStress.var95Usd)}
              </span>
              <span className="font-mono text-xs font-medium text-[#475B78] tabular-nums">
                ({activeStress.var95Pct.toFixed(1)}%)
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#475B78]">
              Ann. volatility{" "}
              <span className="font-mono font-semibold text-[#0C1A2E] tabular-nums">
                {activeStress.annualVolatilityPct}%
              </span>{" "}
              · Stable reserve{" "}
              <span className="font-mono font-semibold text-[#0C1A2E] tabular-nums">
                {activeStress.stablecoinPct}%
              </span>
            </p>
          </div>
        </section>

        {/* Main 12-Column Quantitative Workbench */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* LEFT 7 COLS: Stress-Test Lab + Multi-Chain Holdings */}
          <div className="space-y-5 lg:col-span-7">
            {/* Interactive Stress-Test Lab */}
            <section
              aria-label="Quantitative stress-test lab"
              className="rounded-xl border border-[#D8E1EE] bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 text-[#1652F0]" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-[#0C1A2E]">
                      Interactive Stress-Test Lab
                    </h2>
                  </div>
                  <p className="mt-0.5 text-xs text-[#475B78]">{scenario.description}</p>
                </div>
              </div>

              {/* Scenario Presets */}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {STRESS_SCENARIOS.map((item) => {
                  const selected = scenario.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setScenario(item)}
                      className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        selected
                          ? "border-[#1652F0] bg-[#EFF6FF] text-[#1652F0]"
                          : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475B78] hover:border-[#94A3B8] hover:text-[#0C1A2E]"
                      }`}
                    >
                      {item.shortLabel}
                    </button>
                  );
                })}
              </div>

              {/* Real-time Parameter Sliders */}
              <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-3">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label htmlFor="btc-shock-slider" className="font-medium text-[#0C1A2E]">
                      BTC Shock
                    </label>
                    <span className="font-mono font-semibold text-[#0C1A2E] tabular-nums">
                      {scenario.btcShockPct > 0 ? `+${scenario.btcShockPct}%` : `${scenario.btcShockPct}%`}
                    </span>
                  </div>
                  <input
                    id="btc-shock-slider"
                    type="range"
                    min={-60}
                    max={50}
                    step={2}
                    value={scenario.btcShockPct}
                    onChange={(e) => {
                      const btc = Number(e.target.value);
                      setScenario((prev) => ({
                        ...prev,
                        id: "custom",
                        name: `Custom Shock (BTC ${btc >= 0 ? "+" : ""}${btc}%)`,
                        shortLabel: `Custom ${btc >= 0 ? "+" : ""}${btc}%`,
                        btcShockPct: btc,
                        ethShockPct: Math.round(btc * 1.18),
                      }));
                    }}
                    className="aegis-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label htmlFor="alt-beta-slider" className="font-medium text-[#0C1A2E]">
                      Alt Beta Cascade
                    </label>
                    <span className="font-mono font-semibold text-[#0C1A2E] tabular-nums">
                      {scenario.altBetaMultiplier.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    id="alt-beta-slider"
                    type="range"
                    min={0.8}
                    max={2.4}
                    step={0.05}
                    value={scenario.altBetaMultiplier}
                    onChange={(e) =>
                      setScenario((prev) => ({
                        ...prev,
                        id: "custom",
                        name: "Custom Stress Parameters",
                        shortLabel: "Custom Shock",
                        altBetaMultiplier: Number(e.target.value),
                      }))
                    }
                    className="aegis-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label htmlFor="stable-haircut-slider" className="font-medium text-[#0C1A2E]">
                      Stable Haircut
                    </label>
                    <span className="font-mono font-semibold text-[#0C1A2E] tabular-nums">
                      -{scenario.stablecoinHaircutPct.toFixed(1)}%
                    </span>
                  </div>
                  <input
                    id="stable-haircut-slider"
                    type="range"
                    min={0}
                    max={15}
                    step={0.5}
                    value={scenario.stablecoinHaircutPct}
                    onChange={(e) =>
                      setScenario((prev) => ({
                        ...prev,
                        id: "custom",
                        name: "Custom Stress Parameters",
                        shortLabel: "Custom Shock",
                        stablecoinHaircutPct: Number(e.target.value),
                      }))
                    }
                    className="aegis-slider w-full"
                  />
                </div>
              </div>

              {/* Asset Impact Waterfall / Before-vs-After Bars */}
              <div className="mt-5">
                <StressChart
                  currentImpacts={currentStress.assetImpacts}
                  rebalancedImpacts={rebalancedStress?.assetImpacts}
                  showComparison={simulateRebalance}
                />
              </div>

              {/* Risk Diagnostic Flags */}
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {activeStress.riskFlags.slice(0, 4).map((flag) => (
                  <div
                    key={flag.id}
                    className={`rounded-lg border p-3 text-xs ${
                      flag.severity === "critical"
                        ? "border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]"
                        : flag.severity === "warning"
                          ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                          : "border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {flag.severity === "ok" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{flag.title}</span>
                    </div>
                    <p className="mt-1 leading-relaxed opacity-90">{flag.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Multi-Chain Holdings & Chain Distribution Table */}
            <section
              aria-label="Multi-chain wallet holdings breakdown"
              className="rounded-xl border border-[#D8E1EE] bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#0C1A2E]">
                    Multi-Chain Holdings X-Ray
                  </h2>
                  <p className="text-xs text-[#475B78]">
                    Unified balance, volatility beta, and target weight shift across chains
                  </p>
                </div>
                <span className="font-mono text-xs text-[#64748B]">
                  {portfolio.assets.length} assets tracked
                </span>
              </div>

              {/* Chain Distribution Stacked Bar */}
              <div className="mt-4">
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#EDF2F7]">
                  {activeStress.chainExposure.map((ch) => (
                    <div
                      key={ch.chain}
                      style={{ width: `${ch.weightPct}%`, backgroundColor: ch.color }}
                      title={`${ch.chain}: ${ch.weightPct}% (${formatUsd(ch.valueUsd)})`}
                      className="h-full transition-all duration-500"
                    />
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#475B78]">
                  {activeStress.chainExposure.map((ch) => (
                    <span key={ch.chain} className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: ch.color }}
                      />
                      <span className="font-medium text-[#0C1A2E]">{ch.chain}</span>
                      <span className="font-mono tabular-nums">{ch.weightPct}%</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Holdings Data Table */}
              <div className="mt-4 overflow-x-auto">
                <p className="mb-1.5 text-[11px] text-[#64748B] sm:hidden">
                  Scroll horizontally to view weight, 24h change, and beta
                </p>
                <table className="w-full min-w-[480px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-[#475B78]">
                      <th className="py-2 pr-3">Asset</th>
                      <th className="py-2 px-2">Chain</th>
                      <th className="py-2 px-2 text-right">Value</th>
                      <th className="py-2 px-2 text-right">Weight</th>
                      {agentRun && <th className="py-2 px-2 text-right">Target</th>}
                      <th className="py-2 px-2 text-right">24h</th>
                      <th className="py-2 pl-2 text-right">Beta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {portfolio.assets.map((asset) => {
                      const order =
                        orderByKey.get(`${asset.coinId}:${asset.chain.toLowerCase()}`) ??
                        orderByKey.get(asset.symbol.toUpperCase());
                      return (
                        <tr key={`${asset.coinId}-${asset.chain}`} className="hover:bg-[#F8FAFC]">
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-2">
                              <span
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold text-white"
                                style={{ backgroundColor: asset.iconColor }}
                              >
                                {asset.symbol.slice(0, 3)}
                              </span>
                              <div>
                                <div className="font-semibold text-[#0C1A2E]">{asset.symbol}</div>
                                <div className="text-[11px] text-[#64748B]">{asset.name}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-2">
                            <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#475B78]">
                              {asset.chain}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono font-medium text-[#0C1A2E] tabular-nums">
                            {formatUsd(asset.valueUsd)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-[#475B78] tabular-nums">
                            {asset.weightPct.toFixed(1)}%
                          </td>
                          {agentRun && (
                            <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                              {order ? (
                                <span
                                  className={`font-semibold ${
                                    order.action === "SELL"
                                      ? "text-[#BE123C]"
                                      : order.action === "BUY"
                                        ? "text-[#0F766E]"
                                        : "text-[#64748B]"
                                  }`}
                                >
                                  {order.targetWeightPct.toFixed(1)}%
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                          )}
                          <td
                            className={`py-2.5 px-2 text-right font-mono font-medium tabular-nums ${
                              asset.change24hPct >= 0 ? "text-[#0F766E]" : "text-[#BE123C]"
                            }`}
                          >
                            {asset.change24hPct >= 0 ? "+" : ""}
                            {asset.change24hPct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono text-[#0C1A2E] tabular-nums">
                            {asset.beta.toFixed(2)}x
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* RIGHT 5 COLS: Autonomous Rebalance Agent & MCP Inspector */}
          <div className="space-y-5 lg:col-span-5">
            <section
              aria-label="Autonomous Rebalance Agent and MCP Inspector"
              className="rounded-xl border border-[#D8E1EE] bg-white p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#1652F0]" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-[#0C1A2E]">
                      Autonomous Rebalance Agent
                    </h2>
                  </div>
                  <p className="mt-0.5 text-xs text-[#475B78]">
                    Synthesizes CoinStats macro insights, news risk, and VaR constraints into
                    actionable swaps.
                  </p>
                </div>
              </div>

              {/* Mandate Selector */}
              <div className="grid grid-cols-3 gap-2">
                {RISK_PROFILES.map((profile) => {
                  const selected = riskProfile === profile.id;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => setRiskProfile(profile.id)}
                      className={`cursor-pointer rounded-lg border p-2.5 text-left transition-colors ${
                        selected
                          ? "border-[#1652F0] bg-[#EFF6FF]"
                          : "border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#94A3B8]"
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          selected ? "text-[#1652F0]" : "text-[#0C1A2E]"
                        }`}
                      >
                        {profile.label}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#64748B]">
                        {profile.targetNote}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Primary Agent Trigger CTA */}
              <button
                type="button"
                onClick={() => void handleRunAgent()}
                disabled={isAgentRunning}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1652F0] px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0F3EC2] disabled:cursor-wait disabled:opacity-70"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                {isAgentRunning
                  ? "Running CoinStats MCP Tools..."
                  : "Run Rebalance Agent"}
              </button>

              {/* Dark Marine MCP Protocol Inspector */}
              <McpInspector
                trace={agentRun?.trace ?? []}
                isRunning={isAgentRunning}
                visibleCount={traceVisibleCount}
              />

              {/* Rebalance Output & Simulate Toggle */}
              {agentRun && traceVisibleCount >= agentRun.trace.length && (
                <div className="space-y-4 pt-1">
                  {/* Executive Diagnosis */}
                  <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 text-xs leading-relaxed text-[#0C1A2E]">
                    <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#1652F0]">
                      <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                      Agent Risk Diagnosis
                    </div>
                    <p>{agentRun.executiveSummary}</p>
                    <p className="mt-2 text-[#475B78]">{agentRun.macroDiagnosis}</p>
                  </div>

                  {/* Simulate & Copy Actions */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSimulateRebalance((prev) => !prev)}
                      className={`flex-1 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                        simulateRebalance
                          ? "bg-[#0F766E] text-white hover:bg-[#115E59]"
                          : "border border-[#0F766E] bg-[#F0FDFA] text-[#0F766E] hover:bg-[#CCFBF1]"
                      }`}
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      {simulateRebalance
                        ? "Simulating Rebalanced State"
                        : "Simulate Rebalance (Before → After)"}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyMarkdown}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D8E1EE] bg-white px-3 py-2.5 text-xs font-semibold text-[#0C1A2E] transition-colors hover:bg-[#F8FAFC]"
                    >
                      {copiedReport ? (
                        <Check className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-[#475B78]" aria-hidden="true" />
                      )}
                      {copiedReport ? "Copied MD" : "Copy Plan"}
                    </button>
                  </div>

                  {/* Concrete Swap Orders */}
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0C1A2E]">
                        Executable Rebalance Orders
                      </span>
                      <span className="font-mono text-[11px] text-[#0F766E] font-semibold">
                        +{agentRun.projectedHealthGain} health pts
                      </span>
                    </div>
                    <div className="space-y-2">
                      {agentRun.orders
                        .filter((o) => o.action !== "HOLD")
                        .map((order) => (
                          <div
                            key={`${order.coinId}-${order.chain}`}
                            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                    order.action === "SELL"
                                      ? "bg-[#FFE4E6] text-[#BE123C]"
                                      : "bg-[#CCFBF1] text-[#0F766E]"
                                  }`}
                                >
                                  {order.action}
                                </span>
                                <span className="text-xs font-semibold text-[#0C1A2E]">
                                  {order.symbol}
                                </span>
                                <span className="text-[11px] text-[#64748B]">
                                  {order.chain}
                                </span>
                              </div>
                              <div className="text-right font-mono text-xs tabular-nums">
                                <span
                                  className={`font-semibold ${
                                    order.action === "SELL"
                                      ? "text-[#BE123C]"
                                      : "text-[#0F766E]"
                                  }`}
                                >
                                  {order.deltaUsd >= 0 ? "+" : "-"}
                                  {formatUsd(Math.abs(order.deltaUsd))}
                                </span>
                                <span className="ml-1.5 text-[11px] text-[#64748B]">
                                  {order.currentWeightPct.toFixed(0)}% →{" "}
                                  {order.targetWeightPct.toFixed(0)}%
                                </span>
                              </div>
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-[#475B78]">
                              {order.rationale}
                            </p>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Lower Intelligence Row: News Catalysts + On-Chain Activity & API Coverage */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* CoinStats News Catalyst Scanner */}
          <section
            aria-label="CoinStats news catalyst scanner"
            className="rounded-xl border border-[#D8E1EE] bg-white p-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Newspaper className="h-4 w-4 text-[#1652F0]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#0C1A2E]">
                  CoinStats News Catalyst Scanner
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#64748B]">GET /news</span>
            </div>

            <div className="divide-y divide-[#F1F5F9]">
              {marketPulse.news.slice(0, 5).map((item) => {
                const affectsPortfolio = item.relatedSymbols.some((s) =>
                  heldSymbolSet.has(s.toUpperCase())
                );
                return (
                  <article key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold leading-snug text-[#0C1A2E] transition-colors hover:text-[#1652F0]"
                      >
                        {item.title}
                      </a>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold capitalize ${
                          item.sentiment === "bearish"
                            ? "bg-[#FFE4E6] text-[#BE123C]"
                            : item.sentiment === "bullish"
                              ? "bg-[#CCFBF1] text-[#0F766E]"
                              : "bg-[#F1F5F9] text-[#475B78]"
                        }`}
                      >
                        {item.sentiment}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#475B78]">{item.impactNote}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                      <span>{item.source}</span>
                      <span>·</span>
                      <span>{item.publishedAt}</span>
                      {item.relatedSymbols.map((sym) => (
                        <span
                          key={sym}
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            heldSymbolSet.has(sym.toUpperCase())
                              ? "bg-[#DBEAFE] text-[#1652F0]"
                              : "bg-[#F1F5F9] text-[#64748B]"
                          }`}
                        >
                          {sym}
                        </span>
                      ))}
                      {affectsPortfolio && (
                        <span className="text-[10px] font-semibold text-[#1652F0]">
                          In your portfolio
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Recent On-Chain Flows + CoinStats API Integration Matrix */}
          <section
            aria-label="Recent on-chain activity and CoinStats API endpoints"
            className="rounded-xl border border-[#D8E1EE] bg-white p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#1652F0]" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-[#0C1A2E]">
                    Recent Multi-Chain Activity
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-[#64748B]">
                  GET /wallet/transactions
                </span>
              </div>

              <div className="space-y-2.5">
                {portfolio.recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[#0C1A2E]">{tx.summary}</div>
                      <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-[#64748B]">
                        <span>{tx.chain}</span>
                        <span>·</span>
                        <span>{tx.timestamp}</span>
                        <span>·</span>
                        <span>{tx.hash}</span>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono font-semibold text-[#0C1A2E] tabular-nums">
                      {formatUsd(tx.amountUsd)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* CoinStats Open API v1 Coverage Card */}
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0C1A2E]">
                  Integrated CoinStats Open API v1 Endpoints
                </span>
                <button
                  type="button"
                  onClick={() => setApiModalOpen(true)}
                  className="cursor-pointer text-xs font-semibold text-[#1652F0] hover:underline"
                >
                  View telemetry ({telemetry.length})
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px]">
                {[
                  "/wallet/balances",
                  "/wallet/transactions",
                  "/wallet/blockchains",
                  "/coins",
                  "/insights/fear-and-greed",
                  "/insights/btc-dominance",
                  "/insights/rainbow-chart/bitcoin",
                  "/markets",
                  "/news",
                ].map((ep) => (
                  <span
                    key={ep}
                    className="rounded border border-[#D8E1EE] bg-white px-2 py-0.5 text-[#475B78]"
                  >
                    {ep}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Modals */}
      <ApiTelemetryModal
        isOpen={apiModalOpen}
        onClose={() => setApiModalOpen(false)}
        apiKey={apiKey}
        dataMode={dataMode}
        telemetry={telemetry}
        onSaveKey={handleSaveApiKey}
        onClearKey={handleClearApiKey}
      />
      <McpConfigModal isOpen={mcpModalOpen} onClose={() => setMcpModalOpen(false)} />
    </div>
  );
}
