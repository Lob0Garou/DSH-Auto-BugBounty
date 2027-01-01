import { readFileSync } from "node:fs";
const art = readFileSync("runs/mcp.klaviyo.com.artifact.md","utf8");
const auth = art.slice(art.indexOf("## Authorization"), art.indexOf("## Observed"));
const L = auth.split("\n").filter(l => l.trim() && l !== "```" && !l.startsWith("## "));
async function call(label, text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(24), String(c?.finish_reason).padEnd(16), (c?.message?.content||"").length);
}
console.log(L.map((l,i)=>`${i}: ${l.slice(0,70)}`).join("\n"));
await call("program+bounty", L.slice(1,3).join("\n"));
await call("bounty sozinho", L[2]);
await call("asset+bounty compacto", `${L[0]}\nbounty ${L[2].replace("bounty: ","")}`);
