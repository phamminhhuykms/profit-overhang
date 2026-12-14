# ProfitOverhang

**How much unrealized profit sits on top of a Solana token — versus the
volume and quote-side liquidity that would have to absorb it if holders sell?**

Built for the CoinGecko × Superteam **Long Tail Hackathon** (Trading track).
Paste any Solana mint, compare two tokens side by side, and see the
sell-pressure overhang with every number traceable to its source holder row.

## What it shows
- **Overhang multiple** — top holders' positive unrealized PnL ÷ quote-side
  pool liquidity (≈ reserve/2), with a risk gauge (low / elevated / high / severe).
- **Days of volume** — the same profit ÷ 24h volume.
- **PnL coverage badge** — no band or multiple is shown below 50% coverage; blind math
  is never presented as fact. Underwater holders are reported separately,
  never netted against profit.
- **Holder table** — balance, unrealized PnL, Solscan link, one-click exclude.
- **Holder overlap** — wallets in both tokens' top holders (rotation signal).
- **Snapshot chips** — one click loads a token that was trending when the
  holder snapshot was captured (date shown on the chip row); holder PnL then
  loads live through the proxy when available.
- Shareable URLs (`?a=<mint>&b=<mint>`).

## Screenshots
Live app, real CoinGecko Analyst data (captured 13/12/2026):

![Severe vs low overhang, side by side](docs/screenshots/1-severe-vs-low.png)
![Holder tables and holder-overlap panel](docs/screenshots/2-holder-tables-overlap.png)
![Methodology section](docs/screenshots/3-methodology.png)

## Run locally
    node server.mjs            # http://localhost:8787
    CG_API_KEY=<your key> node server.mjs   # live Analyst holder PnL

Without a key the app still runs: price/volume/reserve are live from
GeckoTerminal, and holder PnL falls back to a timestamped snapshot
(`snapshot.json`, captured from the Analyst API) or clearly-labeled demo rows.

## Deploy
Static page + one proxy function. Production runs on Vercel
(`api/cg.mjs` + `vercel.json` rewrite, env `CG_API_KEY` set in the Vercel
dashboard): https://profit-overhang-muse-8469.vercel.app/ . The Vercel
project is not linked to GitHub, so pushing this repo does **not** redeploy —
deploy manually and verify on the live URL. A Netlify variant
(`netlify.toml` + `netlify/functions/cg.mjs`) is kept as fallback, and
`node build.mjs` bundles a single self-contained `dist/index.html` for
snapshot-only hosting.

## How CoinGecko API is used
- `GET /onchain/networks/solana/tokens/{mint}/top_holders?include_pnl_details=true`
  (Analyst) — top-10 holders with per-wallet unrealized/realized PnL, called
  through a same-origin proxy so the key never reaches the browser; 5-min cache.
- GeckoTerminal public API — live price, 24h volume, pool reserve.
- Coverage measured on live trending tokens 09/12/2026: non-null PnL for
  9/10, 8/10 and 7/10 of top holders.

## How Solana is used
Solana mainnet mints are the input; holder wallets link to Solscan; the
overlap panel surfaces wallets holding both compared tokens. No program
deployment — the onchain data itself is the product.

Data by CoinGecko / GeckoTerminal. Not financial advice.
