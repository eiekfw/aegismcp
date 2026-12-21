import {
  ApiTelemetryEntry,
  AssetCategory,
  MarketCoinTicker,
  MarketPulseData,
  NewsItem,
  PortfolioAsset,
  PortfolioSnapshot,
  WalletTransaction,
} from "@/lib/types";
import { getDemoMarketPulse, getDemoPortfolio } from "@/lib/coinstats/demo-data";

const DEFAULT_BASE_URL =
  process.env.COINSTATS_API_BASE_URL?.replace(/\/$/, "") ||
  "https://openapiv1.coinstats.app";

const STABLE_SYMBOLS = new Set([
  "USDC",
  "USDT",
  "DAI",
  "FDUSD",
  "USDE",
  "PYUSD",
  "TUSD",
  "FRAX",
  "USDS",
]);

const MEME_SYMBOLS = new Set([
  "PEPE",
  "DOGE",
  "SHIB",
  "WIF",
  "BONK",
  "FLOKI",
  "POPCAT",
  "BRETT",
  "MOG",
]);

const L1_SYMBOLS = new Set(["SOL", "BNB", "AVAX", "SUI", "TON", "ADA", "NEAR", "APT", "TRX"]);

const CHAIN_COLORS: Record<string, string> = {
  bitcoin: "#EA580C",
  ethereum: "#4F46E5",
  solana: "#14B8A6",
  arbitrum: "#2563EB",
  "arbitrum-one": "#2563EB",
  "arbitrum-wallet": "#2563EB",
  base: "#0284C7",
  "base-wallet": "#0284C7",
  polygon: "#7C3AED",
  "polygon-pos": "#7C3AED",
  "polygon-wallet": "#7C3AED",
  optimism: "#DC2626",
  "optimistic-ethereum": "#DC2626",
  "optimism-wallet": "#DC2626",
  bsc: "#CA8A04",
  binance_smart: "#CA8A04",
  binancesmartchain: "#CA8A04",
  avalanche: "#E11D48",
  "avalanche-wallet": "#E11D48",
};

const CONNECTION_ID_MAP: Record<string, string> = {
  ethereum: "ethereum",
  eth: "ethereum",
  arbitrum: "arbitrum-wallet",
  "arbitrum-one": "arbitrum-wallet",
  "arbitrum-wallet": "arbitrum-wallet",
  base: "base-wallet",
  "base-wallet": "base-wallet",
  polygon: "polygon-wallet",
  "polygon-pos": "polygon-wallet",
  "polygon-wallet": "polygon-wallet",
  optimism: "optimism-wallet",
  "optimistic-ethereum": "optimism-wallet",
  "optimism-wallet": "optimism-wallet",
  bsc: "binancesmartchain",
  bnb: "binancesmartchain",
  binance_smart: "binancesmartchain",
  binancesmartchain: "binancesmartchain",
  avalanche: "avalanche-wallet",
  avax: "avalanche-wallet",
  "avalanche-wallet": "avalanche-wallet",
  solana: "solana",
  sol: "solana",
  bitcoin: "bitcoin",
  btc: "bitcoin",
};

export function normalizeConnectionId(raw?: string): string | undefined {
  if (!raw || raw === "all") return undefined;
  const key = raw.trim().toLowerCase();
  return CONNECTION_ID_MAP[key] || key;
}

