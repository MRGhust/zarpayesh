"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";
import type {
  CurrencyUnit,
  MarketDataResponse,
  MarketItem,
  ThemeMode,
  ViewTab,
} from "@/types/market";
import { LiveTapeTicker } from "@/components/shell/LiveTapeTicker";
import { TopCommandBar } from "@/components/shell/TopCommandBar";
import { WorkspaceNav } from "@/components/shell/WorkspaceNav";
import { MobileDock } from "@/components/shell/MobileDock";
import { CommandPaletteModal } from "@/components/shell/CommandPaletteModal";
import { AssetDetailDrawer } from "@/components/shell/AssetDetailDrawer";
import { PriceAlertModal } from "@/components/shell/PriceAlertModal";
import { OfflineIndicator } from "@/components/shell/PWAInstallPrompt";
import { MasterFooter } from "@/components/shell/MasterFooter";
import { OverviewView } from "@/components/views/OverviewView";
import { ForexView } from "@/components/views/ForexView";
import { GoldView } from "@/components/views/GoldView";
import { TechnicalView } from "@/components/views/TechnicalView";
import { ToolsView } from "@/components/views/ToolsView";
import { readAlerts, saveAlerts } from "@/lib/alerts";
import { readFavorites, toggleFavoriteSymbol } from "@/lib/favorites";

