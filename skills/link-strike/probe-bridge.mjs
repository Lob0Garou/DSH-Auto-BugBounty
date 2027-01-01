import { readFileSync } from "node:fs";
const art = readFileSync("runs/www.klaviyo.com.artifact.md","utf8");
const persona = readFileSync("C:/Users/Yuri/.dsh/skills/neon-hunt/neon-v3.md","utf8");
const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
  method:"POST",
  headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
  body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"system",content:persona},{role:"user",content:art+"\n\n/triage\n"}]})
});
const j = await r.json();
console.log("HTTP", r.status);
console.log(JSON.stringify(j).slice(0, 1600));
