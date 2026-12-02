// Builds the PDF bonus from content/handbook.json + content/stoics.json.
// Output: private/The-pure-wise-Handbook.pdf  (NOT published on the site: upload it to Gumroad)
// Needs the preview server: node tools/serve.mjs     Usage: node tools/build-pdf.mjs
import { chromium } from "playwright-core";
import fs from "node:fs";
import vm from "node:vm";

const book = JSON.parse(fs.readFileSync("content/handbook.json", "utf8"));
const stoics = JSON.parse(fs.readFileSync("content/stoics.json", "utf8"));
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"];
const ordinal = ["", "One", "Two", "Three", "Four", "Five", "Six"];
const allQuotes = book.chapters.flatMap((c) => (c.quotes || []).map((q) => ({ ...q, chapter: c })));
const A = "../../assets"; // from /private/print/
const COLUMN = `<svg class="col" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.8 4.6h14.4M6.6 6.6c1.6 1.2 9.2 1.2 10.8 0M8.6 8.9v8.6M12 8.9v8.6M15.4 8.9v8.6M7.4 18h9.2M5.6 20h12.8"/></svg>`;
const up = `<a class="up" href="#contents">↑ Contents</a>`;
let fn = 0;
const notes = [];

const quote = (q, i, n) => {
  let note = "";
  if (q.adapted) { fn++; notes.push(fn); note = `<p class="fn"><sup>${fn}</sup> Original translation (${esc(q.translator)}): “${esc(q.original)}”${q.adaptation_note ? ` ${esc(q.adaptation_note)}` : ""}</p>`; }
  return `<section class="quote">
    <div class="keep">
      <p class="count">${ordinal[i + 1]} of ${n}</p>
      <figure class="card"><blockquote>${esc(q.text)}${q.adapted ? `<sup class="fnref">${fn}</sup>` : ""}</blockquote><figcaption>- ${esc(q.author)}</figcaption></figure>
      <p class="ref"><i>${esc(q.work)}</i> ${esc(q.reference)} · tr. ${esc(q.translator)}${q.adapted ? ` · adapted from ${esc(q.translator)}’s translation` : ""}</p>
    </div>
    <div class="why">
      <p class="lab">Who he was</p><p>${esc(q.who_he_was)}</p>
      <p class="lab">Why he said it</p><p>${esc(q.why)}</p>
      <p class="lab">What it really means</p><p>${esc(q.meaning)}</p>
      <p class="lab">How to use it today</p><p>${esc(q.today)}</p>
    </div>
    ${note}
  </section>`;
};

const chapter = (c) => `
<section class="chapter" id="ch-${c.id}">
  <div class="ch-top">${up}</div>
  <div class="ch-head">
    <span class="emboss" aria-hidden="true">${ROMAN[c.number]}</span>
    <p class="eyebrow">Situation ${c.number} of ${book.chapters.length}</p>
    <h1 class="ol">${esc(c.title)}</h1><p class="h1v" aria-hidden="true">${esc(c.title)}</p>
    <p class="intro">${esc(c.intro)}</p>
  </div>
  <div class="recognize"><p class="h2">You’ll recognize this if…</p><ul>${c.recognize.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>
  ${c.quotes.map((q, i) => quote(q, i, c.quotes.length)).join("")}
  <div class="block keep"><p class="h2">Three things to do today</p><ul class="todo">${c.actions.map((a) => `<li><span class="box"></span>${esc(a)}</li>`).join("")}</ul></div>
  <div class="block keep"><p class="h2">A question to sit with</p><p class="question">${esc(c.question)}</p></div>
  <div class="closing keep">${COLUMN}<p>${esc(c.closing)}</p></div>
  <div class="ch-bottom">${up}</div>
</section>`;

