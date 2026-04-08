"use client";

import { useState } from "react";
import type {
  LayoutedNode,
  HotelInfo,
  Attraction,
  LocalTransport,
  DailyBudget,
  DiningInfo,
} from "@/lib/types";

/* ── Types ── */

interface NodePopoverProps {
  node: LayoutedNode | null;
  screenX: number;
  screenY: number;
  onClose: () => void;
  onModify: (query: string) => void;
  loading: boolean;
}

type TabId = "hotels" | "sights" | "transport" | "budget";

/* ── Constants ── */

const TABS: { id: TabId; label: string }[] = [
  { id: "hotels", label: "Hotels" },
  { id: "sights", label: "Sights" },
  { id: "transport", label: "Transport" },
  { id: "budget", label: "Budget" },
];

const TIER_DOT: Record<HotelInfo["tier"], string> = {
  budget: "#2ecc71",
  mid: "#d4a029",
  luxury: "#d46a9f",
};

const MODE_ICON: Record<LocalTransport["mode"], string> = {
  metro: "\u{1F687}",
  taxi: "\u{1F695}",
  bus: "\u{1F68C}",
  rideshare: "\u{1F697}",
  tram: "\u{1F68A}",
  ferry: "\u26F4",
};

const COST_UNIT: Record<LocalTransport["mode"], string> = {
  metro: "/ ride",
  taxi: "/ km",
  bus: "/ ride",
  rideshare: "/ trip",
  tram: "/ ride",
  ferry: "/ ride",
};

/* ── Helpers ── */

function fmtPrice(amount: number, currency: string): string {
  const sym: Record<string, string> = {
    USD: "$", EUR: "\u20AC", GBP: "\u00A3", JPY: "\u00A5", KRW: "\u20A9",
    THB: "\u0E3F", INR: "\u20B9", AUD: "A$", CAD: "C$", SGD: "S$",
    CHF: "Fr", MXN: "MX$", BRL: "R$",
  };
  const s = sym[currency] ?? "$";
  const formatted = amount % 1 === 0 ? String(amount) : amount.toFixed(2);
  return `${s}${formatted}`;
}

function fmtDuration(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours === 1) return "1 hr";
  if (hours % 1 === 0) return `${hours} hrs`;
  return `${Math.floor(hours)}\u2013${Math.ceil(hours)} hrs`;
}

function buildBookingUrl(hotel: HotelInfo): string {
  const name = encodeURIComponent(hotel.name);
  const hood = encodeURIComponent(hotel.neighborhood);
  const src = hotel.bookingSource.toLowerCase();

  if (src.includes("booking"))
    return `https://www.booking.com/searchresults.html?ss=${name}+${hood}`;
  if (src.includes("airbnb"))
    return `https://www.airbnb.com/s/${hood}/homes`;
  if (src.includes("hostelworld"))
    return `https://www.hostelworld.com/st/search/s?q=${name}`;
  if (src.includes("expedia"))
    return `https://www.expedia.com/Hotel-Search?destination=${name}+${hood}`;
  return `https://www.google.com/search?q=${name}+${encodeURIComponent(hotel.bookingSource)}`;
}

