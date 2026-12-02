// App icons + iOS splash screens: an ink-drawn Greek column on pure.wise paper.
// Rendered with the real fonts/textures in Edge. Needs the preview server: node tools/serve.mjs
// Usage: node tools/icons.mjs
import { chromium } from "playwright-core";
import fs from "node:fs";

const BASE = "http://localhost:5173";
const OUT = "assets/icons";
fs.mkdirSync(OUT + "/splash", { recursive: true });

// Doric column, drawn as ink strokes (own drawing). viewBox 0 0 100 100
const COLUMN = `
  <path d="M22 17.5 H78 M24.5 22.5 H75.5"/>
  <path d="M27 23 C34 31 66 31 73 23"/>
  <path d="M31 31.5 H69"/>
  <path d="M33.5 34 L34.6 77 M41.2 34 L41.6 77 M48.4 34 V77 M55.6 34 L55.2 77 M62.8 34 L61.9 77 M66.5 34 L65.4 77 M33.5 34 L32.5 77"/>
  <path d="M30 78.5 H70 M26 83 H74 M21 87.5 H79"/>`;

function columnSvg(size, stroke = 2.4) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}">
    <defs><filter id="r" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/>
      <feDisplacementMap in="SourceGraphic" scale="${(stroke * 0.55).toFixed(2)}"/>
      <feGaussianBlur stdDeviation="0.18"/></filter></defs>
    <g fill="none" stroke="rgb(24,21,20)" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" filter="url(#r)" opacity=".94">${COLUMN}</g></svg>`;
}

const page = (w, h, body, bg = "card") => `<!doctype html><html><head><style>
  @font-face { font-family: Tinos; src: url(${BASE}/assets/fonts/tinos-latin-400-normal.woff2); }
  html,body { margin:0; width:${w}px; height:${h}px; overflow:hidden; }
  body { background: #d8d3c8 url(${BASE}/assets/textures/${bg === "card" ? "card.webp" : "paper-portrait.webp"}) center/cover; display:grid; place-items:center; }
  .wrap { display:flex; flex-direction:column; align-items:center; mix-blend-mode:multiply; }
  .wm { font-family: Tinos, serif; color: rgb(24,21,20); opacity:.94; -webkit-text-stroke: .02em rgb(24,21,20); letter-spacing:-.01em; }
</style></head><body>${body}</body></html>`;

const browser = await chromium.launch({ channel: "msedge" });
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const p = await ctx.newPage();
async function render(file, w, h, body, bg) {
  await p.setViewportSize({ width: w, height: h });
  await p.setContent(page(w, h, body, bg), { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `${OUT}/${file}`, type: "png" });
}

// square icons (full-bleed paper; iOS/Android round the corners themselves)
for (const [file, s, k] of [["icon-512.png", 512, .78], ["icon-192.png", 192, .78], ["apple-touch-icon.png", 180, .78],
  ["maskable-512.png", 512, .56], ["favicon-32.png", 32, .9], ["favicon-16.png", 16, .95]]) {
  const stroke = s <= 32 ? 6 : s <= 192 ? 2.8 : 2.1;
  await render(file, s, s, `<div class="wrap">${columnSvg(Math.round(s * k), stroke)}</div>`);
}
// favicon.svg (no paper)
fs.writeFileSync(`${OUT}/favicon.svg`, columnSvg(64, 4));

// iOS splash screens (portrait): [width, height, device-width, device-height, ratio]
const SPLASH = [
  [1290, 2796, 430, 932, 3], [1179, 2556, 393, 852, 3], [1284, 2778, 428, 926, 3], [1170, 2532, 390, 844, 3],
  [1125, 2436, 375, 812, 3], [1242, 2688, 414, 896, 3], [828, 1792, 414, 896, 2], [1242, 2208, 414, 736, 3],
  [750, 1334, 375, 667, 2], [640, 1136, 320, 568, 2],
];
const links = [];
for (const [w, h, dw, dh, r] of SPLASH) {
  const col = Math.round(w * 0.26);
  await render(`splash/splash-${w}x${h}.png`, w, h,
    `<div class="wrap">${columnSvg(col, 2.2)}<div class="wm" style="font-size:${Math.round(w * 0.085)}px;margin-top:${Math.round(w * 0.03)}px">pure.wise</div></div>`, "portrait");
  links.push(`<link rel="apple-touch-startup-image" media="(device-width: ${dw}px) and (device-height: ${dh}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)" href="../assets/icons/splash/splash-${w}x${h}.png">`);
}
fs.writeFileSync(`${OUT}/splash-links.html`, links.join("\n") + "\n");
await browser.close();
console.log("icons written to", OUT);

// compress: splash PNG -> JPEG, icons -> palette PNG
import sharp from "sharp";
for (const f of fs.readdirSync(OUT + "/splash").filter((f) => f.endsWith(".png"))) {
  const p = `${OUT}/splash/${f}`;
  await sharp(p).jpeg({ quality: 74, mozjpeg: true }).toFile(p.replace(".png", ".jpg"));
  fs.unlinkSync(p);
}
for (const f of ["icon-512.png", "maskable-512.png", "icon-192.png", "apple-touch-icon.png"]) {
  const p = `${OUT}/${f}`;
  fs.writeFileSync(p, await sharp(p).png({ palette: true, quality: 90, effort: 10 }).toBuffer());
}
fs.writeFileSync(`${OUT}/splash-links.html`, fs.readFileSync(`${OUT}/splash-links.html`, "utf8").replace(/\.png/g, ".jpg"));
console.log("compressed");
