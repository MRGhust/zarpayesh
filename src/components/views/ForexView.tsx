"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  ArrowUpDown,
  Bell,
  ChartNoAxesCombined,
  Info,
  LayoutGrid,
  List,
  Search,
  Star,
} from "lucide-react";
import type { CurrencyUnit, MarketItem } from "@/types/market";
import {
  formatPercent,
  formatPrice,
  formatSignedPrice,
  isUsdSymbol,
  toPersianDigits,
} from "@/lib/formatters";
import { PriceHistoryChart } from "@/components/charts/PriceHistoryChart";

interface ForexViewProps {
  items: MarketItem[];
  unit: CurrencyUnit;
  favorites: string[];
  flashMap: Record<string, "up" | "down">;
  onToggleFavorite: (symbol: string) => void;
  onInspectAsset: (symbol: string) => void;
  onSelectConverter: (symbol: string) => void;
  onOpenAlertModal: (symbol?: string) => void;
}

const REGION_FILTERS = [
  { id: "all", label: "همه ارزها" },
  { id: "favorites", label: "منتخب‌ها ★" },
  { id: "major", label: "اصلی و تتر" },
  { id: "middle-east", label: "خاورمیانه و خلیج فارس" },
  { id: "cis-europe", label: "اروپا و همسایه‌ها" },
  { id: "east-asia", label: "آسیا و شرق" },
] as const;

