"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  Bell,
  Briefcase,
  Check,
  Copy,
  Plus,
  Trash2,
} from "lucide-react";
import type { CurrencyUnit, MarketItem } from "@/types/market";
import {
  formatHumanPersianScale,
  formatPercent,
  formatPrice,
  formatSignedPrice,
  isUsdSymbol,
  parseLocalizedNumber,
  toPersianDigits,
} from "@/lib/formatters";
import {
  PortfolioHolding,
  readPortfolio,
  savePortfolio,
} from "@/lib/portfolio";
import { BrowserAlert, readAlerts, saveAlerts } from "@/lib/alerts";

interface ToolsViewProps {
  allLive: MarketItem[];
  unit: CurrencyUnit;
  initialSymbol?: string;
  onOpenAlertModal: (symbol?: string) => void;
}

export function ToolsView({
  allLive,
  unit,
  initialSymbol = "price_dollar_rl",
  onOpenAlertModal,
}: ToolsViewProps) {
  const [source, setSource] = useState(initialSymbol);
  const [target, setTarget] = useState("toman");
  const [input, setInput] = useState("100");
  const [copied, setCopied] = useState(false);
  const [swapRotation, setSwapRotation] = useState(0);

  // Portfolio state
  const [holdings, setHoldings] = useState<PortfolioHolding[]>([]);
  const [newHoldSymbol, setNewHoldSymbol] = useState("price_dollar_rl");
  const [newHoldAmount, setNewHoldAmount] = useState("");
  const [newHoldBuyPrice, setNewHoldBuyPrice] = useState("");

  // Inline alerts view
  const [alerts, setAlerts] = useState<BrowserAlert[]>([]);

  useEffect(() => {
    setSource(initialSymbol);
  }, [initialSymbol]);

  useEffect(() => {
    setHoldings(readPortfolio());
    setAlerts(readAlerts());
    const syncAlerts = () => setAlerts(readAlerts());
    const syncPortfolio = () => setHoldings(readPortfolio());
    window.addEventListener("zarpayesh-alerts", syncAlerts);
    window.addEventListener("zarpayesh-portfolio", syncPortfolio);
    return () => {
      window.removeEventListener("zarpayesh-alerts", syncAlerts);
      window.removeEventListener("zarpayesh-portfolio", syncPortfolio);
    };
  }, []);

  const dollar = allLive.find((i) => i.id === "usd");
  const gold18 = allLive.find((i) => i.id === "geram18");

  const rateRial = (code: string): number => {
    if (code === "toman") return 10;
    if (code === "rial") return 1;
    const item = allLive.find((i) => i.symbol === code);
    if (!item) return NaN;
    const isUsd = isUsdSymbol(item.symbol) || item.unitType === "usd";
    return isUsd ? item.priceRial * (dollar?.priceRial ?? NaN) : item.priceRial;
  };

  const amount = parseLocalizedNumber(input);
  const sourceRate = rateRial(source);
  const targetRate = rateRial(target);
  const result = (amount * sourceRate) / targetRate;
  const valid = Number.isFinite(result) && amount >= 0 && targetRate > 0;
  const unitCrossRate = sourceRate / targetRate;

  const options = useMemo(
    () => [
      { id: "toman", title: "تومان" },
      { id: "rial", title: "ریال" },
      ...allLive.map((i) => ({ id: i.symbol, title: i.title })),
    ],
    [allLive],
  );
  const sourceLabel = options.find((o) => o.id === source)?.title || "";
  const targetLabel = options.find((o) => o.id === target)?.title || "";

  // Portfolio analytics
  const portfolioStats = useMemo(() => {
    let totalRial = 0;
    let totalCostToman = 0;
    let hasCostCount = 0;
    let currentWithCostToman = 0;
    const buckets: Record<string, number> = {
      forex: 0,
      gold: 0,
      coin: 0,
      fund: 0,
    };

    for (const h of holdings) {
      const r = rateRial(h.symbol);
      if (!Number.isFinite(r)) continue;
      const valRial = h.amount * r;
      totalRial += valRial;
      const item = allLive.find((i) => i.symbol === h.symbol);
      const bucketKey =
        item?.category === "coin"
          ? "coin"
          : item?.category === "gold"
            ? "gold"
            : item?.category === "fund"
              ? "fund"
              : "forex";
      buckets[bucketKey] += valRial;

      if (h.avgBuyPriceToman && h.avgBuyPriceToman > 0) {
        hasCostCount++;
        totalCostToman += h.amount * h.avgBuyPriceToman;
        currentWithCostToman += valRial / 10;
      }
    }

    const totalToman = totalRial / 10;
    const eqUsd =
      dollar?.priceRial && dollar.priceRial > 0 ? totalRial / dollar.priceRial : NaN;
    const eqGold18g =
      gold18?.priceRial && gold18.priceRial > 0 ? totalRial / gold18.priceRial : NaN;
    const pnlToman = hasCostCount > 0 ? currentWithCostToman - totalCostToman : NaN;
    const pnlPct =
      hasCostCount > 0 && totalCostToman > 0
        ? (pnlToman / totalCostToman) * 100
        : NaN;

    return { totalRial, totalToman, eqUsd, eqGold18g, pnlToman, pnlPct, buckets };
  }, [holdings, allLive, dollar?.priceRial, gold18?.priceRial]);

  const addHolding = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseLocalizedNumber(newHoldAmount);
    if (!Number.isFinite(val) || val <= 0) return;
    const buyParsed = parseLocalizedNumber(newHoldBuyPrice);
    const buyToman =
      Number.isFinite(buyParsed) && buyParsed > 0
        ? unit === "rial"
          ? buyParsed / 10
          : buyParsed
        : undefined;

    const existing = holdings.find((h) => h.symbol === newHoldSymbol);
    let next: PortfolioHolding[];
    if (existing) {
      next = holdings.map((h) => {
        if (h.symbol !== newHoldSymbol) return h;
        const newTotal = h.amount + val;
        const blendedCost =
          buyToman && h.avgBuyPriceToman
            ? (h.amount * h.avgBuyPriceToman + val * buyToman) / newTotal
            : buyToman ?? h.avgBuyPriceToman;
        return { ...h, amount: newTotal, avgBuyPriceToman: blendedCost };
      });
    } else {
      next = [
        ...holdings,
        {
          id: `${newHoldSymbol}-${Date.now()}`,
          symbol: newHoldSymbol,
          amount: val,
          avgBuyPriceToman: buyToman,
          addedAt: new Date().toISOString(),
        },
      ];
    }
    setHoldings(next);
    savePortfolio(next);
    setNewHoldAmount("");
    setNewHoldBuyPrice("");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-7 min-w-0">
      <div>
        <p className="text-xs font-semibold text-zp-gold mb-1">
          مبدل، سبد دارایی و هشدارها
        </p>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zp-text">
          ابزارهای محاسباتی و مدیریت سرمایه شخصی
        </h1>
        <p className="text-xs sm:text-sm text-zp-text-secondary mt-1.5">
          تبدیل لحظه‌ای بین {toPersianDigits(allLive.length)} دارایی زنده، پیگیری ارزش کل سبد با سود/زیان و مدیریت هشدارها (ذخیره محلی در مرورگر)
        </p>
      </div>

      {/* Converter Panel */}
      <section className="zp-card rounded-3xl p-5 sm:p-7 space-y-5">
        <div>
          <label className="block text-xs font-semibold text-zp-text-secondary">
            مقدار ورودی
            <input
              aria-label="مقدار تبدیل"
              inputMode="decimal"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              dir="ltr"
              className="block w-full mt-2 h-14 px-4 rounded-2xl bg-zp-elevated border border-zp-border text-2xl sm:text-3xl font-num font-black text-zp-text focus:border-zp-gold focus:outline-none"
            />
          </label>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {[
              ["1", "۱"],
              ["10", "۱۰"],
              ["100", "۱۰۰"],
              ["1000", "۱٬۰۰۰"],
              ["10000000", "۱۰ میلیون"],
              ["100000000", "۱۰۰ میلیون"],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setInput(val)}
                className={`h-8 px-3 rounded-lg text-xs font-num font-semibold border transition-colors ${
                  input === val
                    ? "bg-zp-gold-soft border-zp-border-strong text-zp-gold"
                    : "zp-btn-ghost"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-end gap-3">
          <label className="text-xs font-semibold text-zp-text-secondary">
            از واحد
            <select
              aria-label="واحد مبدأ"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full mt-1.5 h-11 px-3 rounded-xl bg-zp-elevated border border-zp-border text-sm font-bold text-zp-text focus:border-zp-gold focus:outline-none"
            >
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </select>
          </label>

          <motion.button
            type="button"
            aria-label="جابجایی مبدأ و مقصد"
            animate={{ rotate: swapRotation }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
            onClick={() => {
              setSwapRotation((r) => r + 180);
              setSource(target);
              setTarget(source);
            }}
            className="h-11 w-11 rounded-xl zp-btn-gold flex items-center justify-center mx-auto shrink-0"
          >
            <ArrowLeftRight className="w-5 h-5" />
          </motion.button>

          <label className="text-xs font-semibold text-zp-text-secondary">
            به واحد
            <select
              aria-label="واحد مقصد"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full mt-1.5 h-11 px-3 rounded-xl bg-zp-elevated border border-zp-border text-sm font-bold text-zp-text focus:border-zp-gold focus:outline-none"
            >
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="zp-inset rounded-2xl p-4 sm:p-5 space-y-2" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-zp-text-secondary">مقدار معادل</span>
            {valid && (
              <button
                type="button"
                onClick={() => {
                  const formatted = result.toLocaleString("fa-IR", {
                    maximumFractionDigits: target === "toman" || target === "rial" ? 0 : 6,
                  });
                  navigator.clipboard?.writeText(formatted).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="text-xs font-semibold text-zp-gold flex items-center gap-1 hover:underline"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "کپی شد" : "کپی نتیجه"}
              </button>
            )}
          </div>
          <output className="block font-num text-3xl sm:text-5xl font-black text-zp-gold-bright break-all">
            {valid
              ? result.toLocaleString("fa-IR", {
                  maximumFractionDigits: target === "toman" || target === "rial" ? 0 : 6,
                })
              : "—"}
          </output>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-zp-text">{targetLabel}</span>
            {valid && (target === "toman" || target === "rial") && (
              <span className="text-zp-text-secondary">
                {formatHumanPersianScale(result, targetLabel)}
              </span>
            )}
          </div>
          {Number.isFinite(unitCrossRate) && unitCrossRate > 0 && (
            <p className="text-[11px] text-zp-muted font-num pt-1">
              نرخ واحد: ۱ {sourceLabel} ={" "}
              {unitCrossRate.toLocaleString("fa-IR", {
                maximumFractionDigits: target === "toman" || target === "rial" ? 0 : 6,
              })}{" "}
              {targetLabel}
            </p>
          )}
        </div>
      </section>

      {/* Personal Portfolio Tracker with Unrealized P&L & Allocation */}
      <section className="zp-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-black text-zp-text flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-zp-gold" />
              سبد دارایی شخصی و سود/زیان
            </h2>
            <p className="text-xs text-zp-text-secondary mt-1">
              اطلاعات فقط در مرورگر شما ذخیره می‌شود. با وارد کردن میانگین قیمت خرید، سود یا زیان لحظه‌ای محاسبه می‌شود.
            </p>
          </div>
          <div className="text-left">
            <span className="block text-[11px] text-zp-text-secondary">ارزش کل سبد</span>
            <span className="block font-num text-xl sm:text-2xl font-black text-zp-gold-bright">
              {formatPrice(portfolioStats.totalToman, unit, true)}
            </span>
          </div>
        </div>

        {holdings.length > 0 && (
          <div className="space-y-4">
            {/* Multi-Unit Wealth Readout */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="zp-inset rounded-xl p-3.5">
                <span className="text-zp-muted block">معادل دلاری</span>
                <span dir="ltr" className="font-num text-base font-bold text-zp-text block mt-1 text-right">
                  {Number.isFinite(portfolioStats.eqUsd)
                    ? `${toPersianDigits(portfolioStats.eqUsd.toFixed(2))} دلار`
                    : "—"}
                </span>
              </div>
              <div className="zp-inset rounded-xl p-3.5">
                <span className="text-zp-muted block">معادل طلای ۱۸ عیار</span>
                <span className="font-num text-base font-bold text-zp-text block mt-1">
                  {Number.isFinite(portfolioStats.eqGold18g)
                    ? `${toPersianDigits(portfolioStats.eqGold18g.toFixed(2))} گرم`
                    : "—"}
                </span>
              </div>
              <div className="zp-inset rounded-xl p-3.5">
                <span className="text-zp-muted block">سود/زیان برآوردی (موارد دارای قیمت خرید)</span>
                {Number.isFinite(portfolioStats.pnlToman) ? (
                  <span
                    dir="ltr"
                    className={`font-num text-base font-bold block mt-1 text-right ${
                      portfolioStats.pnlToman >= 0 ? "text-zp-gain-text" : "text-zp-loss-text"
                    }`}
                  >
                    {formatSignedPrice(portfolioStats.pnlToman, unit, true)}{" "}
                    ({formatPercent(portfolioStats.pnlPct).text})
                  </span>
                ) : (
                  <span className="text-zp-muted block mt-1">قیمت خرید ثبت نشده</span>
                )}
              </div>
            </div>

            {/* Allocation Breakdown Bar */}
            {portfolioStats.totalRial > 0 && (
              <div className="space-y-2">
                <div className="w-full h-2.5 rounded-full bg-zp-subtle overflow-hidden flex">
                  {(
                    [
                      ["forex", "bg-zp-cyan"],
                      ["gold", "bg-zp-gold"],
                      ["coin", "bg-zp-gain"],
                      ["fund", "bg-[#38bdf8]"],
                    ] as const
                  ).map(([k, cls]) => {
                    const pct = (portfolioStats.buckets[k] / portfolioStats.totalRial) * 100;
                    return pct > 0 ? (
                      <div key={k} className={`h-full ${cls}`} style={{ width: `${pct}%` }} />
                    ) : null;
                  })}
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] font-num text-zp-text-secondary">
                  {(
                    [
                      ["forex", "ارز و تتر", "bg-zp-cyan"],
                      ["gold", "طلا و نقره", "bg-zp-gold"],
                      ["coin", "سکه", "bg-zp-gain"],
                      ["fund", "صندوق طلا", "bg-[#38bdf8]"],
                    ] as const
                  ).map(([k, label, cls]) => {
                    const pct = (portfolioStats.buckets[k] / portfolioStats.totalRial) * 100;
                    if (pct <= 0) return null;
                    return (
                      <span key={k} className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${cls}`} />
                        {label}: {toPersianDigits(pct.toFixed(1))}٪
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Add Holding Form */}
        <form onSubmit={addHolding} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.9fr_1fr_auto] gap-2.5 items-end">
          <label className="text-xs text-zp-text-secondary">
            دارایی
            <select
              aria-label="دارایی سبد"
              value={newHoldSymbol}
              onChange={(e) => setNewHoldSymbol(e.target.value)}
              className="w-full mt-1.5 h-10 px-3 rounded-xl bg-zp-elevated border border-zp-border text-xs font-bold text-zp-text focus:border-zp-gold focus:outline-none"
            >
              {allLive.map((i) => (
                <option key={i.symbol} value={i.symbol}>
                  {i.title}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-zp-text-secondary">
            تعداد / گرم
            <input
              aria-label="مقدار دارایی سبد"
              inputMode="decimal"
              value={newHoldAmount}
              onChange={(e) => setNewHoldAmount(e.target.value)}
              placeholder="مثلاً 500"
              dir="ltr"
              className="w-full mt-1.5 h-10 px-3 rounded-xl bg-zp-elevated border border-zp-border text-xs font-num text-zp-text focus:border-zp-gold focus:outline-none"
            />
          </label>
          <label className="text-xs text-zp-text-secondary">
            قیمت خرید واحد (اختیاری - {unit === "rial" ? "ریال" : "تومان"})
            <input
              aria-label="میانگین قیمت خرید"
              inputMode="decimal"
              value={newHoldBuyPrice}
              onChange={(e) => setNewHoldBuyPrice(e.target.value)}
              placeholder="برای محاسبه سود/زیان"
              dir="ltr"
              className="w-full mt-1.5 h-10 px-3 rounded-xl bg-zp-elevated border border-zp-border text-xs font-num text-zp-text focus:border-zp-gold focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="h-10 px-4 rounded-xl zp-btn-gold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            افزودن
          </button>
        </form>

        {/* Holdings List */}
        {holdings.length > 0 && (
          <div className="divide-y divide-zp-border border-t border-zp-border pt-2">
            {holdings.map((h) => {
              const item = allLive.find((i) => i.symbol === h.symbol);
              const valToman = (h.amount * rateRial(h.symbol)) / 10;
              const pnl =
                h.avgBuyPriceToman && h.avgBuyPriceToman > 0
                  ? valToman - h.amount * h.avgBuyPriceToman
                  : NaN;
              return (
                <div
                  key={h.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-zp-text">
                      {item?.title || h.symbol}{" "}
                      <span className="font-num font-normal text-zp-text-secondary">
                        ({toPersianDigits(h.amount)} واحد)
                      </span>
                    </p>
                    {h.avgBuyPriceToman && (
                      <p className="font-num text-[11px] text-zp-muted mt-0.5">
                        میانگین خرید: {formatPrice(h.avgBuyPriceToman, unit, true)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-left" dir="ltr">
                      <p className="font-num font-bold text-zp-text">
                        {Number.isFinite(valToman) ? formatPrice(valToman, unit, true) : "—"}
                      </p>
                      {Number.isFinite(pnl) && (
                        <p
                          className={`font-num text-[10px] font-semibold ${
                            pnl >= 0 ? "text-zp-gain-text" : "text-zp-loss-text"
                          }`}
                        >
                          {formatSignedPrice(pnl, unit, true)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`حذف ${item?.title || h.symbol}`}
                      onClick={() => {
                        const next = holdings.filter((x) => x.id !== h.id);
                        setHoldings(next);
                        savePortfolio(next);
                      }}
                      className="h-8 w-8 rounded-lg hover:bg-zp-loss-soft text-zp-loss-text flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Alerts Desk */}
      <section className="zp-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-zp-text flex items-center gap-2">
              <Bell className="w-4 h-4 text-zp-gold" />
              هشدارهای قیمت ثبت‌شده در مرورگر
            </h2>
            <p className="text-xs text-zp-text-secondary mt-0.5">
              {toPersianDigits(alerts.length)} هشدار ذخیره شده
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAlertModal()}
            className="h-9 px-3.5 rounded-xl zp-btn-gold text-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            هشدار جدید
          </button>
        </div>

        {alerts.length > 0 && (
          <div className="divide-y divide-zp-border">
            {alerts.map((a) => {
              const item = allLive.find((i) => i.symbol === a.symbol);
              const isUsd = item ? isUsdSymbol(item.symbol) || item.unitType === "usd" : false;
              return (
                <div key={a.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-bold text-zp-text">{item?.title || a.symbol}</span>
                    <span className="mr-2 text-zp-muted">
                      ({a.triggered ? "فعال شده" : a.direction === "above" ? "سقف" : "کف"})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-num font-semibold text-zp-text">
                      {formatPrice(isUsd ? a.threshold : a.threshold / 10, unit, true, isUsd)}
                    </span>
                    <button
                      type="button"
                      aria-label="حذف هشدار"
                      onClick={() => {
                        const next = alerts.filter((x) => x.id !== a.id);
                        setAlerts(next);
                        saveAlerts(next);
                      }}
                      className="h-7 w-7 rounded-lg hover:bg-zp-loss-soft text-zp-loss-text flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Multi-Asset Cross Equivalence Matrix */}
      <section className="zp-card rounded-2xl p-5 sm:p-6">
        <h2 className="text-sm font-bold text-zp-text mb-4">
          معادل مقدار ورودی در سایر دارایی‌های زنده
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1">
          {allLive.map((item) => {
            const converted = (amount * sourceRate) / rateRial(item.symbol);
            return (
              <div
                key={item.symbol}
                className="flex items-center justify-between gap-2 py-2.5 border-b border-zp-border/70 text-xs"
              >
                <span className="text-zp-text-secondary truncate">{item.title}</span>
                <span className="font-num font-bold text-zp-text shrink-0">
                  {Number.isFinite(converted) && amount >= 0
                    ? converted.toLocaleString("fa-IR", { maximumFractionDigits: 4 })
                    : "—"}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
