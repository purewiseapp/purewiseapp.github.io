// Real app screenshots for the sales page + Open Graph share images.
// Needs the preview server (node tools/serve.mjs). Usage: node tools/site-assets.mjs
import { chromium } from "playwright-core";
import sharp from "sharp";
import fs from "node:fs";

const BASE = "http://localhost:5173";
const OUT = "assets/site";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });

// 1) app screenshots (iPhone 15 size)
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, reducedMotion: "reduce", colorScheme: "light" });
await ctx.addInitScript(() => {
  localStorage.setItem("pw.access", JSON.stringify(window.PW_CONFIG ? window.PW_CONFIG.ACCESS_CODE : "STOIC-2026"));
  localStorage.setItem("pw.welcomed", "true");
  localStorage.setItem("pw.theme", JSON.stringify("day"));
});
const p = await ctx.newPage();
await p.addInitScript(() => { Object.defineProperty(window, "PW_CONFIG_READY", { value: true }); });
const shot = async (name, hash, fn) => {
  await p.goto(`${BASE}/app/${hash}`, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  // the access code lives in config.js; make sure the gate is passed
  await p.evaluate(() => { if (document.querySelector(".gate")) { localStorage.setItem("pw.access", JSON.stringify(window.PW_CONFIG.ACCESS_CODE)); location.reload(); } });
  await p.waitForTimeout(400);
  if (fn) await fn();
  await p.waitForTimeout(500);
  const buf = await p.screenshot();
  await sharp(buf).jpeg({ quality: 80, mozjpeg: true }).toFile(`${OUT}/shot-${name}.jpg`);
};
await shot("today", "#/");
await shot("situations", "#/situations");
await shot("chapter", "#/c/fake-friends", async () => { await p.evaluate(() => window.scrollTo(0, 0)); });
await shot("why", "#/c/fake-friends", async () => {
  await p.evaluate(() => document.querySelector("#q-marcus-meditations-11-15").scrollIntoView());
  await p.click("#q-marcus-meditations-11-15 .why-toggle"); await p.waitForTimeout(700);
  await p.evaluate(() => window.scrollBy(0, 330));
});
await shot("search", "#/search", async () => { await p.fill("#q", "they only call when they need something"); });
await ctx.close();

// 2) Open Graph images 1200x630: a pure.wise quote card
const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const ogHtml = (line, author, foot) => `<!doctype html><html><head><style>
  @font-face { font-family: Tinos; src: url(${BASE}/assets/fonts/tinos-latin-400-normal.woff2); }
  @font-face { font-family: Tinos; font-style: italic; src: url(${BASE}/assets/fonts/tinos-latin-400-italic.woff2); }
  html,body{margin:0;width:1200px;height:630px}
  body{background:#d8d3c8 url(${BASE}/assets/textures/paper-landscape.webp) center/cover;font-family:Tinos,serif;color:rgb(24 21 20/.94)}
  .w{position:absolute;left:135px;right:120px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;mix-blend-mode:multiply}
  .q{font-size:56px;line-height:1.3;-webkit-text-stroke:1.2px rgb(24 21 20/.94)}
  .a{font-size:56px;line-height:1.3;margin-top:.25em;-webkit-text-stroke:1.2px rgb(24 21 20/.94)}
  .f{position:absolute;left:135px;bottom:46px;font-size:26px;letter-spacing:.14em;text-transform:uppercase;opacity:.7;mix-blend-mode:multiply}
</style></head><body><div class="w"><div class="q">${line}</div><div class="a">${author}</div></div><div class="f">${foot}</div></body></html>`;
const OG = [
  ["og-default", "Something happened.<br>What would a Stoic do?", "", "The pure.wise Handbook"],
  ["og-free", "He who begins to be your friend<br>because it pays will also<br>cease because it pays.", "- Seneca", "Free chapter · Fake friends · The pure.wise Handbook"],
  ["og-links", "Nothing is yours<br>but your mind.", "", "pure.wise"],
];
for (const [name, line, author, foot] of OG) {
  await og.setContent(ogHtml(line, author, foot), { waitUntil: "networkidle" });
  await og.evaluate(() => document.fonts.ready);
  const buf = await og.screenshot();
  await sharp(buf).jpeg({ quality: 84, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`);
}
await browser.close();
console.log("site assets written to", OUT);
