"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  Bell,
  Calculator,
  ChartNoAxesCombined,
  Check,
  Copy,
  Info,
  Scale,
} from "lucide-react";
import type { CurrencyUnit, MarketItem } from "@/types/market";
import {
  formatHumanPersianScale,
  formatPercent,
  formatPrice,
  isUsdSymbol,
  parseLocalizedNumber,
  toPersianDigits,
} from "@/lib/formatters";
import { PriceHistoryChart } from "@/components/charts/PriceHistoryChart";

interface GoldViewProps {
  goldItems: MarketItem[];
  coinItems: MarketItem[];
  fundItems: MarketItem[];
  unit: CurrencyUnit;
  flashMap: Record<string, "up" | "down">;
  onInspectAsset: (symbol: string) => void;
  onOpenAlertModal: (symbol?: string) => void;
  onSelectConverter: (symbol: string) => void;
}

const MESGHAL_RATIO = 4.3318; // Standard 18K equivalent divisor for 17K Mesghal (4.608g * 705 / 750)

export function GoldView({
  goldItems,
  coinItems,
  fundItems,
  unit,
  flashMap,
  onInspectAsset,
  onOpenAlertModal,
  onSelectConverter,
}: GoldViewProps) {
  const [selected, setSelected] = useState("geram18");
  const [calcTab, setCalcTab] = useState<"invoice" | "assay">("invoice");

  // Invoice Calculator State
  const [fields, setFields] = useState({
    weight: "1",
    making: "7",
    profit: "7",
    tax: "10",
  });
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  // Mesghal / Assay Calculator State
  const [customMesghal, setCustomMesghal] = useState("");
  const [assayWeight, setAssayWeight] = useState("10");
  const [assayPurity, setAssayPurity] = useState("705");

  const gold18 = goldItems.find((i) => i.id === "geram18");
  const mesghal = goldItems.find((i) => i.id === "mesghal");
  const allMetals = [...goldItems, ...coinItems, ...fundItems];
  const chartItem = allMetals.find((i) => i.symbol === selected) || gold18 || allMetals[0];

  const handleSelectChart = (symbol: string) => {
    setSelected(symbol);
    document
      .getElementById("market-chart-section")
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  // Invoice calculation
  const weight = parseLocalizedNumber(fields.weight);
  const making = parseLocalizedNumber(fields.making);
  const profit = parseLocalizedNumber(fields.profit);
  const tax = parseLocalizedNumber(fields.tax);

  const invoiceValid =
    [weight, making, profit, tax].every((v) => Number.isFinite(v) && v >= 0) &&
    weight > 0 &&
    [making, profit, tax].every((v) => v <= 100) &&
    gold18?.dataQuality === "live";

  const raw = weight * (gold18?.priceToman ?? 0);
  const fee = (raw * making) / 100;
  const seller = ((raw + fee) * profit) / 100;
  const vat = ((fee + seller) * tax) / 100;
  const total = raw + fee + seller + vat;

  // Assay / Mesghal calculation
  const activeMesghalToman = useMemo(() => {
    const parsed = parseLocalizedNumber(customMesghal);
    if (Number.isFinite(parsed) && parsed > 0) {
      return unit === "rial" ? parsed / 10 : parsed;
    }
    return mesghal?.priceToman ?? 0;
  }, [customMesghal, unit, mesghal?.priceToman]);

  const g18FromMesghal = activeMesghalToman / MESGHAL_RATIO;
  const g24FromMesghal = g18FromMesghal / 0.75;
  const parsedAssayWeight = parseLocalizedNumber(assayWeight);
  const parsedAssayPurity = parseLocalizedNumber(assayPurity);
  const assayValid =
    activeMesghalToman > 0 &&
    Number.isFinite(parsedAssayWeight) &&
    parsedAssayWeight > 0 &&
    Number.isFinite(parsedAssayPurity) &&
    parsedAssayPurity > 0 &&
    parsedAssayPurity <= 1000;
  const assay750Weight = assayValid ? (parsedAssayWeight * parsedAssayPurity) / 750 : 0;
  const assayValueToman = assayValid ? assay750Weight * g18FromMesghal : 0;

  // Lowest-bubble coin badge
  const lowestBubbleCoin = useMemo(() => {
    const withBubble = coinItems.filter(
      (c) => c.dataQuality === "live" && typeof c.bubblePercent === "number",
    );
    if (!withBubble.length) return null;
    return withBubble.reduce((min, cur) =>
      (cur.bubblePercent ?? 999) < (min.bubblePercent ?? 999) ? cur : min,
    );
  }, [coinItems]);

  const copyInvoice = () => {
    if (!invoiceValid) return;
    const text = [
      "برآورد فاکتور طلا — زرپایش",
      `وزن: ${toPersianDigits(weight)} گرم طلای ۱۸ عیار`,
      `ارزش طلای خام: ${formatPrice(raw, unit, true)}`,
      `اجرت (${toPersianDigits(making)}٪): ${formatPrice(fee, unit, true)}`,
      `سود (${toPersianDigits(profit)}٪): ${formatPrice(seller, unit, true)}`,
      `مالیات (${toPersianDigits(tax)}٪): ${formatPrice(vat, unit, true)}`,
      `جمع کل برآوردی: ${formatPrice(total, unit, true)}`,
    ].join("\n");
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedReceipt(true);
    setTimeout(() => setCopiedReceipt(false), 1800);
  };

  return (
    <div className="space-y-7 min-w-0">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold text-zp-gold mb-1">
          طلا، آبشده، مسکوکات و نقره
        </p>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zp-text">
          پایش فلزات گرانبها، حباب سکه و صندوق‌های طلا
        </h1>
        <p className="text-xs sm:text-sm text-zp-text-secondary mt-1.5">
          شامل طلای ۱۸ و ۲۴ عیار، آبشده نقدی، دست دوم، نقره ۹۹۹، انس جهانی، مسکوکات بانک مرکزی و صندوق‌های ETF بورسی
        </p>
      </div>

      {/* Gold, Melted & Silver Grid */}
      <section aria-label="نرخ طلا، آبشده و نقره" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {goldItems.map((item) => {
          const pct = formatPercent(item.changePercent);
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
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-zp-text truncate">
                      {item.title}
                    </h2>
                    <p className="text-[11px] text-zp-muted font-num truncate">
                      {item.subCategory === "silver"
                        ? "نقره"
                        : item.subCategory === "melted"
                          ? "بازار آبشده"
                          : "عیار استاندارد"}{" "}
                      · {item.updatedAt}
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

                <p className="font-num text-2xl font-black text-zp-text text-right my-4 truncate">
                  <span dir="ltr" className="inline-block">
                    {formatPrice(item.priceToman, unit, false, isUsd)}
                  </span>{" "}
                  <span className="text-xs font-medium text-zp-text-secondary">
                    {isUsd ? "دلار" : unit === "rial" ? "ریال" : "تومان"}
                  </span>
                </p>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-num text-zp-muted">
                    <span>کف: {formatPrice(item.lowToman, unit, false, isUsd)}</span>
                    <span>سقف: {formatPrice(item.highToman, unit, false, isUsd)}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-zp-subtle overflow-hidden">
                    <div className="h-full rounded-full bg-zp-gold" style={{ width: `${rangePos}%` }} />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-1.5 mt-4 pt-3 border-t border-zp-border">
                <button
                  type="button"
                  onClick={() => handleSelectChart(item.symbol)}
                  className="h-8 px-2.5 rounded-lg text-xs font-semibold text-zp-gold hover:bg-zp-gold-soft flex items-center gap-1"
                >
                  <ChartNoAxesCombined className="w-3.5 h-3.5" />
                  نمودار
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onInspectAsset(item.symbol)}
                    aria-label={`جزئیات ${item.title}`}
                    className="h-8 w-8 rounded-lg text-zp-text-secondary hover:text-zp-text hover:bg-zp-elevated flex items-center justify-center"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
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
      </section>

      {/* Dual-Mode Professional Gold Calculator */}
      <section className="zp-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-zp-text flex items-center gap-2">
              <Calculator className="w-5 h-5 text-zp-gold" />
              ماشین‌حساب دوحالته طلا و آبشده
            </h2>
            <p className="text-xs text-zp-text-secondary mt-1">
              محاسبه شفاف فاکتور خرید طلای زینتی و تبدیل مظنه مثقال به گرم ۱۸ و ۲۴ و عیار دلخواه
            </p>
          </div>

          <div className="relative isolate flex items-center p-1 rounded-xl bg-zp-elevated border border-zp-border">
            {(
              [
                ["invoice", "فاکتور طلای زینتی"],
                ["assay", "مظنه، آبشده و عیار"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCalcTab(id)}
                className={`relative h-8 px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  calcTab === id ? "text-[var(--zp-on-gold)]" : "text-zp-text-secondary hover:text-zp-text"
                }`}
              >
                {calcTab === id && (
                  <motion.span
                    layoutId="zp-gold-calc-mode"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                    className="absolute inset-0 z-0 rounded-lg bg-zp-gold"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {calcTab === "invoice" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: "طلای خام / بدون اجرت", making: "0", profit: "0", tax: "0" },
                { label: "استاندارد (۷٪ + ۷٪ + ۱۰٪)", making: "7", profit: "7", tax: "10" },
                { label: "کار ظریف (اجرت ۱۵٪)", making: "15", profit: "7", tax: "10" },
                { label: "بدون مالیات (۷٪ + ۷٪)", making: "7", profit: "7", tax: "0" },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setFields((f) => ({
                      ...f,
                      making: preset.making,
                      profit: preset.profit,
                      tax: preset.tax,
                    }))
                  }
                  className="h-8 px-3 rounded-lg zp-btn-ghost text-[11px] font-medium"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  ["weight", "وزن (گرم)"],
                  ["making", "اجرت ساخت (٪)"],
                  ["profit", "سود فروشنده (٪)"],
                  ["tax", "مالیات بر اجرت و سود (٪)"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="text-xs font-medium text-zp-text-secondary">
                  {label}
                  <input
                    aria-label={label}
                    inputMode="decimal"
                    value={fields[key]}
                    onChange={(e) => setFields((f) => ({ ...f, [key]: e.target.value }))}
                    dir="ltr"
                    className="w-full mt-1.5 h-11 px-3 rounded-xl bg-zp-elevated border border-zp-border text-sm font-num font-bold text-zp-text focus:border-zp-gold focus:outline-none"
                  />
                </label>
              ))}
            </div>

            {invoiceValid && total > 0 && (
              <>
                {/* Visual cost share bar */}
                <div className="space-y-1.5 pt-2">
                  <div className="w-full h-2.5 rounded-full bg-zp-subtle overflow-hidden flex">
                    <div className="h-full bg-zp-gold" style={{ width: `${(raw / total) * 100}%` }} />
                    <div className="h-full bg-[#38bdf8]" style={{ width: `${(fee / total) * 100}%` }} />
                    <div className="h-full bg-zp-gain" style={{ width: `${(seller / total) * 100}%` }} />
                    <div className="h-full bg-zp-loss" style={{ width: `${(vat / total) * 100}%` }} />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 text-xs">
                    <div>
                      <span className="text-zp-muted block">طلای خام</span>
                      <span className="font-num font-bold text-zp-text">{formatPrice(raw, unit, true)}</span>
                    </div>
                    <div>
                      <span className="text-[#38bdf8] block">اجرت ساخت</span>
                      <span className="font-num font-bold text-zp-text">{formatPrice(fee, unit, true)}</span>
                    </div>
                    <div>
                      <span className="text-zp-gain-text block">سود فروشنده</span>
                      <span className="font-num font-bold text-zp-text">{formatPrice(seller, unit, true)}</span>
                    </div>
                    <div>
                      <span className="text-zp-loss-text block">مالیات</span>
                      <span className="font-num font-bold text-zp-text">{formatPrice(vat, unit, true)}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-zp-border flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-zp-text-secondary">جمع کل برآوردی فاکتور</p>
                    <p className="text-[11px] text-zp-muted mt-0.5">
                      {formatHumanPersianScale(
                        unit === "rial" ? total * 10 : total,
                        unit === "rial" ? "ریال" : "تومان",
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <output className="font-num text-2xl sm:text-3xl font-black text-zp-gold-bright">
                      {formatPrice(total, unit, true)}
                    </output>
                    <button
                      type="button"
                      onClick={copyInvoice}
                      className="h-9 px-3 rounded-xl zp-btn-ghost text-xs font-semibold flex items-center gap-1.5"
                    >
                      {copiedReceipt ? <Check className="w-4 h-4 text-zp-gain-text" /> : <Copy className="w-4 h-4" />}
                      {copiedReceipt ? "کپی شد" : "کپی فیش"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="text-xs font-medium text-zp-text-secondary">
                مظنه مثقال ({unit === "rial" ? "ریال" : "تومان"} — خالی = نرخ زنده)
                <input
                  inputMode="decimal"
                  value={customMesghal}
                  onChange={(e) => setCustomMesghal(e.target.value)}
                  placeholder={mesghal ? String(unit === "rial" ? mesghal.priceRial : mesghal.priceToman) : "—"}
                  dir="ltr"
                  className="w-full mt-1.5 h-11 px-3 rounded-xl bg-zp-elevated border border-zp-border text-sm font-num font-bold text-zp-text focus:border-zp-gold focus:outline-none"
                />
              </label>
              <label className="text-xs font-medium text-zp-text-secondary">
                وزن قطعه آبشده (گرم)
                <input
                  inputMode="decimal"
                  value={assayWeight}
                  onChange={(e) => setAssayWeight(e.target.value)}
                  dir="ltr"
                  className="w-full mt-1.5 h-11 px-3 rounded-xl bg-zp-elevated border border-zp-border text-sm font-num font-bold text-zp-text focus:border-zp-gold focus:outline-none"
                />
              </label>
              <label className="text-xs font-medium text-zp-text-secondary">
                عیار انگ / قطعه (مثلاً ۷۰۵ یا ۷۵۰)
                <input
                  inputMode="decimal"
                  value={assayPurity}
                  onChange={(e) => setAssayPurity(e.target.value)}
                  dir="ltr"
                  className="w-full mt-1.5 h-11 px-3 rounded-xl bg-zp-elevated border border-zp-border text-sm font-num font-bold text-zp-text focus:border-zp-gold focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="zp-inset rounded-xl p-4">
                <p className="text-[11px] text-zp-text-secondary flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-zp-gold" />
                  معادل هر گرم ۱۸ عیار (۷۵۰)
                </p>
                <p className="font-num text-lg font-black text-zp-text mt-1.5">
                  {g18FromMesghal > 0 ? formatPrice(g18FromMesghal, unit, true) : "—"}
                </p>
              </div>
              <div className="zp-inset rounded-xl p-4">
                <p className="text-[11px] text-zp-text-secondary">معادل هر گرم ۲۴ عیار (۹۹۹)</p>
                <p className="font-num text-lg font-black text-zp-text mt-1.5">
                  {g24FromMesghal > 0 ? formatPrice(g24FromMesghal, unit, true) : "—"}
                </p>
              </div>
              <div className="zp-inset rounded-xl p-4">
                <p className="text-[11px] text-zp-gold font-semibold">
                  ارزش کل قطعه ({toPersianDigits(assay750Weight.toFixed(3))} گرم ۷۵۰)
                </p>
                <p className="font-num text-lg font-black text-zp-gold-bright mt-1.5">
                  {assayValid ? formatPrice(assayValueToman, unit, true) : "—"}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Coins Bubble Radar */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-zp-text">
              رادار حباب‌سنج مسکوکات
            </h2>
            <p className="text-xs text-zp-text-secondary mt-1">
              مقایسه قیمت بازار هر سکه با ارزش ذاتی طلای به‌کاررفته در آن
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {coinItems.map((item) => {
            const pct = formatPercent(item.changePercent);
            const hasBubble =
              gold18?.dataQuality === "live" &&
              item.dataQuality === "live" &&
              typeof item.bubblePercent === "number";
            const bubblePct = item.bubblePercent ?? 0;
            const intrinsicShare = Math.max(5, Math.min(100, 100 - bubblePct));
            const isLowest = lowestBubbleCoin?.symbol === item.symbol;

            return (
              <article
                key={item.symbol}
                className={`zp-card-interactive rounded-2xl p-4 sm:p-5 flex flex-col justify-between ${
                  selected === item.symbol ? "border-zp-border-strong" : ""
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-zp-text truncate">
                          {item.title}
                        </h3>
                        {isLowest && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-zp-gain-soft text-zp-gain-text shrink-0">
                            کم‌ترین حباب
                          </span>
                        )}
                      </div>
                      {item.weightGrams && (
                        <p className="text-[11px] text-zp-muted font-num mt-0.5">
                          وزن {toPersianDigits(item.weightGrams)} گرم · عیار {toPersianDigits(item.karat || 21.6)}
                        </p>
                      )}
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

                  <p className="font-num text-xl sm:text-2xl font-black text-zp-text my-3.5">
                    {formatPrice(item.priceToman, unit, true)}
                  </p>

                  {hasBubble && item.intrinsicValueToman !== undefined && (
                    <div className="space-y-2 pt-3 border-t border-zp-border text-xs">
                      <div className="flex justify-between">
                        <span className="text-zp-text-secondary">ارزش ذاتی طلا:</span>
                        <span className="font-num font-bold text-zp-text">
                          {formatPrice(item.intrinsicValueToman, unit, true)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zp-text-secondary">حباب برآوردی:</span>
                        <span className="font-num font-bold text-zp-loss-text">
                          {formatPrice(item.bubbleToman ?? 0, unit, true)} ({toPersianDigits(bubblePct.toFixed(1))}٪)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-zp-loss-soft overflow-hidden flex">
                        <div className="h-full bg-zp-gain" style={{ width: `${intrinsicShare}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] font-num">
                        <span className="text-zp-gain-text">ذاتی {toPersianDigits(intrinsicShare.toFixed(0))}٪</span>
                        <span className="text-zp-loss-text">حباب {toPersianDigits(bubblePct.toFixed(1))}٪</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1.5 mt-4 pt-3 border-t border-zp-border text-xs">
                  <button
                    type="button"
                    onClick={() => handleSelectChart(item.symbol)}
                    className="h-8 px-2.5 rounded-lg text-zp-gold font-semibold hover:bg-zp-gold-soft flex items-center gap-1"
                  >
                    <ChartNoAxesCombined className="w-3.5 h-3.5" />
                    نمودار
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onInspectAsset(item.symbol)}
                      className="h-8 w-8 rounded-lg text-zp-text-secondary hover:text-zp-text hover:bg-zp-elevated flex items-center justify-center"
                      aria-label={`جزئیات ${item.title}`}
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAlertModal(item.symbol)}
                      className="h-8 w-8 rounded-lg text-zp-text-secondary hover:text-zp-gold hover:bg-zp-gold-soft flex items-center justify-center"
                      aria-label={`هشدار ${item.title}`}
                    >
                      <Bell className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Gold ETFs (Bourse) */}
      {fundItems.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-zp-text">
              صندوق‌های طلای بورسی (ETF)
            </h2>
            <p className="text-xs text-zp-text-secondary mt-1">
              آخرین قیمت ثبت‌شده واحدهای صندوق‌های سرمایه‌گذاری مبتنی بر طلا در بورس کالا
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {fundItems.map((fund) => {
              const pct = formatPercent(fund.changePercent);
              return (
                <article
                  key={fund.symbol}
                  className="zp-card-interactive rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-zp-text">{fund.title}</h3>
                      <p className="text-[11px] text-zp-muted font-num mt-0.5">{fund.updatedAt}</p>
                    </div>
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
                  <p className="font-num text-xl font-black text-zp-text">
                    {formatPrice(fund.priceToman, unit, true)}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-zp-border">
                    <button
                      type="button"
                      onClick={() => handleSelectChart(fund.symbol)}
                      className="text-xs font-semibold text-zp-gold hover:underline flex items-center gap-1"
                    >
                      <ChartNoAxesCombined className="w-3.5 h-3.5" />
                      نمودار تاریخچه
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectAsset(fund.symbol)}
                      aria-label={`جزئیات ${fund.title}`}
                      className="text-xs text-zp-text-secondary hover:text-zp-text"
                    >
                      جزئیات
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Detailed Chart */}
      {chartItem && (
        <PriceHistoryChart
          symbol={chartItem.symbol}
          title={chartItem.title}
          unit={unit}
          compareOptions={allMetals.slice(0, 14)}
        />
      )}
    </div>
  );
}
