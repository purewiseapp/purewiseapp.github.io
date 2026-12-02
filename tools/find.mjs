// Find a phrase in the downloaded source texts and print where it is.
// Usage: node tools/find.mjs "phrase one" "phrase two" ...
import fs from "node:fs";
import path from "node:path";

const DIR = "sources";
const norm = (s) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/​/g, "").replace(/\s+/g, " ").toLowerCase();
const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".txt") && !f.includes("casaubon"));
const cache = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(DIR, f), "utf8")]));

function locate(file, text, idx) {
  const before = text.slice(0, idx);
  if (file === "meditations_long.txt") {
    const books = [...before.matchAll(/\n *([IVXL]+)\.\s*\n/g)];
    const secs = [...before.matchAll(/\n(\d+)\. /g)];
    return `Meditations ${books.length ? books[books.length - 1][1] : "?"}.${secs.length ? secs[secs.length - 1][1] : "?"}`;
  }
  if (file.startsWith("seneca_stewart")) {
    const books = [...before.matchAll(/THE (\w+) BOOK OF THE DIALOGUES?[^\n]*\n[^\n]*\n\n?([A-Z ,.]+)\n/g)];
    const ch = [...before.matchAll(/\n *([IVXL]+)\.\s/g)];
    return `${books.length ? books[books.length - 1][1] + " book: " + books[books.length - 1][2].trim() : "?"} ch.${ch.length ? ch[ch.length - 1][1] : "?"}`;
  }
  if (file === "epictetus_long.txt") {
    const ench = before.lastIndexOf("THE ENCHEIRIDION");
    if (ench > 0) { const secs = [...before.slice(ench).matchAll(/\n *([IVXL]+)\.\s*\n/g)]; return `Enchiridion ${secs.length ? secs[secs.length - 1][1] : "?"}`; }
    return "Discourses (selection)";
  }
  return file.replace(".txt", "");
}

for (const phrase of process.argv.slice(2)) {
  const p = norm(phrase);
  let found = 0;
  for (const [f, raw] of Object.entries(cache)) {
    const t = norm(raw);
    let i = t.indexOf(p);
    while (i >= 0 && found < 4) {
      found++;
      // map back approx to raw index for locating headings
      const rawIdx = Math.round((i / t.length) * raw.length);
      console.log(`\n### "${phrase}"  ->  ${f}  [${locate(f, raw, rawIdx)}]`);
      console.log("   …" + t.slice(Math.max(0, i - 250), i + p.length + 350) + "…");
      i = t.indexOf(p, i + 1);
    }
  }
  if (!found) console.log(`\n### "${phrase}"  ->  NOT FOUND`);
}
