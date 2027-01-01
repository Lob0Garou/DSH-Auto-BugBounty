import { readFileSync } from "node:fs";
const t = readFileSync("runs/mcp.klaviyo.com.artifact.md","utf8");
const surt = t.slice(0, t.indexOf("## Authorization"));
async function call(model) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model, stream:false, messages:[{role:"user",content:surt}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  return `${c?.finish_reason ?? "err"}/${(c?.message?.content||"").length}`;
}
for (const m of ["flash","pro","gemini-4-hydrogen","gemini-4-neon-medium"]) {
  console.log(m.padEnd(22), await call(m));
}
