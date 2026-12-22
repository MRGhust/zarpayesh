"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  ChartCandlestick,
  Download,
  GitCompareArrows,
  Layers,
  LineChart,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { CurrencyUnit, MarketItem } from "@/types/market";
import {
  HistoryPoint,
  HistoryRange,
  HistoryStats,
  computeHistoryStats,
  computeRSI,
} from "@/lib/history";
import {
  formatPercent,
  formatPrice,
  isUsdSymbol,
  toPersianDigits,
} from "@/lib/formatters";

const RANGES: { id: HistoryRange; label: string }[] = [
  { id: "1H", label: "۱ ساعت" },
  { id: "1D", label: "۱ روز" },
  { id: "1W", label: "۱ هفته" },
  { id: "1M", label: "۱ ماه" },
  { id: "3M", label: "۳ ماه" },
  { id: "6M", label: "۶ ماه" },
  { id: "1Y", label: "۱ سال" },
  { id: "3Y", label: "۳ سال" },
  { id: "ALL", label: "کل" },
];

interface PriceHistoryChartProps {
  symbol: string;
  title: string;
  unit: CurrencyUnit;
  defaultRange?: HistoryRange;
  compareOptions?: MarketItem[];
  defaultCompare?: string;
  compact?: boolean;
  onStatsChange?: (payload: {
    stats: HistoryStats | null;
    latestRsi: number | null;
    pointsCount: number;
    resolution: string;
    range: HistoryRange;
  }) => void;
}

