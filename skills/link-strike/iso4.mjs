import { readFileSync } from "node:fs";
const persona = readFileSync("C:/Users/Yuri/.dsh/skills/neon-hunt/neon-v3.md","utf8");
const art = readFileSync("runs/www.klaviyo.com.artifact.md","utf8");
async function call(label, msgs, model="gemini-4-neon-medium") {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model, stream:false, messages: msgs })
  });
  const j = await r.json();
  const c = j.choices?.[0];
  console.log(label.padEnd(30), String(c?.finish_reason ?? j.error?.message?.slice(0,30)).padEnd(18), (c?.message?.content||"").length);
}
await call("no persona + say OK", [{role:"user",content:"say OK"}]);
await call("persona + say OK", [{role:"system",content:persona},{role:"user",content:"say OK"}]);
await call("persona + art", [{role:"system",content:persona},{role:"user",content:art}]);
await call("art only", [{role:"user",content:art}]);
await call("persona + art w/o rules", [{role:"system",content:persona},{role:"user",content:art.replace(/key rules:[\s\S]*?```/, "```")}]);
