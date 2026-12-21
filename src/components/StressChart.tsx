"use client";

import React from "react";
import { AssetStressImpact } from "@/lib/types";

interface StressChartProps {
  currentImpacts: AssetStressImpact[];
  rebalancedImpacts?: AssetStressImpact[];
  showComparison: boolean;
}

function formatCompactUsd(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "+";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}k`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function StressChart({
  currentImpacts,
  rebalancedImpacts,
  showComparison,
}: StressChartProps) {
  const topCurrent = currentImpacts.slice(0, 7);
  const rebalancedMap = new Map<string, AssetStressImpact>();
  if (rebalancedImpacts) {
    for (const r of rebalancedImpacts) {
      rebalancedMap.set(r.symbol, r);
    }
  }

  const maxAbsUsd = Math.max(
    1,
    ...topCurrent.map((i) => Math.abs(i.pnlUsd)),
    ...(rebalancedImpacts ? rebalancedImpacts.map((r) => Math.abs(r.pnlUsd)) : [0])
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475B78]">
        <span>Per-asset P&amp;L impact under active shock</span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#BE123C]" />
            Current portfolio
          </span>
          {showComparison && rebalancedImpacts && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0F766E]">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#0F766E]" />
              After Aegis rebalance
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {topCurrent.map((item) => {
          const isPositive = item.pnlUsd >= 0;
          const barWidthPct = Math.max(3, (Math.abs(item.pnlUsd) / maxAbsUsd) * 100);
          const reb = rebalancedMap.get(item.symbol);
          const isExited = showComparison && Boolean(rebalancedImpacts) && !reb;
          const rebWidthPct = reb
            ? Math.max(2, (Math.abs(reb.pnlUsd) / maxAbsUsd) * 100)
            : 0;

          return (
            <div key={`${item.symbol}-${item.chain}`} className="group">
              <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-[#0C1A2E]">{item.symbol}</span>
                  <span className="truncate text-[#64748B]">{item.chain}</span>
                  <span
                    className={`font-mono text-[11px] font-medium tabular-nums ${
                      isPositive ? "text-[#0F766E]" : "text-[#BE123C]"
                    }`}
                  >
                    {item.shockPct > 0 ? `+${item.shockPct}%` : `${item.shockPct}%`}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                  <span className={isPositive ? "text-[#0F766E] font-medium" : "text-[#BE123C] font-medium"}>
                    {formatCompactUsd(item.pnlUsd)}
                  </span>
                  {showComparison && reb && (
                    <span className="rounded bg-[#CCFBF1] px-1.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                      → {formatCompactUsd(reb.pnlUsd)}
                    </span>
                  )}
                  {isExited && (
                    <span className="rounded bg-[#CCFBF1] px-1.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                      → $0 (exited)
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDF2F7]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isPositive ? "bg-[#0F766E]" : "bg-[#BE123C]"
                    }`}
                    style={{ width: `${barWidthPct}%` }}
                  />
                </div>
                {showComparison && (reb || isExited) && (
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EDF2F7]">
                    <div
                      className="h-full rounded-full bg-[#0F766E] transition-all duration-500"
                      style={{ width: `${isExited ? 1.5 : rebWidthPct}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
