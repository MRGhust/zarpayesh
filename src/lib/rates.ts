import * as cheerio from "cheerio";
import type {
  MarketAnalytics,
  MarketDataResponse,
  MarketItem,
  MarketTick,
} from "@/types/market";
import {
  INITIAL_COIN_ITEMS,
  INITIAL_FOREX_ITEMS,
  INITIAL_FUND_ITEMS,
  INITIAL_GOLD_ITEMS,
  INITIAL_MACRO,
} from "@/data/mockFallback";

let cachedResponse: {
  data: MarketDataResponse;
  expiresAt: number;
} | null = null;

const CACHE_TTL_MS = 20 * 1000;
const TROY_OUNCE_GRAMS = 31.1034768;

function normalizeNumber(str: string): number {
  if (!str) return 0;
  const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  const arabicDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  let clean = str.trim();
  for (let i = 0; i < 10; i++) {
    clean = clean.replace(new RegExp(persianDigits[i], "g"), i.toString());
    clean = clean.replace(new RegExp(arabicDigits[i], "g"), i.toString());
  }
  clean = clean.replace(/,/g, "").replace(/[^\d.-]/g, "");
  const num = parseFloat(clean);
  return isNaN(num) ? 0 : num;
}

function parseTooltipMeta(rawTitle: string | undefined): {
  ticks: MarketTick[];
  openTodayRial?: number;
} {
  if (!rawTitle || !rawTitle.includes("tooltip-row")) {
    return { ticks: [] };
  }
  const ticks: MarketTick[] = [];
  const rowMatches = rawTitle.match(
    /<div class=['"]tooltip-row['"]>[\s\S]*?<\/div>/g,
  );
  if (rowMatches) {
    for (const block of rowMatches.slice(0, 4)) {
      const txtMatch = /tooltip-row-txt['"]>([^<]+)</.exec(block);
      if (!txtMatch) continue;
      const parts = txtMatch[1].trim().split("در");
      const priceRial = normalizeNumber(parts[0] || "");
      const time = (parts[1] || "").trim();
      if (priceRial <= 0) continue;

      const changeMatch = /tooltip-row-change['"]>([\s\S]*?)<\/span>\s*<\/span>/.exec(
        block,
      );
      const changeText = changeMatch
        ? changeMatch[1].replace(/<[^>]+>/g, "").trim()
        : undefined;
      const dir = block.includes("type high")
        ? "up"
        : block.includes("type low")
          ? "down"
          : "flat";
      ticks.push({ priceRial, time: time || "—", changeText, dir });
    }
  }
  const openMatch = /اولین نرخ امروز:\s*([\d,۰-۹٠-٩.]+)/.exec(rawTitle);
  const openNum = openMatch ? normalizeNumber(openMatch[1]) : 0;
  return {
    ticks,
    openTodayRial: openNum > 0 ? openNum : undefined,
  };
}

export async function fetchLiveTGJU(): Promise<MarketDataResponse> {
  const now = Date.now();
  if (cachedResponse && cachedResponse.expiresAt > now) {
    return cachedResponse.data;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch("https://www.tgju.org/", {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "fa-IR,fa;q=0.9,en-US;q=0.8,en;q=0.7",
        "Cache-Control": "no-cache",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`TGJU returned status: ${res.status}`);
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    const scrapedData: Record<
      string,
      {
        priceRial: number;
        changePercent: number;
        changeRial: number;
        lowRial: number;
        highRial: number;
        time: string;
        openTodayRial?: number;
        recentTicks?: MarketTick[];
        tdCount: number;
      }
    > = {};

    $("tr[data-market-row]").each((_, el) => {
      const row = $(el);
      const symbol = row.attr("data-market-row")?.trim();
      if (!symbol) return;

      const tds = row.find("td");
      const rawPrice =
        row.attr("data-price") ||
        row.find(".nf").first().text() ||
        (tds.length > 0 ? $(tds[0]).text() : "");
      const priceNum = normalizeNumber(rawPrice);
      if (priceNum <= 0) return;

      let changeNum = 0;
      let changePercent = 0;
      let lowNum = 0;
      let highNum = 0;
      let timeStr = "";
      const changeCell = $(tds[1]);
      const changeSign =
        changeCell.find(".low").length > 0 || changeCell.hasClass("low")
          ? -1
          : 1;

      if (tds.length >= 4) {
        const changeText = changeCell.text().trim();
        const pctMatch = changeText.match(/\(([\d.-]+)%\)/);
        if (pctMatch) {
          changePercent = parseFloat(pctMatch[1]);
        }
        changeNum = normalizeNumber(changeText.replace(/\([^)]*\)/, ""));
        lowNum = normalizeNumber($(tds[2]).text());
        highNum = normalizeNumber($(tds[3]).text());
        if (tds.length >= 5) {
          timeStr = $(tds[4]).text().trim() || timeStr;
        }
      }

      const tooltip = parseTooltipMeta(row.attr("data-title"));
      const existing = scrapedData[symbol];
      if (
        existing &&
        existing.tdCount >= tds.length &&
        (existing.recentTicks?.length ?? 0) >= tooltip.ticks.length
      ) {
        return;
      }

      scrapedData[symbol] = {
        priceRial: priceNum,
        changePercent: changeSign * Math.abs(changePercent || 0),
        changeRial: changeSign * Math.abs(changeNum || 0),
        lowRial: lowNum > 0 ? lowNum : priceNum,
        highRial: highNum > 0 ? highNum : priceNum,
        time: timeStr,
        openTodayRial: tooltip.openTodayRial ?? existing?.openTodayRial,
        recentTicks:
          tooltip.ticks.length > 0 ? tooltip.ticks : existing?.recentTicks,
        tdCount: tds.length,
      };
    });

    if (Object.keys(scrapedData).length === 0) {
      throw new Error("TGJU returned no usable market rows");
    }

    const observedAt = new Date().toISOString();
    const observedSymbols = new Set(Object.keys(scrapedData));

    // Estimated cross-rate for UAH only when missing from TGJU table
    const dollarScraped = scrapedData["price_dollar_rl"];
    const dollarToman = dollarScraped
      ? Math.round(dollarScraped.priceRial / 10)
      : 263900;

    if (!scrapedData["price_uah"]) {
      const uahToman = Math.round(dollarToman / 48.42);
      scrapedData["price_uah"] = {
        priceRial: uahToman * 10,
        changePercent: dollarScraped ? dollarScraped.changePercent * 0.8 : 0,
        changeRial: Math.round(uahToman * 0.0168) * 10,
        lowRial: Math.round(uahToman * 0.985) * 10,
        highRial: Math.round(uahToman * 1.015) * 10,
        time: dollarScraped ? dollarScraped.time : "—",
        tdCount: 5,
      };
    }

    const updateItem = (item: MarketItem): MarketItem => {
      const scraped = scrapedData[item.symbol];
      if (!scraped) {
        const prev = cachedResponse?.data?.items?.[item.symbol];
        if (
          prev?.dataQuality === "live" &&
          prev.observedAt &&
          Number.isFinite(Date.parse(prev.observedAt)) &&
          now - Date.parse(prev.observedAt) <= 120000
        ) {
          return { ...prev };
        }
        return {
          ...item,
          dataQuality: "sample",
          observedAt: undefined,
          sparkline: undefined,
          buyPriceRial: undefined,
          buyPriceToman: undefined,
        };
      }

      const isUsd =
        item.symbol === "ons" ||
        item.symbol === "silver" ||
        item.unitType === "usd";
      const priceRial = scraped.priceRial;
      const priceToman = isUsd ? priceRial : Math.round(priceRial / 10);
      const lowRial = scraped.lowRial;
      const lowToman = isUsd ? lowRial : Math.round(lowRial / 10);
      const highRial = scraped.highRial;
      const highToman = isUsd ? highRial : Math.round(highRial / 10);
      const openTodayRial = scraped.openTodayRial;
      const openTodayToman =
        openTodayRial !== undefined
          ? isUsd
            ? openTodayRial
            : Math.round(openTodayRial / 10)
          : undefined;

      return {
        ...item,
        unitType: isUsd ? "usd" : "irr",
        dataQuality: observedSymbols.has(item.symbol) ? "live" : "estimated",
        observedAt,
        priceRial,
        priceToman,
        openTodayRial,
        openTodayToman,
        recentTicks: scraped.recentTicks,
        sparkline: undefined,
        buyPriceRial: undefined,
        buyPriceToman: undefined,
        sellPriceRial: isUsd ? undefined : priceRial,
        sellPriceToman: isUsd ? undefined : priceToman,
        changeRial: scraped.changeRial,
        changePercent: scraped.changePercent,
        lowRial,
        lowToman,
        highRial,
        highToman,
        updatedAt: scraped.time || "نامشخص",
      };
    };

    const updatedForex = INITIAL_FOREX_ITEMS.map(updateItem);
    const updatedGold = INITIAL_GOLD_ITEMS.map(updateItem);
    const updatedFunds = INITIAL_FUND_ITEMS.map(updateItem);

    // Intrinsic value & coin bubbles calculated strictly from live 18K gold
    const gold18Item = updatedGold.find((g) => g.symbol === "geram18");
    const hasLiveGold18 = gold18Item?.dataQuality === "live" && gold18Item.priceToman > 0;
    const gold24TomanPerGram = hasLiveGold18 ? gold18Item.priceToman / 0.75 : 0;

    const updatedCoins = INITIAL_COIN_ITEMS.map((coin) => {
      const updated = updateItem(coin);
      if (!hasLiveGold18 || updated.dataQuality !== "live") {
        return {
          ...updated,
          intrinsicValueToman: undefined,
          intrinsicValueRial: undefined,
          bubbleToman: undefined,
          bubbleRial: undefined,
          bubblePercent: undefined,
        };
      }
      const weight = updated.weightGrams || 8.133;
      const karatRatio = (updated.karat || 21.6) / 24;
      const intrinsicToman = Math.round(
        weight * karatRatio * gold24TomanPerGram,
      );
      const intrinsicRial = intrinsicToman * 10;
      const bubbleToman = Math.max(0, updated.priceToman - intrinsicToman);
      const bubbleRial = bubbleToman * 10;
      const bubblePercent =
        updated.priceToman > 0
          ? Math.round((bubbleToman / updated.priceToman) * 1000) / 10
          : 0;

      return {
        ...updated,
        intrinsicValueToman: intrinsicToman,
        intrinsicValueRial: intrinsicRial,
        bubbleToman,
        bubbleRial,
        bubblePercent,
      };
    });

    const allItems = [
      ...updatedForex,
      ...updatedGold,
      ...updatedCoins,
      ...updatedFunds,
    ];
    const itemsMap: Record<string, MarketItem> = {};
    allItems.forEach((it) => {
      itemsMap[it.symbol] = it;
      itemsMap[it.id] = it;
    });

    // Strict live analytics — zero fabricated values
    const liveItems = allItems.filter((i) => i.dataQuality === "live");
    const dollarItem = itemsMap["price_dollar_rl"];
    const usdtItem = itemsMap["crypto-tether-irr"];
    const onsItem = itemsMap["ons"];
    const silverOnsItem = itemsMap["silver"];
    const sanaUsd = scrapedData["sana_sell_usd"];
    const nimaUsd = scrapedData["nima_sell_usd"];

    const impliedGoldDollarToman =
      hasLiveGold18 && onsItem?.dataQuality === "live" && onsItem.priceRial > 0
        ? Math.round((gold24TomanPerGram * TROY_OUNCE_GRAMS) / onsItem.priceRial)
        : undefined;

    const impliedGoldSpreadPercent =
      impliedGoldDollarToman !== undefined &&
      dollarItem?.dataQuality === "live" &&
      dollarItem.priceToman > 0
        ? Math.round(
            ((impliedGoldDollarToman - dollarItem.priceToman) /
              dollarItem.priceToman) *
              1000,
          ) / 10
        : undefined;

    const tetherSpreadToman =
      usdtItem?.dataQuality === "live" && dollarItem?.dataQuality === "live"
        ? usdtItem.priceToman - dollarItem.priceToman
        : undefined;

    const tetherSpreadPercent =
      tetherSpreadToman !== undefined &&
      dollarItem?.dataQuality === "live" &&
      dollarItem.priceToman > 0
        ? Math.round((tetherSpreadToman / dollarItem.priceToman) * 1000) / 10
        : undefined;

    const goldSilverRatio =
      onsItem?.dataQuality === "live" &&
      silverOnsItem?.dataQuality === "live" &&
      silverOnsItem.priceRial > 0
        ? Math.round((onsItem.priceRial / silverOnsItem.priceRial) * 100) / 100
        : undefined;

    let advancers = 0;
    let decliners = 0;
    let unchanged = 0;
    for (const item of liveItems) {
      if (item.changePercent > 0.001) advancers++;
      else if (item.changePercent < -0.001) decliners++;
      else unchanged++;
    }

    const analytics: MarketAnalytics = {
      impliedGoldDollarToman,
      impliedGoldSpreadPercent,
      tetherSpreadToman,
      tetherSpreadPercent,
      goldSilverRatio,
      officialSanaUsdToman: sanaUsd ? Math.round(sanaUsd.priceRial / 10) : undefined,
      officialNimaUsdToman: nimaUsd ? Math.round(nimaUsd.priceRial / 10) : undefined,
      advancers,
      decliners,
      unchanged,
      liveCount: liveItems.length,
    };

    const currentDollarToman =
      dollarItem?.dataQuality === "live" ? dollarItem.priceToman : 0;
    const realSana = analytics.officialSanaUsdToman ?? 0;
    const realNima = analytics.officialNimaUsdToman ?? 0;
    const spreadToman =
      currentDollarToman > 0 && realNima > 0
        ? currentDollarToman - realNima
        : 0;
    const spreadPct =
      spreadToman > 0 && currentDollarToman > 0
        ? Math.round((spreadToman / currentDollarToman) * 1000) / 10
        : 0;

    const response: MarketDataResponse = {
      timestamp: new Date().toISOString(),
      source: "tgju",
      items: itemsMap,
      forexList: updatedForex,
      goldList: updatedGold,
      coinList: updatedCoins,
      fundList: updatedFunds,
      analytics,
      macro: {
        dailyVolatilityPercent:
          dollarItem?.dataQuality === "live" ? dollarItem.changePercent : 0,
        estimatedVolumeUsd: "",
        sanaAverageToman: realSana,
        nimaAverageToman: realNima,
        nimaFreeSpreadPercent: spreadPct,
        nimaFreeSpreadToman: spreadToman,
        fearGreedScore: 0,
        marketStatus: "open",
      },
    };

    cachedResponse = {
      data: response,
      expiresAt: now + CACHE_TTL_MS,
    };

    return response;
  } catch (error) {
    console.warn("[Rates] Fetch from tgju.org failed:", error);
    if (cachedResponse) {
      return { ...cachedResponse.data, source: "cache" };
    }
    const sampleItems = [
      ...INITIAL_FOREX_ITEMS,
      ...INITIAL_GOLD_ITEMS,
      ...INITIAL_COIN_ITEMS,
      ...INITIAL_FUND_ITEMS,
    ].map((item) => ({
      ...item,
      dataQuality: "sample" as const,
      observedAt: undefined,
      sparkline: undefined,
      buyPriceRial: undefined,
      buyPriceToman: undefined,
    }));

    return {
      timestamp: new Date().toISOString(),
      source: "fallback",
      items: sampleItems.reduce(
        (acc, sample) => ({
          ...acc,
          [sample.symbol]: sample,
          [sample.id]: sample,
        }),
        {},
      ),
      forexList: INITIAL_FOREX_ITEMS.map((item) => ({
        ...item,
        dataQuality: "sample" as const,
        observedAt: undefined,
      })),
      goldList: INITIAL_GOLD_ITEMS.map((item) => ({
        ...item,
        dataQuality: "sample" as const,
        observedAt: undefined,
      })),
      coinList: INITIAL_COIN_ITEMS.map((item) => ({
        ...item,
        dataQuality: "sample" as const,
        observedAt: undefined,
      })),
      fundList: INITIAL_FUND_ITEMS.map((item) => ({
        ...item,
        dataQuality: "sample" as const,
        observedAt: undefined,
      })),
      macro: INITIAL_MACRO,
    };
  }
}
