import { readFileSync } from "node:fs";
const t = readFileSync("runs/mcp.klaviyo.com.artifact.md","utf8");
const head = t.slice(0, t.indexOf("## Authorization"));
const surface = t.slice(t.indexOf("## Observed"), t.indexOf("## Bodies"));
async function call(label, text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(26), String(c?.finish_reason ?? "err").padEnd(15), (c?.message?.content||"").length);
}
console.log("head:", JSON.stringify(head));
await call("head sozinho", head);
await call("head+surface", head+surface);
await call("head sem frase meta", head.replace(/Passive measurements[^\n]*\n\n/, "")+surface);
await call("surface+head no fim", surface+head);
