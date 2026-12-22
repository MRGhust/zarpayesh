"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  Moon,
  RefreshCw,
  Search,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { CurrencyUnit, ThemeMode } from "@/types/market";
import { toPersianDigits } from "@/lib/formatters";
import { PWAInstallButton } from "./PWAInstallPrompt";

interface TopCommandBarProps {
  unit: CurrencyUnit;
  onToggleUnit: (unit: CurrencyUnit) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenCommandPalette: () => void;
  onOpenAlertModal: () => void;
  activeAlertsCount: number;
  onSync: () => void;
  isSyncing: boolean;
  syncProgress: number; // 0 to 1
  soundEnabled: boolean;
  onToggleSound: () => void;
  dataStatus: string;
  isLiveError: boolean;
  onGoHome: () => void;
}

export const TopCommandBar: React.FC<TopCommandBarProps> = ({
  unit,
  onToggleUnit,
  theme,
  onToggleTheme,
  onOpenCommandPalette,
  onOpenAlertModal,
  activeAlertsCount,
  onSync,
  isSyncing,
  syncProgress,
  soundEnabled,
  onToggleSound,
  dataStatus,
  isLiveError,
  onGoHome,
}) => {
  const [clock, setClock] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString("fa-IR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        timeZone: "Asia/Tehran",
      });
      const dateStr = now.toLocaleDateString("fa-IR", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "Asia/Tehran",
      });
      setClock(`${timeStr} · ${dateStr}`);
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const ringRadius = 15;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(1, Math.max(0, syncProgress)));

  return (
    <div className="w-full zp-header-glass">
      <div className="max-w-[1380px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        {/* Brand Emblem & Live Status */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 group shrink-0 text-right"
            aria-label="زرپایش — بازگشت به پیشخوان"
          >
            <span className="w-9 h-9 rounded-xl bg-zp-elevated border border-zp-border-strong/60 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
              {/* Precision Geometric Bullion Emblem */}
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M6.5 7.5L12 4L17.5 7.5L19 16.5L12 20L5 16.5L6.5 7.5Z"
                  stroke="var(--zp-gold)"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M8.5 13L12 9.5L15.5 13L12 16.5L8.5 13Z"
                  fill="var(--zp-gold)"
                />
              </svg>
            </span>
            <div className="leading-tight">
              <span className="block text-base sm:text-lg font-black tracking-tight text-zp-text whitespace-nowrap">
                زرپایش
              </span>
              <span className="hidden sm:block text-[10px] font-medium text-zp-muted whitespace-nowrap">
                ایستگاه پایش بازار
              </span>
            </div>
          </button>

          <div className="hidden xl:flex items-center gap-2 pr-4 border-r border-zp-border text-xs text-zp-text-secondary whitespace-nowrap">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isLiveError ? "bg-zp-loss" : "bg-zp-gain"
              }`}
              aria-hidden="true"
            />
            <span className="font-medium text-zp-text">{dataStatus}</span>
            {clock && (
              <>
                <span className="text-zp-muted">·</span>
                <span className="font-num text-zp-text-secondary">{clock}</span>
              </>
            )}
          </div>
        </div>

        {/* Command Palette Trigger */}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="باز کردن جستجوی سریع دارایی‌ها"
          className="hidden sm:flex items-center justify-between gap-3 flex-1 max-w-md h-10 px-3.5 rounded-xl bg-zp-elevated hover:bg-zp-subtle border border-zp-border hover:border-zp-border-hover text-xs text-zp-text-secondary transition-colors min-w-0"
        >
          <span className="flex items-center gap-2 min-w-0 truncate">
            <Search className="w-4 h-4 text-zp-muted shrink-0" />
            <span className="truncate">
              جستجوی سریع ارز، تتر، طلا، آبشده، نقره یا صندوق…
            </span>
          </span>
          <kbd
            dir="ltr"
            className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded-md bg-zp-panel border border-zp-border text-[10px] font-medium text-zp-muted shrink-0"
          >
            ⌘K
          </kbd>
        </button>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile Search Button */}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="جستجوی سریع"
            className="sm:hidden h-9 w-9 rounded-xl zp-btn-ghost flex items-center justify-center shrink-0"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Animated Toman / Rial Segmented Switch */}
          <div
            className="relative isolate flex items-center p-0.5 bg-zp-elevated rounded-xl border border-zp-border shrink-0"
            role="group"
            aria-label="واحد پول"
          >
            {(["toman", "rial"] as const).map((u) => {
              const active = unit === u;
              return (
                <button
                  key={u}
                  type="button"
                  onClick={() => onToggleUnit(u)}
                  aria-pressed={active}
                  className={`relative h-8 px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-bold rounded-[10px] transition-colors whitespace-nowrap ${
                    active ? "text-[var(--zp-on-gold)]" : "text-zp-text-secondary hover:text-zp-text"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="zp-unit-switch"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className="absolute inset-0 z-0 rounded-[10px] bg-zp-gold"
                    />
                  )}
                  <span className="relative z-10">{u === "toman" ? "تومان" : "ریال"}</span>
                </button>
              );
            })}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "تغییر به تم روشن" : "تغییر به تم تیره"}
            title={theme === "dark" ? "تم روشن" : "تم تیره"}
            className="h-9 w-9 rounded-xl zp-btn-ghost flex items-center justify-center shrink-0"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-zp-gold" />
            ) : (
              <Moon className="w-4 h-4 text-zp-text-secondary" />
            )}
          </button>

          <PWAInstallButton />

          {/* Audio Toggle (desktop/tablet) */}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? "بی‌صدا کردن هشدار" : "فعال کردن صدای هشدار"}
            aria-pressed={soundEnabled}
            title={soundEnabled ? "صدای هشدار فعال است" : "صدای هشدار خاموش است"}
            className={`hidden md:flex h-9 w-9 rounded-xl border items-center justify-center transition-colors shrink-0 ${
              soundEnabled
                ? "bg-zp-gold-soft border-zp-border-strong text-zp-gold"
                : "zp-btn-ghost"
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          {/* Price Alerts */}
          <button
            type="button"
            onClick={onOpenAlertModal}
            aria-label="ثبت و مدیریت هشدار قیمت"
            className="relative h-9 px-2.5 sm:px-3.5 rounded-xl zp-btn-gold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Bell className="w-4 h-4 shrink-0" />
            <span className="hidden lg:inline">هشدار</span>
            {activeAlertsCount > 0 && (
              <span className="font-num text-[10px] leading-none px-1.5 py-0.5 rounded-full bg-black/20 text-current font-bold">
                {toPersianDigits(activeAlertsCount)}
              </span>
            )}
          </button>

          {/* Sync button with 20s radial countdown ring */}
          <button
            type="button"
            onClick={onSync}
            disabled={isSyncing}
            aria-label="به‌روزرسانی زنده نرخ‌ها"
            title="به‌روزرسانی زنده از TGJU"
            className="relative h-9 w-9 rounded-xl bg-zp-elevated hover:bg-zp-subtle border border-zp-border flex items-center justify-center text-zp-text-secondary hover:text-zp-gold transition-colors disabled:opacity-60 shrink-0"
          >
            <svg
              className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
              viewBox="0 0 36 36"
              aria-hidden="true"
            >
              <circle
                cx="18"
                cy="18"
                r={ringRadius}
                fill="none"
                stroke="var(--zp-gold)"
                strokeWidth="1.5"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                strokeLinecap="round"
                opacity={isSyncing ? 0.25 : 0.7}
              />
            </svg>
            <RefreshCw
              className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin text-zp-gold" : ""}`}
            />
          </button>
        </div>
      </div>
    </div>
  );
};
