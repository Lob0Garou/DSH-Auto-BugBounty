import { readFileSync } from "node:fs";
const persona = readFileSync("C:/Users/Yuri/.dsh/skills/neon-hunt/neon-v3.md","utf8");
const art = readFileSync("runs/www.klaviyo.com.artifact.md","utf8");
async function call(label, msgs) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages: msgs })
  });
  const j = await r.json();
  const c = j.choices?.[0];
  console.log(label.padEnd(30), String(c?.finish_reason).padEnd(16), (c?.message?.content||"").length);
}
console.log("persona chars:", persona.length, "art chars:", art.length);
await call("persona + say OK", [{role:"system",content:persona},{role:"user",content:"say OK"}]);
await call("persona first 400 + say OK", [{role:"system",content:persona.slice(0,400)},{role:"user",content:"say OK"}]);
await call("user art first 800", [{role:"user",content:art.slice(0,800)}]);
await call("user art first 300", [{role:"user",content:art.slice(0,300)}]);
