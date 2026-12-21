"use client";

import React, { useState } from "react";
import {
  Activity,
  CheckCircle2,
  KeyRound,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { ApiTelemetryEntry, DataMode } from "@/lib/types";

interface ApiTelemetryModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
  dataMode: DataMode;
  telemetry: ApiTelemetryEntry[];
  onSaveKey: (newKey: string) => Promise<{ ok: boolean; error?: string }>;
  onClearKey: () => void;
}

export function ApiTelemetryModal({
  isOpen,
  onClose,
  apiKey,
  dataMode,
  telemetry,
  onSaveKey,
  onClearKey,
}: ApiTelemetryModalProps) {
  const [draftKey, setDraftKey] = useState(apiKey);
  const [verifying, setVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  if (!isOpen) return null;

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setVerifying(true);
    setStatusMessage(null);
    const result = await onSaveKey(draftKey.trim());
    setVerifying(false);
    if (result.ok) {
      setStatusMessage({
        type: "ok",
        text: "CoinStats Open API v1 key verified. All requests are now running live.",
      });
    } else {
      setStatusMessage({
        type: "error",
        text: result.error || "Key verification failed. Check your CoinStats API key.",
      });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1A2E]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#D8E1EE] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1652F0]">
              <KeyRound className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 id="api-modal-title" className="text-base font-semibold text-[#0C1A2E]">
                CoinStats API Connector &amp; Live Telemetry
              </h2>
              <p className="text-xs text-[#475B78]">
                Proxied securely via Next.js route handlers to{" "}
                <code className="font-mono text-[#0C1A2E]">https://openapiv1.coinstats.app</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close API connector dialog"
            className="cursor-pointer rounded-lg p-1.5 text-[#475B78] transition-colors hover:bg-[#F1F5F9] hover:text-[#0C1A2E]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          {/* Status Banner */}
          <div
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
              dataMode === "live"
                ? "border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]"
                : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
            }`}
          >
            {dataMode === "live" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div className="leading-relaxed">
              {dataMode === "live" ? (
                <>
                  <strong>Live CoinStats Open API v1 active.</strong> Market pulse, multi-chain
                  wallet balances, Fear &amp; Greed, BTC Dominance, Rainbow Chart, and news are
                  queried directly with your API key.
                </>
              ) : (
                <>
                  <strong>Demo Snapshot Mode active.</strong> No CoinStats API key is configured
                  yet. Paste your hackathon API key below (or set{" "}
                  <code className="font-mono">COINSTATS_API_KEY</code> in{" "}
                  <code className="font-mono">.env.local</code>) to switch immediately to live
                  on-chain calls.
                </>
              )}
            </div>
          </div>

          {/* API Key Input Form */}
          <form onSubmit={handleVerify} className="space-y-3">
            <label
              htmlFor="coinstats-key-input"
              className="block text-xs font-semibold text-[#0C1A2E]"
            >
              CoinStats X-API-KEY (stored in session memory only)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="coinstats-key-input"
                type="password"
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="Paste your CoinStats Open API key from openapi.coinstats.app"
                className="flex-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#0C1A2E] placeholder:text-[#94A3B8] focus:border-[#1652F0] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={verifying || draftKey.trim().length < 8}
                className="cursor-pointer rounded-lg bg-[#1652F0] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F3EC2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {verifying ? "Verifying..." : "Verify & Connect"}
              </button>
              {apiKey && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftKey("");
                    setStatusMessage(null);
                    onClearKey();
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-medium text-[#475B78] transition-colors hover:bg-[#F8FAFC] hover:text-[#BE123C]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>

            {statusMessage && (
              <p
                className={`text-xs font-medium ${
                  statusMessage.type === "ok" ? "text-[#0F766E]" : "text-[#BE123C]"
                }`}
              >
                {statusMessage.text}
              </p>
            )}
          </form>

          {/* Telemetry Log */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0C1A2E]">
                <Activity className="h-3.5 w-3.5 text-[#1652F0]" />
                Recent CoinStats Endpoint Telemetry ({telemetry.length})
              </div>
              <span className="font-mono text-[11px] text-[#64748B]">
                Header: X-API-KEY
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[11px] font-semibold text-[#475B78]">
                  <tr>
                    <th className="px-3 py-2">Endpoint</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Mode</th>
                    <th className="px-3 py-2 text-right">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] font-mono text-[11px]">
                  {telemetry.slice(0, 12).map((t) => (
                    <tr key={t.id} className="bg-white">
                      <td className="px-3 py-2 text-[#0C1A2E]">{t.endpoint}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded px-1.5 py-0.5 font-semibold ${
                            t.status >= 200 && t.status < 300
                              ? "bg-[#CCFBF1] text-[#0F766E]"
                              : "bg-[#FFE4E6] text-[#BE123C]"
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-[#475B78]">{t.mode}</td>
                      <td className="px-3 py-2 text-right text-[#475B78] tabular-nums">
                        {t.latencyMs}ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
