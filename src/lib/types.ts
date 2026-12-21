export type DataMode = "live" | "demo-snapshot";

export type RiskProfile = "preservation" | "balanced" | "alpha";

export type AssetCategory =
  | "btc"
  | "eth"
  | "stablecoin"
  | "l1-major"
  | "defi-alt"
  | "meme-high-beta";

export interface ApiTelemetryEntry {
  id: string;
  endpoint: string;
  method: "GET" | "POST";
  status: number;
  latencyMs: number;
  mode: DataMode;
  timestamp: string;
  note?: string;
}

export interface PortfolioAsset {
  coinId: string;
  symbol: string;
  name: string;
  chain: string;
  chainId: string;
  amount: number;
  priceUsd: number;
  valueUsd: number;
  weightPct: number;
  change24hPct: number;
  change7dPct: number;
  category: AssetCategory;
  beta: number;
  annualVolPct: number;
  iconColor: string;
}

export interface WalletTransaction {
  id: string;
  timestamp: string;
  chain: string;
  type: "swap" | "transfer" | "stake" | "bridge";
  summary: string;
  amountUsd: number;
  hash: string;
}

export interface PortfolioSnapshot {
  id: string;
  label: string;
  subtitle: string;
  address: string;
  chainsScanned: string[];
  totalValueUsd: number;
  change24hUsd: number;
  change24hPct: number;
  assets: PortfolioAsset[];
  recentTransactions: WalletTransaction[];
  mode: DataMode;
  fetchedAt: string;
  telemetry: ApiTelemetryEntry[];
  liveWarning?: string;
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  publishedAt: string;
  link: string;
  relatedSymbols: string[];
  sentiment: "bullish" | "bearish" | "neutral";
  impactNote: string;
}

export interface MarketCoinTicker {
  coinId: string;
  symbol: string;
  name: string;
  priceUsd: number;
  change24hPct: number;
  change7dPct: number;
  marketCapUsd: number;
  volume24hUsd: number;
}

export interface MarketPulseData {
  mode: DataMode;
  fetchedAt: string;
  fearAndGreed: {
    value: number;
    classification: string;
    previousValue: number;
    updatedAt: string;
  };
  btcDominance: {
    percentage: number;
    change7dPct: number;
  };
  rainbowChart: {
    coinId: string;
    currentPriceUsd: number;
    bandName: string;
    bandIndex: number; // 0 (Fire Sale) .. 8 (Maximum Bubble)
    signal: string;
  };
  globalMarket: {
    marketCapUsd: number;
    volume24hUsd: number;
    marketCapChange24hPct: number;
    supportedBlockchains: number;
  };
  topCoins: MarketCoinTicker[];
  news: NewsItem[];
  telemetry: ApiTelemetryEntry[];
  liveWarning?: string;
}

export interface StressScenario {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
  btcShockPct: number;
  ethShockPct: number;
  altBetaMultiplier: number;
  stablecoinHaircutPct: number;
}

export interface AssetStressImpact {
  coinId: string;
  symbol: string;
  name: string;
  chain: string;
  category: AssetCategory;
  beforeUsd: number;
  afterUsd: number;
  pnlUsd: number;
  shockPct: number;
  weightBeforePct: number;
  weightAfterPct: number;
}

export interface ChainExposure {
  chain: string;
  valueUsd: number;
  weightPct: number;
  color: string;
}

export interface RiskFlag {
  id: string;
  severity: "critical" | "warning" | "ok";
  title: string;
  detail: string;
}

export interface StressResult {
  scenarioId: string;
  scenarioName: string;
  totalBeforeUsd: number;
  totalAfterUsd: number;
  totalPnlUsd: number;
  totalDrawdownPct: number;
  var95Usd: number;
  var95Pct: number;
  hhiNormalized: number; // 0 - 10000
  hhiRating: "Diversified" | "Moderate" | "Concentrated";
  annualVolatilityPct: number;
  weightedBeta: number;
  stablecoinPct: number;
  healthScore: number; // 0 - 100
  healthGrade: "Strong" | "Guarded" | "Fragile" | "Critical";
  assetImpacts: AssetStressImpact[];
  chainExposure: ChainExposure[];
  riskFlags: RiskFlag[];
}

export interface McpToolTraceStep {
  stepIndex: number;
  toolName: string;
  server: "coinstats-mcp" | "aegis-quant-mcp";
  endpoint: string;
  durationMs: number;
  status: "ok" | "fallback";
  mode: DataMode;
  requestPayload: Record<string, unknown>;
  responseSummary: string;
}

export interface RebalanceOrder {
  coinId: string;
  symbol: string;
  name: string;
  chain: string;
  category: AssetCategory;
  action: "SELL" | "BUY" | "HOLD";
  currentWeightPct: number;
  targetWeightPct: number;
  deltaWeightPct: number;
  deltaUsd: number;
  rationale: string;
}

export interface AgentRunResult {
  runId: string;
  timestamp: string;
  mode: DataMode;
  riskProfile: RiskProfile;
  macroDiagnosis: string;
  executiveSummary: string;
  matchedCatalysts: NewsItem[];
  trace: McpToolTraceStep[];
  orders: RebalanceOrder[];
  rebalancedAssets: PortfolioAsset[];
  beforeStress: StressResult;
  afterStress: StressResult;
  projectedHealthGain: number;
  projectedDrawdownReductionPct: number;
  markdownReport: string;
  telemetry: ApiTelemetryEntry[];
}
