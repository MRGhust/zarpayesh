"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, Trash2, X } from "lucide-react";
import type { CurrencyUnit, MarketItem } from "@/types/market";
import {
  formatHumanPersianScale,
  formatPrice,
  isUsdSymbol,
  parseLocalizedNumber,
  toPersianDigits,
} from "@/lib/formatters";
import { BrowserAlert, readAlerts, saveAlerts } from "@/lib/alerts";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  items: MarketItem[];
  unit: CurrencyUnit;
  initialSymbol: string;
}

export function PriceAlertModal({
  isOpen,
  onClose,
  items,
  unit,
  initialSymbol,
}: Props) {
  const [symbol, setSymbol] = useState("price_dollar_rl");
  const [price, setPrice] = useState("");
  const [condition, setCondition] = useState<"above" | "below">("above");
  const [alerts, setAlerts] = useState<BrowserAlert[]>([]);
  const [notice, setNotice] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSymbol(initialSymbol || "price_dollar_rl");
    setAlerts(readAlerts());
    setNotice("");
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => closeRef.current?.focus(), 40);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = overflow;
    };
  }, [isOpen, initialSymbol]);

  const current = items.find((item) => item.symbol === symbol);
  const isUsd = current ? isUsdSymbol(current.symbol) || current.unitType === "usd" : false;
  const currencyLabel = isUsd ? "دلار" : unit === "rial" ? "ریال" : "تومان";
  const parsedPrice = parseLocalizedNumber(price);

  const applyOffset = (pct: number) => {
    if (!current) return;
    const base = isUsd
      ? current.priceRial
      : unit === "rial"
        ? current.priceRial
        : current.priceToman;
    const targetVal = base * (1 + pct / 100);
    setCondition(pct >= 0 ? "above" : "below");
    setPrice(isUsd ? targetVal.toFixed(2) : String(Math.round(targetVal)));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2.5 sm:p-4 bg-[var(--zp-backdrop)] backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="alert-title"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
            }}
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-zp-panel border border-zp-border-hover rounded-3xl p-5 sm:p-6 shadow-zp-lg"
          >
            <div className="flex justify-between items-center mb-3">
              <h2
                id="alert-title"
                className="font-bold text-base flex items-center gap-2 text-zp-text"
              >
                <BellRing className="text-zp-gold w-5 h-5" />
                هشدار قیمت مرورگر
              </h2>
              <button
                ref={closeRef}
                type="button"
                aria-label="بستن هشدار"
                onClick={onClose}
                className="h-9 w-9 rounded-xl zp-btn-ghost flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zp-text-secondary leading-6 mb-5">
              هشدارها در مرورگر ذخیره می‌شوند و هنگام باز بودن سایت بررسی خواهند شد.
              برای اعلان خودکار در زمان بسته بودن مرورگر از{" "}
              <a
                href="https://t.me/az_be_ma_mabot"
                target="_blank"
                rel="noreferrer"
                className="text-zp-gold hover:underline font-semibold"
              >
                بات تلگرام زرپایش
              </a>{" "}
              استفاده کنید.
            </p>

            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!current || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
                  setNotice("قیمت هدف معتبر و مثبت وارد کنید.");
                  return;
                }
                if (alerts.length >= 30) {
                  setNotice("حداکثر ۳۰ هشدار فعال مجاز است.");
                  return;
                }
                try {
                  const id =
                    typeof crypto !== "undefined" &&
                    typeof crypto.randomUUID === "function"
                      ? crypto.randomUUID()
                      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
                  const next = [
                    ...alerts,
                    {
                      id,
                      symbol,
                      threshold: isUsd || unit === "rial" ? parsedPrice : parsedPrice * 10,
                      direction: condition,
                      triggered: false,
                    },
                  ];
                  saveAlerts(next);
                  setAlerts(next);
                  setNotice("هشدار با موفقیت در این مرورگر ذخیره شد.");
                  setPrice("");
                } catch {
                  setNotice("ذخیره‌سازی در مرورگر در دسترس نیست.");
                }
              }}
            >
              <label className="block text-xs font-medium text-zp-text-secondary">
                انتخاب دارایی
                <select
                  aria-label="دارایی هشدار"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  className="w-full mt-1.5 bg-zp-elevated text-zp-text rounded-xl border border-zp-border p-3 text-sm font-semibold focus:border-zp-gold focus:outline-none"
                >
                  {items.map((item) => (
                    <option key={item.id} value={item.symbol}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </label>

              {current && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-zp-text-secondary">
                    <span>قیمت فعلی بازار:</span>
                    <span className="font-num font-bold text-zp-text">
                      {formatPrice(current.priceToman, unit, true, isUsd)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[-5, -2, -1, 1, 2, 5].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => applyOffset(pct)}
                        dir="ltr"
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-num font-semibold border transition-colors ${
                          pct > 0
                            ? "bg-zp-gain-soft border-zp-gain-border text-zp-gain-text"
                            : "bg-zp-loss-soft border-zp-loss-border text-zp-loss-text"
                        }`}
                      >
                        {pct > 0 ? `+${toPersianDigits(pct)}%` : `${toPersianDigits(pct)}%`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {(["above", "below"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={condition === value}
                    className={`rounded-xl py-2.5 text-xs font-bold transition-colors ${
                      condition === value ? "zp-btn-gold" : "zp-btn-ghost"
                    }`}
                    onClick={() => setCondition(value)}
                  >
                    {value === "above" ? "رسیدن به سقف (≥)" : "رسیدن به کف (≤)"}
                  </button>
                ))}
              </div>

              <label className="block text-xs font-medium text-zp-text-secondary">
                قیمت هدف ({currencyLabel})
                <input
                  aria-label="قیمت هدف"
                  inputMode="decimal"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="مثلاً 295000"
                  required
                  className="mt-1.5 w-full bg-zp-elevated text-zp-text border border-zp-border rounded-xl p-3 font-num text-sm focus:border-zp-gold focus:outline-none"
                  dir="ltr"
                />
                {Number.isFinite(parsedPrice) && parsedPrice > 0 && !isUsd && (
                  <span className="block text-[11px] text-zp-gold mt-1.5">
                    معادل: {formatHumanPersianScale(parsedPrice, currencyLabel)}
                  </span>
                )}
              </label>

              <button
                type="submit"
                disabled={!current}
                className="w-full zp-btn-gold py-3 rounded-xl text-sm disabled:opacity-50"
              >
                ذخیرهٔ هشدار
              </button>

              {notice && (
                <p role="status" className="text-xs font-medium text-zp-gold">
                  {notice}
                </p>
              )}
            </form>

            {alerts.length > 0 && (
              <div className="mt-6 border-t border-zp-border pt-4">
                <h3 className="text-xs font-bold text-zp-text-secondary mb-2">
                  هشدارهای ذخیره‌شده ({toPersianDigits(alerts.length)})
                </h3>
                <div className="divide-y divide-zp-border">
                  {alerts.map((alert) => {
                    const item = items.find((i) => i.symbol === alert.symbol);
                    const itemIsUsd = item ? isUsdSymbol(item.symbol) || item.unitType === "usd" : false;
                    return (
                      <div
                        key={alert.id}
                        className="flex justify-between items-center gap-3 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-zp-text truncate">
                            {item?.title || alert.symbol}
                            <span
                              className={`mr-2 text-[10px] px-1.5 py-0.5 rounded ${
                                alert.triggered
                                  ? "bg-zp-gold-soft text-zp-gold"
                                  : alert.direction === "above"
                                    ? "bg-zp-gain-soft text-zp-gain-text"
                                    : "bg-zp-loss-soft text-zp-loss-text"
                              }`}
                            >
                              {alert.triggered
                                ? "فعال شده"
                                : alert.direction === "above"
                                  ? "سقف"
                                  : "کف"}
                            </span>
                          </p>
                          <p className="font-num mt-1 text-zp-text-secondary truncate">
                            {formatPrice(
                              itemIsUsd ? alert.threshold : alert.threshold / 10,
                              unit,
                              true,
                              itemIsUsd,
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`حذف هشدار ${item?.title || alert.symbol}`}
                          onClick={() => {
                            try {
                              const next = alerts.filter((a) => a.id !== alert.id);
                              saveAlerts(next);
                              setAlerts(next);
                            } catch {
                              setNotice("حذف هشدار ناموفق بود.");
                            }
                          }}
                          className="h-8 w-8 rounded-lg hover:bg-zp-loss-soft text-zp-loss-text flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
