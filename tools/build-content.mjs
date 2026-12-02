// Merges content/chapters/*.json into content/handbook.json (replacing chapters by id).
// Usage: node tools/build-content.mjs
import fs from "node:fs";

const P = "content/handbook.json";
const book = JSON.parse(fs.readFileSync(P, "utf8"));
const dir = "content/chapters";
const kw = fs.existsSync(dir + "/keywords.json") ? JSON.parse(fs.readFileSync(dir + "/keywords.json", "utf8")) : {};
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "keywords.json").sort()) {
  for (const ch of JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"))) {
    const i = book.chapters.findIndex((c) => c.id === ch.id);
    if (i < 0) throw new Error("unknown chapter id " + ch.id);
    book.chapters[i] = ch;
  }
}
for (const ch of book.chapters) if (kw[ch.id]) ch.search_keywords = kw[ch.id];
book.version = "0.2.0";
fs.writeFileSync(P, JSON.stringify(book, null, 2) + "\n");
console.log("chapters:", book.chapters.map((c) => `${c.number}:${(c.quotes || []).length}q/${(c.search_keywords || []).length}kw`).join("  "));
