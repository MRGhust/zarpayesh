export type CurrencyUnit = "toman" | "rial";
export type RateRegime = "free" | "sana" | "nima";
export type ViewTab = "overview" | "forex" | "gold" | "technical" | "tools";
export type ThemeMode = "dark" | "light";

export interface MarketTick {
  priceRial: number;
  time: string;
  changeText?: string;
  dir?: "up" | "down" | "flat";
}

export interface MarketItem {
  /** Only live observations may be broadcast by the Telegram bot. */
  dataQuality?: "live" | "estimated" | "sample";
  observedAt?: string;
  id: string;
  symbol: string;
  title: string;
  titleEn: string;
  category:
    | "major"
    | "middle-east"
    | "cis-europe"
    | "east-asia"
    | "gold"
    | "coin"
    | "fund";
  subCategory?: "fiat" | "crypto-irr" | "bullion" | "melted" | "silver" | "etf" | "coin";
  unitType?: "irr" | "usd";
  priceRial: number;
  priceToman: number;
  buyPriceRial?: number;
  buyPriceToman?: number;
  sellPriceRial?: number;
  sellPriceToman?: number;
  openTodayRial?: number;
  openTodayToman?: number;
  changeRial: number;
  changePercent: number;
  lowRial: number;
  lowToman: number;
  highRial: number;
  highToman: number;
  updatedAt: string;
  recentTicks?: MarketTick[];
  sparkline?: number[];
  flagCode?: string;
  bubbleRial?: number;
  bubbleToman?: number;
  bubblePercent?: number;
  intrinsicValueRial?: number;
  intrinsicValueToman?: number;
  weightGrams?: number;
  karat?: number;
}

export interface MarketAnalytics {
  impliedGoldDollarToman?: number;
  impliedGoldSpreadPercent?: number;
  tetherSpreadToman?: number;
  tetherSpreadPercent?: number;
  goldSilverRatio?: number;
  officialSanaUsdToman?: number;
  officialNimaUsdToman?: number;
  advancers: number;
  decliners: number;
  unchanged: number;
  liveCount: number;
}

export interface MarketDataResponse {
  timestamp: string;
  source: "tgju" | "bonbast" | "cache" | "fallback";
  items: Record<string, MarketItem>;
  forexList: MarketItem[];
  goldList: MarketItem[];
  coinList: MarketItem[];
  fundList?: MarketItem[];
  analytics?: MarketAnalytics;
  macro: {
    dailyVolatilityPercent: number;
    estimatedVolumeUsd: string;
    sanaAverageToman: number;
    nimaAverageToman: number;
    nimaFreeSpreadPercent: number;
    nimaFreeSpreadToman: number;
    fearGreedScore: number;
    marketStatus: "open" | "closed";
  };
}
