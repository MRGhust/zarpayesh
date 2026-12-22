"use client";

import React from "react";
import type { CurrencyUnit, MarketItem } from "@/types/market";
import { formatPercent, formatPrice, isUsdSymbol } from "@/lib/formatters";

interface LiveTapeTickerProps {
  items: MarketItem[];
  unit: CurrencyUnit;
  flashMap: Record<string, "up" | "down">;
  onSelectAsset: (symbol: string) => void;
}

export const LiveTapeTicker: React.FC<LiveTapeTickerProps> = ({
  items,
  unit,
  flashMap,
  onSelectAsset,
}) => {
  if (!items.length) return null;

  const tapeItems = items.slice(0, 18);

  return (
    <div
      className="w-full h-9 bg-zp-canvas border-b border-zp-border overflow-hidden flex items-center select-none"
      aria-label="نوار زنده نرخ‌های بازار"
    >
      <div className="animate-marquee-rtl flex items-center">
        {tapeItems.concat(tapeItems).map((item, idx) => {
          const pct = formatPercent(item.changePercent);
          const isUsd = isUsdSymbol(item.symbol) || item.unitType === "usd";
          const flash = flashMap[item.symbol];
          return (
            <button
              key={`${item.id}-${idx}`}
              type="button"
              onClick={() => onSelectAsset(item.symbol)}
              className={`flex items-center gap-2 px-4 h-9 border-l border-zp-border/60 hover:bg-zp-elevated/80 transition-colors whitespace-nowrap shrink-0 text-xs ${
                flash === "up"
                  ? "flash-gain"
                  : flash === "down"
                    ? "flash-loss"
                    : ""
              }`}
            >
              <span className="font-semibold text-zp-text-secondary">
                {item.title}
              </span>
              <span
                dir="ltr"
                className="font-num font-bold text-zp-text"
              >
                {formatPrice(item.priceToman, unit, false, isUsd)}
                {isUsd ? " $" : ""}
              </span>
              <span
                dir="ltr"
                className={`font-num text-[11px] font-semibold px-1.5 py-0.5 rounded ${
                  pct.isNeutral
                    ? "text-zp-muted bg-zp-subtle"
                    : pct.isPositive
                      ? "text-zp-gain-text bg-zp-gain-soft"
                      : "text-zp-loss-text bg-zp-loss-soft"
                }`}
              >
                {pct.text}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