function formatChainDisplay(raw: string): string {
  const k = raw.trim().toLowerCase();
  const pretty: Record<string, string> = {
    "arbitrum-one": "Arbitrum",
    "arbitrum-wallet": "Arbitrum",
    arbitrum: "Arbitrum",
    "base-wallet": "Base",
    base: "Base",
    "polygon-pos": "Polygon",
    "polygon-wallet": "Polygon",
    polygon: "Polygon",
    "optimistic-ethereum": "Optimism",
    "optimism-wallet": "Optimism",
    optimism: "Optimism",
    binance_smart: "BNB Chain",
    binancesmartchain: "BNB Chain",
    "avalanche-wallet": "Avalanche",
    avalanche: "Avalanche",
    ethereum: "Ethereum",
    solana: "Solana",
    bitcoin: "Bitcoin",
  };
  return pretty[k] || raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function classifyAsset(symbolRaw: string): {
  category: AssetCategory;
  beta: number;
  annualVolPct: number;
  iconColor: string;
} {
  const symbol = symbolRaw.toUpperCase();
  if (symbol === "BTC" || symbol === "WBTC" || symbol === "CBBTC") {
    return { category: "btc", beta: 1.0, annualVolPct: 48, iconColor: "#EA580C" };
  }
  if (symbol === "ETH" || symbol === "WETH" || symbol === "STETH" || symbol === "WSTETH") {
    return { category: "eth", beta: 1.18, annualVolPct: 62, iconColor: "#4F46E5" };
  }
  if (STABLE_SYMBOLS.has(symbol)) {
    return { category: "stablecoin", beta: 0.02, annualVolPct: 1.5, iconColor: "#0369A1" };
  }
  if (MEME_SYMBOLS.has(symbol)) {
    return { category: "meme-high-beta", beta: 2.35, annualVolPct: 132, iconColor: "#16A34A" };
  }
  if (L1_SYMBOLS.has(symbol)) {
    return { category: "l1-major", beta: 1.52, annualVolPct: 78, iconColor: "#14B8A6" };
  }
  return { category: "defi-alt", beta: 1.72, annualVolPct: 88, iconColor: "#2563EB" };
}

export function resolveApiKey(headerKey?: string | null): string | null {
  const candidate = (headerKey || process.env.COINSTATS_API_KEY || "").trim();
  return candidate.length >= 8 ? candidate : null;
}

export interface CoinStatsFetchResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  telemetry: ApiTelemetryEntry;
}

