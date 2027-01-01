import { readFileSync } from "node:fs";
const art = readFileSync("runs/mcp.klaviyo.com.artifact.md","utf8");
const auth = art.slice(art.indexOf("## Authorization"), art.indexOf("## Observed"));
const noRules = auth.replace(/key rules:\n(?:- .*\n)+/, "");
async function call(label, text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(26), String(c?.finish_reason).padEnd(16), (c?.message?.content||"").length);
}
await call("auth sem regras", noRules);
await call("auth so ativo", auth.split("\n").slice(0,3).join("\n"));
await call("regras sozinhas", auth.match(/key rules:[\s\S]*/)?.[0] || "");
