"use client";

import { memo } from "react";
import type { LayoutedSubNode } from "@/lib/types";

/* ── Props ── */

interface SubNodeProps {
  subNode: LayoutedSubNode;
  onClick: (subNode: LayoutedSubNode) => void;
  animationDelay: number;
}

/* ── Constants ── */

const KIND_BORDER: Record<LayoutedSubNode["kind"], string> = {
  hotel: "#2ecc71",
  sight: "#3498db",
  transport: "#d4a029",
};

const KIND_BORDER_BRIGHT: Record<LayoutedSubNode["kind"], string> = {
  hotel: "#5ddb9a",
  sight: "#5bb8e8",
  transport: "#e8bf5a",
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

type SubNodeData = LayoutedSubNode["data"];

function fmtCost(amount: number, currency: string): string {
  const s = CURRENCY_SYM[currency];
  const v = Number.isInteger(amount) ? `${amount}` : amount.toFixed(0);
  return s ? `${s}${v}` : `${v} ${currency}`;
}

function fmtDuration(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  return `${hours} hr${hours !== 1 ? "s" : ""}`;
}

/* ── Per-kind renderers ── */

function HotelContent({ data }: { data: SubNodeData }) {
  if (!("pricePerNight" in data)) return null;
  return (
    <>
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <span className="text-[12px] font-medium text-white truncate leading-tight">
          {data.name}
        </span>
        <span className="shrink-0 text-[11px] font-normal text-[#aaa] tabular-nums">
          {fmtCost(data.pricePerNight, data.currency)}/n
        </span>
      </div>
      <div className="text-[10px] font-normal text-[#555] truncate leading-tight">
        {data.bookingSource} {"\u00B7"} {"\u2605"}{data.rating}
      </div>
    </>
  );
}

function SightContent({ data }: { data: SubNodeData }) {
  if (!("entryFee" in data)) return null;
  const fee = data.entryFee === 0 ? "Free" : fmtCost(data.entryFee, data.currency);
  return (
    <>
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <span className="text-[12px] font-medium text-white truncate leading-tight">
          {data.name}
        </span>
        <span className={`shrink-0 text-[11px] font-normal tabular-nums ${data.entryFee === 0 ? "text-[#2ecc71]" : "text-[#aaa]"}`}>
          {fee}
        </span>
      </div>
      <div className="text-[10px] font-normal text-[#555] truncate leading-tight">
        {data.category.charAt(0).toUpperCase() + data.category.slice(1)} {"\u00B7"} {fmtDuration(data.durationHours)}
      </div>
    </>
  );
}

function TransportContent({ data }: { data: SubNodeData }) {
  if (!("averageCost" in data)) return null;
  const icon = TRANSPORT_ICON[data.mode] ?? "\u{1F687}";
  const label = data.mode.charAt(0).toUpperCase() + data.mode.slice(1);
  return (
    <>
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-[10px] shrink-0 leading-none" aria-hidden>{icon}</span>
          <span className="text-[12px] font-medium text-white truncate leading-tight">
            {label}
          </span>
        </div>
        <span className="shrink-0 text-[11px] font-normal text-[#aaa] tabular-nums">
          {fmtCost(data.averageCost, data.currency)}
        </span>
      </div>
      <div className="text-[10px] font-normal text-[#555] truncate leading-tight">
        {data.dayPass !== null
          ? `Day pass: ${fmtCost(data.dayPass, data.currency)}`
          : data.description}
      </div>
    </>
  );
}

/* ── Component ── */

function SubNodeRaw({ subNode, onClick, animationDelay }: SubNodeProps) {
  const { kind, data } = subNode;
  const borderColor = KIND_BORDER[kind];
  const borderBright = KIND_BORDER_BRIGHT[kind];

  return (
    <>
      <style>{`
        @keyframes sn-enter {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .sn-card {
          transition: border-color .2s ease;
        }
        .sn-card:hover {
          border-left-color: var(--_bright) !important;
        }
      `}</style>

      <div
        role="button"
        tabIndex={0}
        onClick={() => onClick(subNode)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onClick(subNode);
        }}
        className="absolute will-change-transform pointer-events-auto cursor-pointer focus-visible:outline-none"
        style={{
          width: 180,
          height: 48,
          opacity: 0,
          animation: `sn-enter 150ms ease-out ${animationDelay}ms forwards`,
        }}
      >
        <div
          className="sn-card w-full h-full rounded-lg backdrop-blur-md overflow-hidden"
          style={{
            background: "rgba(18,18,26,0.8)",
            border: "1px solid #1f1f2a",
            borderLeftWidth: 2,
            borderLeftColor: borderColor,
            "--_bright": borderBright,
          } as React.CSSProperties}
        >
          <div className="px-2 py-1.5 flex flex-col gap-0.5 h-full justify-center">
            {kind === "hotel" && <HotelContent data={data} />}
            {kind === "sight" && <SightContent data={data} />}
            {kind === "transport" && <TransportContent data={data} />}
          </div>
        </div>
      </div>
    </>
  );
}

const SubNode = memo(SubNodeRaw);
export default SubNode;