export function ForexView({
  items,
  unit,
  favorites,
  flashMap,
  onToggleFavorite,
  onInspectAsset,
  onSelectConverter,
  onOpenAlertModal,
}: ForexViewProps) {
  const [region, setRegion] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("price_dollar_rl");
  const [sortBy, setSortBy] = useState<"default" | "gainers" | "losers" | "volatile">("default");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = items.filter((item) => {
      const regionMatch =
        region === "all"
          ? true
          : region === "favorites"
            ? favorites.includes(item.symbol)
            : item.category === region;
      const queryMatch =
        !q ||
        `${item.title} ${item.titleEn} ${item.id} ${item.symbol}`
          .toLowerCase()
          .includes(q);
      return regionMatch && queryMatch;
    });

    if (sortBy === "gainers") {
      return [...base].sort((a, b) => b.changePercent - a.changePercent);
    }
    if (sortBy === "losers") {
      return [...base].sort((a, b) => a.changePercent - b.changePercent);
    }
    if (sortBy === "volatile") {
      const vol = (x: MarketItem) =>
        x.lowToman > 0 ? (x.highToman - x.lowToman) / x.lowToman : 0;
      return [...base].sort((a, b) => vol(b) - vol(a));
    }
    return base;
  }, [items, region, query, sortBy, favorites]);

  const chartItem = items.find((i) => i.symbol === selected) || items[0];

  const handleSelectChart = (symbol: string) => {
    setSelected(symbol);
    document
      .getElementById("market-chart-section")
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-zp-gold mb-1">
            بازار ارز و اسکناس آزاد
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zp-text">
            تابلوی جامع ارزهای جهانی و تتر
          </h1>
          <p className="text-xs sm:text-sm text-zp-text-secondary mt-1.5">
            نرخ لحظه‌ای {toPersianDigits(items.length)} ارز رسمی و تتر (USDT) مستقیم از جدول عمومی TGJU
          </p>
        </div>

        {/* Local Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-zp-muted pointer-events-none" />
          <input
            type="text"
            aria-label="فیلتر ارزها"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی نام یا نماد ارز…"
            className="w-full h-10 pr-9 pl-3 rounded-xl bg-zp-panel border border-zp-border text-xs text-zp-text placeholder:text-zp-muted focus:border-zp-gold focus:outline-none"
          />
        </div>
      </div>

      {/* Filters & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div
          className="relative isolate flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          role="group"
          aria-label="فیلتر منطقه"
        >
          {REGION_FILTERS.map((f) => {
            const active = region === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setRegion(f.id)}
                className={`relative h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors shrink-0 ${
                  active
                    ? "text-[var(--zp-on-gold)]"
                    : "zp-btn-ghost"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="zp-forex-region"
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    className="absolute inset-0 z-0 rounded-xl bg-zp-gold"
                  />
                )}
                <span className="relative z-10">{f.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
          <div
            className="flex items-center p-1 rounded-xl bg-zp-elevated border border-zp-border"
            role="group"
            aria-label="مرتب‌سازی"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-zp-muted mx-1.5 hidden sm:inline" />
            {(
              [
                ["default", "پیش‌فرض"],
                ["gainers", "بیشترین رشد"],
                ["losers", "بیشترین افت"],
                ["volatile", "پرنوسان‌ترین"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSortBy(id)}
                aria-pressed={sortBy === id}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  sortBy === id
                    ? "bg-zp-gold-soft text-zp-gold"
                    : "text-zp-text-secondary hover:text-zp-text"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div
            className="flex items-center p-1 rounded-xl bg-zp-elevated border border-zp-border shrink-0"
            role="group"
            aria-label="حالت نمایش"
          >
            <button
              type="button"
              aria-label="نمایش کارتی"
              aria-pressed={viewMode === "grid"}
              onClick={() => setViewMode("grid")}
              className={`h-7 w-8 rounded-lg flex items-center justify-center transition-colors ${
                viewMode === "grid"
                  ? "bg-zp-gold text-[var(--zp-on-gold)]"
                  : "text-zp-text-secondary hover:text-zp-text"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="نمایش جدولی"
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={`h-7 w-8 rounded-lg flex items-center justify-center transition-colors ${
                viewMode === "table"
                  ? "bg-zp-gold text-[var(--zp-on-gold)]"
                  : "text-zp-text-secondary hover:text-zp-text"
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {!filtered.length ? (
        <div role="status" className="zp-card rounded-2xl py-14 text-center text-zp-text-secondary text-sm">
          <Search className="w-6 h-6 mx-auto mb-2 text-zp-muted" />
          ارزی با این فیلتر یافت نشد.
        </div>
      ) : viewMode === "table" ? (
        <div className="zp-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-zp-elevated text-zp-text-secondary text-[11px] sm:text-xs">
                <tr>
                  <th className="p-3.5 font-semibold whitespace-nowrap">ارز / نماد</th>
                  <th className="p-3.5 font-semibold whitespace-nowrap">نرخ فعلی</th>
                  <th className="p-3.5 font-semibold whitespace-nowrap">تغییر روز</th>
                  <th className="p-3.5 font-semibold whitespace-nowrap hidden md:table-cell">دامنه روز (کف / سقف)</th>
                  <th className="p-3.5 font-semibold whitespace-nowrap hidden sm:table-cell">ساعت منبع</th>
                  <th className="p-3.5 font-semibold whitespace-nowrap">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zp-border">
                {filtered.map((item) => {
                  const pct = formatPercent(item.changePercent);
                  const isFav = favorites.includes(item.symbol);
                  const isUsd = isUsdSymbol(item.symbol) || item.unitType === "usd";
                  const flash = flashMap[item.symbol];
                  return (
                    <tr
                      key={item.symbol}
                      className={`hover:bg-zp-elevated/60 transition-colors ${
                        selected === item.symbol ? "bg-zp-gold-soft/40" : ""
                      } ${flash === "up" ? "flash-gain" : flash === "down" ? "flash-loss" : ""}`}
                    >
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={`منتخب ${item.title}`}
                            onClick={() => onToggleFavorite(item.symbol)}
                            className="text-zp-muted hover:text-zp-gold"
                          >
                            <Star className={`w-4 h-4 ${isFav ? "fill-zp-gold text-zp-gold" : ""}`} />
                          </button>
                          <div>
                            <p className="font-bold text-zp-text whitespace-nowrap">{item.title}</p>
                            <p className="text-[10px] text-zp-muted font-num">
                              {item.id.toUpperCase()}
                              {item.subCategory === "crypto-irr" ? " · دیجیتال" : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 font-num font-black text-zp-text whitespace-nowrap" dir="ltr">
                        {formatPrice(item.priceToman, unit, true, isUsd)}
                      </td>
                      <td className="p-3.5 whitespace-nowrap" dir="ltr">
                        <span
                          className={`font-num text-xs font-bold px-2 py-0.5 rounded-md ${
                            pct.isPositive
                              ? "bg-zp-gain-soft text-zp-gain-text"
                              : pct.isNeutral
                                ? "bg-zp-subtle text-zp-muted"
                                : "bg-zp-loss-soft text-zp-loss-text"
                          }`}
                        >
                          {pct.text}
                        </span>
                      </td>
                      <td className="p-3.5 font-num text-xs text-zp-text-secondary hidden md:table-cell whitespace-nowrap">
                        {formatPrice(item.lowToman, unit, false, isUsd)} تا {formatPrice(item.highToman, unit, false, isUsd)}
                      </td>
                      <td className="p-3.5 font-num text-xs text-zp-muted hidden sm:table-cell whitespace-nowrap">
                        {item.updatedAt}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSelectChart(item.symbol)}
                            className="h-8 px-2.5 rounded-lg zp-btn-ghost text-xs text-zp-gold flex items-center gap-1"
                          >
                            <ChartNoAxesCombined className="w-3.5 h-3.5" />
                            <span>نمودار</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspectAsset(item.symbol)}
                            aria-label={`جزئیات ${item.title}`}
                            className="h-8 w-8 rounded-lg zp-btn-ghost flex items-center justify-center"
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectConverter(item.symbol)}
                            aria-label={`تبدیل ${item.title}`}
                            className="h-8 w-8 rounded-lg zp-btn-ghost flex items-center justify-center"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map((item) => {
            const pct = formatPercent(item.changePercent);
            const isFav = favorites.includes(item.symbol);
            const isUsd = isUsdSymbol(item.symbol) || item.unitType === "usd";
            const flash = flashMap[item.symbol];
            const rangeSpan = Math.max(0.0001, item.highToman - item.lowToman);
            const rangePos =
              item.highToman > item.lowToman
                ? Math.min(100, Math.max(4, ((item.priceToman - item.lowToman) / rangeSpan) * 100))
                : 50;

            return (
              <article
                key={item.symbol}
                className={`zp-card-interactive rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-w-0 ${
                  selected === item.symbol ? "border-zp-border-strong" : ""
                } ${flash === "up" ? "flash-gain" : flash === "down" ? "flash-loss" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="h-9 w-9 rounded-xl bg-zp-elevated border border-zp-border flex items-center justify-center text-[11px] font-black text-zp-gold shrink-0 uppercase">
                      {item.id === "usdt" ? "₮" : item.flagCode || item.id.slice(0, 2)}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-[15px] font-bold text-zp-text truncate">
                        {item.title}
                      </h2>
                      <p className="text-[11px] text-zp-muted font-num truncate">
                        {item.id.toUpperCase()} · {item.titleEn}
                        {item.subCategory === "crypto-irr" ? " · دیجیتال" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`منتخب ${item.title}`}
                      onClick={() => onToggleFavorite(item.symbol)}
                      className="p-1 text-zp-muted hover:text-zp-gold"
                    >
                      <Star className={`w-4 h-4 ${isFav ? "fill-zp-gold text-zp-gold" : ""}`} />
                    </button>
                    <span
                      dir="ltr"
                      className={`font-num text-[11px] font-bold px-2 py-0.5 rounded-lg ${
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
                </div>

                <div className="my-4">
                  <p className="font-num text-2xl sm:text-[28px] font-black text-zp-text text-right truncate">
                    <span dir="ltr" className="inline-block">
                      {formatPrice(item.priceToman, unit, false, isUsd)}
                    </span>{" "}
                    <span className="text-xs font-medium text-zp-text-secondary">
                      {isUsd ? "دلار" : unit === "rial" ? "ریال" : "تومان"}
                    </span>
                  </p>
                  <p className="text-[11px] font-num text-zp-text-secondary mt-1">
                    تغییر:{" "}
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
                        {formatSignedPrice(isUsd ? item.changeRial : item.changeRial / 10, unit, false, isUsd)}
                      </span>{" "}
                      {isUsd ? "دلار" : unit === "rial" ? "ریال" : "تومان"}
                    </span>
                    <span className="text-zp-muted"> · ساعت {item.updatedAt}</span>
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-num text-zp-muted">
                    <span>کمترین: {formatPrice(item.lowToman, unit, false, isUsd)}</span>
                    <span>بیشترین: {formatPrice(item.highToman, unit, false, isUsd)}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-zp-subtle overflow-hidden">
                    <div
                      className="h-full rounded-full bg-zp-gold"
                      style={{ width: `${rangePos}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5 mt-4 pt-3 border-t border-zp-border">
                  <button
                    type="button"
                    onClick={() => handleSelectChart(item.symbol)}
                    className="h-8 px-2.5 rounded-lg text-xs font-semibold text-zp-gold hover:bg-zp-gold-soft flex items-center gap-1 transition-colors"
                  >
                    <ChartNoAxesCombined className="w-3.5 h-3.5" />
                    نمودار
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectAsset(item.symbol)}
                    className="h-8 px-2.5 rounded-lg text-xs font-medium text-zp-text-secondary hover:text-zp-text hover:bg-zp-elevated flex items-center gap-1 transition-colors"
                  >
                    <Info className="w-3.5 h-3.5" />
                    جزئیات
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSelectConverter(item.symbol)}
                      aria-label={`تبدیل ${item.title}`}
                      className="h-8 w-8 rounded-lg text-zp-text-secondary hover:text-zp-text hover:bg-zp-elevated flex items-center justify-center"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAlertModal(item.symbol)}
                      aria-label={`هشدار قیمت ${item.title}`}
                      className="h-8 w-8 rounded-lg text-zp-text-secondary hover:text-zp-gold hover:bg-zp-gold-soft flex items-center justify-center"
                    >
                      <Bell className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {chartItem && (
        <PriceHistoryChart
          symbol={chartItem.symbol}
          title={chartItem.title}
          unit={unit}
          compareOptions={items.slice(0, 12)}
        />
      )}
    </div>
  );
}
