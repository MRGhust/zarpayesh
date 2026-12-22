import { NextRequest, NextResponse } from "next/server";
import {
  HISTORY_RANGES,
  HISTORY_SYMBOLS,
  HistoryPoint,
  HistoryRange,
  parseDailyHistory,
  parseIntradayCandles,
  parseIntradayHistory,
  aggregateHistory,
  computeHistoryStats,
} from "@/lib/history";

interface CacheEntry {
  points: HistoryPoint[];
  expiresAt: number;
}

const MAX_CACHE_ENTRIES = 50;
const INTRADAY_TTL_MS = 60 * 1000;
const DAILY_TTL_MS = 10 * 60 * 1000;

const intradayCache = new Map<string, CacheEntry>();
const dailyCache = new Map<string, CacheEntry>();

function setCache(cache: Map<string, CacheEntry>, key: string, points: HistoryPoint[], ttlMs: number) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { points, expiresAt: Date.now() + ttlMs });
}

const FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Accept-Language": "fa-IR,fa;q=0.9,en-US;q=0.8,en;q=0.7",
};

async function getIntradayPoints(upstreamSymbol: string, now: number): Promise<HistoryPoint[]> {
  const cached = intradayCache.get(upstreamSymbol);
  if (cached && cached.expiresAt > now) {
    return cached.points;
  }

  try {
    const response = await fetch(`https://www.tgju.org/profile/${upstreamSymbol}`, {
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
      headers: {
        ...FETCH_HEADERS,
        Accept: "text/html",
      },
    });
    if (!response.ok) return [];
    const html = await response.text();
    let parsed: HistoryPoint[] = [];
    try {
      const candles = parseIntradayCandles(html, now);
      if (candles.length >= 2) parsed = candles;
    } catch {
      parsed = [];
    }
    if (parsed.length < 2) {
      try {
        parsed = parseIntradayHistory(html, now);
      } catch {
        parsed = [];
      }
    }
    if (parsed.length > 0) {
      setCache(intradayCache, upstreamSymbol, parsed, INTRADAY_TTL_MS);
    }
    return parsed;
  } catch {
    return cached?.points ?? [];
  }
}

async function getDailyPoints(upstreamSymbol: string, now: number): Promise<HistoryPoint[]> {
  const cached = dailyCache.get(upstreamSymbol);
  if (cached && cached.expiresAt > now) {
    return cached.points;
  }

  // IMPORTANT: TGJU summary-table-data returns HTTP 500 when ?length= is appended.
  // Fetch the clean endpoint once and cache parsed points in memory.
  const response = await fetch(
    `https://api.tgju.org/v1/market/indicator/summary-table-data/${upstreamSymbol}`,
    {
      signal: AbortSignal.timeout(12000),
      cache: "no-store",
      headers: {
        ...FETCH_HEADERS,
        Accept: "application/json",
        Referer: "https://www.tgju.org/",
      },
    },
  );
  if (!response.ok) {
    if (cached?.points?.length) return cached.points;
    throw new Error(`History upstream returned ${response.status}`);
  }
  const parsed = parseDailyHistory(await response.json(), now);
  if (parsed.length > 0) {
    setCache(dailyCache, upstreamSymbol, parsed, DAILY_TTL_MS);
  }
  return parsed;
}

export async function GET(request: NextRequest) {
  const symbol = request.nextUrl.searchParams.get("symbol") || "price_dollar_rl";
  const range = request.nextUrl.searchParams.get("range") || "1W";

  if (!HISTORY_SYMBOLS.has(symbol) || !Object.hasOwn(HISTORY_RANGES, range)) {
    return NextResponse.json(
      { error: "نماد یا بازه نامعتبر است." },
      { status: 400 },
    );
  }

  // Parsian 1g ingot tracks 18k gold on TGJU
  const upstreamSymbol = symbol === "parsian1g" ? "geram18" : symbol;
  const days = HISTORY_RANGES[range as HistoryRange];
  const intraday = days <= 1;
  const now = Date.now();

  try {
    let resolution: "intraday" | "daily" = intraday ? "intraday" : "daily";
    let filtered: HistoryPoint[] = [];

    if (intraday) {
      const parsed = await getIntradayPoints(upstreamSymbol, now);
      filtered = parsed.filter((p) => p.at >= now - days * 86400000);
      if (filtered.length < 2 && parsed.length >= 2) {
        const latestAt = parsed[parsed.length - 1].at;
        filtered = parsed.filter((p) => p.at >= latestAt - days * 86400000);
        if (filtered.length < 2) {
          filtered = parsed.slice(-Math.min(parsed.length, 30));
        }
      }
    }

    if (!intraday || filtered.length < 2) {
      const fallbackDays = Math.max(days, 7);
      const dailyParsed = await getDailyPoints(upstreamSymbol, now);
      if (range === "ALL") {
        filtered = dailyParsed;
      } else {
        let dailyFiltered = dailyParsed.filter(
          (p) => p.at >= now - fallbackDays * 86400000,
        );
        if (dailyFiltered.length < 2 && dailyParsed.length >= 2) {
          const latestAt = dailyParsed[dailyParsed.length - 1].at;
          dailyFiltered = dailyParsed.filter(
            (p) => p.at >= latestAt - fallbackDays * 86400000,
          );
          if (dailyFiltered.length < 2) {
            dailyFiltered = dailyParsed.slice(-Math.min(dailyParsed.length, 14));
          }
        }
        filtered = dailyFiltered;
      }
      resolution = "daily";
    }

    const points = aggregateHistory(filtered);
    const stats = computeHistoryStats(points);
    const isUsd = symbol === "ons" || symbol === "silver";

    return NextResponse.json(
      {
        symbol,
        range,
        source: "tgju",
        resolution,
        unit: isUsd ? "usd" : "rial",
        fetchedAt: new Date(now).toISOString(),
        points,
        stats,
      },
      {
        headers: {
          "Cache-Control": `public, s-maxage=${intraday ? 60 : 300}, stale-while-revalidate=60`,
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: "تاریخچهٔ منبع در دسترس نیست؛ دوباره تلاش کنید." },
      { status: 502 },
    );
  }
}
