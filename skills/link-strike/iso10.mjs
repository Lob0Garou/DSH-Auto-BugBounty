import { readFileSync } from "node:fs";
const t = readFileSync("runs/mcp.klaviyo.com.artifact.min.md","utf8");
async function call(label, text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(22), String(c?.finish_reason).padEnd(16), (c?.message?.content||"").length);
}
await call("min cru", t);
await call("min sem 'Passive measurements'", t.replace(/Passive measurements.*\n/, ""));
await call("min sem pedido", t.split("## Request")[0]);