export function PriceHistoryChart({
  symbol,
  title,
  unit,
  defaultRange = "1M",
  compareOptions = [],
  defaultCompare = "",
  compact = false,
  onStatsChange,
}: PriceHistoryChartProps) {
  const [range, setRange] = useState<HistoryRange>(defaultRange);
  const [kind, setKind] = useState<"line" | "candle" | "bar">("line");
  const [showSMA, setShowSMA] = useState(true);
  const [showBands, setShowBands] = useState(false);
  const [showExtremes, setShowExtremes] = useState(true);
  const [subPanel, setSubPanel] = useState<"momentum" | "rsi">("momentum");
  const [compareSymbol, setCompareSymbol] = useState(defaultCompare);

  const [data, setData] = useState<{
    key: string;
    points: HistoryPoint[];
    resolution: string;
  }>();
  const [compareData, setCompareData] = useState<{
    key: string;
    points: HistoryPoint[];
  }>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [compareLoading, setCompareLoading] = useState(false);
  const [retry, setRetry] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);
  const rawId = useId().replaceAll(":", "");
  const gradId = `zp-grad-${rawId}`;
  const rangeLayoutId = `zp-range-${rawId}`;

  const key = `${symbol}:${range}`;
  const compareKey = compareSymbol ? `${compareSymbol}:${range}` : "";
  const isComparing = Boolean(compareSymbol && compareSymbol !== symbol);

  useEffect(() => {
    if (compareSymbol === symbol) setCompareSymbol("");
  }, [symbol, compareSymbol]);

  useEffect(() => {
    let disposed = false;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");
      setHover(null);
      try {
        const res = await fetch(
          `/api/history?symbol=${encodeURIComponent(symbol)}&range=${range}`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error("تاریخچه در دسترس نیست.");
        const result = await res.json();
        if (!Array.isArray(result.points)) {
          throw new Error("پاسخ تاریخچه معتبر نیست.");
        }
        if (!disposed) {
          setData({
            key,
            points: result.points,
            resolution: result.resolution || "daily",
          });
        }
      } catch (e) {
        if (!disposed && !(e instanceof Error && e.name === "AbortError")) {
          setData(undefined);
          setError("دریافت تاریخچه از منبع ناموفق بود؛ لطفاً دوباره تلاش کنید.");
        }
      } finally {
        if (!disposed) setLoading(false);
      }
    }

    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 60000);

    return () => {
      disposed = true;
      controller.abort();
      clearInterval(timer);
    };
  }, [symbol, range, key, retry]);

  useEffect(() => {
    if (!isComparing) {
      setCompareData(undefined);
      return;
    }
    let disposed = false;
    const controller = new AbortController();

    async function loadCompare() {
      setCompareLoading(true);
      try {
        const res = await fetch(
          `/api/history?symbol=${encodeURIComponent(compareSymbol)}&range=${range}`,
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const result = await res.json();
        if (!disposed && Array.isArray(result.points)) {
          setCompareData({ key: compareKey, points: result.points });
        }
      } catch {
        // Leave compare overlay empty on transient errors
      } finally {
        if (!disposed) setCompareLoading(false);
      }
    }

    void loadCompare();
    return () => {
      disposed = true;
      controller.abort();
    };
  }, [isComparing, compareSymbol, range, compareKey, retry]);

  const points = useMemo(
    () => (data?.key === key ? data.points : []),
    [data, key],
  );
  const comparePointsRaw = useMemo(
    () => (compareData?.key === compareKey ? compareData.points : []),
    [compareData, compareKey],
  );

  const stats = useMemo(() => computeHistoryStats(points), [points]);
  const rsiSeries = useMemo(() => computeRSI(points, 14), [points]);
  const latestRsi = useMemo(() => {
    for (let i = rsiSeries.length - 1; i >= 0; i--) {
      if (rsiSeries[i] !== null) return rsiSeries[i];
    }
    return null;
  }, [rsiSeries]);

  useEffect(() => {
    onStatsChange?.({
      stats,
      latestRsi,
      pointsCount: points.length,
      resolution: data?.resolution || "daily",
      range,
    });
  }, [stats, latestRsi, points.length, data?.resolution, range, onStatsChange]);

  // Technical indicators (SMA & Bollinger)
  const indicators = useMemo(() => {
    const period = Math.min(7, Math.max(3, Math.floor(points.length / 4)));
    const sma: { at: number; value: number }[] = [];
    const upper: { at: number; value: number }[] = [];
    const lower: { at: number; value: number }[] = [];

    for (let i = 0; i < points.length; i++) {
      const start = Math.max(0, i - period + 1);
      const slice = points.slice(start, i + 1);
      const mean = slice.reduce((acc, p) => acc + p.price, 0) / slice.length;
      sma.push({ at: points[i].at, value: mean });

      if (slice.length >= 2) {
        const variance =
          slice.reduce((acc, p) => acc + (p.price - mean) ** 2, 0) / slice.length;
        const std = Math.sqrt(variance);
        upper.push({ at: points[i].at, value: mean + std * 1.8 });
        lower.push({ at: points[i].at, value: Math.max(0, mean - std * 1.8) });
      } else {
        upper.push({ at: points[i].at, value: mean });
        lower.push({ at: points[i].at, value: mean });
      }
    }
    return { sma, upper, lower };
  }, [points]);

  // Normalized % return alignment when comparing two assets
  const comparison = useMemo(() => {
    if (!isComparing || points.length < 2 || comparePointsRaw.length < 2) {
      return null;
    }
    const baseA = points[0].open ?? points[0].price;
    const baseB = comparePointsRaw[0].open ?? comparePointsRaw[0].price;
    if (baseA <= 0 || baseB <= 0) return null;

    const primaryPct = points.map((p) => ({
      at: p.at,
      pct: ((p.price - baseA) / baseA) * 100,
    }));

    // Align secondary series via nearest timestamp
    const secondaryPct = points.map((p) => {
      let best = comparePointsRaw[0];
      let bestDiff = Math.abs(best.at - p.at);
      for (let i = 1; i < comparePointsRaw.length; i++) {
        const d = Math.abs(comparePointsRaw[i].at - p.at);
        if (d < bestDiff) {
          best = comparePointsRaw[i];
          bestDiff = d;
        }
      }
      return {
        at: p.at,
        pct: ((best.price - baseB) / baseB) * 100,
        rawPrice: best.price,
      };
    });

    return { primaryPct, secondaryPct };
  }, [isComparing, points, comparePointsRaw]);

  const compareTitle =
    compareOptions.find((i) => i.symbol === compareSymbol)?.title || compareSymbol;

  const isUsd = isUsdSymbol(symbol);
  const unitLabel = isUsd ? "دلار" : unit === "rial" ? "ریال" : "تومان";

  const displayPrice = (value: number, withUnit = false) =>
    formatPrice(isUsd ? value : value / 10, unit, withUnit, isUsd);

  const formatDate = (at: number, showTime = data?.resolution === "intraday") =>
    new Date(at).toLocaleString("fa-IR", {
      timeZone: "Asia/Tehran",
      month: "short",
      day: "numeric",
      ...(range === "3Y" || range === "ALL" ? { year: "2-digit" as const } : {}),
      ...(showTime ? { hour: "2-digit" as const, minute: "2-digit" as const } : {}),
    });

  // Coordinate System
  const svgWidth = 720;
  const svgHeight = compact ? 310 : 350;
  const plotLeft = 14;
  const plotRight = 706;
  const plotTop = 20;
  const plotBottom = compact ? 228 : 262;
  const subTop = plotBottom + 14;
  const subBottom = svgHeight - 30;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const isNormalized = Boolean(comparison);

  const yValues = isNormalized
    ? [
        ...comparison!.primaryPct.map((p) => p.pct),
        ...comparison!.secondaryPct.map((p) => p.pct),
        0,
      ]
    : points.flatMap((p, idx) => {
        const base =
          kind !== "line" ? [p.low ?? p.price, p.high ?? p.price] : [p.price];
        if (showBands && indicators.upper[idx] && indicators.lower[idx]) {
          base.push(indicators.upper[idx].value, indicators.lower[idx].value);
        }
        return base;
      });

  const lo = yValues.length ? Math.min(...yValues) : 0;
  const hi = yValues.length ? Math.max(...yValues) : 1;
  const pad = (hi - lo) * 0.12 || Math.max(Math.abs(hi) * 0.01, 0.5);
  const minVal = lo - pad;
  const maxVal = hi + pad;

  const x = (at: number) =>
    plotLeft +
    ((at - (points[0]?.at || 0)) /
      ((points.at(-1)?.at || 1) - (points[0]?.at || 0) || 1)) *
      plotW;

  const y = (val: number) =>
    plotBottom - ((val - minVal) / (maxVal - minVal || 1)) * plotH;

  const activeIdx = Math.min(points.length - 1, Math.max(0, hover ?? points.length - 1));
  const selected = points[activeIdx];
  const prevPoint = activeIdx > 0 ? points[activeIdx - 1] : points[0];
  const selectedDeltaPct =
    selected && points[0] && points[0].price > 0
      ? ((selected.price - (points[0].open ?? points[0].price)) /
          (points[0].open ?? points[0].price)) *
        100
      : 0;
  const stepDeltaPct =
    selected && prevPoint && prevPoint.price > 0
      ? ((selected.price - prevPoint.price) / prevPoint.price) * 100
      : 0;

  const primaryPath = isNormalized
    ? comparison!.primaryPct
        .map((p, i) => `${i ? "L" : "M"}${x(p.at).toFixed(1)},${y(p.pct).toFixed(1)}`)
        .join(" ")
    : points
        .map((p, i) => `${i ? "L" : "M"}${x(p.at).toFixed(1)},${y(p.price).toFixed(1)}`)
        .join(" ");

  const secondaryPath = isNormalized
    ? comparison!.secondaryPct
        .map((p, i) => `${i ? "L" : "M"}${x(p.at).toFixed(1)},${y(p.pct).toFixed(1)}`)
        .join(" ")
    : "";

  const smaPath = !isNormalized
    ? indicators.sma
        .map((p, i) => `${i ? "L" : "M"}${x(p.at).toFixed(1)},${y(p.value).toFixed(1)}`)
        .join(" ")
    : "";

  const bandPath =
    !isNormalized && indicators.upper.length >= 2
      ? `${indicators.upper
          .map((p, i) => `${i ? "L" : "M"}${x(p.at).toFixed(1)},${y(p.value).toFixed(1)}`)
          .join(" ")} ${[...indicators.lower]
          .reverse()
          .map((p) => `L${x(p.at).toFixed(1)},${y(p.value).toFixed(1)}`)
          .join(" ")} Z`
      : "";

  const { maxIdx, minIdx, maxDelta } = useMemo(() => {
    let hiI = 0;
    let loI = 0;
    let mDelta = 0.0001;
    for (let i = 0; i < points.length; i++) {
      if ((points[i].high ?? points[i].price) >= (points[hiI].high ?? points[hiI].price)) {
        hiI = i;
      }
      if ((points[i].low ?? points[i].price) <= (points[loI].low ?? points[loI].price)) {
        loI = i;
      }
      if (i > 0) {
        const d = Math.abs(points[i].price - points[i - 1].price);
        if (d > mDelta) mDelta = d;
      }
    }
    return { maxIdx: hiI, minIdx: loI, maxDelta: mDelta };
  }, [points]);

  const isPositivePeriod = (stats?.changePercent ?? 0) >= 0;
  const strokeColor = isNormalized
    ? "#d4a853"
    : isPositivePeriod
      ? "#d4a853"
      : "#f43f5e";

  const handleExportPNG = async () => {
    if (!svgRef.current || exporting || points.length < 2) return;
    setExporting(true);
    try {
      const svgEl = svgRef.current.cloneNode(true) as SVGSVGElement;
      // Resolve CSS variables for standalone SVG rasterization
      const styles = getComputedStyle(document.documentElement);
      const replacements: Record<string, string> = {
        "var(--zp-chart-bg)": styles.getPropertyValue("--zp-chart-bg").trim() || "#0c0e13",
        "var(--zp-chart-grid)": styles.getPropertyValue("--zp-chart-grid").trim() || "rgba(255,255,255,0.08)",
        "var(--zp-text)": styles.getPropertyValue("--zp-text").trim() || "#f5f4f0",
        "var(--zp-text-secondary)": styles.getPropertyValue("--zp-text-secondary").trim() || "#a1a6b3",
        "var(--zp-panel)": styles.getPropertyValue("--zp-panel").trim() || "#111318",
      };
      let markup = new XMLSerializer().serializeToString(svgEl);
      for (const [k, v] of Object.entries(replacements)) {
        markup = markup.split(k).join(v);
      }

      const blob = new Blob([markup], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = 2;
        canvas.width = svgWidth * scale;
        canvas.height = (svgHeight + 56) * scale;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.scale(scale, scale);
          ctx.fillStyle = styles.getPropertyValue("--zp-panel").trim() || "#111318";
          ctx.fillRect(0, 0, svgWidth, svgHeight + 56);
          ctx.fillStyle = styles.getPropertyValue("--zp-text").trim() || "#f5f4f0";
          ctx.font = "bold 16px sans-serif";
          ctx.textAlign = "right";
          ctx.fillText(`زرپایش | ${title} (${range})`, svgWidth - 20, 32);
          ctx.drawImage(img, 0, 48, svgWidth, svgHeight);
          const pngUrl = canvas.toDataURL("image/png");
          const a = document.createElement("a");
          a.href = pngUrl;
          a.download = `zarpayesh-${symbol}-${range}.png`;
          a.click();
        }
        URL.revokeObjectURL(url);
        setExporting(false);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        setExporting(false);
      };
      img.src = url;
    } catch {
      setExporting(false);
    }
  };

  return (
    <section
      id="market-chart-section"
      className="zp-card rounded-2xl p-4 sm:p-6 w-full max-w-full min-w-0 overflow-hidden"
      aria-label={`نمودار تاریخی ${title}`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-black text-sm sm:text-lg flex items-center gap-2 text-zp-text">
              {isPositivePeriod ? (
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-zp-gold shrink-0" />
              ) : (
                <TrendingDown className="w-4 h-4 sm:w-5 sm:h-5 text-zp-loss-text shrink-0" />
              )}
              <span className="truncate">
                {isNormalized ? `مقایسه بازدهی: ${title} و ${compareTitle}` : `نمودار تکنیکال ${title}`}
              </span>
            </h2>
            {stats && (
              <span
                dir="ltr"
                className={`font-num text-[11px] sm:text-xs font-bold px-2 py-0.5 rounded-lg border shrink-0 ${
                  stats.changePercent > 0
                    ? "bg-zp-gain-soft text-zp-gain-text border-zp-gain-border"
                    : stats.changePercent < 0
                      ? "bg-zp-loss-soft text-zp-loss-text border-zp-loss-border"
                      : "bg-zp-subtle text-zp-muted border-zp-border"
                }`}
              >
                {formatPercent(stats.changePercent).text}
              </span>
            )}
          </div>
          <p className="text-[11px] sm:text-xs text-zp-text-secondary mt-1">
            {data?.resolution === "intraday"
              ? "دادهٔ داخل روز واقعی TGJU"
              : "دادهٔ OHLC روزانه واقعی TGJU"}{" "}
            · افق زمانی تهران · {isNormalized ? "مبنای درصدی (۰٪ شروع بازه)" : `واحد: ${unitLabel}`}
          </p>
        </div>

        {/* Mode, Export & Refresh */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!isNormalized && (
            <div
              className="flex items-center p-0.5 bg-zp-elevated rounded-xl border border-zp-border"
              role="group"
              aria-label="نوع نمودار"
            >
              {(
                [
                  ["line", LineChart, "خطی"],
                  ["candle", ChartCandlestick, "شمعی"],
                  ["bar", BarChart3, "میله‌ای"],
                ] as const
              ).map(([mode, Icon, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-label={`نمودار ${label}`}
                  aria-pressed={kind === mode}
                  onClick={() => setKind(mode)}
                  className={`h-8 px-2.5 rounded-[9px] text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    kind === mode
                      ? "zp-btn-gold"
                      : "text-zp-text-secondary hover:text-zp-text"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleExportPNG}
            disabled={exporting || points.length < 2}
            aria-label="ذخیره تصویر نمودار"
            title="ذخیره تصویر PNG"
            className="h-9 w-9 rounded-xl zp-btn-ghost flex items-center justify-center disabled:opacity-40"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label="تازه‌سازی نمودار"
            onClick={() => setRetry((r) => r + 1)}
            className="h-9 w-9 rounded-xl zp-btn-ghost flex items-center justify-center"
            title="تازه‌سازی تاریخچه"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-zp-gold" : ""}`} />
          </button>
        </div>
      </div>

      {/* Timeframes & Compare Row */}
      <div className="space-y-2.5 mb-3.5 pb-3.5 border-b border-zp-border">
        <div
          className="relative isolate flex flex-wrap items-center gap-1"
          role="group"
          aria-label="بازهٔ زمانی نمودار"
        >
          {RANGES.map((r) => {
            const active = range === r.id;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={active}
                onClick={() => setRange(r.id)}
                className={`relative h-8 px-2.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors shrink-0 ${
                  active
                    ? "text-[var(--zp-on-gold)]"
                    : "text-zp-text-secondary hover:text-zp-text hover:bg-zp-elevated"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={rangeLayoutId}
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    className="absolute inset-0 z-0 rounded-lg bg-zp-gold"
                  />
                )}
                <span className="relative z-10">{r.label}</span>
              </button>
            );
          })}
        </div>

        {/* Technical Toggles & Comparison */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {!isNormalized && (
            <>
              <button
                type="button"
                aria-pressed={showSMA}
                onClick={() => setShowSMA((v) => !v)}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
                  showSMA
                    ? "bg-[#38bdf8]/15 text-[#38bdf8] border-[#38bdf8]/40"
                    : "zp-btn-ghost"
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>SMA</span>
              </button>
              <button
                type="button"
                aria-pressed={showBands}
                onClick={() => setShowBands((v) => !v)}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
                  showBands
                    ? "bg-zp-cyan/15 text-zp-cyan border-zp-cyan/40"
                    : "zp-btn-ghost"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>بولینگر</span>
              </button>
              <button
                type="button"
                aria-pressed={showExtremes}
                onClick={() => setShowExtremes((v) => !v)}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
                  showExtremes
                    ? "bg-zp-gold-soft text-zp-gold border-zp-border-strong"
                    : "zp-btn-ghost"
                }`}
              >
                سقف/کف
              </button>
            </>
          )}

          {compareOptions.length > 1 && (
            <label className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-zp-elevated border border-zp-border text-[11px] text-zp-text-secondary">
              <GitCompareArrows className="w-3.5 h-3.5 text-zp-cyan shrink-0" />
              <select
                aria-label="مقایسه با نماد دوم"
                value={compareSymbol}
                onChange={(e) => setCompareSymbol(e.target.value)}
                className="bg-transparent text-zp-text font-semibold focus:outline-none max-w-[130px] cursor-pointer"
              >
                <option value="">بدون مقایسه</option>
                {compareOptions
                  .filter((o) => o.symbol !== symbol)
                  .map((o) => (
                    <option key={o.symbol} value={o.symbol}>
                      {o.title}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Period Summary Strip */}
      {stats && points.length >= 2 && !compact && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-4">
          <div className="zp-inset rounded-xl p-3 min-w-0">
            <span className="text-[11px] text-zp-text-secondary block">سقف بازه</span>
            <span dir="ltr" className="font-num text-sm sm:text-base font-bold text-zp-gain-text block mt-0.5 truncate">
              {displayPrice(stats.high)}
            </span>
            <span className="text-[10px] text-zp-muted font-num block truncate">
              {formatDate(stats.highAt, false)}
            </span>
          </div>
          <div className="zp-inset rounded-xl p-3 min-w-0">
            <span className="text-[11px] text-zp-text-secondary block">کف بازه</span>
            <span dir="ltr" className="font-num text-sm sm:text-base font-bold text-zp-loss-text block mt-0.5 truncate">
              {displayPrice(stats.low)}
            </span>
            <span className="text-[10px] text-zp-muted font-num block truncate">
              {formatDate(stats.lowAt, false)}
            </span>
          </div>
          <div className="zp-inset rounded-xl p-3 min-w-0">
            <span className="text-[11px] text-zp-text-secondary block">میانگین بازه</span>
            <span dir="ltr" className="font-num text-sm sm:text-base font-bold text-zp-text block mt-0.5 truncate">
              {displayPrice(stats.average)}
            </span>
            <span className="text-[10px] text-zp-muted font-num block truncate">
              شروع: {displayPrice(stats.open)}
            </span>
          </div>
          <div className="zp-inset rounded-xl p-3 min-w-0">
            <span className="text-[11px] text-zp-text-secondary block">نوسان بازه / RSI</span>
            <span dir="ltr" className="font-num text-sm sm:text-base font-bold text-zp-text block mt-0.5 truncate">
              {toPersianDigits(stats.volatilityPercent.toFixed(1))}٪
              {latestRsi !== null ? ` · RSI ${toPersianDigits(latestRsi.toFixed(0))}` : ""}
            </span>
            <span className="text-[10px] text-zp-muted font-num block truncate">
              {latestRsi !== null
                ? latestRsi >= 70
                  ? "اشباع خرید نسبی"
                  : latestRsi <= 30
                    ? "اشباع فروش نسبی"
                    : "محدوده متعادل"
                : `${toPersianDigits(points.length)} نمونه`}
            </span>
          </div>
        </div>
      )}

      {/* Chart Canvas */}
      <div className="min-w-0" aria-busy={loading}>
        {error ? (
          <div role="status" className="py-16 text-center text-sm text-zp-loss-text">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setRetry((r) => r + 1)}
              className="mt-4 px-4 py-2 rounded-xl bg-zp-loss-soft border border-zp-loss-border text-xs font-bold hover:opacity-90"
            >
              تلاش مجدد
            </button>
          </div>
        ) : loading && points.length < 2 ? (
          <div className="space-y-3 py-4">
            <div className="h-12 rounded-xl zp-skeleton" />
            <div className="h-64 rounded-xl zp-skeleton" />
          </div>
        ) : points.length < 2 ? (
          <p role="status" className="py-16 text-center text-sm text-zp-text-secondary">
            در این بازه نمونهٔ کافی منتشر نشده است؛ بازهٔ طولانی‌تری انتخاب کنید.
          </p>
        ) : (
          <>
            {/* Crosshair Live Readout Bar */}
            <div
              className="zp-inset rounded-xl px-3.5 py-2.5 mb-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              aria-live="polite"
            >
              {isNormalized && comparison ? (
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-zp-gold shrink-0" />
                    <span className="text-zp-text-secondary">{title}:</span>
                    <span
                      dir="ltr"
                      className={`font-num text-sm font-black ${
                        comparison.primaryPct[activeIdx].pct >= 0
                          ? "text-zp-gain-text"
                          : "text-zp-loss-text"
                      }`}
                    >
                      {formatPercent(comparison.primaryPct[activeIdx].pct).text}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-zp-cyan shrink-0" />
                    <span className="text-zp-text-secondary">{compareTitle}:</span>
                    <span
                      dir="ltr"
                      className={`font-num text-sm font-black ${
                        comparison.secondaryPct[activeIdx].pct >= 0
                          ? "text-zp-cyan"
                          : "text-zp-loss-text"
                      }`}
                    >
                      {formatPercent(comparison.secondaryPct[activeIdx].pct).text}
                    </span>
                    {compareLoading && (
                      <span className="text-[10px] text-zp-muted">(در حال دریافت…)</span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="font-num text-lg sm:text-2xl font-black text-zp-gold-bright">
                    {selected && displayPrice(selected.price)}
                  </span>
                  <span className="text-[11px] text-zp-text-secondary">{unitLabel}</span>
                  {selected && (
                    <span
                      dir="ltr"
                      className={`font-num text-[11px] font-semibold ${
                        selectedDeltaPct > 0
                          ? "text-zp-gain-text"
                          : selectedDeltaPct < 0
                            ? "text-zp-loss-text"
                            : "text-zp-muted"
                      }`}
                    >
                      ({formatPercent(selectedDeltaPct).text} بازه
                      {Math.abs(stepDeltaPct) >= 0.01
                        ? ` · ${formatPercent(stepDeltaPct).text} گام`
                        : ""}
                      )
                    </span>
                  )}
                </div>
              )}

              {selected && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-num text-zp-text-secondary">
                  {!isNormalized && (
                    <>
                      <span>
                        باز: <strong className="text-zp-text">{displayPrice(selected.open ?? selected.price)}</strong>
                      </span>
                      <span>
                        سقف: <strong className="text-zp-gain-text">{displayPrice(selected.high ?? selected.price)}</strong>
                      </span>
                      <span>
                        کف: <strong className="text-zp-loss-text">{displayPrice(selected.low ?? selected.price)}</strong>
                      </span>
                    </>
                  )}
                  <span className="text-zp-gold font-semibold">
                    {formatDate(selected.at, true)}
                  </span>
                </div>
              )}
            </div>

            {/* Interactive SVG */}
            <svg
              ref={svgRef}
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-auto block touch-pan-y select-none"
              role="img"
              aria-label={`نمودار ${title} با ${toPersianDigits(points.length)} نمونه واقعی`}
              onPointerLeave={() => setHover(null)}
              onPointerMove={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                const target = ((event.clientX - rect.left) / rect.width) * svgWidth;
                let closest = 0;
                for (let i = 1; i < points.length; i++) {
                  if (Math.abs(x(points[i].at) - target) < Math.abs(x(points[closest].at) - target)) {
                    closest = i;
                  }
                }
                setHover(closest);
              }}
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
                  <stop offset="80%" stopColor={strokeColor} stopOpacity="0.03" />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
                </linearGradient>
              </defs>

              <rect
                x={plotLeft}
                y={plotTop}
                width={plotW}
                height={plotH}
                rx="10"
                fill="var(--zp-chart-bg)"
                stroke="var(--zp-chart-grid)"
                strokeWidth="1"
              />

              {/* Horizontal Grid */}
              {[0, 1, 2, 3, 4].map((i) => {
                const gy = plotTop + (plotH * i) / 4;
                return (
                  <line
                    key={`hg-${i}`}
                    x1={plotLeft}
                    x2={plotRight}
                    y1={gy}
                    y2={gy}
                    stroke="var(--zp-chart-grid)"
                    strokeDasharray="4 5"
                  />
                );
              })}

              {/* Vertical Grid & X Labels */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const gx = plotLeft + plotW * ratio;
                const sampleIdx = Math.min(
                  points.length - 1,
                  Math.round((points.length - 1) * ratio),
                );
                const pt = points[sampleIdx];
                return (
                  <g key={`vg-${idx}`}>
                    <line
                      x1={gx}
                      x2={gx}
                      y1={plotTop}
                      y2={plotBottom}
                      stroke="var(--zp-chart-grid)"
                      strokeDasharray="3 5"
                    />
                    {pt && (
                      <text
                        x={idx === 0 ? gx + 4 : idx === 4 ? gx - 4 : gx}
                        y={svgHeight - 8}
                        textAnchor={idx === 0 ? "start" : idx === 4 ? "end" : "middle"}
                        fill="var(--zp-text-secondary)"
                        fontSize="11.5"
                        className="font-num"
                      >
                        {formatDate(pt.at, data?.resolution === "intraday")}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* 0% Baseline in Comparison Mode */}
              {isNormalized && (
                <line
                  x1={plotLeft}
                  x2={plotRight}
                  y1={y(0)}
                  y2={y(0)}
                  stroke="var(--zp-text-secondary)"
                  strokeOpacity="0.45"
                  strokeDasharray="5 4"
                />
              )}

              {/* Bollinger Band (Teal/Cyan — zero purple!) */}
              {!isNormalized && showBands && bandPath && (
                <>
                  <path d={bandPath} fill="#2dd4bf" fillOpacity="0.09" />
                  <path
                    d={indicators.upper
                      .map((p, i) => `${i ? "L" : "M"}${x(p.at).toFixed(1)},${y(p.value).toFixed(1)}`)
                      .join(" ")}
                    fill="none"
                    stroke="#2dd4bf"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    strokeOpacity="0.65"
                  />
                  <path
                    d={indicators.lower
                      .map((p, i) => `${i ? "L" : "M"}${x(p.at).toFixed(1)},${y(p.value).toFixed(1)}`)
                      .join(" ")}
                    fill="none"
                    stroke="#2dd4bf"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    strokeOpacity="0.65"
                  />
                </>
              )}

              {/* Extremes & Average reference lines */}
              {!isNormalized && showExtremes && stats && (
                <>
                  <line
                    x1={plotLeft}
                    x2={plotRight}
                    y1={y(stats.average)}
                    y2={y(stats.average)}
                    stroke="#d4a853"
                    strokeOpacity="0.45"
                    strokeDasharray="6 4"
                  />
                  {stats.high > stats.low && (
                    <>
                      <line
                        x1={plotLeft}
                        x2={plotRight}
                        y1={y(stats.high)}
                        y2={y(stats.high)}
                        stroke="#10b981"
                        strokeOpacity="0.3"
                        strokeDasharray="2 4"
                      />
                      <line
                        x1={plotLeft}
                        x2={plotRight}
                        y1={y(stats.low)}
                        y2={y(stats.low)}
                        stroke="#f43f5e"
                        strokeOpacity="0.3"
                        strokeDasharray="2 4"
                      />
                    </>
                  )}
                </>
              )}

              {/* Series Rendering */}
              {isNormalized ? (
                <>
                  <path
                    d={secondaryPath}
                    fill="none"
                    stroke="#2dd4bf"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={primaryPath}
                    fill="none"
                    stroke="#d4a853"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              ) : kind === "line" ? (
                <>
                  <path
                    d={`${primaryPath} L${x(points.at(-1)!.at).toFixed(1)},${plotBottom} L${plotLeft},${plotBottom}Z`}
                    fill={`url(#${gradId})`}
                  />
                  <path
                    d={primaryPath}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              ) : kind === "candle" ? (
                points.map((p, i) => {
                  const openVal = p.open ?? (i > 0 ? points[i - 1].price : p.price);
                  const up = p.price >= openVal;
                  const color = up ? "#10b981" : "#f43f5e";
                  const width = Math.max(2, Math.min(12, 460 / points.length));
                  const highY = y(Math.max(p.high ?? p.price, openVal, p.price));
                  const lowY = y(Math.min(p.low ?? p.price, openVal, p.price));
                  const bodyTop = Math.min(y(openVal), y(p.price));
                  const bodyH = Math.max(2, Math.abs(y(openVal) - y(p.price)));
                  return (
                    <g key={p.at}>
                      <line x1={x(p.at)} x2={x(p.at)} y1={highY} y2={lowY} stroke={color} strokeWidth="1.2" />
                      <rect
                        x={x(p.at) - width / 2}
                        y={bodyTop}
                        width={width}
                        height={bodyH}
                        rx="1"
                        fill={color}
                      />
                    </g>
                  );
                })
              ) : (
                points.map((p, i) => {
                  const openVal = p.open ?? (i > 0 ? points[i - 1].price : p.price);
                  const up = p.price >= openVal;
                  const color = up ? "#10b981" : "#f43f5e";
                  const tickW = Math.max(2, Math.min(7, 250 / points.length));
                  const px = x(p.at);
                  const highY = y(Math.max(p.high ?? p.price, openVal, p.price));
                  const lowY = y(Math.min(p.low ?? p.price, openVal, p.price));
                  return (
                    <g key={p.at}>
                      <line x1={px} x2={px} y1={highY} y2={lowY} stroke={color} strokeWidth="1.4" />
                      <line x1={px - tickW} x2={px} y1={y(openVal)} y2={y(openVal)} stroke={color} strokeWidth="1.4" />
                      <line x1={px} x2={px + tickW} y1={y(p.price)} y2={y(p.price)} stroke={color} strokeWidth="1.4" />
                    </g>
                  );
                })
              )}

              {/* SMA Overlay */}
              {!isNormalized && showSMA && smaPath && (
                <path
                  d={smaPath}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.6"
                  strokeDasharray="5 3"
                />
              )}

              {/* High/Low pins */}
              {!isNormalized && showExtremes && hi > lo && points[maxIdx] && points[minIdx] && (
                <>
                  <circle
                    cx={x(points[maxIdx].at)}
                    cy={y(points[maxIdx].high ?? points[maxIdx].price)}
                    r="4"
                    fill="#10b981"
                    stroke="var(--zp-panel)"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={x(points[minIdx].at)}
                    cy={y(points[minIdx].low ?? points[minIdx].price)}
                    r="4"
                    fill="#f43f5e"
                    stroke="var(--zp-panel)"
                    strokeWidth="1.5"
                  />
                </>
              )}

              {/* In-Plot Y Axis Labels */}
              {[0, 1, 2, 3, 4].map((i) => {
                const v = maxVal - ((maxVal - minVal) * i) / 4;
                const gy = y(v);
                return (
                  <text
                    key={`yl-${i}`}
                    x={plotLeft + 8}
                    y={i === 0 ? gy + 14 : gy - 5}
                    textAnchor="start"
                    fill="var(--zp-text-secondary)"
                    fontSize="11.5"
                    stroke="var(--zp-chart-bg)"
                    strokeWidth="3"
                    paintOrder="stroke"
                    className="font-num font-semibold"
                    direction="ltr"
                  >
                    {isNormalized
                      ? `${v >= 0 ? "+" : "-"}${toPersianDigits(Math.abs(v).toFixed(1))}٪`
                      : displayPrice(v)}
                  </text>
                );
              })}

              {/* Sub-Panel: Momentum Histogram or RSI-14 */}
              <rect
                x={plotLeft}
                y={subTop}
                width={plotW}
                height={subBottom - subTop}
                rx="6"
                fill="var(--zp-chart-bg)"
                stroke="var(--zp-chart-grid)"
                strokeWidth="1"
              />
              {subPanel === "rsi" && rsiSeries.some((v) => v !== null) ? (
                <>
                  {[30, 70].map((level) => {
                    const ry = subBottom - (level / 100) * (subBottom - subTop);
                    return (
                      <line
                        key={`rsi-ref-${level}`}
                        x1={plotLeft}
                        x2={plotRight}
                        y1={ry}
                        y2={ry}
                        stroke={level === 70 ? "#f43f5e" : "#10b981"}
                        strokeOpacity="0.35"
                        strokeDasharray="3 4"
                      />
                    );
                  })}
                  <path
                    d={rsiSeries
                      .map((v, i) => {
                        if (v === null) return "";
                        const rx = x(points[i].at).toFixed(1);
                        const ry = (subBottom - (v / 100) * (subBottom - subTop)).toFixed(1);
                        const prevNull = i === 0 || rsiSeries[i - 1] === null;
                        return `${prevNull ? "M" : "L"}${rx},${ry}`;
                      })
                      .filter(Boolean)
                      .join(" ")}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.6"
                  />
                </>
              ) : (
                points.map((p, i) => {
                  const prev = i > 0 ? points[i - 1].price : p.open ?? p.price;
                  const delta = p.price - prev;
                  const maxH = subBottom - subTop - 6;
                  const barH = Math.max(2, (Math.abs(delta) / maxDelta) * maxH);
                  const barW = Math.max(1.5, Math.min(8, 420 / points.length));
                  const up = delta >= 0;
                  return (
                    <rect
                      key={`mom-${p.at}`}
                      x={x(p.at) - barW / 2}
                      y={subBottom - barH - 2}
                      width={barW}
                      height={barH}
                      rx="1"
                      fill={up ? "#10b981" : "#f43f5e"}
                      fillOpacity={activeIdx === i ? "0.95" : "0.42"}
                    />
                  );
                })
              )}

              {/* Crosshair */}
              {selected && (
                <>
                  <line
                    x1={x(selected.at)}
                    x2={x(selected.at)}
                    y1={plotTop}
                    y2={subBottom}
                    stroke="#d4a853"
                    strokeOpacity="0.65"
                    strokeDasharray="3 4"
                  />
                  {!isNormalized ? (
                    <>
                      <line
                        x1={plotLeft}
                        x2={plotRight}
                        y1={y(selected.price)}
                        y2={y(selected.price)}
                        stroke="#d4a853"
                        strokeOpacity="0.4"
                        strokeDasharray="3 4"
                      />
                      <circle
                        cx={x(selected.at)}
                        cy={y(selected.price)}
                        r="4.5"
                        fill="#d4a853"
                        stroke="var(--zp-panel)"
                        strokeWidth="1.8"
                      />
                    </>
                  ) : (
                    comparison && (
                      <>
                        <circle
                          cx={x(selected.at)}
                          cy={y(comparison.primaryPct[activeIdx].pct)}
                          r="4.5"
                          fill="#d4a853"
                          stroke="var(--zp-panel)"
                          strokeWidth="1.5"
                        />
                        <circle
                          cx={x(selected.at)}
                          cy={y(comparison.secondaryPct[activeIdx].pct)}
                          r="4.5"
                          fill="#2dd4bf"
                          stroke="var(--zp-panel)"
                          strokeWidth="1.5"
                        />
                      </>
                    )
                  )}
                </>
              )}
            </svg>

            {/* Accessible Keyboard Scrubber */}
            <label className="sr-only" htmlFor={`${gradId}-scrub`}>
              بررسی نمونه‌های نمودار
            </label>
            <input
              id={`${gradId}-scrub`}
              className="w-full zp-slider mt-1"
              dir="ltr"
              type="range"
              min="0"
              max={points.length - 1}
              value={activeIdx}
              onChange={(e) => setHover(Number(e.target.value))}
            />

            {/* Footer Controls & Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zp-text-secondary mt-2.5">
              <div className="flex items-center gap-2">
                <span>زیرنمودار:</span>
                <button
                  type="button"
                  onClick={() => setSubPanel("momentum")}
                  className={`px-2 py-0.5 rounded-md border transition-colors ${
                    subPanel === "momentum"
                      ? "bg-zp-gold-soft text-zp-gold border-zp-border-strong font-bold"
                      : "border-zp-border text-zp-muted hover:text-zp-text"
                  }`}
                >
                  مومنتوم گام
                </button>
                <button
                  type="button"
                  onClick={() => setSubPanel("rsi")}
                  className={`px-2 py-0.5 rounded-md border transition-colors ${
                    subPanel === "rsi"
                      ? "bg-[#38bdf8]/15 text-[#38bdf8] border-[#38bdf8]/40 font-bold"
                      : "border-zp-border text-zp-muted hover:text-zp-text"
                  }`}
                >
                  RSI (۱۴)
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span>{toPersianDigits(points.length)} نمونه واقعی</span>
                {!isNormalized && showSMA && (
                  <span className="flex items-center gap-1 text-[#38bdf8]">
                    <span className="w-2.5 h-0.5 bg-[#38bdf8] inline-block" />
                    SMA
                  </span>
                )}
                {!isNormalized && showBands && (
                  <span className="flex items-center gap-1 text-zp-cyan">
                    <span className="w-2.5 h-0.5 bg-zp-cyan inline-block" />
                    بولینگر
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
