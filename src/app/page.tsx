import React from "react";
import {
  fetchMarketPulse,
  fetchWalletPortfolio,
  resolveApiKey,
} from "@/lib/coinstats/client";
import { AegisWorkbench } from "@/components/AegisWorkbench";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const apiKey = resolveApiKey();
  const [initialPortfolio, initialMarketPulse] = await Promise.all([
    fetchWalletPortfolio({ apiKey, presetId: "defi-degen" }),
    fetchMarketPulse(apiKey),
  ]);

  return (
    <AegisWorkbench
      initialPortfolio={initialPortfolio}
      initialMarketPulse={initialMarketPulse}
    />
  );
}