export class CoinStatsClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(apiKey: string, baseUrl = DEFAULT_BASE_URL) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  async request<T>(
    endpoint: string,
    maxRetries = 2
  ): Promise<CoinStatsFetchResult<T>> {
    const url = `${this.baseUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
    const started = Date.now();
    let lastStatus = 500;
    let lastError = "Request failed";

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 9000);
        const res = await fetch(url, {
          method: "GET",
          headers: {
            Accept: "application/json",
            "X-API-KEY": this.apiKey,
          },
          cache: "no-store",
          signal: controller.signal,
        });
        clearTimeout(timeout);

        lastStatus = res.status;
        const latencyMs = Date.now() - started;

        if (res.ok) {
          const json = (await res.json()) as T;
          return {
            ok: true,
            data: json,
            telemetry: {
              id: `cs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              endpoint,
              method: "GET",
              status: res.status,
              latencyMs,
              mode: "live",
              timestamp: new Date().toISOString(),
            },
          };
        }

        if (res.status === 429 && attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
          continue;
        }

        const errBody = await res.text().catch(() => "");
        lastError =
          res.status === 401 || res.status === 403
            ? "Invalid or unauthorized CoinStats API key (HTTP " + res.status + ")"
            : `CoinStats API returned HTTP ${res.status}${errBody ? `: ${errBody.slice(0, 120)}` : ""}`;
        break;
      } catch (err) {
        lastError = err instanceof Error ? err.message : "Network error reaching CoinStats API";
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
          continue;
        }
      }
    }

    return {
      ok: false,
      error: lastError,
      telemetry: {
        id: `cs-err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        endpoint,
        method: "GET",
        status: lastStatus,
        latencyMs: Date.now() - started,
        mode: "live",
        timestamp: new Date().toISOString(),
        note: lastError,
      },
    };
  }

  getCoins(limit = 10) {
    return this.request<unknown>(`/coins?limit=${limit}&currency=USD`);
  }

  getCoinChart(coinId: string, period = "1m") {
    return this.request<unknown>(
      `/coins/${encodeURIComponent(coinId)}/charts?period=${encodeURIComponent(period)}`
    );
  }

  getBlockchains() {
    return this.request<unknown>("/wallet/blockchains");
  }

  getWalletBalances(address: string, connectionId?: string) {
    if (connectionId && connectionId !== "all") {
      return this.request<unknown>(
        `/wallet/balance?address=${encodeURIComponent(address)}&connectionId=${encodeURIComponent(connectionId)}`
      );
    }
    return this.request<unknown>(
      `/wallet/balances?address=${encodeURIComponent(address)}`
    );
  }

  getWalletTransactions(address: string, connectionId = "ethereum") {
    return this.request<unknown>(
      `/wallet/transactions?address=${encodeURIComponent(address)}&connectionId=${encodeURIComponent(connectionId)}&limit=8`
    );
  }

  getFearAndGreed() {
    return this.request<unknown>("/insights/fear-and-greed");
  }

  getBtcDominance() {
    return this.request<unknown>("/insights/btc-dominance?type=all");
  }

  getRainbowChart(coinId = "bitcoin") {
    return this.request<unknown>(
      `/insights/rainbow-chart/${encodeURIComponent(coinId)}`
    );
  }

  getMarkets() {
    return this.request<unknown>("/markets");
  }

  getNews(limit = 8) {
    return this.request<unknown>(`/news?limit=${limit}`);
  }
}

function asArray(input: unknown): Record<string, unknown>[] {
  if (Array.isArray(input)) {
    return input.filter((i): i is Record<string, unknown> => typeof i === "object" && i !== null);
  }
  if (typeof input === "object" && input !== null) {
    const obj = input as Record<string, unknown>;
    for (const key of ["result", "data", "balances", "coins", "news"]) {
      if (Array.isArray(obj[key])) {
        return (obj[key] as unknown[]).filter(
          (i): i is Record<string, unknown> => typeof i === "object" && i !== null
        );
      }
    }
  }
  return [];
}

function num(val: unknown, fallback = 0): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function str(val: unknown, fallback = ""): string {
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : fallback;
}

function inferNewsSentiment(title: string): "bullish" | "bearish" | "neutral" {
  const t = title.toLowerCase();
  const bearishKeywords = [
    "hack",
    "exploit",
    "crash",
    "dump",
    "liquidation",
    "unlock",
    "lawsuit",
    "sec",
    "outflow",
    "drop",
    "plunge",
    "depeg",
    "warning",
    "fear",
  ];
  const bullishKeywords = [
    "inflow",
    "surge",
    "rally",
    "etf",
    "approval",
    "upgrade",
    "adoption",
    "record",
    "breakout",
    "launch",
    "partnership",
    "ath",
  ];
  if (bearishKeywords.some((k) => t.includes(k))) return "bearish";
  if (bullishKeywords.some((k) => t.includes(k))) return "bullish";
  return "neutral";
}

function extractSymbolsFromText(title: string): string[] {
  const known = ["BTC", "ETH", "SOL", "ARB", "USDC", "USDT", "PEPE", "AAVE", "LINK", "PENDLE", "BNB", "AVAX"];
  const upper = title.toUpperCase();
  const found = known.filter((sym) => {
    if (sym === "BTC" && upper.includes("BITCOIN")) return true;
    if (sym === "ETH" && upper.includes("ETHEREUM")) return true;
    if (sym === "SOL" && upper.includes("SOLANA")) return true;
    if (sym === "ARB" && upper.includes("ARBITRUM")) return true;
    return new RegExp(`\\b${sym}\\b`).test(upper);
  });
  return found.length > 0 ? found.slice(0, 3) : ["BTC"];
}

export async function fetchMarketPulse(apiKey: string | null): Promise<MarketPulseData> {
  const fallback = getDemoMarketPulse();
  if (!apiKey) return fallback;

  const client = new CoinStatsClient(apiKey);
  const [coinsRes, fgRes, domRes, marketRes, newsRes, chainsRes, rainbowRes] =
    await Promise.all([
      client.getCoins(10),
      client.getFearAndGreed(),
      client.getBtcDominance(),
      client.getMarkets(),
      client.getNews(8),
      client.getBlockchains(),
      client.getRainbowChart("bitcoin"),
    ]);

  const telemetry: ApiTelemetryEntry[] = [
    coinsRes.telemetry,
    fgRes.telemetry,
    domRes.telemetry,
    marketRes.telemetry,
    newsRes.telemetry,
    chainsRes.telemetry,
    rainbowRes.telemetry,
  ];

  const anySucceeded = [coinsRes, fgRes, domRes, marketRes, newsRes].some((r) => r.ok);
  if (!anySucceeded) {
    return {
      ...fallback,
      telemetry,
      liveWarning:
        coinsRes.error ||
        "CoinStats API returned an error; showing clearly labeled Demo Snapshot instead.",
    };
  }

  // Parse top coins
  const rawCoins = coinsRes.ok ? asArray(coinsRes.data) : [];
  const topCoins: MarketCoinTicker[] =
    rawCoins.length > 0
      ? rawCoins.slice(0, 8).map((c) => ({
          coinId: str(c.id, str(c.coinId, str(c.symbol, "coin").toLowerCase())),
          symbol: str(c.symbol, "ASSET").toUpperCase(),
          name: str(c.name, str(c.symbol, "Asset")),
          priceUsd: num(c.price, 0),
          change24hPct: num(c.priceChange1d, num(c.priceChange24h, 0)),
          change7dPct: num(c.priceChange1w, num(c.priceChange7d, 0)),
          marketCapUsd: num(c.marketCap, 0),
          volume24hUsd: num(c.volume, 0),
        }))
      : fallback.topCoins;

  // Parse Fear & Greed
  let fearAndGreed = fallback.fearAndGreed;
  if (fgRes.ok && fgRes.data && typeof fgRes.data === "object") {
    const fgObj = fgRes.data as Record<string, unknown>;
    const nowNode = (fgObj.now as Record<string, unknown> | undefined) ?? fgObj;
    const yesterdayNode = fgObj.yesterday as Record<string, unknown> | undefined;
    const val = num(nowNode.value, fallback.fearAndGreed.value);
    fearAndGreed = {
      value: val,
      classification: str(nowNode.value_classification, val >= 65 ? "Greed" : val <= 35 ? "Fear" : "Neutral"),
      previousValue: num(yesterdayNode?.value, Math.max(0, val - 3)),
      updatedAt: new Date().toISOString(),
    };
  }

  // Parse BTC Dominance
  let btcDominance = fallback.btcDominance;
  if (domRes.ok && domRes.data) {
    const arr = asArray(domRes.data);
    if (arr.length > 0) {
      const latest = arr[arr.length - 1];
      const prev = arr[Math.max(0, arr.length - 8)];
      const latestPct = num(latest.value ?? latest[1 as unknown as string], fallback.btcDominance.percentage);
      const prevPct = num(prev?.value ?? prev?.[1 as unknown as string], latestPct);
      btcDominance = {
        percentage: Number(latestPct.toFixed(2)),
        change7dPct: Number((latestPct - prevPct).toFixed(2)),
      };
    } else if (typeof domRes.data === "object") {
      const d = domRes.data as Record<string, unknown>;
      const list = Array.isArray(d.data) ? d.data : [];
      if (list.length > 0) {
        const lastTuple = list[list.length - 1];
        if (Array.isArray(lastTuple) && lastTuple.length >= 2) {
          const latestPct = num(lastTuple[1], fallback.btcDominance.percentage);
          const prevTuple = list[Math.max(0, list.length - 8)];
          const prevPct = Array.isArray(prevTuple) ? num(prevTuple[1], latestPct) : latestPct;
          btcDominance = {
            percentage: Number(latestPct.toFixed(2)),
            change7dPct: Number((latestPct - prevPct).toFixed(2)),
          };
        }
      }
    }
  }

  // Parse global market
  let globalMarket = fallback.globalMarket;
  if (marketRes.ok && marketRes.data && typeof marketRes.data === "object") {
    const m = marketRes.data as Record<string, unknown>;
    globalMarket = {
      marketCapUsd: num(m.marketCap, fallback.globalMarket.marketCapUsd),
      volume24hUsd: num(m.volume, fallback.globalMarket.volume24hUsd),
      marketCapChange24hPct: num(m.marketCapChange, fallback.globalMarket.marketCapChange24hPct),
      supportedBlockchains: chainsRes.ok
        ? Math.max(asArray(chainsRes.data).length, 100)
        : fallback.globalMarket.supportedBlockchains,
    };
  }

  // Parse Rainbow Chart
  const btcPrice = topCoins.find((c) => c.symbol === "BTC")?.priceUsd ?? fallback.rainbowChart.currentPriceUsd;
  let rainbowChart = { ...fallback.rainbowChart, currentPriceUsd: btcPrice };
  if (rainbowRes.ok && Array.isArray(rainbowRes.data) && rainbowRes.data.length > 0) {
    const latest = rainbowRes.data[rainbowRes.data.length - 1] as Record<string, unknown>;
    const price = num(latest.price, btcPrice);
    rainbowChart = {
      coinId: "bitcoin",
      currentPriceUsd: price,
      bandName: price > 120000 ? "FOMO / Overheated" : price > 80000 ? "HODL! / Mid-Cycle" : "Accumulate Zone",
      bandIndex: price > 120000 ? 6 : price > 80000 ? 4 : 2,
      signal:
        price > 120000
          ? "Elevated rainbow band: lock gains into stable reserves."
          : "Mid-cycle rainbow band: maintain core BTC/ETH and cap altcoin leverage.",
    };
  }

  // Parse news
  const rawNews = newsRes.ok ? asArray(newsRes.data) : [];
  const news: NewsItem[] =
    rawNews.length > 0
      ? rawNews.slice(0, 6).map((n, idx) => {
          const title = str(n.title, "Crypto market update");
          const sentiment = inferNewsSentiment(title);
          return {
            id: str(n.id, `live-news-${idx}`),
            title,
            source: str(n.source, "CoinStats News"),
            publishedAt: n.feedDate
              ? new Date(num(n.feedDate, Date.now())).toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Live",
            link: str(n.link, "https://coinstats.app/news/"),
            relatedSymbols: extractSymbolsFromText(title),
            sentiment,
            impactNote:
              sentiment === "bearish"
                ? "Detected downside catalyst in live CoinStats news feed."
                : sentiment === "bullish"
                  ? "Supportive momentum headline from live CoinStats news feed."
                  : "Contextual market development from live CoinStats news feed.",
          };
        })
      : fallback.news;

  return {
    mode: "live",
    fetchedAt: new Date().toISOString(),
    fearAndGreed,
    btcDominance,
    rainbowChart,
    globalMarket,
    topCoins,
    news,
    telemetry,
  };
}

export async function fetchWalletPortfolio(params: {
  apiKey: string | null;
  presetId?: string;
  address?: string;
  connectionId?: string;
}): Promise<PortfolioSnapshot> {
  const presetId = params.presetId || "defi-degen";
  const address = params.address?.trim();

  if (!params.apiKey || !address) {
    return getDemoPortfolio(presetId);
  }

  const client = new CoinStatsClient(params.apiKey);
  const connectionId = normalizeConnectionId(params.connectionId);

  const [balRes, txRes] = await Promise.all([
    client.getWalletBalances(address, connectionId),
    client.getWalletTransactions(address, connectionId || "ethereum"),
  ]);

  const telemetry: ApiTelemetryEntry[] = [balRes.telemetry, txRes.telemetry];

  if (!balRes.ok) {
    const demo = getDemoPortfolio(presetId);
    return {
      ...demo,
      telemetry,
      liveWarning: balRes.error || "Failed to fetch live wallet from CoinStats API.",
    };
  }

  // CoinStats /wallet/balances can return [{ blockchain, balances: [...] }] OR flat token array
  const rawList = asArray(balRes.data);
  const parsedAssets: PortfolioAsset[] = [];

  for (const item of rawList) {
    if (Array.isArray(item.balances)) {
      const chainName = str(item.blockchain, str(item.connectionId, "Ethereum"));
      const chainKey = chainName.toLowerCase();
      for (const tok of asArray(item.balances)) {
        const amount = num(tok.amount, 0);
        const price = num(tok.price, 0);
        const valueUsd = amount * price;
        if (valueUsd < 1) continue;
        const symbol = str(tok.symbol, "TOKEN").toUpperCase();
        const cls = classifyAsset(symbol);
        parsedAssets.push({
          coinId: str(tok.coinId, symbol.toLowerCase()),
          symbol,
          name: str(tok.name, symbol),
          chain: formatChainDisplay(chainName),
          chainId: chainKey,
          amount,
          priceUsd: price,
          valueUsd: Number(valueUsd.toFixed(2)),
          weightPct: 0,
          change24hPct: num(tok.pCh24h, num(tok.priceChange1d, 0)),
          change7dPct: num(tok.priceChange1w, 0),
          category: cls.category,
          beta: cls.beta,
          annualVolPct: cls.annualVolPct,
          iconColor: CHAIN_COLORS[chainKey] || cls.iconColor,
        });
      }
    } else {
      const amount = num(item.amount, 0);
      const price = num(item.price, 0);
      const valueUsd = amount * price;
      if (valueUsd < 1) continue;
      const symbol = str(item.symbol, "TOKEN").toUpperCase();
      const chainName = str(item.chain, connectionId || "Ethereum");
      const chainKey = chainName.toLowerCase();
      const cls = classifyAsset(symbol);
      parsedAssets.push({
        coinId: str(item.coinId, symbol.toLowerCase()),
        symbol,
        name: str(item.name, symbol),
        chain: formatChainDisplay(chainName),
        chainId: chainKey,
        amount,
        priceUsd: price,
        valueUsd: Number(valueUsd.toFixed(2)),
        weightPct: 0,
        change24hPct: num(item.pCh24h, num(item.priceChange1d, 0)),
        change7dPct: num(item.priceChange1w, 0),
        category: cls.category,
        beta: cls.beta,
        annualVolPct: cls.annualVolPct,
        iconColor: CHAIN_COLORS[chainKey] || cls.iconColor,
      });
    }
  }

  if (parsedAssets.length === 0) {
    const demo = getDemoPortfolio(presetId);
    return {
      ...demo,
      address,
      telemetry,
      liveWarning:
        "CoinStats API returned 0 funded token balances (>= $1) for this address. Showing Demo Snapshot so you can continue testing.",
    };
  }

  const totalValueUsd = parsedAssets.reduce((sum, a) => sum + a.valueUsd, 0);
  const assets = parsedAssets
    .map((a) => ({
      ...a,
      weightPct: Number(((a.valueUsd / totalValueUsd) * 100).toFixed(2)),
    }))
    .sort((a, b) => b.valueUsd - a.valueUsd)
    .slice(0, 14);

  const change24hUsd = assets.reduce(
    (sum, a) => sum + a.valueUsd * (a.change24hPct / 100),
    0
  );
  const change24hPct = totalValueUsd > 0 ? (change24hUsd / totalValueUsd) * 100 : 0;

  const rawTxs = txRes.ok ? asArray(txRes.data) : [];
  const recentTransactions: WalletTransaction[] = rawTxs.slice(0, 5).map((t, i) => ({
    id: str(t.id, `live-tx-${i}`),
    timestamp: t.timeStamp ? new Date(num(t.timeStamp) * 1000).toLocaleDateString() : "Recent",
    chain: connectionId || "Multi-Chain",
    type: "transfer",
    summary: str(t.type, "On-chain transaction") + (t.mainContent ? ` · ${str(t.mainContent)}` : ""),
    amountUsd: num(t.totalWorth, 0),
    hash: str(t.hash, "0x...").slice(0, 14),
  }));

  return {
    id: `live-${address.slice(0, 10)}`,
    label: "Live On-Chain Wallet",
    subtitle: `Scanned via CoinStats Open API v1 (${Array.from(new Set(assets.map((a) => a.chain))).join(", ")})`,
    address,
    chainsScanned: Array.from(new Set(assets.map((a) => a.chain))),
    totalValueUsd: Number(totalValueUsd.toFixed(2)),
    change24hUsd: Number(change24hUsd.toFixed(2)),
    change24hPct: Number(change24hPct.toFixed(2)),
    assets,
    recentTransactions,
    mode: "live",
    fetchedAt: new Date().toISOString(),
    telemetry,
  };
}
