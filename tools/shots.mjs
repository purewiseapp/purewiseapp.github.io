// Phone screenshots of the app, using the Edge already installed.
// Usage: node tools/shots.mjs [outDir]   (server must be running: node tools/serve.mjs)
import { chromium } from "playwright-core";
import fs from "node:fs";

const BASE = "http://localhost:5173/app/";
const OUT = process.argv[2] || "screenshots/phase1";
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const DEVICES = {
  iphone15: { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" },
  galaxyS23: { viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36" },
};

const browser = await chromium.launch({ channel: "msedge" });
const allErrors = [];

// 1) ink animation frames (motion on)
{
  const ctx = await browser.newContext({ ...DEVICES.iphone15, colorScheme: "light" });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.reload();
  for (const [ms, label] of [[350, "a"], [900, "b"], [2600, "c"]]) {
    await page.waitForTimeout(ms === 350 ? 350 : ms - (ms === 900 ? 350 : 900));
    await page.screenshot({ path: `${OUT}/iphone15_day_00_ink_${label}.png` });
  }
  await ctx.close();
}

// 2) all screens
for (const [name, dev] of Object.entries(DEVICES)) {
  for (const theme of ["day", "night"]) {
    const ctx = await browser.newContext({ ...dev, reducedMotion: "reduce", colorScheme: theme === "night" ? "dark" : "light" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => allErrors.push(`${name}/${theme}: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && allErrors.push(`${name}/${theme}: ${m.text()}`));
    const shot = async (label) => { await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/${name}_${theme}_${label}.png` }); };
    const go = async (hash) => { await page.goto(BASE + hash, { waitUntil: "networkidle" }); await page.evaluate(() => document.fonts.ready); };

    await go("");
    await shot("01_today");
    await page.evaluate(() => window.scrollTo(0, document.querySelector(".something").offsetTop - 80));
    await shot("02_today_more");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await shot("03_today_bottom");

    await go("#/situations");
    await shot("04_situations");

    if (theme === "day") {
      await go("#/search");
      await shot("05_search");
      await page.fill("#q", "they talk behind my back and use me");
      await shot("06_search_results");
    }

    await go("#/c/fake-friends");
    await page.evaluate(() => { localStorage.removeItem("pw.pos.fake-friends"); window.scrollTo(0, 0); });
    await go("#/c/fake-friends");
    await shot("07_chapter_top");
    await page.evaluate(() => document.querySelector(".quote").scrollIntoView());
    await shot("08_quote_closed");
    await page.click(".quote .why-toggle");
    await page.waitForTimeout(700);
    await shot("09_quote_expanded");

    if (theme === "day") {
      await page.evaluate(() => document.getElementById("q-marcus-meditations-11-15").scrollIntoView());
      await page.click("#q-marcus-meditations-11-15 .orig-toggle");
      await page.click("#q-marcus-meditations-11-15 .fav");
      await page.waitForTimeout(700);
      await shot("10_quote_adapted_original");
      await page.evaluate(() => document.querySelector(".block").scrollIntoView());
      await page.click(".todo label >> nth=0");
      await shot("11_actions_question");
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await shot("12_closing");
      await go("#/saved");
      await shot("13_saved");
      await go("#/more");
      await shot("14_stoics");
    }
    await ctx.close();
  }
}
await browser.close();
console.log(allErrors.length ? "ERRORS:\n" + allErrors.join("\n") : "no console errors");
console.log("saved to", OUT);
