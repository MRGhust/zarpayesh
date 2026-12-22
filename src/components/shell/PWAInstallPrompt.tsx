"use client";
import React, { useState } from "react";
import {
  Download,
  Smartphone,
  Share,
  PlusSquare,
  X,
  WifiOff,
} from "lucide-react";
import { usePWAInstall, useOnlineStatus } from "@/hooks/usePWAInstall";

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={async () => {
          if (isInstallable) {
            await install();
          } else {
            setShowGuide(true);
          }
        }}
        aria-label="نصب وب‌اپ زرپایش"
        className="hidden sm:flex h-9 w-9 lg:w-auto lg:px-3 rounded-xl zp-btn-ghost text-xs font-semibold items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
        title="نصب اپلیکیشن زرپایش (PWA)"
      >
        <Download className="w-4 h-4 shrink-0 text-zp-gold" />
        <span className="hidden lg:inline">نصب وب‌اپ</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--zp-backdrop)] backdrop-blur-sm p-3"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
            className="w-full max-w-md bg-zp-panel border border-zp-border-hover rounded-3xl p-5 sm:p-6 shadow-zp-lg"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-zp-gold-soft border border-zp-border-strong/50 flex items-center justify-center text-zp-gold shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="pwa-guide-title"
                    className="font-bold text-sm sm:text-base text-zp-text truncate"
                  >
                    نصب وب‌اپلیکیشن زرپایش
                  </h3>
                  <p className="text-[11px] text-zp-text-secondary mt-0.5">
                    دسترسی سریع تمام‌صفحه روی موبایل و دسکتاپ
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="بستن راهنمای نصب"
                onClick={() => setShowGuide(false)}
                className="h-9 w-9 flex items-center justify-center rounded-xl zp-btn-ghost shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-zp-text-secondary leading-6 zp-inset rounded-2xl p-4">
              {isIOS ? (
                <>
                  <p className="text-zp-text font-semibold">
                    نصب روی آیفون و آیپد (Safari):
                  </p>
                  <div className="flex items-center gap-2.5">
                    <Share className="w-4 h-4 text-zp-gold shrink-0" />
                    <span>
                      ۱. در نوار پایین مرورگر سافاری روی{" "}
                      <strong className="text-zp-text">Share</strong> بزنید.
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <PlusSquare className="w-4 h-4 text-zp-gold shrink-0" />
                    <span>
                      ۲. گزینهٔ{" "}
                      <strong className="text-zp-text">Add to Home Screen</strong>{" "}
                      را انتخاب و تایید کنید.
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-zp-text font-semibold">
                    نصب روی اندروید، کروم یا دسکتاپ:
                  </p>
                  <p>
                    ۱. از منوی مرورگر گزینهٔ{" "}
                    <strong className="text-zp-text">
                      Install App / Add to Home screen
                    </strong>{" "}
                    را انتخاب کنید.
                  </p>
                  <p>
                    ۲. زرپایش با فونت محلی و کش آخرین داده‌ها به صورت اپلیکیشن مستقل
                    باز خواهد شد.
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full h-11 zp-btn-gold rounded-xl text-xs"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 inset-x-3 sm:inset-x-auto sm:left-5 z-50 flex items-center justify-center sm:justify-start gap-2 rounded-xl bg-zp-gold text-[var(--zp-on-gold)] px-3.5 py-2 text-xs font-bold shadow-zp-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span className="truncate">حالت آفلاین — نمایش آخرین داده‌های ذخیره‌شده</span>
    </div>
  );
};
