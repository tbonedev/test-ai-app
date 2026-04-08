"use client";

import { memo } from "react";
import type { LayoutedNode } from "@/lib/types";

/* ── Props ── */

interface GraphNodeProps {
  node: LayoutedNode;
  onClick: (node: LayoutedNode) => void;
  animationDelay: number;
}

/* ── Constants ── */

const ACCENT: Record<LayoutedNode["type"], string> = {
  origin: "#2ecc71",
  destination: "#2ecc71",
  layover: "#2ecc71",
  hub: "#2ecc71",
};

const TRANSPORT_ICON: Record<string, string> = {
  metro: "\u{1F687}",
  taxi: "\u{1F695}",
  bus: "\u{1F68C}",
  rideshare: "\u{1F697}",
  tram: "\u{1F68B}",
  ferry: "\u26F4",
};

const CURRENCY_SYM: Record<string, string> = {
  USD: "$",
  EUR: "\u20AC",
  GBP: "\u00A3",
  JPY: "\u00A5",
  THB: "\u0E3F",
  KRW: "\u20A9",
  INR: "\u20B9",
  AUD: "A$",
  CAD: "C$",
  CHF: "Fr",
  CNY: "\u00A5",
  SGD: "S$",
};

/* ── Helpers ── */

function fmtCost(amount: number, currency: string): string {
  const s = CURRENCY_SYM[currency];
  const v = Number.isInteger(amount) ? `${amount}` : amount.toFixed(0);
  return s ? `${s}${v}` : `${v} ${currency}`;
}

/* ── Component ── */

function GraphNodeRaw({ node, onClick, animationDelay }: GraphNodeProps) {
  const accent = ACCENT[node.type];
  const transport0 = node.localTransport[0];
  const tIcon = transport0
    ? (TRANSPORT_ICON[transport0.mode] ?? "\u{1F687}")
    : null;
  const cur = node.dailyBudget.currency;
  const budgetRange = `${fmtCost(node.dailyBudget.budget, cur)}\u2013${fmtCost(node.dailyBudget.luxury, cur)}/day`;

  return (
    <>
      <style>{`
        @keyframes gn-enter {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .gn-card {
          transition: border-color .2s ease, box-shadow .2s ease;
        }
        .gn-card:hover {
          border-left-color: var(--_accent-bright) !important;
          box-shadow: 0 4px 20px rgba(0,0,0,0.25);
        }
      `}</style>

      <div
        role="button"
        tabIndex={0}
        onClick={() => onClick(node)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onClick(node);
        }}
        className="absolute will-change-transform pointer-events-auto cursor-pointer focus-visible:outline-none"
        style={{
          width: 260,
          height: 140,
          opacity: 0,
          animation: `gn-enter 280ms ease-out ${animationDelay}ms forwards`,
        }}
      >
        <div
          className="gn-card w-full h-full rounded-[10px] backdrop-blur-xl overflow-hidden"
          style={{
            background: "rgba(18,18,26,0.85)",
            border: "1px solid #1f1f2a",
            borderLeftWidth: 2,
            borderLeftColor: accent,
            "--_accent-bright": "#5ddb9a",
          } as React.CSSProperties}
        >
          <div className="px-3 pt-3 pb-2.5 flex flex-col justify-between h-full">
            {/* Row 1: City, Country + Nights */}
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1 min-w-0">
                <span className="text-[14px] font-medium text-white truncate leading-tight">
                  {node.label}
                </span>
                <span className="text-[13px] font-normal text-[#666] truncate leading-tight">
                  {node.country}
                </span>
              </div>
              <span className="shrink-0 text-[12px] font-normal text-[#888] tabular-nums">
                {node.stayDuration}n
              </span>
            </div>

            {/* Row 2: Stats line */}
            <div className="flex items-center gap-1.5 text-[11px] font-normal text-[#888] leading-none">
              <span className="flex items-center gap-0.5">
                <span className="text-[10px]" aria-hidden>{"\u{1F3E8}"}</span>
                <span>{node.hotels.length}</span>
              </span>
              <span className="flex items-center gap-0.5">
                <span className="text-[10px]" aria-hidden>{"\u{1F4CD}"}</span>
                <span>{node.attractions.length}</span>
              </span>
              {tIcon && (
                <span className="text-[10px]" aria-hidden>{tIcon}</span>
              )}
              <span className="text-[#333]">{"\u00B7"}</span>
              <span className="tabular-nums">{budgetRange}</span>
            </div>

            {/* Row 3: Type label */}
            <span className="text-[10px] font-normal uppercase tracking-wider text-[#444] leading-none">
              {node.type}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

const GraphNode = memo(GraphNodeRaw);
export default GraphNode;
