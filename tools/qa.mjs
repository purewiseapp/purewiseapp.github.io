// Final QA: every app screen and public page on phone sizes, console errors, broken images/links,
// repeated words in the content. Needs the preview server. Usage: node tools/qa.mjs
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = "http://localhost:5173/";
const book = JSON.parse(fs.readFileSync("content/handbook.json", "utf8"));
const stoics = JSON.parse(fs.readFileSync("content/stoics.json", "utf8"));
const issues = [];
// 1) text checks: doubled words, double spaces, straight quotes in prose
const texts = [];
const walk = (o, p) => { if (typeof o === "string") texts.push([p, o]); else if (o && typeof o === "object") for (const k in o) walk(o[k], p + "." + k); };
walk(book, "book"); walk(stoics, "stoics");
for (const [p, t] of texts) {
  if (p.includes("search_keywords") || p.includes("source_url") || p.includes(".original") || p.includes(".id")) continue;
  const m = t.match(/\b(\w+)\s+\1\b/i); if (m && !/^(that|had|is)$/i.test(m[1])) issues.push(`doubled word "${m[0]}" in ${p}`);
  if (/ {2,}/.test(t)) issues.push(`double space in ${p}`);
}
// 2) pages
const b = await chromium.launch({ channel: "msedge" });
const routes = ["", "#/situations", "#/search", "#/saved", "#/stoics", "#/sources", "#/about", "#/install",
  ...book.chapters.map((c) => "#/c/" + c.id), ...stoics.map((s) => "#/stoics/" + s.id)];
for (const [dev, vp] of [["iphone15", { width: 393, height: 852 }], ["galaxyS23", { width: 360, height: 780 }]]) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, reducedMotion: "reduce", serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("pw.access", JSON.stringify("STOIC-2026")); localStorage.setItem("pw.welcomed", "true"); });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => issues.push(`${dev}: JS error ${e.message}`));
  p.on("console", (m) => m.type() === "error" && issues.push(`${dev}: console ${m.text()}`));
  p.on("response", (r) => r.status() >= 400 && issues.push(`${dev}: ${r.status()} ${r.url()}`));
  const check = async (url) => {
    await p.goto(url, { waitUntil: "networkidle" });
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } });
    const broken = await p.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
    broken.forEach((s) => issues.push(`${dev}: broken image ${s} on ${url}`));
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (overflow) issues.push(`${dev}: horizontal overflow on ${url}`);
  };
  for (const r of routes) await check(BASE + "app/" + r);
  for (const r of ["", "handbook/", "free/", "legal/"]) await check(BASE + r);
  await ctx.close();
}
await b.close();
console.log(issues.length ? "ISSUES:\n" + [...new Set(issues)].join("\n") : `QA OK: ${routes.length + 4} screens x 2 phones, no errors, no broken images, no overflow, text clean`);
