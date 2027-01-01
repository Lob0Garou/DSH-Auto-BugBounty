for (const model of ["gemini-4-neon-medium","gemini-4-hydrogen","flash","pro"]) {
  const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
    method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
    body: JSON.stringify({ model, stream:false, messages:[{role:"user",content:"say OK"}] })
  });
  const j = await r.json();
  const c = j.choices?.[0];
  console.log(model.padEnd(22), String(c?.finish_reason).padEnd(16), (c?.message?.content||"").slice(0,80).replace(/\n/g," "));
}
