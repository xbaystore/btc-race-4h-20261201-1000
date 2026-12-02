import { runBars } from './vendor/makefun-bars.ts';
let coreQty = 0n;
let churnQty = 0n;
await runBars({
  onBatch(state, batch) {
    const symbol = state.hello.symbols[0].symbol;
    for (const fill of batch.fills) {
      if (fill.status !== 'filled') continue;
      const id = fill.client_id;
      if (id.startsWith('k')) coreQty = BigInt(fill.qty);
      else if (id.startsWith('b')) churnQty = BigInt(fill.qty);
      else if (id.startsWith('s')) churnQty = 0n;
    }
    if (state.warmingUp) return [];
    const held = state.positions.get(symbol)?.qty ?? 0n;
    const seq = state.seq;
    if (coreQty === 0n && held === 0n) {
      return [{ side: 'buy', client_id: 'k' + seq, symbol, notional_quote_units: 850_000_000n, max_slippage_bps: 100 }];
    }
    if (seq % 12 === 0 && churnQty === 0n && state.cash >= 110_000_000n) {
      return [{ side: 'buy', client_id: 'b' + seq, symbol, notional_quote_units: 100_000_000n, max_slippage_bps: 100 }];
    }
    if (seq % 12 === 6 && churnQty > 0n) {
      return [{ side: 'sell', client_id: 's' + seq, symbol, qty: churnQty, max_slippage_bps: 100 }];
    }
    return [];
  },
});
