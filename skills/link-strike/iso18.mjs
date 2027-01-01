import { readFileSync } from "node:fs";
const persona = readFileSync("C:/Users/Yuri/.dsh/skills/neon-hunt/neon-v3.md","utf8");
const t = readFileSync("runs/mcp.klaviyo.com.artifact.md","utf8");
const surt = t.slice(0, t.indexOf("## Authorization"));
async function call(label, msgs) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages: msgs })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(28), String(c?.finish_reason ?? "err").padEnd(15), (c?.message?.content||"").length);
}
await call("sem persona", [{role:"user",content:surt}]);
await call("persona completa", [{role:"system",content:persona},{role:"user",content:surt}]);
await call("persona 600 chars", [{role:"system",content:persona.slice(0,600)},{role:"user",content:surt}]);
await call("persona 300 chars", [{role:"system",content:persona.slice(0,300)},{role:"user",content:surt}]);
