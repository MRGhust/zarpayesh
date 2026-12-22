"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Bell,
  LineChart,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import type { CurrencyUnit, MarketItem, ThemeMode, ViewTab } from "@/types/market";
import { formatPercent, formatPrice, isUsdSymbol } from "@/lib/formatters";
import { WORKSPACE_TABS } from "./WorkspaceNav";

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: MarketItem[];
  unit: CurrencyUnit;
  theme: ThemeMode;
  onSelectAsset: (symbol: string) => void;
  onOpenChart: (symbol: string) => void;
  onNavigate: (tab: ViewTab) => void;
  onToggleUnit: (unit: CurrencyUnit) => void;
  onToggleTheme: () => void;
  onOpenAlerts: () => void;
}

const KEYWORD_ALIASES: Record<string, string> = {
  usdt: "تتر tether دلار دیجیتال کریپتو crypto",
  usd: "دلار آمریکا اسکناس آزاد dollar",
  eur: "یورو اروپا euro",
  aed: "درهم امارات دبی dirham",
  gbp: "پوند انگلیس بریتانیا pound",
  try: "لیر ترکیه استانبول lira",
  abshodeh: "آبشده طلای آبشده نقدی melted",
  mesghal: "مظنه مثقال طلا",
  geram18: "طلا ۱۸ عیار گرم طلا",
  geram24: "طلا ۲۴ عیار شمش",
  sekee: "سکه امامی طرح جدید تمام",
  sekeb: "بهار آزادی طرح قدیم",
  nim: "نیم سکه",
  rob: "ربع سکه",
  gerami: "سکه گرمی",
  ayar: "صندوق عیار بورس etf",
  kahroba: "صندوق کهربا بورس etf",
  zar: "صندوق زر بورس etf",
  gohar: "صندوق گوهر بورس etf",
  silver999: "نقره گرم ۹۹۹ silver",
  silver_ons: "انس نقره جهانی silver",
  ons: "انس طلا جهانی ounce gold",
};

