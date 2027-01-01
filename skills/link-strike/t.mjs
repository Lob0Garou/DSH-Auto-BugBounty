const s = "Klaviyo WebApp - klaviyo.com";
const re = /\*?\.[a-z0-9.-]+\.[a-z]{2,}|\b[a-z0-9-]+(\.[a-z0-9-]+)+\.[a-z]{2,}(\/\S*)?|\b\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?\b/gi;
console.log("tokens:", JSON.stringify(s.match(re)));
const host = "www.klaviyo.com";
for (const t of s.match(re) || []) {
  const bare = t.replace(/\/.*$/, "");
  console.log(t, "| bare:", bare, "| endsWith .bare:", host.endsWith("." + bare), "| eq:", host === bare);
}
