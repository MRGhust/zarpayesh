export interface HistoryPoint {
  at: number;
  price: number;
  open?: number;
  high?: number;
  low?: number;
}

export interface HistoryStats {
  open: number;
  close: number;
  high: number;
  low: number;
  highAt: number;
  lowAt: number;
  average: number;
  change: number;
  changePercent: number;
  volatilityPercent: number;
}

export const HISTORY_RANGES = {
  "1H": 1 / 24,
  "1D": 1,
  "1W": 7,
  "1M": 30,
  "3M": 90,
  "6M": 180,
  "1Y": 365,
  "3Y": 1095,
  ALL: 36500,
} as const;

export type HistoryRange = keyof typeof HISTORY_RANGES;

export const HISTORY_SYMBOLS = new Set([
  // Forex & Tether
  "price_dollar_rl",
  "crypto-tether-irr",
  "price_eur",
  "price_aed",
  "price_gbp",
  "price_try",
  "price_cad",
  "price_aud",
  "price_chf",
  "price_cny",
  "price_jpy",
  "price_sar",
  "price_kwd",
  "price_omr",
  "price_qar",
  "price_iqd",
  "price_afn",
  "price_azn",
  "price_gel",
  "price_rub",
  "price_inr",
  "price_uah",
  // Gold & Silver
  "ons",
  "geram18",
  "geram24",
  "mesghal",
  "gold_futures",
  "gold_mini_size",
  "silver_999",
  "silver",
  // Coins
  "sekee",
  "sekeb",
  "nim",
  "rob",
  "gerami",
  "parsian1g",
  // Gold ETFs
  "ime_fund_ayar",
  "ime_fund_kahroba",
  "ime_fund_zar",
  "ime_fund_gohar",
]);

function number(value: unknown): number {
  return typeof value === "number"
    ? value
    : Number(String(value).replace(/[,٬]/g, ""));
}

export function parseDailyHistory(
  input: unknown,
  now = Date.now(),
): HistoryPoint[] {
  const rows = (input as { data?: unknown })?.data;
  if (!Array.isArray(rows)) throw new Error("Invalid history response");
  return cleanHistory(
    rows.flatMap((row) => {
      if (
        !Array.isArray(row) ||
        typeof row[6] !== "string" ||
        !/^\d{4}\/\d{2}\/\d{2}$/.test(row[6])
      )
        return [];
      const point = {
        at: Date.parse(`${row[6].replaceAll("/", "-")}T00:00:00+03:30`),
        open: number(row[0]),
        low: number(row[1]),
        high: number(row[2]),
        price: number(row[3]),
      };
      return [point.open, point.low, point.high].every(
        (v) => Number.isFinite(v) && v > 0,
      ) &&
        point.high >= Math.max(point.open, point.price, point.low) &&
        point.low <= Math.min(point.open, point.price)
        ? [point]
        : [];
    }),
    now,
  );
}

export function parseIntradayHistory(
  html: string,
  now = Date.now(),
): HistoryPoint[] {
  // Parse only the published JSON numeric array; never execute source JavaScript.
  const match =
    /"#ChartBlock-0"\)[\s\S]{0,160}?chartData:\s*(\[[^\r\n]*\])/.exec(html);
  if (!match) throw new Error("Intraday chart is unavailable");
  const rows = JSON.parse(match[1]);
  if (!Array.isArray(rows)) throw new Error("Invalid intraday chart");
  return cleanHistory(
    rows
      .filter((r) => Array.isArray(r) && r.length === 2)
      .map((r) => ({ at: number(r[0]), price: number(r[1]) })),
    now,
  );
}

