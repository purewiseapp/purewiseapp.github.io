// Cover (1280x720) and thumbnail (600x600) images for the two Gumroad products.
// Output: private/gumroad/. Needs the preview server.  Usage: node tools/gumroad-assets.mjs
import { chromium } from "playwright-core";
import fs from "node:fs";
const B = "http://localhost:5173";
const OUT = "private/gumroad";
fs.mkdirSync(OUT, { recursive: true });
const COL = `<svg viewBox="0 0 24 24"><path d="M4.8 4.6h14.4M6.6 6.6c1.6 1.2 9.2 1.2 10.8 0M8.6 8.9v8.6M12 8.9v8.6M15.4 8.9v8.6M7.4 18h9.2M5.6 20h12.8"/></svg>`;
const css = `@font-face{font-family:Tinos;src:url(${B}/assets/fonts/tinos-latin-400-normal.woff2)}
@font-face{font-family:Tinos;font-style:italic;src:url(${B}/assets/fonts/tinos-latin-400-italic.woff2)}
html,body{margin:0;overflow:hidden}body{background:#d8d3c8 url(${B}/assets/textures/paper-landscape.webp) center/cover;font-family:Tinos,serif;color:rgb(24 21 20/.94)}
.ink{mix-blend-mode:multiply}.col{fill:none;stroke:rgb(24 21 20/.9);stroke-width:1.1;stroke-linecap:round}
.t{-webkit-text-stroke:.02em currentColor;line-height:1.05}.s{font-style:italic;opacity:.75}
.tag{display:inline-block;border:1.5px solid rgb(24 21 20/.8);padding:6px 14px;letter-spacing:.2em;font-size:18px;text-transform:uppercase}
.phone{border-radius:44px;padding:9px;background:#1b1918;box-shadow:0 30px 60px -30px rgb(30 20 10/.7)}.phone img{display:block;border-radius:36px;width:100%}`;
const jobs = {
  "handbook-cover-1280x720.png": [1280, 720, `<div style="display:flex;height:720px;align-items:center;padding:0 90px;gap:60px">
    <div class="ink" style="flex:1"><svg class="col" viewBox="0 0 24 24" style="width:70px;height:70px"><path d="M4.8 4.6h14.4M6.6 6.6c1.6 1.2 9.2 1.2 10.8 0M8.6 8.9v8.6M12 8.9v8.6M15.4 8.9v8.6M7.4 18h9.2M5.6 20h12.8"/></svg></svg>
    <div class="t" style="font-size:74px;margin:26px 0 22px">The pure.wise<br>Handbook</div>
    <div class="s" style="font-size:30px;line-height:1.3">What the Stoics would do in the<br>hardest moments of life</div>
    <div style="font-size:22px;margin-top:34px;letter-spacing:.14em;text-transform:uppercase;opacity:.7">App + PDF · 14 situations · 57 real quotes</div></div>
    <div class="phone" style="width:290px"><img src="${B}/assets/site/shot-today.jpg"></div></div>`],
  "handbook-thumb-600x600.png": [600, 600, `<div class="ink" style="display:flex;flex-direction:column;justify-content:center;height:600px;padding:0 70px">
    <svg class="col" viewBox="0 0 24 24" style="width:64px;height:64px"><path d="M4.8 4.6h14.4M6.6 6.6c1.6 1.2 9.2 1.2 10.8 0M8.6 8.9v8.6M12 8.9v8.6M15.4 8.9v8.6M7.4 18h9.2M5.6 20h12.8"/></svg></svg>
    <div class="t" style="font-size:62px;margin:26px 0 18px">The pure.wise<br>Handbook</div>
    <div class="s" style="font-size:25px;line-height:1.3">What the Stoics would do<br>in the hardest moments of life</div></div>`],
  "sample-cover-1280x720.png": [1280, 720, `<div style="display:flex;height:720px;align-items:center;padding:0 90px;gap:60px">
    <div class="ink" style="flex:1"><span class="tag">Free sample</span>
    <div class="t" style="font-size:74px;margin:28px 0 22px">The pure.wise<br>Handbook</div>
    <div class="s" style="font-size:30px;line-height:1.3">A taste of what the Stoics would do<br>when a friend turns out to be fake.</div></div>
    <div class="phone" style="width:290px"><img src="${B}/assets/site/shot-search.jpg"></div></div>`],
  "sample-thumb-600x600.png": [600, 600, `<div class="ink" style="display:flex;flex-direction:column;justify-content:center;height:600px;padding:0 70px">
    <span class="tag" style="align-self:flex-start">Free sample</span>
    <div class="t" style="font-size:62px;margin:26px 0 18px">The pure.wise<br>Handbook</div>
    <div class="s" style="font-size:25px;line-height:1.3">7 pages · free PDF</div></div>`],
  "app-1-search-1280x720.png": [1280, 720, `<div style="display:flex;height:720px;align-items:center;padding:0 90px;gap:70px">
    <div class="ink" style="flex:1"><div style="font-size:20px;letter-spacing:.2em;text-transform:uppercase;opacity:.6">The app</div>
    <div class="t" style="font-size:64px;margin:20px 0 22px">Type what’s<br>happening.</div>
    <div class="s" style="font-size:28px;line-height:1.35">“they only call when they need something”<br>→ the right chapter, instantly.</div></div>
    <div class="phone" style="width:290px"><img src="${B}/assets/site/shot-search.jpg"></div></div>`],
  "app-2-why-1280x720.png": [1280, 720, `<div style="display:flex;height:720px;align-items:center;padding:0 90px;gap:70px">
    <div class="ink" style="flex:1"><div style="font-size:20px;letter-spacing:.2em;text-transform:uppercase;opacity:.6">Every quote</div>
    <div class="t" style="font-size:64px;margin:20px 0 22px">Who said it,<br>and why.</div>
    <div class="s" style="font-size:28px;line-height:1.35">Real quotes with their source,<br>explained in plain English.</div></div>
    <div class="phone" style="width:290px"><img src="${B}/assets/site/shot-why.jpg"></div></div>`],
  "app-3-situations-1280x720.png": [1280, 720, `<div style="display:flex;height:720px;align-items:center;padding:0 90px;gap:70px">
    <div class="ink" style="flex:1"><div style="font-size:20px;letter-spacing:.2em;text-transform:uppercase;opacity:.6">Inside</div>
    <div class="t" style="font-size:64px;margin:20px 0 22px">14 situations.</div>
    <div class="s" style="font-size:28px;line-height:1.35">Fake friends, disrespect, betrayal,<br>fear, failure, loss… and what to do today.</div></div>
    <div class="phone" style="width:290px"><img src="${B}/assets/site/shot-situations.jpg"></div></div>`],
  "app-4-chapter-1280x720.png": [1280, 720, `<div style="display:flex;height:720px;align-items:center;padding:0 90px;gap:70px">
    <div class="ink" style="flex:1"><div style="font-size:20px;letter-spacing:.2em;text-transform:uppercase;opacity:.6">Chapter I · Fake friends</div>
    <div class="t" style="font-size:64px;margin:20px 0 22px">The exact words.</div>
    <div class="s" style="font-size:28px;line-height:1.35">Seneca, Epictetus, Marcus Aurelius:<br>each quote with its source.</div></div>
    <div class="phone" style="width:290px"><img src="${B}/assets/site/shot-chapter.jpg"></div></div>`],
};
const b = await chromium.launch({ channel: "msedge" });
const p = await b.newPage();
for (const [f, [w, h, body]] of Object.entries(jobs)) {
  await p.setViewportSize({ width: w, height: h });
  await p.setContent(`<!doctype html><html><head><style>${css}</style></head><body>${body}</body></html>`, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `${OUT}/${f}` });
}
await b.close();
console.log("Gumroad images in", OUT);
