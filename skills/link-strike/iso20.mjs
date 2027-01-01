import { readFileSync } from "node:fs";
const t = readFileSync("runs/mcp.klaviyo.com.artifact.md","utf8");
const surt = t.slice(0, t.indexOf("## Authorization"));
let ok = 0;
for (let i = 1; i <= 6; i++) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:surt}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  const f = c?.finish_reason ?? "err";
  if (f === "stop") ok++;
  console.log(`#${i}`, String(f).padEnd(15), (c?.message?.content||"").length);
}
console.log(`taxa: ${ok}/6`);
