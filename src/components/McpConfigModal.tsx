"use client";

import React, { useState } from "react";
import { Check, Copy, Plug, X } from "lucide-react";

interface McpConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CONFIG_TABS = [
  {
    id: "claude",
    label: "Claude Desktop (Local AegisMCP)",
    description:
      "Runs this repository's standalone CoinStats risk & rebalance MCP server over stdio.",
    snippet: JSON.stringify(
      {
        mcpServers: {
          "aegismcp-coinstats": {
            command: "npx",
            args: ["tsx", "mcp-server/src/index.ts"],
            env: {
              COINSTATS_API_KEY: "<YOUR_COINSTATS_API_KEY>",
            },
          },
        },
      },
      null,
      2
    ),
  },
  {
    id: "hosted",
    label: "CoinStats Official Hosted MCP",
    description:
      "Pair AegisMCP with CoinStats' official OAuth 2.1 hosted MCP endpoint for 40+ portfolio tools.",
    snippet: JSON.stringify(
      {
        mcpServers: {
          coinstats: {
            url: "https://mcp.coinstats.app/mcp",
          },
        },
      },
      null,
      2
    ),
  },
];

const MCP_TOOLS = [
  {
    name: "coinstats_market_pulse",
    desc: "Fetches Fear & Greed, BTC Dominance, Rainbow Chart band, and global market caps.",
  },
  {
    name: "coinstats_wallet_xray",
    desc: "Scans EVM, Solana, and Bitcoin wallet holdings across 120+ blockchains.",
  },
  {
    name: "aegis_stress_test_portfolio",
    desc: "Computes crash drawdown, 30-day 95% VaR, HHI concentration, and Risk Health Score.",
  },
  {
    name: "aegis_generate_rebalance_plan",
    desc: "Generates macro-calibrated SELL/BUY rebalance orders and Before/After risk deltas.",
  },
];

export function McpConfigModal({ isOpen, onClose }: McpConfigModalProps) {
  const [activeTab, setActiveTab] = useState("claude");
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const tab = CONFIG_TABS.find((t) => t.id === activeTab) ?? CONFIG_TABS[0];

  function handleCopy() {
    navigator.clipboard.writeText(tab.snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1A2E]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mcp-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#D8E1EE] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B1526] text-[#60A5FA]">
              <Plug className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 id="mcp-modal-title" className="text-base font-semibold text-[#0C1A2E]">
                Connect AegisMCP to Claude Desktop &amp; Cursor
              </h2>
              <p className="text-xs text-[#475B78]">
                Includes a runnable <code className="font-mono">mcp-server/src/index.ts</code>{" "}
                built with <code className="font-mono">@modelcontextprotocol/sdk</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close MCP configuration dialog"
            className="cursor-pointer rounded-lg p-1.5 text-[#475B78] transition-colors hover:bg-[#F1F5F9] hover:text-[#0C1A2E]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          <div className="flex gap-2">
            {CONFIG_TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setCopied(false);
                }}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === item.id
                    ? "bg-[#0C1A2E] text-white"
                    : "bg-[#F1F5F9] text-[#475B78] hover:text-[#0C1A2E]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-[#475B78]">{tab.description}</p>

          <div className="relative rounded-xl border border-[#1E2E47] bg-[#0B1526] p-4">
            <button
              type="button"
              onClick={handleCopy}
              className="absolute right-3 top-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-white/20"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#5EEAD4]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy JSON"}
            </button>
            <pre className="overflow-x-auto pr-20 font-mono text-xs leading-relaxed text-[#CBD5E1]">
              {tab.snippet}
            </pre>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold text-[#0C1A2E]">
              Exposed AegisMCP Server Tools
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {MCP_TOOLS.map((tool) => (
                <div
                  key={tool.name}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                >
                  <code className="font-mono text-xs font-semibold text-[#1652F0]">
                    {tool.name}
                  </code>
                  <p className="mt-1 text-xs leading-relaxed text-[#475B78]">{tool.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
