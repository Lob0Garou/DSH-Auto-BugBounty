import { readFileSync } from "node:fs";
const t = readFileSync("runs/mcp.klaviyo.com.artifact.md","utf8");
const surt = t.slice(0, t.indexOf("## Authorization"));
const withAsset = surt.replace("## Observed surface\n```\n", "## Observed surface\n```\nasset: Klaviyo MCP - mcp.klaviyo.com (eligible, exact)\n");
let okA=0, okB=0;
async function call(text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  return c?.finish_reason ?? "err";
}
for (let i=1;i<=4;i++) {
  const a = await call(surt); if (a==="stop") okA++;
  const b = await call(withAsset); if (b==="stop") okB++;
  console.log(`#${i} sem-asset ${a}  com-asset ${b}`);
}
console.log(`taxa sem-asset ${okA}/4 | com-asset ${okB}/4`);
