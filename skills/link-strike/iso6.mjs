import { readFileSync } from "node:fs";
const persona = readFileSync("C:/Users/Yuri/.dsh/skills/neon-hunt/neon-v3.md","utf8");
const art = readFileSync("runs/mcp.klaviyo.com.artifact.md","utf8");
async function call(label, msgs) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages: msgs })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(24), String(c?.finish_reason).padEnd(16), (c?.message?.content||"").length);
}
await call("art only", [{role:"user",content:art}]);
await call("art + /triage", [{role:"user",content:art+"\n\n/triage\n"}]);
await call("persona + art sem pedido", [{role:"system",content:persona},{role:"user",content:art.split("## Request")[0]}]);
await call("persona + so surface", [{role:"system",content:persona},{role:"user",content:art.slice(art.indexOf("## Observed"), art.indexOf("## Request"))}]);
