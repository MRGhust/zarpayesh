export interface PortfolioHolding {
  id: string;
  symbol: string;
  amount: number;
  avgBuyPriceToman?: number;
  addedAt: string;
}

export const PORTFOLIO_KEY = "zarpayesh.portfolio.v1";

export function readPortfolio(): PortfolioHolding[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(PORTFOLIO_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (h): h is Partial<PortfolioHolding> & { id: string; symbol: string; amount: number } =>
          Boolean(h) &&
          typeof h.id === "string" &&
          typeof h.symbol === "string" &&
          typeof h.amount === "number" &&
          Number.isFinite(h.amount) &&
          h.amount > 0,
      )
      .map((h) => ({
        id: h.id,
        symbol: h.symbol,
        amount: h.amount,
        avgBuyPriceToman:
          typeof h.avgBuyPriceToman === "number" &&
          Number.isFinite(h.avgBuyPriceToman) &&
          h.avgBuyPriceToman > 0
            ? h.avgBuyPriceToman
            : undefined,
        addedAt: typeof h.addedAt === "string" ? h.addedAt : new Date().toISOString(),
      }))
      .slice(0, 50);
  } catch {
    return [];
  }
}

export function savePortfolio(holdings: PortfolioHolding[]) {
  try {
    localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(holdings));
    window.dispatchEvent(new Event("zarpayesh-portfolio"));
  } catch {}
}
