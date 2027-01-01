const re1 = /\b[a-z0-9-]+(\.[a-z0-9-]+)+\.[a-z]{2,}(\/\S*)?/i;
console.log("A:", re1.exec("klaviyo.com"));
const re2 = /[a-z0-9*][a-z0-9.-]*\.[a-z]{2,}(?:\/\S*)?/gi;
for (const s of ["Klaviyo WebApp - klaviyo.com","Klaviyo APIs - a.klaviyo.com/api","Klaviyo Services - *.services.klaviyo.com","Klaviyo Infrastructure - 12.109.179.242/32","Klaviyo AWS/S3 Assets"]) {
  console.log(s, "->", JSON.stringify(s.match(re2)));
}
