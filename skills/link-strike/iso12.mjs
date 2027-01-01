import { readFileSync } from "node:fs";
const t = readFileSync("runs/mcp.klaviyo.com.artifact.min.md","utf8");
const L = t.split("\n");
const surface = L.slice(7,18).join("\n");
const json = L[25];
const pedido = L.slice(27).join("\n");
async function call(label, text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(22), String(c?.finish_reason).padEnd(16), (c?.message?.content||"").length);
}
await call("surface+json", surface+"\n"+json);
await call("surface+pedido", surface+"\n"+pedido);
await call("json+pedido", json+"\n"+pedido);
await call("tudo menos cabecalho", [surface, json, pedido].join("\n"));
