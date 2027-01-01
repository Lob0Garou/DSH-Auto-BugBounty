import { readFileSync } from "node:fs";
const t = readFileSync("runs/mcp.klaviyo.com.artifact.min.md","utf8");
const L = t.split("\n");
async function call(label, text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(24), String(c?.finish_reason).padEnd(16), (c?.message?.content||"").length);
}
await call("hdr missing", L[13]);
await call("surface block", L.slice(7,18).join("\n"));
await call("dns+tls", L.slice(9,11).join("\n"));
await call("root line", L[11]);
await call("paths+routes+cors", L.slice(14,17).join("\n"));
