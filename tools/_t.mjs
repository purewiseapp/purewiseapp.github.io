import { chromium } from "playwright-core";
const B = process.argv[2] || "http://localhost:5173";
const UAS = {
  "TikTok iPhone": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_35.1.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/en Region/US BytedanceWebview/d8a21c6",
  "TikTok Android": "Mozilla/5.0 (Linux; Android 14; SM-S911B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.6367.179 Mobile Safari/537.36 trill_350102 JsSdk/1.0 NetType/WIFI Channel/googleplay AppName/trill app_version/35.1.2 ByteLocale/en Region/US BytedanceWebview/d8a21c6",
};
const b = await chromium.launch({ channel: "msedge" });
for (const [name, ua] of Object.entries(UAS)) {
  const ctx = await b.newContext({ userAgent: ua, viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const errs = []; const counted = [];
  p.on("pageerror", (e) => errs.push("JS " + e.message));
  p.on("console", (m) => m.type() === "error" && errs.push("console " + m.text()));
  p.on("response", (r) => r.status() >= 400 && errs.push(r.status() + " " + r.url()));
  await ctx.route("**/purewise.goatcounter.com/count**", (r) => { counted.push(new URL(r.request().url()).searchParams.get("p")); r.abort(); });
  await p.goto(B + "/links", { waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  const u = new URL(p.url());
  const info = await p.evaluate(() => ({
    moved: document.body.innerText.includes("Moved to"),
    buttons: [...document.querySelectorAll(".link-list .btn, .recommend .btn, a[href$='legal/']")].map((a) => a.textContent.trim()),
    launch: !!document.querySelector(".launch-note"),
    brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length,
    cssOk: getComputedStyle(document.body).fontFamily.includes("Literata"),
  }));
  console.log(`\n${name}: url=${u.pathname}  moved-text=${info.moved}  launch-note=${info.launch}  css=${info.cssOk}  broken-imgs=${info.brokenImgs}`);
  console.log("  buttons:", info.buttons.join(" | "));
  console.log("  goatcounter path:", counted.length ? counted : "(not sent here)");
  // follow the two internal links
  for (const sel of ["a[data-track=links-free-chapter]", "a[href$='legal/']"]) {
    const href = await p.$eval(sel, (a) => a.href); const r = await fetch(href); console.log("  ", sel.includes("legal") ? "privacy" : "free chapter", "->", new URL(href).pathname, r.status);
  }
  if (name === "TikTok iPhone") await p.screenshot({ path: process.argv[3] });
  console.log("  errors:", errs.length ? errs : "none");
  await ctx.close();
}
await b.close();
