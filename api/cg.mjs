// CoinGecko Analyst proxy (Vercel): key only in env CG_API_KEY, never browser.
const cache = new Map();
export default async function handler(req, res) {
  const key = process.env.CG_API_KEY;
  if (!key) return res.status(501).json({ error: "CG_API_KEY not configured" });
  const url = new URL(req.url, "http://x");
  const path = url.searchParams.get("path") || "";
  if (!/^onchain\/networks\/solana\/tokens\/[A-Za-z0-9]+\/top_holders$/.test(path))
    return res.status(403).json({ error: "path not allowed" });
  url.searchParams.delete("path");
  const target = "https://pro-api.coingecko.com/api/v3/" + path + "?" + url.searchParams;
  const hit = cache.get(target);
  if (hit && Date.now() - hit.at < 300000)
    return res.status(200).setHeader("content-type", "application/json").send(hit.body);
  const r = await fetch(target, { headers: { "x-cg-pro-api-key": key, accept: "application/json" } });
  const body = await r.text();
  if (r.ok) cache.set(target, { at: Date.now(), body });
  return res.status(r.status).setHeader("content-type", "application/json").send(body);
}
