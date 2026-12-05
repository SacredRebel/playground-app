// The trading simulator's made-up market: deterministic, so it is never mistaken for a feed.
export const assets = [
  {symbol: 'BTC', name: 'Bitcoin', base: 46200},
  {symbol: 'ETH', name: 'Ethereum', base: 3200},
  {symbol: 'ADA', name: 'Cardano', base: 1.25},
  {symbol: 'SOL', name: 'Solana', base: 120},
] as const;
export type Alert = {id: string; symbol: string; direction: 'above' | 'below'; price: number};

const round = (n: number) => Math.round(n * 100) / 100;
export function series(symbol: string, step: number, points = 24) {
  const base = assets.find(a => a.symbol === symbol)?.base ?? 100;
  const seed = [...symbol].reduce((s, c) => s + c.charCodeAt(0), 0);
  return Array.from({length: points}, (_, i) => {
    const x = i + step + seed;
    return {time: `${i}:00`, price: round(base * (1 + 0.03 * Math.sin(x / 3) + 0.015 * Math.sin(x / 1.7)))};
  });
}
export const lastPrice = (symbol: string, step: number) => series(symbol, step)[23].price;
export const triggered = (alerts: Alert[], step: number) =>
  alerts.filter(a => a.direction === 'above' ? lastPrice(a.symbol, step) >= a.price : lastPrice(a.symbol, step) <= a.price);

const KEY = 'playground-sim-alerts';
export function loadAlerts(): Alert[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((a): a is Alert => typeof a?.id === 'string' && typeof a.symbol === 'string' && (a.direction === 'above' || a.direction === 'below') && Number.isFinite(a.price)) : [];
  } catch { return []; }
}
export function saveAlerts(alerts: Alert[]) { try { localStorage.setItem(KEY, JSON.stringify(alerts)); } catch { /* storage blocked: keep them for this visit */ } }