type PaletteEntry =
  | { kind: "asset"; id: string; item: MarketItem }
  | {
      kind: "action";
      id: string;
      label: string;
      description: string;
      icon: React.ComponentType<{ className?: string }>;
      run: () => void;
    };

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  items,
  unit,
  theme,
  onSelectAsset,
  onOpenChart,
  onNavigate,
  onToggleUnit,
  onToggleTheme,
  onOpenAlerts,
}) => {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setActiveIndex(0);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const actions: PaletteEntry[] = useMemo(
    () => [
      ...WORKSPACE_TABS.map((t) => ({
        kind: "action" as const,
        id: `nav-${t.id}`,
        label: `رفتن به ${t.label}`,
        description: "تغییر فضای کاری",
        icon: t.icon,
        run: () => onNavigate(t.id),
      })),
      {
        kind: "action",
        id: "toggle-unit",
        label: unit === "toman" ? "تغییر واحد به ریال" : "تغییر واحد به تومان",
        description: "نمایش تمام قیمت‌ها بر حسب واحد انتخابی",
        icon: ArrowLeft,
        run: () => onToggleUnit(unit === "toman" ? "rial" : "toman"),
      },
      {
        kind: "action",
        id: "toggle-theme",
        label: theme === "dark" ? "تغییر به تم روشن" : "تغییر به تم تیره",
        description: "تغییر ظاهر ایستگاه",
        icon: theme === "dark" ? Sun : Moon,
        run: onToggleTheme,
      },
      {
        kind: "action",
        id: "open-alerts",
        label: "مدیریت و ثبت هشدار قیمت",
        description: "تعریف سقف یا کف قیمتی در مرورگر",
        icon: Bell,
        run: onOpenAlerts,
      },
    ],
    [unit, theme, onNavigate, onToggleUnit, onToggleTheme, onOpenAlerts],
  );

  const results: PaletteEntry[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedAssets = items
      .filter((item) => {
        if (!q) return true;
        const hay = `${item.title} ${item.titleEn} ${item.id} ${item.symbol} ${
          KEYWORD_ALIASES[item.id] || ""
        }`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, q ? 12 : 6)
      .map((item) => ({ kind: "asset" as const, id: `asset-${item.symbol}`, item }));

    const matchedActions = actions.filter((a) => {
      if (a.kind !== "action") return false;
      if (!q) return true;
      return `${a.label} ${a.description}`.toLowerCase().includes(q);
    });

    return [...matchedAssets, ...matchedActions.slice(0, q ? 4 : 5)];
  }, [query, items, actions]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeEntry = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    onClose();
    if (entry.kind === "asset") {
      onSelectAsset(entry.item.symbol);
    } else {
      entry.run();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh] sm:pt-[12vh] px-3 bg-[var(--zp-backdrop)] backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="جستجوی سریع دارایی‌ها و دستورها"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="w-full max-w-xl rounded-2xl bg-zp-panel border border-zp-border-hover shadow-zp-lg overflow-hidden"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                executeEntry(results[activeIndex]);
              }
            }}
          >
            <div className="flex items-center gap-3 px-4 h-14 border-b border-zp-border">
              <Search className="w-4 h-4 text-zp-gold shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="نام ارز، طلا، تتر، آبشده، سکه، صندوق یا دستور…"
                className="flex-1 bg-transparent text-sm text-zp-text placeholder:text-zp-muted focus:outline-none"
              />
              <button
                type="button"
                aria-label="بستن جستجو"
                onClick={onClose}
                className="h-8 w-8 rounded-lg hover:bg-zp-elevated flex items-center justify-center text-zp-muted hover:text-zp-text"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto py-2">
              {!results.length ? (
                <p className="py-10 text-center text-sm text-zp-text-secondary">
                  موردی با این عبارت پیدا نشد.
                </p>
              ) : (
                results.map((entry, idx) => {
                  const selected = idx === activeIndex;
                  if (entry.kind === "asset") {
                    const { item } = entry;
                    const pct = formatPercent(item.changePercent);
                    const isUsd = isUsdSymbol(item.symbol) || item.unitType === "usd";
                    return (
                      <div
                        key={entry.id}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`flex items-center justify-between gap-3 px-4 py-2.5 cursor-pointer transition-colors ${
                          selected ? "bg-zp-elevated" : "hover:bg-zp-elevated/60"
                        }`}
                        onClick={() => executeEntry(entry)}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-zp-text truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-zp-muted truncate">
                            {item.id.toUpperCase()} · {item.titleEn}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-left" dir="ltr">
                            <p className="font-num text-xs sm:text-sm font-bold text-zp-text">
                              {formatPrice(item.priceToman, unit, true, isUsd)}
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
                            aria-label={`باز کردن نمودار ${item.title}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onClose();
                              onOpenChart(item.symbol);
                            }}
                            className="h-8 w-8 rounded-lg border border-zp-border bg-zp-panel hover:border-zp-border-strong text-zp-gold flex items-center justify-center"
                            title="باز کردن در نمودار"
                          >
                            <LineChart className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  const Icon = entry.icon;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => executeEntry(entry)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-right transition-colors ${
                        selected ? "bg-zp-elevated" : "hover:bg-zp-elevated/60"
                      }`}
                    >
                      <span className="h-8 w-8 rounded-lg bg-zp-subtle border border-zp-border flex items-center justify-center text-zp-gold shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zp-text truncate">
                          {entry.label}
                        </p>
                        <p className="text-[11px] text-zp-muted truncate">
                          {entry.description}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2 border-t border-zp-border bg-zp-elevated/40 flex items-center justify-between text-[11px] text-zp-muted">
              <span>با کلیدهای ↑ ↓ جابجا شوید و Enter بزنید</span>
              <span>ESC برای بستن</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
