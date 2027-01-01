import { readFileSync } from "node:fs";
const t = readFileSync("runs/mcp.klaviyo.com.artifact.min.md","utf8");
const noFence = t.replace(/```/g, "");
const plain = t.replace(/```/g, "").replace(/^#+ /gm, "").replace(/\*\*/g, "");
async function call(label, text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(16), String(c?.finish_reason ?? "err").padEnd(15), (c?.message?.content||"").length);
}
await call("sem cercas", noFence);
await call("prosa pura", plain);
await call("sem cercas 2", noFence);
await call("prosa pura 2", plain);
