import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  fetchMarketPulse,
  fetchWalletPortfolio,
  resolveApiKey,
} from "@/lib/coinstats/client";
import { runRebalanceAgent } from "@/lib/agent/rebalance-agent";
import { STRESS_SCENARIOS } from "@/lib/risk-engine/quant";

export const dynamic = "force-dynamic";

const RunAgentBodySchema = z.object({
  presetId: z.string().optional().default("defi-degen"),
  address: z.string().optional(),
  connectionId: z.string().optional(),
  riskProfile: z.enum(["preservation", "balanced", "alpha"]).default("balanced"),
  scenario: z
    .object({
      id: z.string(),
      name: z.string(),
      shortLabel: z.string().optional().default("Custom"),
      description: z.string().optional().default("Custom stress scenario"),
      btcShockPct: z.number().min(-80).max(100),
      ethShockPct: z.number().min(-85).max(120),
      altBetaMultiplier: z.number().min(0.5).max(3.0),
      stablecoinHaircutPct: z.number().min(0).max(25),
    })
    .optional(),
});

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json();
    const parsed = RunAgentBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid agent request payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { presetId, address, connectionId, riskProfile, scenario } = parsed.data;
    const apiKey = resolveApiKey(request.headers.get("x-coinstats-key"));

    const [portfolio, marketPulse] = await Promise.all([
      fetchWalletPortfolio({ apiKey, presetId, address, connectionId }),
      fetchMarketPulse(apiKey),
    ]);

    const activeScenario = scenario ?? STRESS_SCENARIOS[0];
    const result = runRebalanceAgent({
      portfolio,
      marketPulse,
      scenario: activeScenario,
      riskProfile,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to execute AegisMCP agent pipeline",
      },
      { status: 500 }
    );
  }
}
