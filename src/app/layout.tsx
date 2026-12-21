import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AegisMCP — Multi-Chain Risk & Rebalance Agent | Built with CoinStats API",
  description:
    "Autonomous multi-chain crypto portfolio stress-testing, macro sentiment analysis, and MCP-powered rebalancing workbench built with CoinStats Open API v1.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#F4F7FB] text-[#0C1A2E] antialiased selection:bg-[#1652F0]/15 selection:text-[#0C1A2E]">
        {children}
      </body>
    </html>
  );
}
