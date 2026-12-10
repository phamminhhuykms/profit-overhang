// CoinGecko Analyst proxy: key only in Netlify env CG_API_KEY, never browser.
const cache=new Map();
export async function handler(event){
  const key=process.env.CG_API_KEY;
  if(!key) return {statusCode:501,headers:{"content-type":"application/json"},body:JSON.stringify({error:"CG_API_KEY not configured"})};
  const path=event.path.replace(/^.*\/api\/cg\//,"");
  if(!/^onchain\/networks\/solana\/tokens\/[A-Za-z0-9]+\/top_holders$/.test(path))
    return {statusCode:403,body:JSON.stringify({error:"path not allowed"})};
  const target="https://pro-api.coingecko.com/api/v3/"+path+"?"+(event.rawQuery||"");
  const hit=cache.get(target);
  if(hit&&Date.now()-hit.at<300000) return {statusCode:200,headers:{"content-type":"application/json"},body:hit.body};
  const r=await fetch(target,{headers:{"x-cg-pro-api-key":key,accept:"application/json"}});
  const body=await r.text();
  if(r.ok) cache.set(target,{at:Date.now(),body});
  return {statusCode:r.status,headers:{"content-type":"application/json"},body};
}
