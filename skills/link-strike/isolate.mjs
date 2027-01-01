import { readFileSync } from "node:fs";
const persona = readFileSync("C:/Users/Yuri/.dsh/skills/neon-hunt/neon-v3.md","utf8");
const art = readFileSync("runs/www.klaviyo.com.artifact.md","utf8");
const surf = art.slice(art.indexOf("## Observed surface"));
const auth = art.slice(art.indexOf("## Authorization"), art.indexOf("## Observed surface"));
async function call(label, msgs) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages: msgs })
  });
  const j = await r.json();
  const c = j.choices?.[0];
  console.log(label.padEnd(28), String(c?.finish_reason).padEnd(16), (c?.message?.content||"").length, "chars");
}
await call("persona+hello", [{role:"system",content:persona},{role:"user",content:"hello\n\n/triage\n"}]);
await call("persona+surface only", [{role:"system",content:persona},{role:"user",content:surf+"\n\n/triage\n"}]);
await call("persona+auth only", [{role:"system",content:persona},{role:"user",content:auth+"\n\n/triage\n"}]);
await call("no persona+full", [{role:"user",content:art+"\n\n/triage\n"}]);
await call("persona+full no /triage", [{role:"system",content:persona},{role:"user",content:art}]);
