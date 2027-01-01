const r = await fetch("http://127.0.0.1:3099/v1/chat/completions", {
  method:"POST", headers:{"content-type":"application/json", authorization:"Bearer antigravity-bridge"},
  body: JSON.stringify({ model:"gemini-4-neon-medium", stream:false, messages:[{role:"user",content:"say OK"}] })
});
console.log("HTTP", r.status);
console.log((await r.text()).slice(0,600));
