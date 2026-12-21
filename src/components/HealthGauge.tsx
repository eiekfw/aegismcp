"use client";

import React from "react";

interface HealthGaugeProps {
  score: number;
  grade: string;
  baselineScore?: number;
  isSimulated?: boolean;
}

export function HealthGauge({
  score,
  grade,
  baselineScore,
  isSimulated = false,
}: HealthGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 38;
  const circumference = Math.PI * radius; // semicircle length
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 78
      ? "#0F766E"
      : clamped >= 60
        ? "#1652F0"
        : clamped >= 45
          ? "#D97706"
          : "#BE123C";

  const badgeClass =
    clamped >= 78
      ? "bg-[#CCFBF1] text-[#0F766E]"
      : clamped >= 60
        ? "bg-[#DBEAFE] text-[#1D4ED8]"
        : clamped >= 45
          ? "bg-[#FEF3C7] text-[#B45309]"
          : "bg-[#FFE4E6] text-[#BE123C]";

  const delta =
    isSimulated && typeof baselineScore === "number" ? score - baselineScore : null;

  return (
    <div className="flex items-center gap-3.5">
      <div className="relative h-[54px] w-[92px] shrink-0">
        <svg
          viewBox="0 0 96 56"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={`Risk health score ${score} out of 100, rated ${grade}`}
        >
          {/* Background Track */}
          <path
            d="M 10 48 A 38 38 0 0 1 86 48"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Baseline Ghost Arc when simulating */}
          {isSimulated && typeof baselineScore === "number" && (
            <path
              d="M 10 48 A 38 38 0 0 1 86 48"
              fill="none"
              stroke="#94A3B8"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${circumference}`}
              strokeDashoffset={
                circumference - (Math.max(0, Math.min(100, baselineScore)) / 100) * circumference
              }
              opacity={0.45}
            />
          )}
          {/* Active Arc */}
          <path
            d="M 10 48 A 38 38 0 0 1 86 48"
            fill="none"
            stroke={strokeColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${circumference}`}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center">
          <span className="font-mono text-xl font-semibold leading-none tracking-tight text-[#0C1A2E] tabular-nums">
            {score}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${badgeClass}`}
          >
            {grade}
          </span>
          {delta !== null && delta !== 0 && (
            <span
              className={`font-mono text-xs font-semibold tabular-nums ${
                delta > 0 ? "text-[#0F766E]" : "text-[#BE123C]"
              }`}
            >
              {delta > 0 ? `+${delta}` : delta} pts
            </span>
          )}
        </div>
        <span className="text-xs text-[#475B78]">
          {isSimulated ? `Up from ${baselineScore}/100` : "Composite resilience index"}
        </span>
      </div>
    </div>
  );
}
