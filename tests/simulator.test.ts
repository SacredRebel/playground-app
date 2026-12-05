import {describe, it, expect} from 'vitest';
import {lastPrice, series, triggered} from '../src/components/wallet/simulator';

describe('trading simulator', () => {
  it('is deterministic, so it cannot pass for a market feed', () => {
    expect(series('BTC', 3)).toEqual(series('BTC', 3));
    expect(series('BTC', 3)).toHaveLength(24);
  });
  it('triggers an alert only on the side it asks for', () => {
    const price = lastPrice('ETH', 0);
    const alerts = [
      {id: 'a', symbol: 'ETH', direction: 'above' as const, price: price - 1},
      {id: 'b', symbol: 'ETH', direction: 'above' as const, price: price + 1},
      {id: 'c', symbol: 'ETH', direction: 'below' as const, price: price + 1},
    ];
    expect(triggered(alerts, 0).map(a => a.id)).toEqual(['a', 'c']);
  });
});
