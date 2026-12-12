// MarketDataAdapter: one normalized shape, three sources.
// - GeckoTerminal public: price / volume / reserve (live, no key).
// - CoinGecko Analyst via same-origin /api/cg proxy (key stays server-side):
//   top_holders?include_pnl_details=true. Returns null holders until key set.
// - Fixtures: clearly-labeled demo holder rows so the UI/demo works pre-key.
//
// Normalized token: { mint, symbol, name, priceUsd, volume24hUsd, reserveUsd,
//   holders: [{address, balanceUsd, sharePct, unrealizedPnlUsd|null, entity|null}],
//   holdersSource: "coingecko-analyst" | "fixture-demo" | "unavailable" }

const GT = "https://api.geckoterminal.com/api/v2";

export async function fetchTokenPublic(mint) {
  const r = await fetch(`${GT}/networks/solana/tokens/${mint}`,
    { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`GeckoTerminal ${r.status}`);
  const a = (await r.json()).data.attributes;
  const num = v => Number.isFinite(+v) ? +v : 0;
  return { mint, symbol: a.symbol, name: a.name,
           priceUsd: num(a.price_usd), volume24hUsd: num(a.volume_usd?.h24 ?? 0),
           reserveUsd: num(a.total_reserve_in_usd) };
}

export async function fetchHoldersAnalyst(mint) {
  // Proxy injects x-cg-pro-api-key from server env; 501 = key not configured yet.
  const r = await fetch(`/api/cg/onchain/networks/solana/tokens/${mint}/top_holders?include_pnl_details=true`);
  if (r.status === 501) return null;
  if (!r.ok) throw new Error(`CoinGecko top_holders ${r.status}`);
  const d = await r.json();
  // Verified live 09/12/2026: { data: { attributes: { holders: [10 rows] } } }
  // Row: address, amount, percentage, value (USD), label ("LP"|null),
  // unrealized_pnl_usd / realized_pnl_usd / average_buy_price_usd (nullable,
  // null mainly on LP rows). Coverage measured: 7-9 of top 10 non-null.
  const rows = d.data?.attributes?.holders ?? d.data ?? d.holders ?? [];
  const num = v => v == null || !Number.isFinite(+v) ? null : +v;
  return rows.map(h => {
    const a = h.attributes ?? h;
    return { address: a.address ?? a.wallet_address,
             balanceUsd: num(a.value ?? a.balance_usd ?? a.usd_value) ?? 0,
             sharePct: num(a.percentage ?? a.share_pct) ?? 0,
             unrealizedPnlUsd: num(a.unrealized_pnl_usd),
             entity: a.label ?? a.entity_label ?? null };
  }).filter(h => typeof h.address === "string" && h.address.length >= 32);
}

export async function loadToken(mint, fixture) {
  const pub = await fetchTokenPublic(mint).catch(() => null);
  const base = pub ?? { mint, symbol: fixture?.symbol ?? mint.slice(0, 6),
                        name: fixture?.name ?? "Unknown",
                        priceUsd: fixture?.priceUsd ?? 0,
                        volume24hUsd: fixture?.volume24hUsd ?? 0,
                        reserveUsd: fixture?.reserveUsd ?? 0 };
  let holders = null, holdersSource = "unavailable";
  try { holders = await fetchHoldersAnalyst(mint); } catch { holders = null; }
  if (holders?.length) holdersSource = "coingecko-analyst";
  else {
    try { const snap = await (await fetch("./snapshot.json")).json();
      const t = snap.tokens.find(x => x.mint === mint);
      if (t) { holders = t.holders; holdersSource = "snapshot " + snap.capturedAt.slice(0,16).replace("T"," ") + " UTC";
        if (!pub) { base.symbol=t.symbol; base.name=t.name; base.volume24hUsd=t.volume24hUsd; base.reserveUsd=t.reserveUsd; } }
    } catch {}
    if (!holders?.length && fixture) { holders = fixture.holders; holdersSource = "fixture-demo"; }
  }
  return { ...base, holders: holders ?? [], holdersSource,
           publicLive: !!pub };
}
