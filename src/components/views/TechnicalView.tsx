"use client";

import React, { useCallback, useState } from "react";
import { Bell, Info } from "lucide-react";
import type { CurrencyUnit, MarketItem } from "@/types/market";
import type { HistoryRange, HistoryStats } from "@/lib/history";
import {
  formatPercent,
  formatPrice,
  isUsdSymbol,
  toPersianDigits,
} from "@/lib/formatters";
import { PriceHistoryChart } from "@/components/charts/PriceHistoryChart";

interface TechnicalViewProps {
  allLive: MarketItem[];
  unit: CurrencyUnit;
  initialSymbol?: string;
  onInspectAsset: (symbol: string) => void;
  onOpenAlert: (symbol: string) => void;
}

export const TechnicalView: React.FC<TechnicalViewProps> = ({
  allLive,
  unit,
  initialSymbol = "price_dollar_rl",
  onInspectAsset,
  onOpenAlert,
}) => {
  const [selectedSymbol, setSelectedSymbol] = useState(initialSymbol);
  const [summary, setSummary] = useState<{
    stats: HistoryStats | null;
    latestRsi: number | null;
    pointsCount: number;
    resolution: string;
    range: HistoryRange;
  } | null>(null);

  const handleStatsChange = useCallback(
    (payload: {
      stats: HistoryStats | null;
      latestRsi: number | null;
      pointsCount: number;
      resolution: string;
      range: HistoryRange;
    }) => {
      setSummary(payload);
    },
    [],
  );

  const activeItem =
    allLive.find((i) => i.symbol === selectedSymbol) || allLive[0];
  const isUsd = activeItem ? isUsdSymbol(activeItem.symbol) || activeItem.unitType === "usd" : false;
  const displayHistoryVal = (val: number) =>
    formatPrice(isUsd ? val : val / 10, unit, true, isUsd);

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-zp-gold mb-1">
            استودیو تحلیل و نمودار
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zp-text">
            تحلیل تکنیکال و مقایسه بازدهی دارایی‌ها
          </h1>
          <p className="text-xs sm:text-sm text-zp-text-secondary mt-1.5">
            امکان مقایسه درصدی همزمان دو دارایی، محاسبه RSI-14، کانال بولینگر، شمع‌های واقعی و خروجی تصویر PNG
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeItem && (
            <>
              <button
                type="button"
                onClick={() => onInspectAsset(activeItem.symbol)}
                className="h-9 px-3 rounded-xl zp-btn-ghost text-xs font-semibold flex items-center gap-1.5"
              >
                <Info className="w-4 h-4" />
                جزئیات نماد
              </button>
              <button
                type="button"
                onClick={() => onOpenAlert(activeItem.symbol)}
                className="h-9 px-3 rounded-xl zp-btn-gold text-xs flex items-center gap-1.5"
              >
                <Bell className="w-4 h-4" />
                هشدار قیمت
              </button>
            </>
          )}
        </div>
      </div>

      {/* Categorized Quick Asset Rail */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {allLive.map((item) => {
          const active = activeItem?.symbol === item.symbol;
          const pct = formatPercent(item.changePercent);
          return (
            <button
              key={item.symbol}
              type="button"
              onClick={() => setSelectedSymbol(item.symbol)}
              className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? "bg-zp-gold text-[var(--zp-on-gold)] border-transparent"
                  : "bg-zp-panel border-zp-border text-zp-text-secondary hover:text-zp-text hover:border-zp-border-hover"
              }`}
            >
              <span>{item.title}</span>
              <span
                dir="ltr"
                className={`font-num text-[10px] ${
                  active
                    ? "opacity-85"
                    : pct.isPositive
                      ? "text-zp-gain-text"
                      : pct.isNeutral
                        ? "text-zp-muted"
                        : "text-zp-loss-text"
                }`}
              >
                {pct.text}
              </span>
            </button>
          );
        })}
      </div>

      {/* Full Technical Chart with Comparison enabled */}
      {activeItem && (
        <PriceHistoryChart
          symbol={activeItem.symbol}
          title={activeItem.title}
          unit={unit}
          defaultRange="3M"
          compareOptions={allLive}
          defaultCompare={
            activeItem.symbol === "price_dollar_rl" ? "geram18" : "price_dollar_rl"
          }
          onStatsChange={handleStatsChange}
        />
      )}

      {/* Performance Summary Table */}
      {summary?.stats && activeItem && (
        <section className="zp-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-zp-border flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-zp-text">
              خلاصه عملکرد آماری {activeItem.title} (بازه {summary.range})
            </h2>
            <span className="text-[11px] text-zp-muted font-num">
              {toPersianDigits(summary.pointsCount)} نمونه ·{" "}
              {summary.resolution === "intraday" ? "داخل روز" : "روزانه OHLC"}
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-zp-border text-xs">
            <div className="p-4 space-y-1">
              <span className="text-zp-muted block">نرخ شروع / پایان</span>
              <span className="font-num font-bold text-zp-text block">
                {displayHistoryVal(summary.stats.open)}
              </span>
              <span className="font-num font-bold text-zp-gold-bright block">
                {displayHistoryVal(summary.stats.close)}
              </span>
            </div>
            <div className="p-4 space-y-1">
              <span className="text-zp-muted block">سقف تاریخی بازه</span>
              <span className="font-num font-bold text-zp-gain-text block">
                {displayHistoryVal(summary.stats.high)}
              </span>
              <span className="font-num text-[11px] text-zp-text-secondary block">
                {new Date(summary.stats.highAt).toLocaleDateString("fa-IR", {
                  timeZone: "Asia/Tehran",
                })}
              </span>
            </div>
            <div className="p-4 space-y-1">
              <span className="text-zp-muted block">کف تاریخی بازه</span>
              <span className="font-num font-bold text-zp-loss-text block">
                {displayHistoryVal(summary.stats.low)}
              </span>
              <span className="font-num text-[11px] text-zp-text-secondary block">
                {new Date(summary.stats.lowAt).toLocaleDateString("fa-IR", {
                  timeZone: "Asia/Tehran",
                })}
              </span>
            </div>
            <div className="p-4 space-y-1">
              <span className="text-zp-muted block">دامنه نوسان / شاخص RSI</span>
              <span className="font-num font-bold text-zp-text block">
                {toPersianDigits(summary.stats.volatilityPercent.toFixed(2))}٪
              </span>
              <span className="font-num text-[11px] text-[#38bdf8] block">
                {summary.latestRsi !== null
                  ? `RSI(14): ${toPersianDigits(summary.latestRsi.toFixed(1))}`
                  : "داده کافی نیست"}
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
