// ProfitOverhang core metric — pure functions, no I/O. Shared by UI and tests.
//
// Definitions (locked 09/12 after independent critique):
// - Cohort: the top holders the Analyst endpoint returns (10 rows), after
//   excluding labeled entities (DEX/LP/CEX/
//   bridge/treasury) and user-excluded wallets.
// - Sell-pressure numerator: sum of POSITIVE unrealized PnL only. Underwater
//   holders are reported separately (bagholder resistance), never netted.
// - Denominators: 24h volume ("days of volume to absorb profits") and
//   quote-side liquidity (~reserve/2 for constant-product pools; total
//   reserve overstates exit capacity ~2x).
// - Coverage: share of cohort holdings (by USD balance) with non-null PnL.
//   The gauge must never present blind math as fact.

export function computeOverhang({ holders, volume24hUsd, reserveUsd, excluded = new Set() }) {
  const cohort = [...holders]
    .filter(h => !h.entity && !excluded.has(h.address) &&
                 Number.isFinite(h.balanceUsd) && h.balanceUsd >= 0)
    .sort((a, b) => b.balanceUsd - a.balanceUsd)
    .slice(0, 10);

  let profitUsd = 0, lossUsd = 0, knownBalance = 0, totalBalance = 0, knownCount = 0;
  for (const h of cohort) {
    totalBalance += h.balanceUsd;
    if (Number.isFinite(h.unrealizedPnlUsd)) {
      knownCount++; knownBalance += h.balanceUsd;
      if (h.unrealizedPnlUsd > 0) profitUsd += h.unrealizedPnlUsd;
      else lossUsd += -h.unrealizedPnlUsd;
    }
  }
  const quoteLiquidityUsd = reserveUsd != null ? reserveUsd / 2 : null;
  const daysOfVolume = volume24hUsd > 0 ? profitUsd / volume24hUsd : null;
  const liquidityMultiple = quoteLiquidityUsd > 0 ? profitUsd / quoteLiquidityUsd : null;
  const coverageByBalance = totalBalance > 0 ? knownBalance / totalBalance : 0;
  const coverageByCount = cohort.length ? knownCount / cohort.length : 0;

  // Risk band: liquidity multiple is the primary scale; days-of-volume is a
  // turnover proxy shown alongside, not mixed into the same thresholds.
  // No valid denominator or <50% PnL coverage by balance => no verdict.
  const band = cohort.length === 0 || knownCount === 0 || liquidityMultiple == null
      ? "no-data"
    : coverageByBalance < 0.5 ? "insufficient-coverage"
    : liquidityMultiple >= 3 ? "severe" : liquidityMultiple >= 1.5 ? "high"
    : liquidityMultiple >= 0.5 ? "elevated" : "low";

  return { cohort, profitUsd, lossUsd, quoteLiquidityUsd, daysOfVolume,
           liquidityMultiple, coverageByBalance, coverageByCount, band,
           excludedEntities: holders.filter(h => h.entity).length,
           excludedManual: excluded.size };
}

export function holderOverlap(a, b) {
  const inB = new Map(b.map(h => [h.address, h]));
  return a.filter(h => inB.has(h.address))
          .map(h => ({ address: h.address, a: h, b: inB.get(h.address) }));
}
