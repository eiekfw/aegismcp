"use client";

import React, { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronRight, Cpu, Terminal } from "lucide-react";
import { McpToolTraceStep } from "@/lib/types";

interface McpInspectorProps {
  trace: McpToolTraceStep[];
  isRunning: boolean;
  visibleCount: number;
}

export function McpInspector({ trace, isRunning, visibleCount }: McpInspectorProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  return (
    <div className="rounded-xl border border-[#1E2E47] bg-[#0B1526] text-[#E2E8F0] shadow-xs">
      <div className="flex items-center justify-between border-b border-[#1E2E47] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
          <span className="text-xs font-semibold tracking-tight text-white">
            MCP Protocol Execution Trace
          </span>
        </div>
        <div className="flex items-center gap-2">
          {isRunning ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1D4ED8]/30 px-2.5 py-0.5 font-mono text-[11px] text-[#93C5FD]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#60A5FA]" />
              Executing tools...
            </span>
          ) : trace.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E]/30 px-2.5 py-0.5 font-mono text-[11px] text-[#5EEAD4]">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              {trace.length} calls verified
            </span>
          ) : (
            <span className="font-mono text-[11px] text-[#94A3B8]">Idle · Ready</span>
          )}
        </div>
      </div>

      <div className="divide-y divide-[#162338] px-3 py-2">
        {trace.length === 0 && !isRunning ? (
          <div className="flex items-start gap-2.5 py-4 px-1 text-xs text-[#94A3B8]">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
            <div>
              <p className="font-medium text-[#CBD5E1]">
                Awaiting agent execution
              </p>
              <p className="mt-1 leading-relaxed text-[#94A3B8]">
                Click <span className="font-semibold text-white">Run Rebalance Agent</span> to
                stream live CoinStats MCP tool calls, macro insights, news catalysts, and
                rebalance optimization payloads.
              </p>
            </div>
          </div>
        ) : (
          trace.slice(0, visibleCount).map((step) => {
            const isOpen = expandedIndex === step.stepIndex;
            return (
              <div key={step.stepIndex} className="py-2">
                <button
                  type="button"
                  onClick={() => setExpandedIndex(isOpen ? null : step.stepIndex)}
                  className="flex w-full cursor-pointer items-start justify-between gap-2 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-[#60A5FA]"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
                    ) : (
                      <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-[#93C5FD]">
                          {step.toolName}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                            step.mode === "live"
                              ? "bg-[#0F766E]/30 text-[#5EEAD4]"
                              : "bg-[#B45309]/30 text-[#FCD34D]"
                          }`}
                        >
                          {step.mode === "live" ? "LIVE" : "SNAPSHOT"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#CBD5E1]">
                        {step.responseSummary}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#94A3B8] tabular-nums">
                    {step.durationMs}ms
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-1.5 ml-6 rounded-lg border border-[#1E2E47] bg-[#070E1A] p-2.5 font-mono text-[11px] text-[#93C5FD]">
                    <div className="mb-1 flex items-center justify-between text-[10px] text-[#64748B]">
                      <span>{step.endpoint}</span>
                      <span>{step.server}</span>
                    </div>
                    <pre className="overflow-x-auto whitespace-pre-wrap break-all text-[#CBD5E1]">
                      {JSON.stringify(step.requestPayload, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
