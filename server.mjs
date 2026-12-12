// Tiny static server + CoinGecko proxy. The Analyst key lives ONLY in the
// server environment (CG_API_KEY) — never shipped to the browser.
// Run: CG_API_KEY=... node server.mjs   (key optional until it arrives)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const PORT = process.env.PORT || 8787;
const KEY = process.env.CG_API_KEY || "";
const cache = new Map(); // url -> {at, body}; 5-min TTL protects rate limits
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname.startsWith("/api/cg/")) {
    if (!KEY) { res.writeHead(501, { "content-type": "application/json" });
      return res.end(JSON.stringify({ error: "CG_API_KEY not configured" })); }
    const path = url.pathname.slice(8);
    if (!/^onchain\/networks\/solana\/tokens\/[1-9A-HJ-NP-Za-km-z]{32,44}\/top_holders$/.test(path)) {
      res.writeHead(403, { "content-type": "application/json" });
      return res.end(JSON.stringify({ error: "path not allowed" })); }
    const target = "https://pro-api.coingecko.com/api/v3/" + path +
      "?include_pnl_details=true";
    const hit = cache.get(target);
    if (hit && Date.now() - hit.at < 300_000) {
      res.writeHead(200, { "content-type": "application/json" }); return res.end(hit.body); }
    const r = await fetch(target, { headers: { "x-cg-pro-api-key": KEY, accept: "application/json" } });
    const body = await r.text();
    if (r.ok) cache.set(target, { at: Date.now(), body });
    res.writeHead(r.status, { "content-type": "application/json" }); return res.end(body);
  }
  const path = normalize(join(".", url.pathname === "/" ? "index.html" : url.pathname));
  try {
    const data = await readFile(path);
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "text/plain" });
    res.end(data);
  } catch { res.writeHead(404); res.end("not found"); }
}).listen(PORT, () => console.log(`ProfitOverhang on :${PORT} (key ${KEY ? "set" : "pending"})`));
