// Verifies every quote against the downloaded public-domain source texts (/sources):
//  1. the `original` field must appear word for word in the right source;
//  2. every “quoted phrase” inside the explanations must appear in that source too;
//  3. reports explanation length (who_he_was + why + meaning + today).
// Usage: node tools/verify.mjs
import fs from "node:fs";

const norm = (s) => s.replace(/<[^>]+>/g, " ").replace(/&#160;|&nbsp;/g, " ")
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/​/g, "")
  .replace(/[—–]/g, "--").replace(/\s+/g, " ").toLowerCase();
const load = (f) => norm(fs.readFileSync("sources/" + f, "utf8").replace(/\[[A-Za-z]\]|\+/g, ""));
const cache = {};
function sourceFor(q) {
  const u = q.source_url;
  let files;
  if (u.includes("15877") || u.includes("Marcus_Aurelius")) files = ["meditations_long.txt"];
  else if (u.includes("10661")) files = ["epictetus_long.txt"];
  else if (u.includes("64576")) files = ["seneca_stewart_64576.txt"];
  else if (/Letter_(\d+)/.test(u)) files = [`seneca_letter_${u.match(/Letter_(\d+)/)[1]}.txt`];
  else if (/Book_(\d)\/Chapter_(\d+)/.test(u)) { const m = u.match(/Book_(\d)\/Chapter_(\d+)/); files = [`epictetus_Book_${m[1]}_Chapter_${m[2]}.txt`]; }
  if (!files) return null;
  return files.map((f) => (cache[f] ??= load(f))).join(" ");
}

const data = JSON.parse(fs.readFileSync("content/handbook.json", "utf8"));
let bad = 0, warn = 0, n = 0;
const ids = new Set();
for (const ch of data.chapters) for (const q of ch.quotes || []) {
  n++;
  if (ids.has(q.id)) { console.log("DUPLICATE id", q.id); bad++; } ids.add(q.id);
  const src = sourceFor(q);
  let status = !src ? "NO SOURCE" : src.includes(norm(q.original).replace(/[,:;]$/, "")) ? "OK" : "NOT FOUND";
  if (!q.adapted && norm(q.text).replace(/[.,:;!?]$/, "") !== norm(q.original).replace(/[.,:;!?]$/, "")) status += " (text!=original, not marked adapted)";
  if (status !== "OK") bad++;
  // embedded quotations in the explanations
  const missing = [];
  for (const f of ["who_he_was", "why", "meaning", "today"]) {
    for (const m of (q[f] || "").matchAll(/“([^”]{18,})”/g)) {
      const frag = norm(m[1]).replace(/^[.,;:]|[.,;:…]+$/g, "").split("…").map((s) => s.trim()).filter((s) => s.length > 12);
      if (src && !frag.every((s) => src.includes(s))) missing.push(m[1]);
    }
  }
  const words = ["who_he_was", "why", "meaning", "today"].map((f) => (q[f] || "").split(/\s+/).filter(Boolean).length);
  const total = words.reduce((a, b) => a + b, 0);
  console.log(`${String(ch.number).padStart(2)}. ${q.id.padEnd(32)} ${status.padEnd(9)} words=${total}${total > 265 || total < 150 ? " <-" : ""}`);
  for (const m of missing) { warn++; console.log(`      ! quoted phrase not found in source: “${m}”`); }
}
console.log(`\n${n} quotes, ${bad} errors, ${warn} unverified quoted phrases`);
process.exit(bad ? 1 : 0);