function Stars({ rating }: { rating: number }) {
  const filled = Math.round(rating);
  const empty = 5 - filled;
  return (
    <span className="text-[11px] leading-none tracking-wider">
      <span className="text-[#f0c040]">{"\u2605".repeat(filled)}</span>
      <span className="text-[#2a2a3a]">{"\u2606".repeat(empty)}</span>
    </span>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center py-12 text-[11px] text-[#3a3a4a]">
      {label}
    </div>
  );
}

/* ── Hotels Tab ── */

function HotelsPanel({ hotels }: { hotels: HotelInfo[] }) {
  if (hotels.length === 0) return <EmptyState label="No hotels listed" />;

  return (
    <div className="space-y-2 p-3">
      {hotels.map((h) => (
        <div
          key={h.name}
          className="rounded-lg p-3"
          style={{ border: "1px solid #1f1f2a", background: "rgba(22,22,31,0.8)" }}
        >
          {/* Name + Price */}
          <div className="flex items-start justify-between gap-2">
            <span className="text-[13px] font-medium leading-tight text-[#e8e8ef]">
              {h.name}
            </span>
            <span className="shrink-0 text-[13px] font-semibold text-[#2ecc71] tabular-nums">
              {fmtPrice(h.pricePerNight, h.currency)}/n
            </span>
          </div>

          {/* Stars + Rating + Neighborhood + Tier dot */}
          <div className="mt-1.5 flex items-center gap-1.5">
            <Stars rating={h.rating} />
            <span className="text-[11px] text-[#6b6b7b]">{h.rating}</span>
            <span className="text-[11px] text-[#333]">{"\u00B7"}</span>
            <span className="truncate text-[11px] text-[#6b6b7b]">
              {h.neighborhood}
            </span>
            <span className="ml-auto flex items-center gap-1 shrink-0">
              <span
                className="inline-block w-[6px] h-[6px] rounded-full"
                style={{ background: TIER_DOT[h.tier] }}
              />
              <span className="text-[10px] font-normal text-[#555] capitalize">
                {h.tier}
              </span>
            </span>
          </div>

          {/* Source + Book link */}
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[11px] text-[#4a4a5a]">
              {h.bookingSource}
            </span>
            <a
              href={buildBookingUrl(h)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-normal text-[#2ecc71] underline underline-offset-2 decoration-[#2ecc71]/40 transition-colors hover:text-[#5ddb9a]"
            >
              Book
            </a>
          </div>

          {/* Highlights */}
          {h.highlights.length > 0 && (
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#5b5b6b]">
              {h.highlights.join(" \u00B7 ")}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

/* ── Sights Tab ── */

function SightsPanel({ attractions }: { attractions: Attraction[] }) {
  if (attractions.length === 0) return <EmptyState label="No sights listed" />;

  return (
    <div className="space-y-2 p-3">
      {attractions.map((a) => {
        const free = a.entryFee === 0;
        return (
          <div
            key={a.name}
            className="rounded-lg p-3"
            style={{ border: "1px solid #1f1f2a", background: "rgba(22,22,31,0.8)" }}
          >
            {/* Name + Fee */}
            <div className="flex items-start justify-between gap-2">
              <span className="text-[13px] font-medium leading-tight text-[#e8e8ef]">
                {a.name}
              </span>
              <span
                className={`shrink-0 text-[11px] font-normal tabular-nums ${
                  free ? "text-[#2ecc71]" : "text-[#e8e8ef]"
                }`}
              >
                {free ? "Free" : fmtPrice(a.entryFee, a.currency)}
              </span>
            </div>

            {/* Category + Duration + Best time */}
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-normal text-[#555] capitalize">
                {a.category}
              </span>
              <span className="text-[11px] text-[#333]">{"\u00B7"}</span>
              <span className="text-[11px] text-[#5b5b6b]">
                {fmtDuration(a.durationHours)}
              </span>
              {a.bestTime && (
                <>
                  <span className="text-[11px] text-[#333]">{"\u00B7"}</span>
                  <span className="text-[11px] text-[#5b5b6b]">
                    Best: {a.bestTime}
                  </span>
                </>
              )}
            </div>

            {/* Description */}
            {a.description && (
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#5b5b6b]">
                {a.description}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── Transport Tab ── */

function TransportPanel({ transports }: { transports: LocalTransport[] }) {
  if (transports.length === 0)
    return <EmptyState label="No transport info" />;

  return (
    <div className="p-3">
      {transports.map((t, i) => (
        <div key={t.mode}>
          {i > 0 && <div className="my-2" style={{ borderTop: "1px solid #1f1f2a" }} />}
          <div className="flex items-center gap-3">
            <span className="text-[14px] leading-none shrink-0">
              {MODE_ICON[t.mode]}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] font-medium capitalize text-[#e8e8ef]">
                  {t.mode}
                </span>
                <span className="text-[12px] font-normal text-[#e8e8ef] tabular-nums">
                  {fmtPrice(t.averageCost, t.currency)} {COST_UNIT[t.mode]}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#5b5b6b]">
                {t.dayPass !== null
                  ? `Day pass: ${fmtPrice(t.dayPass, t.currency)}`
                  : "No day pass"}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Budget Tab ── */

function BudgetPanel({
  budget,
  dining,
}: {
  budget: DailyBudget;
  dining: DiningInfo;
}) {
  const max = budget.luxury || 1;

  const bars: { label: string; value: number; color: string }[] = [
    { label: "Budget", value: budget.budget, color: "#2ecc71" },
    { label: "Mid", value: budget.mid, color: "#d4a029" },
    { label: "Luxury", value: budget.luxury, color: "#d46a6a" },
  ];

  const foods: { label: string; value: number }[] = [
    { label: "Street food", value: dining.streetFoodMeal },
    { label: "Casual", value: dining.casualRestaurant },
    { label: "Fine dining", value: dining.fineRestaurant },
  ];

  return (
    <div className="space-y-4 p-3">
      {/* Daily Budget Bars */}
      <div>
        <p className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-[#5b5b6b]">
          Daily Budget Estimate
        </p>
        <div className="space-y-2">
          {bars.map((b) => (
            <div key={b.label}>
              <div className="mb-1 flex items-baseline justify-between">
                <span className="text-[11px] font-normal text-[#6b6b7b]">{b.label}</span>
                <span className="text-[12px] font-semibold text-[#e8e8ef] tabular-nums">
                  {fmtPrice(b.value, budget.currency)}
                </span>
              </div>
              <div
                className="w-full overflow-hidden rounded-full"
                style={{ height: 6, background: "#1a1a24" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min((b.value / max) * 100, 100)}%`,
                    background: b.color,
                    opacity: 0.8,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ borderTop: "1px solid #1f1f2a" }} />

      {/* Food Costs */}
      <div>
        <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#5b5b6b]">
          Food Costs
        </p>
        <div className="grid grid-cols-3 gap-2">
          {foods.map((f) => (
            <div
              key={f.label}
              className="rounded-lg px-2 py-2 text-center"
              style={{ border: "1px solid #1f1f2a", background: "rgba(22,22,31,0.6)" }}
            >
              <p className="text-[13px] font-semibold text-[#e8e8ef] tabular-nums">
                {fmtPrice(f.value, dining.currency)}
              </p>
              <p className="mt-0.5 text-[10px] font-normal text-[#5b5b6b]">{f.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Must Try Dishes */}
      {dining.mustTryDishes.length > 0 && (
        <>
          <div style={{ borderTop: "1px solid #1f1f2a" }} />
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#5b5b6b]">
              Must Try
            </p>
            <div className="space-y-1.5">
              {dining.mustTryDishes.map((d) => (
                <div
                  key={d.dish}
                  className="flex items-center gap-2 text-[12px]"
                >
                  <span className="font-medium text-[#e8e8ef]">{d.dish}</span>
                  <span className="text-[#333]">{"\u00B7"}</span>
                  <span className="shrink-0 font-normal text-[#2ecc71] tabular-nums">
                    {fmtPrice(d.typicalPrice, dining.currency)}
                  </span>
                  <span className="text-[#333]">{"\u00B7"}</span>
                  <span className="truncate font-normal text-[#5b5b6b]">
                    {d.whereToTry}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ── Main Component ── */

export default function NodePopover({
  node,
  screenX,
  screenY,
  onClose,
  onModify,
  loading,
}: NodePopoverProps) {
  const [activeTab, setActiveTab] = useState<TabId>("hotels");
  const [query, setQuery] = useState("");

  if (!node) return null;

  /* Smart positioning */
  const POPOVER_W = 380;
  const OFFSET = 16;
  const flipX =
    typeof window !== "undefined" &&
    screenX + POPOVER_W + OFFSET > window.innerWidth;
  const left = flipX
    ? screenX - POPOVER_W - OFFSET
    : screenX + OFFSET;
  const maxTop =
    typeof window !== "undefined" ? window.innerHeight - 540 : 9999;
  const top = Math.min(Math.max(screenY - 40, 8), maxTop);

  /* Header subtitle */
  const subtitleParts: string[] = [
    node.type.charAt(0).toUpperCase() + node.type.slice(1),
  ];
  if (node.stayDuration > 0) {
    subtitleParts.push(
      `${node.stayDuration} night${node.stayDuration !== 1 ? "s" : ""}`,
    );
  }
  if (node.dailyBudget.luxury > 0) {
    subtitleParts.push(
      `${fmtPrice(node.dailyBudget.budget, node.dailyBudget.currency)}\u2013${fmtPrice(node.dailyBudget.luxury, node.dailyBudget.currency)}/day`,
    );
  }

  function handleSend() {
    const trimmed = query.trim();
    if (!trimmed || loading) return;
    onModify(trimmed);
    setQuery("");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div
      className="fixed z-50 overflow-hidden rounded-[10px] text-[#e8e8ef] shadow-2xl shadow-black/40 backdrop-blur-xl animate-[popoverIn_180ms_ease-out_both]"
      style={{
        left,
        top,
        width: 380,
        background: "rgba(14,14,20,0.96)",
        border: "1px solid #1f1f2a",
      }}
    >
      <style>{`
        @keyframes popoverIn {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .popover-scroll::-webkit-scrollbar { width: 4px; }
        .popover-scroll::-webkit-scrollbar-track { background: transparent; }
        .popover-scroll::-webkit-scrollbar-thumb {
          background: #2a2a3a;
          border-radius: 4px;
        }
        .popover-scroll::-webkit-scrollbar-thumb:hover {
          background: #3a3a4a;
        }
      `}</style>

      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-1">
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-medium leading-tight tracking-tight">
            {node.label}, {node.country}
          </h3>
          <p className="mt-1 text-[11px] font-normal text-[#6b6b7b]">
            {subtitleParts.join(" \u00B7 ")}
          </p>
        </div>
        <button
          onClick={onClose}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#5b5b6b] transition-colors hover:bg-[#1f1f2a] hover:text-[#e8e8ef]"
        >
          {"\u2715"}
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-2 flex gap-1 px-4" style={{ borderBottom: "1px solid #1f1f2a" }}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`relative px-3 py-2 text-[12px] font-medium transition-colors ${
              activeTab === tab.id
                ? "text-white"
                : "text-[#555] hover:text-[#888]"
            }`}
          >
            {tab.label}
            {activeTab === tab.id && (
              <span
                className="absolute inset-x-1 bottom-0 rounded-full"
                style={{ height: 2, background: "#2ecc71" }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="popover-scroll max-h-[320px] overflow-y-auto">
        {activeTab === "hotels" && <HotelsPanel hotels={node.hotels} />}
        {activeTab === "sights" && (
          <SightsPanel attractions={node.attractions} />
        )}
        {activeTab === "transport" && (
          <TransportPanel transports={node.localTransport} />
        )}
        {activeTab === "budget" && (
          <BudgetPanel budget={node.dailyBudget} dining={node.dining} />
        )}
      </div>

      {/* Modify input */}
      <div className="px-3 py-3" style={{ borderTop: "1px solid #1f1f2a" }}>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Modify this stop..."
            className="flex-1 rounded-lg px-3 py-2 text-xs text-[#e8e8ef] placeholder-[#4a4a5a] outline-none transition-colors focus:border-[#2ecc71]/60"
            style={{ border: "1px solid #1f1f2a", background: "#0a0a12" }}
          />
          <button
            onClick={handleSend}
            disabled={loading || !query.trim()}
            className="rounded-lg bg-[#2ecc71] px-3.5 py-2 text-xs font-medium text-[#0a0a12] transition-colors hover:bg-[#27ae60] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#0a0a12] border-t-transparent" />
            ) : (
              "Send"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
