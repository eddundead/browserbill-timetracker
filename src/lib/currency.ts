const SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  RUB: '₽',
  UAH: '₴',
  PLN: 'zł',
  INR: '₹',
  JPY: '¥',
  CNY: '¥',
  AUD: 'A$',
  CAD: 'C$',
};

export function formatMoney(amount: number, currency: string): string {
  const symbol = SYMBOLS[currency] ?? currency + ' ';
  const rounded = Math.round(amount * 100) / 100;
  return `${symbol}${rounded.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function calcRevenue(durationMs: number, hourlyRate: number): number {
  return (durationMs / 3_600_000) * hourlyRate;
}
