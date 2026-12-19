const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const read = path => fs.readFileSync(path, "utf8");
const html = read("index.html");
const register = read("ione-register.js");
const network = read("ione-printer-network.js");
const authority = read("ione-printer-authority.js");
const registerAuthority = read("ione-bookshop-authority.js");
const registry = read("supabase/functions/ione-printer-registry/index.ts");
const appBanners = read("supabase/functions/ione-app-banners/index.ts");
const migration = read("supabase/migrations/20261219095100_ione_printer_network.sql");
const sw = read("sw.js");
const version = JSON.parse(read("version.json"));

for (const [name, source] of [["ione-register.js", register], ["ione-printer-network.js", network], ["ione-printer-authority.js", authority]]) {
  new vm.Script(source, { filename: name });
}
const inlineScripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1]).filter(source => source.trim() && !/^\s*(?:import|export)\b/m.test(source));
inlineScripts.forEach((source, index) => new vm.Script(source, { filename: "index.html inline script " + (index + 1) }));

assert.match(register, /data-register="printers"/);
assert.match(register, /printers:\(\)=>window\.IonePrinterNetwork\?\.showRegistration\(\)/);
assert.match(registerAuthority, /printers.*Printing Companies/);
assert.match(appBanners, /"bookshops","printers"/);
assert.match(html, /ioneAuthorPrinterNetworkControl/);
assert.match(network, /data-ione-printer-network/);
assert.ok(html.includes("ioneAuthorPrinterNetworkControl"));
assert.ok(html.includes("sw.js?v=192"));
assert.match(html, /ione-printer-network\.js\?v=1/);
assert.match(html, /ione-printer-authority\.js\?v=1/);
assert.match(network, /verified_list/);
assert.match(network, /https:\/\/wa\.me\//);
assert.match(authority, /authority_update/);
assert.match(registry, /validAuthoritySession/);
assert.match(registry, /ione_author_access/);
assert.match(registry, /status!=="active"/);
assert.match(registry, /\.eq\("status","approved"\)/);
assert.match(migration, /ione_printer_registry/);
assert.match(migration, /enable row level security/i);
assert.match(migration, /revoke all on public\.ione_printer_registry from anon, authenticated/i);
assert.match(sw, /ione-app-v491/);
assert.match(sw, /ione-printer-network\.js/);
assert.equal(version.version, "1.0.436");
console.log("PASS: Printer Network registration, Authority approval, verified-author directory, contact actions, security, and PWA cache wiring.");
