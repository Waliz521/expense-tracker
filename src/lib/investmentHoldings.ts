/** Manual portfolio holdings shown on the Investments dashboard card. */
export interface InvestmentHolding {
  symbol: string;
  shares: number;
  name?: string;
}

export const INVESTMENT_HOLDINGS: InvestmentHolding[] = [
  { symbol: 'MIIETF', shares: 500, name: 'Meezan Islamic ETF' },
  { symbol: 'HASCOL', shares: 37, name: 'Hascol Petroleum' },
];
