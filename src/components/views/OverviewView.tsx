"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  Bell,
  ChevronLeft,
  Info,
  LineChart,
  Star,
} from "lucide-react";
import type {
  CurrencyUnit,
  MarketAnalytics,
  MarketItem,
  ViewTab,
} from "@/types/market";
import {
  formatHumanPersianScale,
  formatPercent,
  formatPrice,
  formatSignedPrice,
  isUsdSymbol,
  parseLocalizedNumber,
  toPersianDigits,
} from "@/lib/formatters";
import { PriceHistoryChart } from "@/components/charts/PriceHistoryChart";

interface OverviewViewProps {
  allLive: MarketItem[];
  itemsMap: Record<string, MarketItem>;
  analytics?: MarketAnalytics;
  unit: CurrencyUnit;
  favorites: string[];
  flashMap: Record<string, "up" | "down">;
  onToggleFavorite: (symbol: string) => void;
  onInspectAsset: (symbol: string) => void;
  onOpenChart: (symbol: string) => void;
  onOpenConverter: (symbol: string) => void;
  onOpenAlert: (symbol: string) => void;
  onNavigate: (tab: ViewTab) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  allLive,
  itemsMap,
  analytics,
  unit,
  favorites,
  flashMap,
  onToggleFavorite,
  onInspectAsset,
  onOpenChart,
  onOpenConverter,
  onOpenAlert,
  onNavigate,
}) => {
  const [chartSymbol, setChartSymbol] = useState("price_dollar_rl");
  const [boardTab, setBoardTab] = useState<"favorites" | "gainers" | "losers" | "gold">("favorites");
  const [quickAmount, setQuickAmount] = useState("100");
  const [quickFrom, setQuickFrom] = useState("price_dollar_rl");

  const heroes = useMemo(
    () =>
      [
        itemsMap["price_dollar_rl"],
        itemsMap["crypto-tether-irr"],
        itemsMap["geram18"],
        itemsMap["sekee"],
      ].filter((item): item is MarketItem => item?.dataQuality === "live"),
    [itemsMap],
  );

  const sekee = itemsMap["sekee"];
  const usd = itemsMap["price_dollar_rl"];

  const boardItems = useMemo(() => {
    if (boardTab === "favorites") {
      const favs = allLive.filter((i) => favorites.includes(i.symbol));
      return favs.length ? favs.slice(0, 7) : allLive.slice(0, 7);
    }
    if (boardTab === "gainers") {
      return [...allLive]
        .sort((a, b) => b.changePercent - a.changePercent)
        .slice(0, 7);
    }
    if (boardTab === "losers") {
      return [...allLive]
        .sort((a, b) => a.changePercent - b.changePercent)
        .slice(0, 7);
    }
    return allLive
      .filter((i) => i.category === "gold" || i.category === "fund")
      .slice(0, 7);
  }, [allLive, favorites, boardTab]);

  const activeChartItem =
    itemsMap[chartSymbol] || heroes[0] || allLive[0];

  // Quick inline converter calc
  const quickItem = itemsMap[quickFrom] || usd;
  const parsedQuickAmount = parseLocalizedNumber(quickAmount);
  const quickIsUsd = quickItem ? isUsdSymbol(quickItem.symbol) || quickItem.unitType === "usd" : false;
  const quickResultToman =
    quickItem && Number.isFinite(parsedQuickAmount) && parsedQuickAmount >= 0
      ? quickIsUsd
        ? parsedQuickAmount * quickItem.priceRial * (usd?.priceToman ?? 0)
        : parsedQuickAmount * quickItem.priceToman
      : NaN;

  const totalBreadth =
    (analytics?.advancers ?? 0) +
    (analytics?.decliners ?? 0) +
    (analytics?.unchanged ?? 0);
  const advPct =
    totalBreadth > 0 ? ((analytics?.advancers ?? 0) / totalBreadth) * 100 : 0;
  const decPct =
    totalBreadth > 0 ? ((analytics?.decliners ?? 0) / totalBreadth) * 100 : 0;

  return (
    <div className="space-y-6 sm:space-y-7 min-w-0">
      {/* Editorial Title */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-zp-gold mb-1">
            پیشخوان بازار زنده
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zp-text">
            نبض لحظه‌ای ارز، تتر، طلا و مسکوکات
          </h1>
          <p className="text-xs sm:text-sm text-zp-text-secondary mt-1.5">
            پایش {toPersianDigits(allLive.length)} دارایی با دادهٔ زنده TGJU و شاخص‌های تحلیلی محاسبه‌شده از نرخ واقعی
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("technical")}
          className="h-9 px-3.5 rounded-xl zp-btn-ghost text-xs font-semibold flex items-center gap-1.5"
        >
          <span>مقایسه بازدهی دو نماد</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* 4 Flagship Hero Benchmarks */}
      {heroes.length > 0 && (
        <section
          aria-label="شاخص‌های پرچمدار بازار"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"
        >
          {heroes.map((item, idx) => {
            const pct = formatPercent(item.changePercent);
            const flash = flashMap[item.symbol];
            const isSelectedChart = activeChartItem?.symbol === item.symbol;
            const rangeSpan = Math.max(0.0001, item.highToman - item.lowToman);
            const rangePos =
              item.highToman > item.lowToman
                ? Math.min(100, Math.max(4, ((item.priceToman - item.lowToman) / rangeSpan) * 100))
                : 50;

            return (
              <motion.article
                key={item.symbol}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setChartSymbol(item.symbol)}
                className={`zp-card-interactive cursor-pointer rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-w-0 ${
                  isSelectedChart ? "border-zp-border-strong" : ""
                } ${flash === "up" ? "flash-gain" : flash === "down" ? "flash-loss" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-zp-text truncate">
                      {item.title}
                    </h2>
                    <p className="text-[11px] text-zp-muted font-num mt-0.5 truncate">
                      {item.id.toUpperCase()} · ساعت {item.updatedAt}
                    </p>
                  </div>
                  <span
                    dir="ltr"
                    className={`font-num text-[11px] font-bold px-2 py-0.5 rounded-lg shrink-0 ${
                      pct.isPositive
                        ? "bg-zp-gain-soft text-zp-gain-text"
                        : pct.isNeutral
                          ? "bg-zp-subtle text-zp-muted"
                          : "bg-zp-loss-soft text-zp-loss-text"
                    }`}
                  >
                    {pct.text}
                  </span>
                </div>

                <div className="my-4">
                  <p className="font-num text-2xl sm:text-[26px] font-black text-zp-text text-right truncate">
                    <span dir="ltr" className="inline-block">
                      {formatPrice(item.priceToman, unit, false)}
                    </span>{" "}
                    <span className="text-xs font-medium text-zp-text-secondary">
                      {unit === "rial" ? "ریال" : "تومان"}
                    </span>
                  </p>
                  <p className="text-[11px] font-num text-zp-text-secondary mt-1 truncate">
                    تغییر امروز:{" "}
                    <span
                      className={
                        pct.isPositive
                          ? "text-zp-gain-text font-semibold"
                          : pct.isNeutral
                            ? ""
                            : "text-zp-loss-text font-semibold"
                      }
                    >
                      <span dir="ltr" className="inline-block">
                        {formatSignedPrice(item.changeRial / 10, unit, false)}
                      </span>{" "}
                      {unit === "rial" ? "ریال" : "تومان"}
                    </span>
                  </p>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] font-num text-zp-muted mb-1.5">
                    <span>کف {formatPrice(item.lowToman, unit, false)}</span>
                    <span>سقف {formatPrice(item.highToman, unit, false)}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-zp-subtle overflow-hidden">
                    <div
                      className="h-full rounded-full bg-zp-gold transition-all duration-300"
                      style={{ width: `${rangePos}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-zp-border/70">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspectAsset(item.symbol);
                      }}
                      className="text-[11px] text-zp-text-secondary hover:text-zp-gold flex items-center gap-1 transition-colors"
                    >
                      <Info className="w-3.5 h-3.5" />
                      <span>جزئیات</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenAlert(item.symbol);
                      }}
                      className="text-[11px] text-zp-text-secondary hover:text-zp-gold flex items-center gap-1 transition-colors"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>هشدار</span>
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </section>
      )}

      {/* Real Data-Driven Arbitrage & Intelligence Strip */}
      <section
        aria-label="شاخص‌های تحلیلی و آربیتراژ زنده"
        className="zp-card rounded-2xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-zp-border overflow-hidden"
      >
        {/* Implied Gold USD */}
        <div className="p-4 sm:p-5 space-y-1.5">
          <p className="text-[11px] font-semibold text-zp-text-secondary">
            دلار مستتر در طلای ۱۸ عیار
          </p>
          <p className="font-num text-xl font-black text-zp-gold-bright text-right">
            {analytics?.impliedGoldDollarToman !== undefined ? (
              <>
                <span dir="ltr" className="inline-block">
                  {formatPrice(analytics.impliedGoldDollarToman, unit, false)}
                </span>{" "}
                <span className="text-xs font-medium text-zp-text-secondary">
                  {unit === "rial" ? "ریال" : "تومان"}
                </span>
              </>
            ) : (
              "ناموجود"
            )}
          </p>
          <p className="text-[11px] text-zp-muted font-num">
            {analytics?.impliedGoldSpreadPercent !== undefined
              ? `اختلاف با دلار آزاد: ${formatPercent(analytics.impliedGoldSpreadPercent).text}`
              : "محاسبه‌شده از طلا ۱۸ و انس جهانی"}
          </p>
        </div>

        {/* USDT vs USD Spread */}
        <div className="p-4 sm:p-5 space-y-1.5">
          <p className="text-[11px] font-semibold text-zp-text-secondary">
            اختلاف تتر و دلار اسکناس
          </p>
          <p
            className={`font-num text-xl font-black text-right ${
              (analytics?.tetherSpreadToman ?? 0) > 0
                ? "text-zp-gain-text"
                : (analytics?.tetherSpreadToman ?? 0) < 0
                  ? "text-zp-loss-text"
                  : "text-zp-text"
            }`}
          >
            {analytics?.tetherSpreadToman !== undefined ? (
              <>
                <span dir="ltr" className="inline-block">
                  {formatSignedPrice(analytics.tetherSpreadToman, unit, false)}
                </span>{" "}
                <span className="text-xs font-medium text-zp-text-secondary">
                  {unit === "rial" ? "ریال" : "تومان"}
                </span>
              </>
            ) : (
              "ناموجود"
            )}
          </p>
          <p className="text-[11px] text-zp-muted font-num">
            {analytics?.tetherSpreadPercent !== undefined
              ? `${formatPercent(analytics.tetherSpreadPercent).text} نسبت به دلار نقدی`
              : "بر اساس نرخ زنده تتر و دلار"}
          </p>
        </div>

        {/* Emami Coin Bubble */}
        <div className="p-4 sm:p-5 space-y-1.5">
          <p className="text-[11px] font-semibold text-zp-text-secondary">
            حباب برآوردی سکه امامی
          </p>
          <p className="font-num text-xl font-black text-zp-loss-text text-right">
            {sekee?.bubbleToman !== undefined
              ? formatPrice(sekee.bubbleToman, unit, true)
              : "ناموجود"}
          </p>
          <p className="text-[11px] text-zp-muted font-num">
            {sekee?.bubblePercent !== undefined
              ? `${toPersianDigits(sekee.bubblePercent.toFixed(1))}٪ از قیمت بازار سکه`
              : "اختلاف با ارزش ذاتی طلا"}
          </p>
        </div>

        {/* Market Breadth & Gold/Silver Ratio */}
        <div className="p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-zp-text-secondary">پهنای بازار زنده</span>
            {analytics?.goldSilverRatio !== undefined && (
              <span className="font-num text-zp-gold">
                نسبت طلا/نقره: {toPersianDigits(analytics.goldSilverRatio.toFixed(1))}
              </span>
            )}
          </div>
          <div className="w-full h-2 rounded-full bg-zp-subtle overflow-hidden flex">
            <div className="h-full bg-zp-gain" style={{ width: `${advPct}%` }} />
            <div className="h-full bg-zp-loss" style={{ width: `${decPct}%` }} />
          </div>
          <div className="flex items-center justify-between text-[11px] font-num text-zp-muted">
            <span className="text-zp-gain-text">
              مثبت: {toPersianDigits(analytics?.advancers ?? 0)}
            </span>
            <span>بدون تغییر: {toPersianDigits(analytics?.unchanged ?? 0)}</span>
            <span className="text-zp-loss-text">
              منفی: {toPersianDigits(analytics?.decliners ?? 0)}
            </span>
          </div>
        </div>
      </section>

      {/* Main Split Workspace: Live Chart + Market Board */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1fr] gap-5 items-start min-w-0">
        {activeChartItem && (
          <PriceHistoryChart
            symbol={activeChartItem.symbol}
            title={activeChartItem.title}
            unit={unit}
            defaultRange="1M"
            compareOptions={allLive.slice(0, 14)}
            compact
          />
        )}

        {/* Quick Movers & Watchlist Board */}
        <section className="zp-card rounded-2xl overflow-hidden flex flex-col min-w-0">
          <div className="p-3.5 sm:p-4 border-b border-zp-border space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zp-text">
                پایش سریع دارایی‌ها
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("forex")}
                className="text-[11px] font-semibold text-zp-gold hover:underline"
              >
                مشاهده همه ({toPersianDigits(allLive.length)})
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-zp-elevated border border-zp-border">
              {(
                [
                  ["favorites", "منتخب"],
                  ["gainers", "برترین رشد"],
                  ["losers", "بیشترین افت"],
                  ["gold", "طلا و صندوق"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBoardTab(id)}
                  className={`h-7 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    boardTab === id
                      ? "bg-zp-gold text-[var(--zp-on-gold)]"
                      : "text-zp-text-secondary hover:text-zp-text"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-zp-border">
            {boardItems.map((item) => {
              const pct = formatPercent(item.changePercent);
              const isUsd = isUsdSymbol(item.symbol) || item.unitType === "usd";
              const isFav = favorites.includes(item.symbol);
              const flash = flashMap[item.symbol];
              return (
                <div
                  key={item.symbol}
                  onClick={() => setChartSymbol(item.symbol)}
                  className={`px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2 cursor-pointer transition-colors hover:bg-zp-elevated/70 ${
                    activeChartItem?.symbol === item.symbol ? "bg-zp-gold-soft/60" : ""
                  } ${flash === "up" ? "flash-gain" : flash === "down" ? "flash-loss" : ""}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      aria-label={`منتخب ${item.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(item.symbol);
                      }}
                      className="p-1 text-zp-muted hover:text-zp-gold shrink-0"
                    >
                      <Star className={`w-3.5 h-3.5 ${isFav ? "fill-zp-gold text-zp-gold" : ""}`} />
                    </button>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-[13px] font-bold text-zp-text truncate">
                        {item.title}
                      </p>
                      <p className="text-[10px] text-zp-muted font-num">
                        {item.id.toUpperCase()} · {item.updatedAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-left" dir="ltr">
                      <p className="font-num text-xs sm:text-sm font-bold text-zp-text">
                        {formatPrice(item.priceToman, unit, false, isUsd)}
                        {isUsd ? " $" : ""}
                      </p>
                      <p
                        className={`font-num text-[10px] font-semibold ${
                          pct.isPositive
                            ? "text-zp-gain-text"
                            : pct.isNeutral
                              ? "text-zp-muted"
                              : "text-zp-loss-text"
                        }`}
                      >
                        {pct.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`جزئیات ${item.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspectAsset(item.symbol);
                      }}
                      className="h-7 w-7 rounded-lg zp-btn-ghost flex items-center justify-center shrink-0"
                    >
                      <LineChart className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Inline Quick Converter Strip */}
      <section className="zp-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="h-9 w-9 rounded-xl bg-zp-gold-soft border border-zp-border-strong/50 flex items-center justify-center text-zp-gold">
              <ArrowLeftRight className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-zp-text">تبدیل سریع</h2>
              <p className="text-[11px] text-zp-text-secondary">
                محاسبه لحظه‌ای معادل {unit === "rial" ? "ریالی" : "تومانی"}
              </p>
            </div>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-[120px_1fr_1.4fr] gap-2.5 items-center">
            <input
              aria-label="مقدار تبدیل سریع"
              inputMode="decimal"
              value={quickAmount}
              onChange={(e) => setQuickAmount(e.target.value)}
              dir="ltr"
              className="h-10 px-3 rounded-xl bg-zp-elevated border border-zp-border text-sm font-num font-bold text-zp-text focus:border-zp-gold focus:outline-none"
            />
            <select
              aria-label="انتخاب دارایی تبدیل سریع"
              value={quickFrom}
              onChange={(e) => setQuickFrom(e.target.value)}
              className="h-10 px-3 rounded-xl bg-zp-elevated border border-zp-border text-xs font-semibold text-zp-text focus:border-zp-gold focus:outline-none"
            >
              {allLive.map((item) => (
                <option key={item.symbol} value={item.symbol}>
                  {item.title}
                </option>
              ))}
            </select>
            <div className="h-10 px-3.5 rounded-xl bg-zp-gold-soft border border-zp-border-strong/40 flex items-center justify-between gap-2 min-w-0">
              <span className="font-num text-sm font-black text-zp-gold-bright truncate">
                {Number.isFinite(quickResultToman)
                  ? formatPrice(quickResultToman, unit, true)
                  : "—"}
              </span>
              {Number.isFinite(quickResultToman) && quickResultToman > 0 && (
                <span className="hidden xl:inline text-[10px] text-zp-text-secondary truncate">
                  {formatHumanPersianScale(
                    unit === "rial" ? quickResultToman * 10 : quickResultToman,
                    unit === "rial" ? "ریال" : "تومان",
                  )}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenConverter(quickFrom)}
            className="h-10 px-4 rounded-xl zp-btn-gold text-xs whitespace-nowrap shrink-0"
          >
            مبدل و سبد کامل
          </button>
        </div>
      </section>
    </div>
  );
};