const SYNC_INTERVAL_MS = 20000;

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ViewTab>("overview");
  const [unit, setUnit] = useState<CurrencyUnit>("toman");
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [data, setData] = useState<MarketDataResponse | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [syncProgress, setSyncProgress] = useState(0);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [alertSymbol, setAlertSymbol] = useState("price_dollar_rl");
  const [activeAlertsCount, setActiveAlertsCount] = useState(0);

  const [inspectSymbol, setInspectSymbol] = useState<string | null>(null);
  const [technicalSymbol, setTechnicalSymbol] = useState("price_dollar_rl");
  const [converterSymbol, setConverterSymbol] = useState("price_dollar_rl");

  const [favorites, setFavorites] = useState<string[]>([]);
  const [sound, setSound] = useState(false);
  const [notice, setNotice] = useState("");
  const [flashMap, setFlashMap] = useState<Record<string, "up" | "down">>({});

  const requestRef = useRef<AbortController | null>(null);
  const prevPricesRef = useRef<Record<string, number>>({});
  const lastSyncAtRef = useRef<number>(Date.now());

  const refreshAlertsCount = useCallback(() => {
    setActiveAlertsCount(readAlerts().filter((a) => !a.triggered).length);
  }, []);

  const fetchRates = useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setSyncing(true);
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch("/api/market", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("API unavailable");
      const result: MarketDataResponse = await response.json();
      if (!result?.items || !Array.isArray(result.forexList)) {
        throw new Error("Invalid market response");
      }

      if (requestRef.current === controller) {
        // Compute live tick flash directions against previous fetch
        const nextFlash: Record<string, "up" | "down"> = {};
        const prev = prevPricesRef.current;
        const hasPrev = Object.keys(prev).length > 0;
        const updatedPrices: Record<string, number> = {};

        for (const item of Object.values(result.items)) {
          if (item.dataQuality !== "live") continue;
          updatedPrices[item.symbol] = item.priceRial;
          if (hasPrev && prev[item.symbol] !== undefined) {
            if (item.priceRial > prev[item.symbol]) nextFlash[item.symbol] = "up";
            else if (item.priceRial < prev[item.symbol]) nextFlash[item.symbol] = "down";
          }
        }
        prevPricesRef.current = updatedPrices;

        if (Object.keys(nextFlash).length > 0) {
          setFlashMap(nextFlash);
          setTimeout(() => setFlashMap({}), 1400);
        }

        setData(result);
        lastSyncAtRef.current = Date.now();
        setSyncProgress(0);
        setError(
          result.source === "fallback"
            ? "منبع زنده TGJU موقتاً در دسترس نیست؛ قیمت نمونه نمایش داده نمی‌شود."
            : "",
        );
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      if (requestRef.current === controller) {
        setError("ارتباط با سرور برقرار نشد؛ آخرین نرخ‌های دریافت‌شده نمایش داده می‌شوند.");
      }
    } finally {
      clearTimeout(timeout);
      if (requestRef.current === controller) setSyncing(false);
    }
  }, []);

  // Init preferences & keyboard shortcut (Ctrl/Cmd + K)
  useEffect(() => {
    setFavorites(readFavorites());
    refreshAlertsCount();
    try {
      setSound(localStorage.getItem("zarpayesh.sound") === "on");
      if (localStorage.getItem("zarpayesh.unit") === "rial") setUnit("rial");
      const savedTheme = localStorage.getItem("zarpayesh.theme");
      const initialTheme: ThemeMode = savedTheme === "light" ? "light" : "dark";
      setTheme(initialTheme);
      document.documentElement.setAttribute("data-theme", initialTheme);
    } catch {}

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("zarpayesh-alerts", refreshAlertsCount);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("zarpayesh-alerts", refreshAlertsCount);
    };
  }, [refreshAlertsCount]);

  // Polling + radial countdown timer
  useEffect(() => {
    void fetchRates();
    const syncTimer = setInterval(() => {
      if (!document.hidden) void fetchRates();
    }, SYNC_INTERVAL_MS);

    const progressTimer = setInterval(() => {
      if (!document.hidden) {
        const elapsed = Date.now() - lastSyncAtRef.current;
        setSyncProgress(Math.min(1, elapsed / SYNC_INTERVAL_MS));
      }
    }, 250);

    const onVisible = () => {
      if (!document.hidden) void fetchRates();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(syncTimer);
      clearInterval(progressTimer);
      document.removeEventListener("visibilitychange", onVisible);
      requestRef.current?.abort();
    };
  }, [fetchRates]);

  // Check browser alerts against fresh live quotes
  useEffect(() => {
    if (!data) return;
    const alerts = readAlerts();
    const triggered = alerts.filter((alert) => {
      const item = data.items[alert.symbol];
      if (
        alert.triggered ||
        item?.dataQuality !== "live" ||
        !item.observedAt ||
        Date.now() - Date.parse(item.observedAt) > 180000
      ) {
        return false;
      }
      return alert.direction === "above"
        ? item.priceRial >= alert.threshold
        : item.priceRial <= alert.threshold;
    });
    if (!triggered.length) return;
    try {
      saveAlerts(
        alerts.map((a) =>
          triggered.some((t) => t.id === a.id) ? { ...a, triggered: true } : a,
        ),
      );
    } catch {
      return;
    }
    setNotice(
      `هشدار قیمت فعال شد: ${triggered
        .map((a) => data.items[a.symbol]?.title || a.symbol)
        .join("، ")} به قیمت هدف رسید.`,
    );
    if (sound) {
      const audio = new Audio("/sounds/alert.wav");
      void audio.play().catch(() => {});
    }
  }, [data, sound]);

  const filterLive = (list?: MarketItem[]) =>
    (list || []).filter((i) => i.dataQuality === "live");

  const forexLive = useMemo(() => filterLive(data?.forexList), [data?.forexList]);
  const goldLive = useMemo(() => filterLive(data?.goldList), [data?.goldList]);
  const coinLive = useMemo(() => filterLive(data?.coinList), [data?.coinList]);
  const fundLive = useMemo(() => filterLive(data?.fundList), [data?.fundList]);
  const allLive = useMemo(
    () => [...forexLive, ...goldLive, ...coinLive, ...fundLive],
    [forexLive, goldLive, coinLive, fundLive],
  );

  const toggleUnit = (u: CurrencyUnit) => {
    setUnit(u);
    try {
      localStorage.setItem("zarpayesh.unit", u);
    } catch {}
  };

  const toggleTheme = () => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("zarpayesh.theme", next);
    } catch {}
  };

  const handleToggleFavorite = (symbol: string) => {
    setFavorites(toggleFavoriteSymbol(symbol));
  };

  const openAlert = (symbol?: string) => {
    setAlertSymbol(symbol || "price_dollar_rl");
    setAlertModalOpen(true);
  };

  const openChart = (symbol: string) => {
    setTechnicalSymbol(symbol);
    setActiveTab("technical");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openConverter = (symbol: string) => {
    setConverterSymbol(symbol);
    setActiveTab("tools");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const dataStatus = error
    ? "اختلال موقت"
    : data?.source === "cache"
      ? "آخرین کش معتبر"
      : data
        ? "متصل به TGJU"
        : "در حال اتصال";

  const inspectedItem = inspectSymbol ? data?.items[inspectSymbol] ?? null : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col w-full max-w-[100vw] overflow-x-clip pb-safe-dock md:pb-0">
        <header className="sticky top-0 z-40 w-full">
          <div className="hidden sm:block">
            <LiveTapeTicker
              items={allLive}
              unit={unit}
              flashMap={flashMap}
              onSelectAsset={(sym) => setInspectSymbol(sym)}
            />
          </div>
          <TopCommandBar
            unit={unit}
            onToggleUnit={toggleUnit}
            theme={theme}
            onToggleTheme={toggleTheme}
            onOpenCommandPalette={() => setPaletteOpen(true)}
            onOpenAlertModal={() => openAlert()}
            activeAlertsCount={activeAlertsCount}
            onSync={fetchRates}
            isSyncing={syncing}
            syncProgress={syncProgress}
            soundEnabled={sound}
            onToggleSound={() => {
              const next = !sound;
              setSound(next);
              try {
                localStorage.setItem("zarpayesh.sound", next ? "on" : "off");
              } catch {}
              if (next) {
                const audio = new Audio("/sounds/alert.wav");
                void audio.play().catch(() => {});
              }
            }}
            dataStatus={dataStatus}
            isLiveError={Boolean(error)}
            onGoHome={() => setActiveTab("overview")}
          />
          <div className="hidden md:block">
            <WorkspaceNav activeTab={activeTab} onTabChange={setActiveTab} />
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1380px] mx-auto px-3 sm:px-6 py-5 sm:py-7 min-w-0">
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-zp-loss-soft border border-zp-loss-border px-4 py-3 flex items-center justify-between gap-3 text-xs text-zp-loss-text"
            >
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {error}
              </span>
              <button
                type="button"
                onClick={fetchRates}
                className="font-bold underline whitespace-nowrap"
              >
                تلاش مجدد
              </button>
            </div>
          )}

          {notice && (
            <div
              role="alert"
              className="mb-5 zp-card rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm border-zp-border-strong"
            >
              <span className="text-zp-text font-medium">{notice}</span>
              <button
                type="button"
                aria-label="بستن اعلان"
                onClick={() => setNotice("")}
                className="h-8 w-8 rounded-lg hover:bg-zp-elevated flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {!data ? (
            <div className="space-y-5" role="status" aria-label="در حال دریافت نرخ‌های بازار">
              <div className="h-14 w-2/3 max-w-md rounded-xl zp-skeleton" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-44 rounded-2xl zp-skeleton" />
                ))}
              </div>
              <div className="h-24 rounded-2xl zp-skeleton" />
              <div className="h-80 rounded-2xl zp-skeleton" />
              {!syncing && (
                <div className="text-center pt-4">
                  <button
                    type="button"
                    onClick={fetchRates}
                    className="h-10 px-5 rounded-xl zp-btn-gold text-xs"
                  >
                    تلاش دوباره برای دریافت نرخ‌ها
                  </button>
                </div>
              )}
            </div>
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeTab === "overview" && (
                <OverviewView
                  allLive={allLive}
                  itemsMap={data.items}
                  analytics={data.analytics}
                  unit={unit}
                  favorites={favorites}
                  flashMap={flashMap}
                  onToggleFavorite={handleToggleFavorite}
                  onInspectAsset={(sym) => setInspectSymbol(sym)}
                  onOpenChart={openChart}
                  onOpenConverter={openConverter}
                  onOpenAlert={openAlert}
                  onNavigate={setActiveTab}
                />
              )}
              {activeTab === "forex" && (
                <ForexView
                  items={forexLive}
                  unit={unit}
                  favorites={favorites}
                  flashMap={flashMap}
                  onToggleFavorite={handleToggleFavorite}
                  onInspectAsset={(sym) => setInspectSymbol(sym)}
                  onSelectConverter={openConverter}
                  onOpenAlertModal={openAlert}
                />
              )}
              {activeTab === "gold" && (
                <GoldView
                  goldItems={goldLive}
                  coinItems={coinLive}
                  fundItems={fundLive}
                  unit={unit}
                  flashMap={flashMap}
                  onInspectAsset={(sym) => setInspectSymbol(sym)}
                  onOpenAlertModal={openAlert}
                  onSelectConverter={openConverter}
                />
              )}
              {activeTab === "technical" && (
                <TechnicalView
                  allLive={allLive}
                  unit={unit}
                  initialSymbol={technicalSymbol}
                  onInspectAsset={(sym) => setInspectSymbol(sym)}
                  onOpenAlert={openAlert}
                />
              )}
              {activeTab === "tools" && (
                <ToolsView
                  allLive={allLive}
                  unit={unit}
                  initialSymbol={converterSymbol}
                  onOpenAlertModal={openAlert}
                />
              )}
            </motion.div>
          )}
        </main>

        <MasterFooter />
        <OfflineIndicator />
        <MobileDock activeTab={activeTab} onTabChange={setActiveTab} />

        <CommandPaletteModal
          isOpen={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          items={allLive}
          unit={unit}
          theme={theme}
          onSelectAsset={(sym) => setInspectSymbol(sym)}
          onOpenChart={openChart}
          onNavigate={setActiveTab}
          onToggleUnit={toggleUnit}
          onToggleTheme={toggleTheme}
          onOpenAlerts={() => openAlert()}
        />

        <AssetDetailDrawer
          item={inspectedItem}
          unit={unit}
          isFavorite={inspectedItem ? favorites.includes(inspectedItem.symbol) : false}
          onClose={() => setInspectSymbol(null)}
          onToggleFavorite={handleToggleFavorite}
          onOpenChart={openChart}
          onOpenConverter={openConverter}
          onOpenAlert={openAlert}
        />

        <PriceAlertModal
          isOpen={alertModalOpen}
          onClose={() => setAlertModalOpen(false)}
          items={allLive}
          unit={unit}
          initialSymbol={alertSymbol}
        />
      </div>
    </MotionConfig>
  );
}
