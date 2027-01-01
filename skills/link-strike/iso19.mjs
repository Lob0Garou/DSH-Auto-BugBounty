import { readFileSync } from "node:fs";
const t = readFileSync("runs/mcp.klaviyo.com.artifact.md","utf8");
const iAuth = t.indexOf("## Authorization");
const iHead = t.indexOf("# Target");
const surt = t.slice(0, iAuth);
const auth = t.slice(iAuth, iHead);
const head = t.slice(iHead);
async function call(label, text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(24), String(c?.finish_reason ?? "err").padEnd(15), (c?.message?.content||"").length);
}
await call("completo", t);
await call("sem auth", surt+head);
await call("sem head", surt+auth);
await call("sem auth e sem head", surt);
