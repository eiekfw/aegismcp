import { NextRequest, NextResponse } from "next/server";
import { CoinStatsClient } from "@/lib/coinstats/client";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as { apiKey?: string };
    const apiKey = (body.apiKey || request.headers.get("x-coinstats-key") || "").trim();

    if (apiKey.length < 8) {
      return NextResponse.json(
        { ok: false, error: "Please provide a valid CoinStats API key." },
        { status: 400 }
      );
    }

    const client = new CoinStatsClient(apiKey);
    const [marketsRes, fgRes] = await Promise.all([
      client.getMarkets(),
      client.getFearAndGreed(),
    ]);

    const ok = marketsRes.ok || fgRes.ok;
    return NextResponse.json(
      {
        ok,
        error: ok ? undefined : marketsRes.error || fgRes.error || "Verification failed",
        telemetry: [marketsRes.telemetry, fgRes.telemetry],
      },
      { status: ok ? 200 : 401 }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Connection error" },
      { status: 500 }
    );
  }
}
