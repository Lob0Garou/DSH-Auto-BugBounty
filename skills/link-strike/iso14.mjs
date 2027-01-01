import { readFileSync } from "node:fs";
const t = readFileSync("runs/mcp.klaviyo.com.artifact.md","utf8");
const L = t.split("\n");
const si = L.findIndex(l => l.startsWith("## Observed"));
const bi = L.findIndex(l => l.startsWith("## Bodies"));
const ri = L.findIndex(l => l.startsWith("## Request"));
const surface = L.slice(si, bi).join("\n");
const body = L.slice(bi, ri).join("\n");
const pedido = L.slice(ri).join("\n");
async function call(label, text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(20), String(c?.finish_reason ?? "err").padEnd(15), (c?.message?.content||"").length, "| enviado:", text.length);
}
await call("surface+body", surface+body);
await call("body+pedido", body+pedido);
await call("surface+pedido", surface+pedido);
await call("só body", body);
