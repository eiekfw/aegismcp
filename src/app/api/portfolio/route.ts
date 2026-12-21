import { NextRequest, NextResponse } from "next/server";
import { fetchWalletPortfolio, resolveApiKey } from "@/lib/coinstats/client";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const presetId = searchParams.get("preset") || "defi-degen";
  const address = searchParams.get("address") || undefined;
  const connectionId = searchParams.get("connectionId") || undefined;
  const apiKey = resolveApiKey(request.headers.get("x-coinstats-key"));

  const portfolio = await fetchWalletPortfolio({
    apiKey,
    presetId,
    address,
    connectionId,
  });

  return NextResponse.json(portfolio, { status: 200 });
}
