"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight,
  Bell,
  Clock,
  LineChart,
  Star,
  X,
} from "lucide-react";
import type { CurrencyUnit, MarketItem } from "@/types/market";
import {
  formatHumanPersianScale,
  formatPercent,
  formatPrice,
  formatSignedPrice,
  isUsdSymbol,
  toPersianDigits,
} from "@/lib/formatters";

interface AssetDetailDrawerProps {
  item: MarketItem | null;
  unit: CurrencyUnit;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (symbol: string) => void;
  onOpenChart: (symbol: string) => void;
  onOpenConverter: (symbol: string) => void;
  onOpenAlert: (symbol: string) => void;
}

export const AssetDetailDrawer: React.FC<AssetDetailDrawerProps> = ({
  item,
  unit,
  isFavorite,
  onClose,
  onToggleFavorite,
  onOpenChart,
  onOpenConverter,
  onOpenAlert,
}) => {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  const isUsd = item ? isUsdSymbol(item.symbol) || item.unitType === "usd" : false;
  const pct = item ? formatPercent(item.changePercent) : null;
  const unitLabel = isUsd ? "دلار" : unit === "rial" ? "ریال" : "تومان";

  const rangeSpan = item ? Math.max(0.0001, item.highToman - item.lowToman) : 1;
  const rangePos =
    item && item.highToman > item.lowToman
      ? Math.min(100, Math.max(3, ((item.priceToman - item.lowToman) / rangeSpan) * 100))
      : 50;

  return (
    <AnimatePresence>
      {item && pct && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex justify-start bg-[var(--zp-backdrop)] backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={`جزئیات ${item.title}`}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="w-full max-w-md h-full bg-zp-panel border-l border-zp-border shadow-zp-lg overflow-y-auto p-5 sm:p-6 flex flex-col gap-5"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-zp-gold mb-1">
                  {item.id.toUpperCase()} · {item.titleEn}
                </p>
                <h2 className="text-xl font-black text-zp-text truncate">
                  {item.title}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label={`منتخب ${item.title}`}
                  onClick={() => onToggleFavorite(item.symbol)}
                  className={`h-9 w-9 rounded-xl border flex items-center justify-center transition-colors ${
                    isFavorite
                      ? "bg-zp-gold-soft border-zp-border-strong text-zp-gold"
                      : "zp-btn-ghost"
                  }`}
                >
                  <Star className={`w-4 h-4 ${isFavorite ? "fill-current" : ""}`} />
                </button>
                <button
                  type="button"
                  aria-label="بستن جزئیات"
                  onClick={onClose}
                  className="h-9 w-9 rounded-xl zp-btn-ghost flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Primary Quote */}
            <div className="zp-inset rounded-2xl p-4">
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <p className="font-num text-3xl font-black text-zp-text">
                  <span dir="ltr" className="inline-block">
                    {formatPrice(item.priceToman, unit, false, isUsd)}
                  </span>{" "}
                  <span className="text-xs font-medium text-zp-text-secondary">
                    {unitLabel}
                  </span>
                </p>
                <span
                  dir="ltr"
                  className={`font-num text-xs font-bold px-2 py-1 rounded-lg ${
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
              {!isUsd && (
                <p className="text-xs text-zp-text-secondary mt-1.5">
                  {formatHumanPersianScale(
                    unit === "rial" ? item.priceToman * 10 : item.priceToman,
                    unitLabel,
                  )}
                </p>
              )}

              <div className="mt-4 pt-3 border-t border-zp-border space-y-2">
                <div className="flex justify-between text-[11px] font-num text-zp-text-secondary">
                  <span>
                    کف روز: {formatPrice(item.lowToman, unit, false, isUsd)}
                  </span>
                  <span>
                    سقف روز: {formatPrice(item.highToman, unit, false, isUsd)}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-zp-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-zp-gold"
                    style={{ width: `${rangePos}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-zp-muted pt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    ساعت منبع: {item.updatedAt}
                  </span>
                  <span dir="ltr" className="font-num">
                    {formatSignedPrice(
                      isUsd ? item.changeRial : item.changeRial / 10,
                      unit,
                      true,
                      isUsd,
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Opening & Recent Live Ticks */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-zp-text-secondary">
                اطلاعات معاملاتی امروز (TGJU)
              </h3>
              {item.openTodayToman !== undefined && (
                <div className="flex items-center justify-between py-2.5 px-3 rounded-xl border border-zp-border text-xs">
                  <span className="text-zp-text-secondary">اولین نرخ امروز</span>
                  <span className="font-num font-bold text-zp-text">
                    {formatPrice(item.openTodayToman, unit, true, isUsd)}
                  </span>
                </div>
              )}

              {item.weightGrams && (
                <div className="flex items-center justify-between py-2.5 px-3 rounded-xl border border-zp-border text-xs">
                  <span className="text-zp-text-secondary">مشخصات استاندارد</span>
                  <span className="font-num font-bold text-zp-text">
                    {toPersianDigits(item.weightGrams)} گرم
                    {item.karat ? ` · عیار ${toPersianDigits(item.karat)}` : ""}
                  </span>
                </div>
              )}

              {item.bubbleToman !== undefined && item.intrinsicValueToman !== undefined && (
                <div className="rounded-xl border border-zp-border p-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zp-text-secondary">ارزش ذاتی طلا</span>
                    <span className="font-num font-bold text-zp-text">
                      {formatPrice(item.intrinsicValueToman, unit, true)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zp-text-secondary">حباب برآوردی</span>
                    <span className="font-num font-bold text-zp-loss-text">
                      {formatPrice(item.bubbleToman, unit, true)} (
                      {toPersianDigits((item.bubblePercent ?? 0).toFixed(1))}٪)
                    </span>
                  </div>
                </div>
              )}

              {item.recentTicks && item.recentTicks.length > 0 ? (
                <div className="rounded-xl border border-zp-border divide-y divide-zp-border overflow-hidden">
                  <div className="px-3 py-2 bg-zp-elevated text-[11px] font-semibold text-zp-text-secondary">
                    آخرین تغییرهای ثبت‌شده در منبع
                  </div>
                  {item.recentTicks.map((tick, idx) => {
                    const tickVal = isUsd ? tick.priceRial : tick.priceRial / 10;
                    return (
                      <div
                        key={`${tick.time}-${idx}`}
                        className="px-3 py-2.5 flex items-center justify-between text-xs"
                      >
                        <span className="font-num text-zp-muted">{tick.time}</span>
                        <div className="flex items-center gap-2" dir="ltr">
                          <span className="font-num font-bold text-zp-text">
                            {formatPrice(tickVal, unit, false, isUsd)}
                          </span>
                          {tick.changeText && (
                            <span
                              className={`font-num text-[10px] ${
                                tick.dir === "up"
                                  ? "text-zp-gain-text"
                                  : tick.dir === "down"
                                    ? "text-zp-loss-text"
                                    : "text-zp-muted"
                              }`}
                            >
                              {tick.changeText}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-zp-muted py-2">
                  جزئیات ریزنرخ‌های لحظه‌ای برای این نماد در جدول اصلی منتشر نشده است.
                </p>
              )}
            </div>

            {/* Quick Conversion Table */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-zp-text-secondary">
                معادل سریع به {unitLabel}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {[1, 10, 100].map((qty) => (
                  <div
                    key={qty}
                    className="rounded-xl border border-zp-border p-2.5 text-center"
                  >
                    <span className="block text-[10px] text-zp-muted font-num">
                      {toPersianDigits(qty)} واحد
                    </span>
                    <span className="block font-num text-xs font-bold text-zp-text mt-1 truncate">
                      {isUsd
                        ? `${formatPrice(item.priceToman * qty, unit, false, true)} $`
                        : formatPrice(item.priceToman * qty, unit, false)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-auto pt-4 border-t border-zp-border grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenChart(item.symbol);
                }}
                className="h-10 rounded-xl zp-btn-gold text-xs flex items-center justify-center gap-1.5"
              >
                <LineChart className="w-4 h-4" />
                نمودار
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenConverter(item.symbol);
                }}
                className="h-10 rounded-xl zp-btn-ghost text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <ArrowLeftRight className="w-4 h-4" />
                تبدیل
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAlert(item.symbol);
                }}
                className="h-10 rounded-xl zp-btn-ghost text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Bell className="w-4 h-4" />
                هشدار
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
