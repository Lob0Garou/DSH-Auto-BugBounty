import { readFileSync } from "node:fs";
const art = readFileSync("runs/mcp.klaviyo.com.artifact.md","utf8");
const wk = art.match(/`\/\.well-known[^`]*`[^\n]*/)?.[0] || "";
async function call(label, text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(20), String(c?.finish_reason).padEnd(16), (c?.message?.content||"").length);
}
console.log("wk len:", wk.length);
await call("só well-known", wk.slice(0,700));
await call("só authorization", art.slice(art.indexOf("## Authorization"), art.indexOf("## Observed")));
await call("texto curto igual", "target https://mcp.klaviyo.com/ root 404 cloudflare. well-known oauth authorization server responde json.");
await call("json cru", wk.slice(wk.indexOf(":")+2, 500));
