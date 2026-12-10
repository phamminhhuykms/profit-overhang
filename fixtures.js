// Demo fixtures ONLY — holder rows are synthetic and labeled as such in the UI
// until the CoinGecko Analyst key lands. Token-level numbers are real
// GeckoTerminal values probed 2026-12-08 (see ../probe/probe-results.json).
// Two fixtures share 3 wallet addresses so the overlap panel demos correctly.

const W = n => `DemoWallet${String(n).padStart(2, "0")}xxxxxxxxxxxxxxxxxxxxxxxx`.slice(0, 44);
const row = (n, balanceUsd, pnl, entity = null) =>
  ({ address: W(n), balanceUsd, sharePct: 0, unrealizedPnlUsd: pnl, entity });

export const FIXTURES = {
  // CLAUDIA — high overhang story: early wallets deep in profit, thin quote depth
  "2j5SaS7xy776qCBpyPQbZjyQSAtKiFgrwjfErthnW2ZM": {
    symbol: "CLAUDIA", name: "Claudia", priceUsd: 0.01432,
    volume24hUsd: 1920485, reserveUsd: 368457,
    holders: [
      row(1, 412000, 388000), row(2, 356000, 301000), row(3, 289000, 214000),
      row(4, 201000, 96000), row(5, 164000, null), row(6, 142000, 58000),
      row(7, 118000, -24000), row(8, 99000, 41000), row(9, 87000, null),
      row(10, 76000, 19000), row(11, 64000, -9000), row(12, 52000, 12000),
      row(90, 540000, null, "DEX pool vault"), row(91, 310000, null, "CEX hot wallet"),
    ] },
  // PsyopAnime — rotated base: profits mostly taken, low overhang
  "2nP9yKQNSGQy851iyawDvBkzkK2R2aqKArQCKc2gpump": {
    symbol: "PsyopAnime", name: "PsyopAnime", priceUsd: 0.000517,
    volume24hUsd: 701604, reserveUsd: 84560,
    holders: [
      row(1, 38000, 9000), row(2, 34000, 4200), row(3, 29000, -6100),
      row(21, 27000, 3100), row(22, 24000, null), row(23, 21000, -2800),
      row(24, 18000, 1500), row(25, 15000, 800), row(26, 12000, -1200),
      row(27, 10000, null),
      row(92, 61000, null, "DEX pool vault"),
    ] },
};
export const DEMO_PAIR = Object.keys(FIXTURES);
