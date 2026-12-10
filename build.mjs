// Bundle app into one self-contained index.html for Netlify digest deploy.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const strip = f => readFileSync(f,"utf8").replace(/^export /gm,"");
let html = readFileSync("index.html","utf8");
const snap = readFileSync("snapshot.json","utf8");
let adapters = strip("adapters.js").replace(
  'const snap = await (await fetch("./snapshot.json")).json();',
  'const snap = window.__SNAPSHOT__;');
let main = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
  .replace(/^import .*$/gm,"")
  .replace('fetch("./snapshot.json").then(r=>r.json()).then(snap=>{',
           'Promise.resolve(window.__SNAPSHOT__).then(snap=>{');
html = html.replace(/<script type="module">[\s\S]*?<\/script>/,
  `<script>window.__SNAPSHOT__=${snap};</script>\n<script>\n${strip("core.js")}\n${adapters}\n${strip("fixtures.js")}\n${main}\n</script>`);
mkdirSync("dist",{recursive:true}); writeFileSync("dist/index.html",html);
console.log("dist/index.html",html.length,"bytes");
