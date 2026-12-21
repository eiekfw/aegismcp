import { NextRequest, NextResponse } from "next/server";
import { fetchMarketPulse, resolveApiKey } from "@/lib/coinstats/client";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const apiKey = resolveApiKey(request.headers.get("x-coinstats-key"));
  const pulse = await fetchMarketPulse(apiKey);
  return NextResponse.json(pulse, { status: 200 });
}