export function parseIntradayCandles(
  html: string,
  now = Date.now(),
): HistoryPoint[] {
  const match =
    /"#ChartBlock-1"\)[\s\S]{0,160}?chartData:\s*(\[[^\r\n]*\])/.exec(html);
  if (!match) return [];
  const rows = JSON.parse(match[1]);
  if (!Array.isArray(rows)) return [];
  return cleanHistory(
    rows.flatMap((r) => {
      if (!Array.isArray(r) || r.length < 5) return [];
      const at = number(r[0]);
      const open = number(r[1]);
      const high = number(r[2]);
      const low = number(r[3]);
      const close = number(r[4]);
      if (
        ![at, open, high, low, close].every((v) => Number.isFinite(v) && v > 0)
      )
        return [];
      return [
        {
          at,
          open,
          high: Math.max(high, open, close),
          low: Math.min(low, open, close),
          price: close,
        },
      ];
    }),
    now,
  );
}

export function cleanHistory(
  points: HistoryPoint[],
  now: number,
): HistoryPoint[] {
  const unique = new Map<number, HistoryPoint>();
  for (const p of points)
    if (
      Number.isFinite(p.at) &&
      p.at > 0 &&
      p.at <= now + 30000 &&
      Number.isFinite(p.price) &&
      p.price > 0
    )
      unique.set(p.at, p);
  return [...unique.values()].sort((a, b) => a.at - b.at);
}

// Keep actual OHLC extremes when aggregating; never interpolate invented prices.
export function aggregateHistory(
  points: HistoryPoint[],
  maxPoints = 300,
): HistoryPoint[] {
  if (points.length <= maxPoints) return points;
  const span = Math.max(
    1,
    Math.ceil((points.at(-1)!.at - points[0].at + 1) / maxPoints),
  );
  const buckets = new Map<number, HistoryPoint>();
  for (const p of points) {
    const key = Math.floor((p.at - points[0].at) / span),
      old = buckets.get(key);
    buckets.set(key, {
      at: p.at,
      price: p.price,
      open: old?.open ?? p.open ?? p.price,
      high: Math.max(old?.high ?? p.price, p.high ?? p.price),
      low: Math.min(old?.low ?? p.price, p.low ?? p.price),
    });
  }
  return [...buckets.values()];
}

export function computeHistoryStats(
  points: HistoryPoint[],
): HistoryStats | null {
  if (points.length < 2) return null;
  const first = points[0];
  const last = points[points.length - 1];
  const open = first.open ?? first.price;
  const close = last.price;
  let high = -Infinity;
  let low = Infinity;
  let highAt = first.at;
  let lowAt = first.at;
  let sum = 0;

  for (const p of points) {
    const ph = p.high ?? p.price;
    const pl = p.low ?? p.price;
    if (ph >= high) {
      high = ph;
      highAt = p.at;
    }
    if (pl <= low) {
      low = pl;
      lowAt = p.at;
    }
    sum += p.price;
  }

  const average = sum / points.length;
  const change = close - open;
  const changePercent = open > 0 ? (change / open) * 100 : 0;
  const volatilityPercent = low > 0 ? ((high - low) / low) * 100 : 0;

  return {
    open,
    close,
    high,
    low,
    highAt,
    lowAt,
    average,
    change,
    changePercent,
    volatilityPercent,
  };
}

export function computeRSI(points: HistoryPoint[], period = 14): (number | null)[] {
  const result: (number | null)[] = new Array(points.length).fill(null);
  if (points.length < 3) return result;
  const effectivePeriod = Math.min(period, Math.max(2, Math.floor(points.length / 3)));

  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= effectivePeriod; i++) {
    const diff = points[i].price - points[i - 1].price;
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }

  let avgGain = gains / effectivePeriod;
  let avgLoss = losses / effectivePeriod;
  result[effectivePeriod] =
    avgLoss === 0 ? 100 : Math.round((100 - 100 / (1 + avgGain / avgLoss)) * 10) / 10;

  for (let i = effectivePeriod + 1; i < points.length; i++) {
    const diff = points[i].price - points[i - 1].price;
    const gain = diff >= 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (effectivePeriod - 1) + gain) / effectivePeriod;
    avgLoss = (avgLoss * (effectivePeriod - 1) + loss) / effectivePeriod;
    result[i] =
      avgLoss === 0
        ? 100
        : Math.round((100 - 100 / (1 + avgGain / avgLoss)) * 10) / 10;
  }

  return result;
}