const stoicPage = (s) => {
  const q = allQuotes.find((x) => x.id === s.signature_quote);
  return `<section class="stoic" id="st-${s.id}">
    <div class="ch-top">${up}</div>
    <div class="st-head">
      <img class="plate" src="${A}/portraits/${s.portrait.src}.jpg" alt="">
      <div><p class="eyebrow">${esc(s.dates)}</p><h2 class="h1like">${esc(s.name)}</h2><p class="intro">${esc(s.tagline)}</p>
      <p class="cap">${esc(s.portrait.caption)} ${esc(s.portrait.credit)}</p></div>
    </div>
    ${s.sections.map((sec) => `<p class="h2">${esc(sec.h)}</p>${sec.p.map((p) => `<p>${esc(p)}</p>`).join("")}`).join("")}
    ${q ? `<div class="keep"><p class="h2">In his words</p><figure class="card"><blockquote>${esc(q.text)}</blockquote><figcaption>- ${esc(q.author)}</figcaption></figure><p class="ref"><i>${esc(q.work)}</i> ${esc(q.reference)} · tr. ${esc(q.translator)}</p></div>` : ""}
  </section>`;
};

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>The pure.wise Handbook</title>
<style>
@font-face { font-family: Tinos; src: url(${A}/fonts/tinos-latin-400-normal.woff2); }
@font-face { font-family: Tinos; font-style: italic; src: url(${A}/fonts/tinos-latin-400-italic.woff2); }
@font-face { font-family: Literata; src: url(${A}/fonts/literata-latin-400-normal.woff2); }
@font-face { font-family: Literata; font-style: italic; src: url(${A}/fonts/literata-latin-400-italic.woff2); }
@font-face { font-family: Literata; font-weight: 600; src: url(${A}/fonts/literata-latin-600-normal.woff2); }
@page { size: 210mm 279.4mm; margin: 0; }
.bg { position: fixed; inset: 0; width: 210mm; height: 279.4mm; z-index: -1; object-fit: cover; }
.sheet { padding: 17mm 19mm 19mm; -webkit-box-decoration-break: clone; box-decoration-break: clone; }  /* fits both A4 and US Letter without scaling */
:root { --ink: rgb(24 21 20 / .94); --soft: rgb(24 21 20 / .72); --faint: rgb(24 21 20 / .5); --rule: rgb(24 21 20 / .22); }
html { background: transparent; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; color: var(--ink); font: 10.6pt/1.58 Literata, Georgia, serif; }
a { color: inherit; }
h1, .h1like, .h2, blockquote, figcaption, .title, .question, .closing p, .toc a { font-family: Tinos, serif; font-weight: 400; }
.card blockquote, .card figcaption, .question, .closing p { -webkit-text-stroke: .012em currentColor; }
h1, .h1v { font-size: 30pt; line-height: 1.05; margin: 0 0 10pt; font-family: Tinos, serif; }
h1.ol { position: absolute; width: 1px; height: 1px; overflow: hidden; white-space: nowrap; margin: 0; font-size: 1pt; }
.ch-head .h1v { position: relative; max-width: 128mm; }
.h1like { font-size: 26pt; line-height: 1.05; margin: 0 0 6pt; }
.h2 { font-size: 15pt; margin: 18pt 0 6pt; }
.eyebrow, .count, .lab { font-size: 7.4pt; letter-spacing: .18em; text-transform: uppercase; color: var(--faint); margin: 0 0 5pt; }
.keep { break-inside: avoid; }
.chapter, .stoic, .page { break-before: page; }
/* cover */
.cover { height: 243mm; display: flex; flex-direction: column; justify-content: center; text-align: left; padding-left: 8mm; }
.cover .col { width: 30mm; height: 30mm; fill: none; stroke: var(--ink); stroke-width: .9; stroke-linecap: round; margin-bottom: 12mm; }
.cover .title { font-size: 40pt; line-height: 1.05; margin: 0 0 6mm; }
.cover .sub { font-family: Tinos, serif; font-style: italic; font-size: 17pt; color: var(--soft); margin: 0 0 30mm; max-width: 120mm; }
.cover .by { font-family: Tinos, serif; font-size: 14pt; letter-spacing: .02em; }
/* text */
p { margin: 0 0 7pt; orphans: 3; widows: 3; }
.intro { font-size: 12pt; color: var(--soft); }
.ch-top, .ch-bottom { text-align: right; font-size: 8.5pt; }
.ch-bottom { margin-top: 14pt; }
.up { text-decoration: none; color: var(--soft); border-bottom: .5pt solid var(--rule); }
.ch-head { position: relative; padding-top: 4pt; }
.emboss { position: absolute; right: 3mm; top: -2pt; font-family: Tinos, serif; font-weight: 700; font-size: 74pt; line-height: 1; color: rgb(24 21 20 / .05); text-shadow: 0 1.2pt 0 rgb(255 255 255 / .6), 0 -.8pt 0 rgb(70 55 40 / .22); }
.ch-head h1, .ch-head .intro, .ch-head .eyebrow { position: relative; max-width: 128mm; }
.recognize { margin-top: 8pt; padding-top: 4pt; border-top: .5pt solid var(--rule); }
.recognize .h2 { font-style: italic; }
.recognize ul { list-style: none; margin: 0; padding: 0; }
.recognize li { position: relative; padding-left: 14pt; margin-bottom: 4pt; font-family: Tinos, serif; font-size: 12.5pt; line-height: 1.35; }
.recognize li::before { content: ""; position: absolute; left: 0; top: .7em; width: 8pt; border-top: .6pt solid var(--soft); }
.quote { margin-top: 16pt; }
.card { margin: 0; padding: 15pt 16pt 14pt 18pt; background: #d8d3c8 url(${A}/textures/card.jpg) center / cover; border-radius: 1.5pt; box-shadow: 0 0 0 .5pt rgb(70 58 44 / .2), 0 6pt 14pt -9pt rgb(60 45 30 / .5); }
.card blockquote { margin: 0; font-size: 15.5pt; line-height: 1.3; -webkit-text-stroke: .02em currentColor; }
.card figcaption { font-size: 15.5pt; line-height: 1.3; margin-top: 3pt; -webkit-text-stroke: .02em currentColor; }
.ref { font-size: 8.5pt; color: var(--soft); margin-top: 5pt; }
.why { margin-top: 6pt; }
.why .lab { margin-top: 8pt; margin-bottom: 2pt; }
.fn, .cap { font-size: 8pt; color: var(--soft); line-height: 1.45; border-top: .5pt solid var(--rule); padding-top: 4pt; margin-top: 8pt; }
sup { font-size: .55em; vertical-align: super; line-height: 0; }
.block { margin-top: 16pt; padding-top: 2pt; border-top: .5pt solid var(--rule); }
.todo { list-style: none; margin: 0; padding: 0; }
.todo li { display: flex; gap: 9pt; margin-bottom: 6pt; }
.todo .box { flex: none; width: 9pt; height: 9pt; margin-top: 3pt; border: .8pt solid var(--ink); border-radius: 1pt; }
.question { font-size: 14pt; line-height: 1.35; }
.closing { margin-top: 18pt; padding-top: 12pt; border-top: .5pt solid var(--rule); text-align: center; }
.closing .col { width: 9mm; height: 9mm; fill: none; stroke: var(--soft); stroke-width: 1.1; }
.closing p { font-style: italic; font-size: 15pt; line-height: 1.3; max-width: 120mm; margin: 4pt auto 0; }
/* toc */
.toc { list-style: none; margin: 10pt 0 0; padding: 0; }
.toc li { display: grid; grid-template-columns: 11mm 1fr; padding: 4.2pt 0; border-bottom: .5pt solid var(--rule); break-inside: avoid; }
.toc .n { font-family: Tinos, serif; color: var(--faint); }
.toc a { text-decoration: none; font-size: 13pt; line-height: 1.2; }
.toc small { display: block; font-size: 8.8pt; font-style: italic; color: var(--soft); }
/* stoics */
.st-head { display: grid; grid-template-columns: 52mm 1fr; gap: 8mm; align-items: start; margin-bottom: 6pt; }
.plate { width: 52mm; height: 65mm; object-fit: cover; border-radius: 1.5pt; box-shadow: 0 0 0 .5pt rgb(70 58 44 / .25); }
.st-head .cap { border: 0; padding: 0; }
/* sources */
.src .h3 { font-family: Tinos, serif; font-weight: 400; font-size: 13pt; margin: 12pt 0 3pt; }
.src ol { margin: 0; padding-left: 14pt; font-size: 8.6pt; line-height: 1.45; }
.src li { margin-bottom: 3pt; break-inside: avoid; }
.src .url { color: var(--soft); word-break: break-all; }
.note { margin-top: 10pt; padding: 10pt 12pt; border: .5pt solid var(--rule); border-radius: 1.5pt; }
</style></head><body><img class="bg" src="${A}/textures/paper-portrait.jpg" alt=""><div class="sheet">

<section class="cover">
  ${COLUMN}
  <p class="title">The pure.wise<br>Handbook</p>
  <p class="sub">${esc(book.subtitle)}</p>
  <p class="by">pure.wise</p>
</section>

<section class="page" id="how">
  <div class="ch-top"></div>
  <h1 class="ol">How to use this handbook</h1><p class="h1v" aria-hidden="true">How to use this handbook</p>
  <p class="intro">Almost two thousand years ago, a student of Epictetus wrote down his teacher’s core ideas in a small book called the <i>Enchiridion</i>. The word means “handbook”: something you keep at hand, to open in the moment you need it.</p>
  <p>This Handbook does the same for modern life. You don’t need to read it from the first page to the last. When something happens to you, open the contents, find your situation, and go straight to it.</p>
  <p class="h2">Inside every chapter</p>
  <p><b>You’ll recognize this if…</b> A few lines that describe the moment you’re in.</p>
  <p><b>Real quotes.</b> From Marcus Aurelius, Seneca and Epictetus, each with its exact reference and translator.</p>
  <p><b>Who he was, why he said it, what it means, how to use it today.</b> The context around the words, explained in plain English, and turned into something you can use.</p>
  <p><b>Three things to do today.</b> Small, concrete actions. Tick the boxes with a pen if you print it.</p>
  <p><b>A question to sit with</b>, and a closing line.</p>
  <p class="h2">About the quotes</p>
  <p>Every quote was checked word for word against a public-domain translation. Where old English was lightly modernised (“thou” to “you”) or a translator’s note in brackets was left out, the quote is marked <i>adapted</i>, and the original wording is given in a footnote. The full list of sources is at the end.</p>
  <div class="note"><p style="margin:0">This is a philosophy guide, not therapy or medical advice. If you’re going through something very heavy, please talk to someone you trust or a mental health professional, or contact a local helpline.</p></div>
</section>

<section class="page" id="contents">
  <div class="ch-top"></div>
  <h1 class="ol">Contents</h1><p class="h1v" aria-hidden="true">Contents</p>
  <ul class="toc">
    ${book.chapters.map((c) => `<li><span class="n">${ROMAN[c.number]}</span><a href="#ch-${c.id}">${esc(c.title)}<small>${esc(c.card_subtitle)}</small></a></li>`).join("")}
    <li><span class="n">·</span><a href="#stoics">The Stoics<small>Marcus Aurelius, Seneca, Epictetus</small></a></li>
    <li><span class="n">·</span><a href="#sources">Sources<small>Every quote and where it comes from</small></a></li>
    <li><span class="n">·</span><a href="#how">How to use this handbook</a></li>
  </ul>
</section>

${book.chapters.map(chapter).join("")}

<section class="page" id="stoics">
  <div class="ch-top">${up}</div>
  <h1>The Stoics</h1>
  <p class="intro">An emperor, an adviser to a tyrant, and a former slave. All three asked how to live well when you control so little.</p>
  <ul class="toc">${stoics.map((s) => `<li><span class="n">${s.name[0]}</span><a href="#st-${s.id}">${esc(s.name)}<small>${esc(s.dates)} · ${esc(s.tagline)}</small></a></li>`).join("")}</ul>
</section>
${stoics.map(stoicPage).join("")}

<section class="page src" id="sources">
  <div class="ch-top">${up}</div>
  <h1>Sources</h1>
  <p class="intro">Every line in this Handbook was checked word for word against a public-domain translation.</p>
  <p><b>Marcus Aurelius</b>, <i>Meditations</i>, tr. George Long (1862): gutenberg.org/ebooks/15877<br>
  <b>Seneca</b>, <i>Moral Letters to Lucilius</i>, tr. Richard M. Gummere (1917–1925): en.wikisource.org/wiki/Moral_letters_to_Lucilius<br>
  <b>Seneca</b>, <i>On Anger</i>, <i>On the Firmness of the Wise Man</i>, <i>On the Shortness of Life</i>, tr. Aubrey Stewart (1889): gutenberg.org/ebooks/64576<br>
  <b>Epictetus</b>, <i>Enchiridion</i> and <i>Discourses</i>, tr. George Long (1877): gutenberg.org/ebooks/10661</p>
  <p>Portraits: public-domain images from Wikimedia Commons (bust of Marcus Aurelius, Glyptothek, Munich; 19th-century engraving of the Berlin double herm of Seneca; imagined portrait of Epictetus, Oxford, 1715).</p>
  ${book.chapters.map((c) => `<p class="h3">${ROMAN[c.number]}. ${esc(c.title)}</p><ol>${c.quotes.map((q) => `<li>“${esc(q.text.length > 80 ? q.text.slice(0, 78).replace(/\s+\S*$/, "") + "…" : q.text)}” ${esc(q.author)}, <i>${esc(q.work)}</i> ${esc(q.reference)}, tr. ${esc(q.translator)}, ${q.adapted ? "adapted" : "exact"}. <a class="url" href="${esc(q.source_url)}">${esc(q.source_url.replace(/^https?:\/\//, ""))}</a></li>`).join("")}</ol>`).join("")}
</section>

<section class="page" id="end">
  <div class="ch-top"></div>
  <h1 class="ol">Keep it at hand</h1><p class="h1v" aria-hidden="true">Keep it at hand</p>
  <p class="intro">The pure.wise Handbook is also an app for your phone, with search, a quote of the day and your saved lines. You’ll find the link in your Gumroad receipt.</p>
  <p>One Stoic quote a day: TikTok @pure.wise5</p>
  <div class="note"><p style="margin:0">This is a philosophy guide, not therapy or medical advice. If you’re going through something very heavy, please talk to someone you trust or a mental health professional, or contact a local helpline.</p></div>
  <p class="cap" style="margin-top:20pt">© pure.wise. Quotes from public-domain translations. Explanations, design and images © pure.wise. Version ${esc(book.version)}. For personal use; please don’t share this file publicly.</p>
</section>
</div></body></html>`;

fs.mkdirSync("private/print", { recursive: true });
fs.writeFileSync("private/print/handbook.html", html);

const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage();
await page.goto("http://localhost:5173/private/print/handbook.html", { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
const OUT = "private/The-pure-wise-Handbook.pdf";
await page.pdf({
  path: OUT, width: "210mm", height: "279.4mm", printBackground: true, preferCSSPageSize: true,
  outline: true, tagged: true,
});
await browser.close();
console.log("PDF:", OUT, (fs.statSync(OUT).size / 1024 / 1024).toFixed(1) + " MB");

/* ============================================================ FREE SAMPLE (shareable lead magnet) */
const sb = { window: {} };
vm.runInNewContext(fs.readFileSync("config.js", "utf8"), sb);
const CFG = sb.window.PW_CONFIG;
const GUM = /^https?:/.test(CFG.GUMROAD_LINK || "") ? CFG.GUMROAD_LINK : (CFG.SITE_URL || "https://www.tiktok.com/@pure.wise5");
fn = 0;
const freeCh = book.chapters.find((c) => c.free);
const others = book.chapters.filter((c) => !c.free);
const LOCK = `<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="10.5" width="13" height="9.5" rx="1.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>`;
const prefix = html.slice(0, html.indexOf('<section class="cover">'))
  .replace("</style>", `
.tag { display: inline-block; font-family: Literata, serif; font-size: 8pt; letter-spacing: .2em; text-transform: uppercase; border: .6pt solid var(--ink); padding: 3pt 8pt; margin-bottom: 8mm; align-self: flex-start; }
.shots { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5mm; margin: 14pt 0 6pt; }
.shot { break-inside: avoid; }
.shot img { display: block; width: 36mm; margin: 0 auto 4pt; border-radius: 5mm; border: 2.2mm solid #1b1918; box-shadow: 0 6pt 14pt -8pt rgb(30 20 10 / .6); }
.shot p { font-size: 8.2pt; text-align: center; margin: 0; color: var(--soft); }
.shot b { color: var(--ink); }
.locked { margin-top: 16pt; padding-top: 8pt; border-top: .5pt solid var(--rule); }
.locked .row { display: flex; align-items: baseline; gap: 8pt; }
.locked .n { font-family: Tinos, serif; color: var(--faint); min-width: 9mm; }
.locked .t { font-family: Tinos, serif; font-size: 16pt; }
.locked .s { font-style: italic; color: var(--soft); font-size: 9.5pt; margin: 0 0 6pt 17pt; }
.inside { display: flex; gap: 6pt; align-items: center; font-size: 8.6pt; color: var(--soft); margin-top: 5pt; }
.lock { flex: none; width: 10pt; height: 10pt; fill: none; stroke: var(--ink); stroke-width: 1.4; stroke-linecap: round; }
.cta { display: inline-block; margin-top: 8pt; padding: 9pt 16pt; background: rgb(24 21 20 / .92); color: #efe9dd; text-decoration: none; font-family: Tinos, serif; font-size: 13pt; border-radius: 1.5pt; }
.getlist li { margin-bottom: 4pt; }
.tiny-note { font-size: 9pt; color: var(--soft); }
.toc .tt { font-family: Tinos, serif; font-size: 13pt; line-height: 1.2; }
.toc .tt small { display: block; font-family: Literata, serif; font-size: 8.8pt; font-style: italic; color: var(--soft); }
</style>`);

const sample = `${prefix}
<section class="cover">
  ${COLUMN}
  <span class="tag">Free sample</span>
  <p class="title">The pure.wise<br>Handbook</p>
  <p class="sub">${esc(book.subtitle)}</p>
  <p class="by">pure.wise</p>
</section>

<section class="page" id="app">
  <div class="ch-top"></div>
  <h1 class="ol">How the Handbook works</h1><p class="h1v" aria-hidden="true">How the Handbook works</p>
  <p class="intro">Epictetus’ <i>Enchiridion</i> means “handbook”: a small book to keep at hand, to open in the moment you need it. The pure.wise Handbook is an app for your phone that does exactly that.</p>
  <div class="shots">
    <div class="shot"><img src="${A}/site/shot-today.jpg" alt=""><p><b>Today.</b> One real Stoic quote a day.</p></div>
    <div class="shot"><img src="${A}/site/shot-search.jpg" alt=""><p><b>Search in your own words.</b> “They only call when they need something.”</p></div>
    <div class="shot"><img src="${A}/site/shot-situations.jpg" alt=""><p><b>14 situations</b>, from fake friends to losing someone.</p></div>
    <div class="shot"><img src="${A}/site/shot-why.jpg" alt=""><p><b>Why he said it.</b> Who, when, what it means, what to do.</p></div>
  </div>
</section>

<section class="page" id="steps">
  <div class="ch-top"></div>
  <h1 class="ol">In three steps</h1><p class="h1v" aria-hidden="true">In three steps</p>
  <p><b>1. Something happens.</b> A friend lets you down, someone disrespects you, you fail, you’re afraid. You open the Handbook.</p>
  <p><b>2. Find your situation.</b> Tap one of the 14 situations, or type what’s happening in your own words.</p>
  <p><b>3. Read what the Stoics would do, and act today.</b> Real quotes, who said them and why, what they mean, three small actions and one question to sit with.</p>
  <p class="h2">Also inside</p>
  <ul class="getlist">
    <li>A quote of the day, and a place to save the lines that stop you.</li>
    <li>Evening mode, on dark warm paper.</li>
    <li>The lives of Marcus Aurelius, Seneca and Epictetus.</li>
    <li>Works offline: add it to your home screen on iPhone or Android.</li>
    <li>Every quote checked word for word, with its exact source.</li>
  </ul>
  <p style="margin-top:12pt"><a class="cta" href="${esc(GUM)}">Get the full Handbook →</a></p>
</section>

${(() => {
  const c = freeCh;
  const show = [c.quotes[0], c.quotes[1]];
  const rest = c.quotes.length - show.length;
  return `<section class="chapter" id="ch-${c.id}">
  <div class="ch-top"></div>
  <div class="ch-head">
    <span class="emboss" aria-hidden="true">${ROMAN[c.number]}</span>
    <p class="eyebrow">A taste of situation ${c.number} of ${book.chapters.length}</p>
    <h1 class="ol">${esc(c.title)}</h1><p class="h1v" aria-hidden="true">${esc(c.title)}</p>
    <p class="intro">${esc(c.intro)}</p>
  </div>
  <div class="recognize"><p class="h2">You’ll recognize this if…</p><ul>${c.recognize.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>
  ${show.map((q, i) => quote(q, i, show.length).replace(/<p class="count">[^<]*<\/p>/, "")).join("")}
  <div class="locked keep" style="border-top:0">
    <p class="inside" style="font-size:10pt">${LOCK}<span>The rest of this chapter is in the full Handbook: ${rest} more quotes (including Marcus Aurelius on the “wolfish friendship”), three things to do today, and a question to sit with.</span></p>
  </div>
</section>`;
})()}

<section class="page" id="more">
  <div class="ch-top"></div>
  <h1 class="ol">The other 13 situations</h1><p class="h1v" aria-hidden="true">The other 13 situations</p>
  <p class="intro">Each one is a short lesson with real quotes, the story behind them, and what to do today. All inside the full Handbook.</p>
  <ul class="toc">${others.map((c) => `<li><span class="n">${ROMAN[c.number]}</span><span class="tt">${esc(c.title)}<small>${esc(c.card_subtitle)}</small></span></li>`).join("")}</ul>
  <p class="inside" style="margin-top:10pt">${LOCK}<span>Unlocked in the app and the complete PDF.</span></p>
</section>

<section class="page" id="get">
  <div class="ch-top"></div>
  <h1 class="ol">Keep it at hand</h1><p class="h1v" aria-hidden="true">Keep it at hand</p>
  <p class="intro">You’ve had a taste of 1 of 14 situations. The full pure.wise Handbook includes:</p>
  <ul class="getlist">
    <li><b>The app</b> for iPhone and Android: all 14 situations, ${allQuotes.length} real quotes with full explanations, search in your own words, quote of the day, saved lines, works offline.</li>
    <li><b>The complete Handbook as a PDF</b>, with clickable contents.</li>
    <li><b>The three Stoics</b>: who Marcus Aurelius, Seneca and Epictetus really were.</li>
    <li><b>Free updates</b> when new situations are added.</li>
  </ul>
  <p><a class="cta" href="${esc(GUM)}">Get the Handbook →</a></p>
  <p style="margin-top:14pt">One Stoic quote a day: <a href="https://www.tiktok.com/@pure.wise5">TikTok @pure.wise5</a></p>
  <div class="note"><p style="margin:0">This is a philosophy guide, not therapy or medical advice. If you’re going through something very heavy, please talk to someone you trust or a mental health professional, or contact a local helpline.</p></div>
  <p class="cap" style="margin-top:20pt">© pure.wise. Quotes from public-domain translations; each one shows its source. This free sample may be shared freely.</p>
</section>
</div></body></html>`;
fs.writeFileSync("private/print/sample.html", sample);
{
  const browser2 = await chromium.launch({ channel: "msedge" });
  const page2 = await browser2.newPage();
  await page2.goto("http://localhost:5173/private/print/sample.html", { waitUntil: "networkidle" });
  await page2.evaluate(() => document.fonts.ready);
  const OUT2 = "private/The-pure-wise-Handbook-Free-Sample.pdf";
  await page2.pdf({ path: OUT2, width: "210mm", height: "279.4mm", printBackground: true, preferCSSPageSize: true, outline: true, tagged: true });
  await browser2.close();
  console.log("PDF:", OUT2, (fs.statSync(OUT2).size / 1024 / 1024).toFixed(1) + " MB");
}
