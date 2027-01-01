import { readFileSync } from "node:fs";
const persona = readFileSync("C:/Users/Yuri/.dsh/skills/neon-hunt/neon-v3.md","utf8");
const art = readFileSync("runs/www.klaviyo.com.artifact.md","utf8");
const noRules = art.replace(/key rules:\n(?:- .*\n)+/, "");
const rules = art.match(/- .*/g) || [];
async function call(label, text) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"system",content:persona},{role:"user",content:text}] })
  });
  const j = await r.json(); const c = j.choices?.[0];
  console.log(label.padEnd(26), String(c?.finish_reason).padEnd(16), (c?.message?.content||"").length);
}
console.log("regras no artefato:", rules.length);
await call("0 regras", noRules);
for (let i=1; i<=rules.length; i++) {
  await call(`primeiras ${i}`, art.replace(/key rules:\n(?:- .*\n)+/, `key rules:\n${rules.slice(0,i).join("\n")}\n`));
}
await call("só a 1", art.replace(/key rules:\n(?:- .*\n)+/, `key rules:\n${rules[0]}\n`));
await call("só a 2", art.replace(/key rules:\n(?:- .*\n)+/, `key rules:\n${rules[1]}\n`));
