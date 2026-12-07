// Builds the public pages from content/handbook.json + config.js:
//   index.html (sales page) · free/index.html · links/index.html · legal/index.html
// Usage: node tools/build-site.mjs   (also part of: npm run build)
import fs from "node:fs";
import vm from "node:vm";

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync("config.js", "utf8"), sandbox);
const C = sandbox.window.PW_CONFIG;
const book = JSON.parse(fs.readFileSync("content/handbook.json", "utf8"));
const free = book.chapters.find((c) => c.free);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"];
const SITE = (C.SITE_URL || "").replace(/\/$/, "");
const abs = (p) => (SITE ? SITE + "/" + p : p);
const GUM = C.GUMROAD_LINK;
const PRICE = C.PRICE;
const nQuotes = book.chapters.reduce((n, c) => n + (c.quotes || []).length, 0);

const ARROW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h14.5M13.5 6.5 19 12l-5.5 5.5"/></svg>`;
const COLUMN = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.8 4.6h14.4M6.6 6.6c1.6 1.2 9.2 1.2 10.8 0M8.6 8.9v8.6M12 8.9v8.6M15.4 8.9v8.6M7.4 18h9.2M5.6 20h12.8"/></svg>`;

function head({ title, desc, og, path, depth, extraCss = [] }) {
  const up = "../".repeat(depth);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="pure.wise">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(abs("assets/site/" + og))}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
${SITE ? `<meta property="og:url" content="${esc(SITE + "/" + path)}">\n<link rel="canonical" href="${esc(SITE + "/" + path)}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#d9d4c9">
${C.GOATCOUNTER_CODE ? `<meta name="pw-goatcounter" content="${esc(C.GOATCOUNTER_CODE)}">` : ""}
<link rel="icon" href="${up}assets/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${up}assets/icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${up}assets/icons/apple-touch-icon.png">
<link rel="preload" href="${up}assets/fonts/tinos-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}assets/css/pw.css">
${extraCss.map((c) => `<link rel="stylesheet" href="${up}${c}">`).join("\n")}
<link rel="stylesheet" href="${up}assets/css/site.css">
</head>`;
}
const svgDefs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="ink-rough"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="0.9"/></filter></svg>`;
const topbar = (up, page) => `<header class="site-top paper-bar-top"><div class="in">
  <a class="wm" href="${up}handbook/" aria-label="The pure.wise Handbook">${COLUMN}<span>pure.wise</span></a>
  <a class="btn ink sm cta-sm" href="${esc(GUM)}" data-track="get-handbook">Get the Handbook</a>
</div></header>`;
const footer = (up) => `<footer class="site-foot"><div class="wrap">
  ${COLUMN}
  <nav><a href="${up}handbook/">The Handbook</a><a href="${up}">Links</a><a href="${up}free/">Free chapter</a><a href="${esc(C.TIKTOK_LINK)}" target="_blank" rel="noopener">TikTok</a>${C.INSTAGRAM_LINK ? `<a href="${esc(C.INSTAGRAM_LINK)}" target="_blank" rel="noopener">Instagram</a>` : ""}<a href="${up}legal/">Privacy & terms</a></nav>
  <p>© pure.wise. Quotes from public-domain translations. A philosophy guide, not therapy or medical advice.</p>
</div></footer>`;
const scripts = (up) => `<script src="${up}assets/js/site.js" defer></script>`;

/* ---------- quote markup (same as the app) ---------- */
const inkWords = (t) => t.split(/\s+/).map((w, i) => `<span class="w" style="--i:${i}">${esc(w)}</span>`).join(" ");
const qcard = (q, cls = "") => `<figure class="qcard ink-words ${cls}" style="--n:${q.text.split(/\s+/).length}"><blockquote aria-label="${esc(q.text)}">${inkWords(q.text)}</blockquote><figcaption class="author">- ${esc(q.author)}</figcaption></figure>`;
const qref = (q) => `<p class="qref"><span class="work">${esc(q.work)}</span> ${esc(q.reference)} · tr. ${esc(q.translator)}${q.adapted ? `<span class="adapted">adapted from ${esc(q.translator)}’s translation</span>` : ""}</p>`;
const CHEV = `<svg class="icon chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9.5 6 6 6-6"/></svg>`;
const SCROLL = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h11.5v13a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2v-1.5H14v1.5a2 2 0 0 0 2 2"/><path d="M7 4.5a2 2 0 0 0-2 2V16M9.5 8.5h6M9.5 11.5h6"/></svg>`;
const ordinal = ["", "One", "Two", "Three", "Four", "Five", "Six"];

/* ============================================================ SALES PAGE */
function salesPage() {
  const sample = book.chapters.flatMap((c) => c.quotes || []).find((q) => q.id === "marcus-meditations-12-17");
  const sit = book.chapters.map((c) => `<li class="paper-card"><span class="emboss-num" aria-hidden="true">${ROMAN[c.number]}</span><strong>${esc(c.title)}</strong><span>${esc(c.card_subtitle)}</span>${c.free ? `<a class="free-tag" href="../free/" data-track="free-chapter">Free to read →</a>` : ""}</li>`).join("");
  const shots = [["today", "Today: one quote a day"], ["situations", "Choose your situation"], ["search", "Or type what’s happening"], ["chapter", "Every chapter, step by step"], ["why", "Who said it, and why"]];
  const faq = [
    ["What do I get?", `The pure.wise Handbook as a private web app (14 situations, ${nQuotes} real quotes with full explanations, quote of the day, search, saved lines, the three Stoics’ biographies), plus the complete Handbook as a PDF.`],
    ["How do I access it after buying?", "Right after payment, Gumroad emails you a receipt with the link to the app, your access code and the PDF. Open the link on your phone, type the code once, and you’re in."],
    ["Does it work on iPhone and Android?", "Yes. It runs in Safari and Chrome, and you can add it to your home screen so it opens like an app. The app shows you how, step by step."],
    ["Does it work offline?", "Yes. After you open it once with internet, the whole Handbook is saved on your phone and works without a connection."],
    ["Is it therapy?", "No. It is a philosophy guide. If you’re going through something very heavy, please talk to someone you trust, a mental health professional, or a local helpline."],
    ["What if I don’t like it?", "Refunds follow the policy shown on the Gumroad product page before you buy."],
    ["Will there be new chapters?", "Yes. New situations will be added over time, and they are free for everyone who already has the Handbook."],
  ];
  return `${head({ title: "The pure.wise Handbook — What the Stoics would do in the hardest moments of life", desc: "Fake friends, disrespect, betrayal, fear, failure, loss. 14 situations, real Stoic quotes with their sources, and what to do today. An app for your phone, plus a PDF.", og: "og-default.jpg", path: "handbook/", depth: 1, extraCss: ["app/app.css"] })}
<body data-page="sales">${svgDefs}
${topbar("../")}
<main class="site">
  <section class="wrap hero">
    <div>
      <p class="eyebrow">The pure.wise Handbook</p>
      <h1 class="big">Something happened. What would a Stoic do?</h1>
      <p class="lede">${esc(book.subtitle)}.</p>
      <div class="btns">
        <a class="btn ink" href="${esc(GUM)}" data-track="get-handbook">Get the Handbook ${ARROW}</a>
        <a class="btn line" href="../free/" data-track="free-chapter">Read a free chapter</a>
      </div>
      ${C.FREE_SAMPLE_LINK ? `<p class="meta-row"><a href="${esc(C.FREE_SAMPLE_LINK)}" data-track="free-sample">Or get the free sample (PDF) →</a></p>` : ""}
      <p class="meta-row">14 situations · ${nQuotes} real quotes · works offline on iPhone and Android</p>
    </div>
    <div class="phone"><img src="../assets/site/shot-today.jpg" alt="The pure.wise Handbook app: today’s quote on paper" width="786" height="1704"></div>
  </section>

  <section class="s"><div class="narrow">
    <p class="eyebrow">Everyone goes through it</p>
    <h2 class="h">The moments nobody prepares you for</h2>
    <ul class="moments">
      <li>A friend who was only there when it suited them.</li>
      <li>Someone who treated you as less, in front of everyone.</li>
      <li>A fear that keeps you awake at 3 a.m.</li>
      <li>A failure you can’t stop replaying.</li>
      <li>Someone you lost.</li>
    </ul>
    <p class="lede">In that moment you don’t need another motivation video. You need clarity: what is in your control, what isn’t, and what to do next. That is exactly what the Stoics wrote about, two thousand years ago, in situations a lot like yours.</p>
  </div></section>

  <section class="s"><div class="narrow">
    <p class="eyebrow">What it is</p>
    <h2 class="h">A handbook to keep at hand</h2>
    <p>Epictetus’ <em>Enchiridion</em> literally means “handbook”: a small book to keep at hand, to open in the moment you need it.</p>
    <p>The pure.wise Handbook does the same for modern life. When something happens, you open it on your phone, find your situation (or just type what’s going on) and read what the Stoics would do. Then you do one thing about it, today.</p>
  </div></section>

  <section class="s"><div class="wrap">
    <p class="eyebrow">Inside</p>
    <h2 class="h">The 14 situations</h2>
    <ul class="sgrid">${sit}</ul>
  </div></section>

  <section class="s"><div class="wrap">
    <p class="eyebrow">Every chapter</p>
    <h2 class="h">A short, serious lesson. Not a list of quotes.</h2>
    <ol class="flow">
      <li><strong>You’ll recognize this</strong><p>A few lines that describe exactly what you’re going through.</p></li>
      <li><strong>Real quotes</strong><p>From Marcus Aurelius, Seneca and Epictetus, with their exact source.</p></li>
      <li><strong>Who said it, and why</strong><p>Who he was when he wrote it, and what was happening around the words.</p></li>
      <li><strong>What it really means</strong><p>In clear modern English, old words explained.</p></li>
      <li><strong>What to do today</strong><p>Three small actions, doable in minutes.</p></li>
      <li><strong>A question to sit with</strong><p>One question that stays with you after you close it.</p></li>
    </ol>
  </div></section>

  <section class="s"><div class="wrap">
    <p class="eyebrow">The app</p>
    <h2 class="h">Made to be opened in the moment</h2>
    <div class="shots">${shots.map(([f, c]) => `<figure><div class="phone"><img src="../assets/site/shot-${f}.jpg" alt="${esc(c)}" loading="lazy" width="786" height="1704"></div><figcaption>${esc(c)}</figcaption></figure>`).join("")}</div>
  </div></section>

  <section class="s"><div class="wrap cred">
    <div>
      <p class="eyebrow">Credibility</p>
      <h2 class="h">Every quote is real. Every quote has its source.</h2>
      <p>The internet is full of “Stoic quotes” that no Stoic ever wrote. Not one of them is in this Handbook.</p>
      <p>All ${nQuotes} quotes were checked word for word against public-domain translations (George Long, Richard M. Gummere, Aubrey Stewart), and each one shows its exact reference and translator. Where old English like “thou” was modernised, it says so, and the translator’s original words are one tap away.</p>
    </div>
    <div>${sample ? qcard(sample) + qref(sample) : ""}</div>
  </div></section>

  <section class="s"><div class="narrow">
    <p class="eyebrow">What you get</p>
    <h2 class="h">The Handbook, on your phone</h2>
    <ul class="get">
      <li><span><strong>The app.</strong> Installable on your home screen, works offline, on iPhone and Android.</span></li>
      <li><span><strong>14 situations</strong>, ${nQuotes} real quotes, each with who said it, why, what it means and how to use it today.</span></li>
      <li><span><strong>Search in your own words.</strong> Type “they only call when they need something” and it finds the right chapter.</span></li>
      <li><span><strong>A quote of the day</strong>, and a place to save the lines that stop you.</span></li>
      <li><span><strong>The three Stoics</strong>: who Marcus Aurelius, Seneca and Epictetus really were.</span></li>
    </ul>
    <div class="bonus paper-card"><p class="eyebrow">Bonus</p><p style="margin:0">The complete Handbook as a <strong>PDF</strong>, with a clickable table of contents. To read on any screen, or print.</p></div>
  </div></section>

  <section class="s"><div class="narrow">
    <p class="eyebrow">From pure.wise</p>
    <h2 class="h">One Stoic quote a day</h2>
    <p>pure.wise shares one Stoic quote a day, on rough paper, in plain ink. Thousands of people follow it, and the videos have been watched more than two million times. This Handbook is what those quotes look like when you have time to go deeper.</p>
    <p><a href="${esc(C.TIKTOK_LINK)}" target="_blank" rel="noopener" data-track="tiktok">Follow @pure.wise5 on TikTok →</a></p>
  </div></section>

  <section class="s"><div class="narrow faq">
    <p class="eyebrow">Questions</p>
    <h2 class="h">Before you ask</h2>
    ${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
  </div></section>

  <section class="s final"><div class="narrow">
    <p class="eyebrow">The pure.wise Handbook</p>
    <h2 class="h">Keep it at hand.</h2>
    <p class="price">${esc(PRICE)}</p>
    <div class="btns"><a class="btn ink" href="${esc(GUM)}" data-track="get-handbook">Get the Handbook ${ARROW}</a></div>
    <p class="tiny" style="margin-top:1rem">Instant access by email · App + PDF · Secure payment by Gumroad</p>
  </div></section>
</main>
${footer("../")}
${scripts("../")}
</body></html>
`;
}

/* ============================================================ FREE CHAPTER */
function freePage() {
  const c = free;
  const quotes = c.quotes.map((q, i) => `
    <article class="quote" id="q-${q.id}">
      <span class="count">${ordinal[i + 1]} of ${c.quotes.length}</span>
      ${qcard(q)}
      ${qref(q)}
      <div class="quote-actions"><button class="btn-line why-toggle" type="button" aria-expanded="false" aria-controls="why-${q.id}">Why he said it ${CHEV}</button></div>
      <div class="collapse" id="why-${q.id}"><div><div class="inner">
        <section class="why-block"><h3>Who he was</h3><p>${esc(q.who_he_was)}</p></section>
        <section class="why-block"><h3>Why he said it</h3><p>${esc(q.why)}</p></section>
        <section class="why-block"><h3>What it really means</h3><p>${esc(q.meaning)}</p></section>
        <section class="why-block"><h3>How to use it today</h3><p>${esc(q.today)}</p></section>
      </div></div></div>
      ${q.adapted ? `<button class="btn-line orig-toggle" type="button" aria-expanded="false" aria-controls="orig-${q.id}">${SCROLL} Original translation</button>
      <div class="collapse" id="orig-${q.id}"><div><div class="inner original"><p>“${esc(q.original)}”</p>${q.adaptation_note ? `<p class="note">${esc(q.adaptation_note)}</p>` : ""}</div></div></div>` : ""}
    </article>`).join("");
  const rest = book.chapters.filter((x) => !x.free).map((x) => `<li>${esc(x.title)}</li>`).join("");
  return `${head({ title: `${c.title} — a free chapter of The pure.wise Handbook`, desc: `What the Stoics would do about fake friends: ${c.quotes.length} real quotes from Seneca, Epictetus and Marcus Aurelius, what they mean, and what to do today.`, og: "og-free.jpg", path: "free/", depth: 1, extraCss: ["app/app.css"] })}
<body data-page="free">${svgDefs}
${topbar("../")}
<main class="site"><div class="narrow">
  <header class="ch-head">
    <span class="emboss-num big" aria-hidden="true">${ROMAN[c.number]}</span>
    <p class="eyebrow">Free chapter · Situation ${c.number} of ${book.chapters.length}</p>
    <h1>${esc(c.title)}</h1>
    <p class="ch-intro">${esc(c.intro)}</p>
  </header>
  <section class="recognize"><h2>You’ll recognize this if…</h2><ul>${c.recognize.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></section>
  ${quotes}
  <section class="block"><h2>Three things to do today</h2><ol class="plain-actions">${c.actions.map((a) => `<li>${esc(a)}</li>`).join("")}</ol></section>
  <section class="block question"><h2>A question to sit with</h2><p>${esc(c.question)}</p></section>
  <section class="closing">${COLUMN.replace("<svg", '<svg class="icon colmark"')}<p>${esc(c.closing)}</p></section>
  <div id="chapter-end"></div>
  <section class="end-cta paper-card">
    <p class="eyebrow">The pure.wise Handbook</p>
    <h2>That was 1 of 14 situations.</h2>
    <p>The other 13 are waiting in the app, with ${nQuotes - c.quotes.length} more real quotes, search, a quote of the day, and the PDF.</p>
    <ul class="rest">${rest}</ul>
    <div class="btns">
      <a class="btn ink" href="${esc(GUM)}" data-track="get-handbook">Get the Handbook ${ARROW}</a>
      <a class="btn line" href="../handbook/" data-track="sales-page">See what’s inside</a>
      ${C.FREE_SAMPLE_LINK ? `<a class="btn line" href="${esc(C.FREE_SAMPLE_LINK)}" data-track="free-sample">Free sample (PDF)</a>` : ""}
    </div>
  </section>
  <p style="text-align:center"><button class="btn line sm" type="button" id="shareChapter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5V4M7.8 8.2 12 4l4.2 4.2M6.5 11.5H5.2v8.3h13.6v-8.3h-1.3"/></svg><span>Share this chapter</span></button></p>
</div></main>
${footer("../")}
${scripts("../")}
</body></html>
`;
}

/* ============================================================ LINK IN BIO */
// depth 0 = home (/), depth 1 = /links/ (the address in the TikTok bio): same page; its own canonical URL so GoatCounter counts /links separately
function linksPage(depth = 0) {
  const up = "../".repeat(depth);
  return `${head({ title: "pure.wise", desc: "Nothing is yours but your mind. The pure.wise Handbook, a free chapter, and one Stoic quote a day.", og: "og-links.jpg", path: depth ? "links/" : "", depth })}
<body data-page="links">${svgDefs}
<main class="links-page paper-page">
  ${COLUMN.replace("<svg", '<svg class="mark"')}
  <h1>pure.wise</h1>
  <p class="bio">Nothing is yours but your mind.</p>
  <ul class="link-list">
    <li><a class="btn ink" href="${esc(GUM)}" data-track="links-get-handbook">Get The pure.wise Handbook</a>
      ${C.LAUNCH_NOTE ? `<p class="launch-note">${esc(C.LAUNCH_NOTE)}</p>` : ""}</li>
    <li><a class="btn paper paper-card" href="${up}free/" data-track="links-free-chapter">Read a free chapter</a></li>
    ${C.FREE_SAMPLE_LINK ? `<li><a class="btn paper paper-card" href="${esc(C.FREE_SAMPLE_LINK)}" data-track="links-free-sample">Free sample (PDF)</a></li>` : ""}
    <li><a class="btn paper paper-card" href="${esc(C.TIKTOK_LINK)}" target="_blank" rel="noopener" data-track="links-tiktok">TikTok @pure.wise5</a></li>
    ${C.INSTAGRAM_LINK ? `<li><a class="btn paper paper-card" href="${esc(C.INSTAGRAM_LINK)}" target="_blank" rel="noopener" data-track="links-instagram">Instagram</a></li>` : ""}
  </ul>
  ${C.RECOMMENDED_LINK && C.RECOMMENDED_TEXT ? `<p class="recommend"><a class="btn line sm" href="${esc(C.RECOMMENDED_LINK)}" target="_blank" rel="noopener" data-track="links-recommended">${esc(C.RECOMMENDED_TEXT)}</a></p>` : ""}
  <p class="tiny" style="margin-top:${C.RECOMMENDED_LINK ? "1.4rem" : "2.4rem"}"><a href="${up}legal/">Privacy & terms</a></p>
</main>
${scripts(up || "./")}
</body></html>
`;
}

/* ============================================================ LEGAL */
function legalPage() {
  const email = C.CONTACT_EMAIL;
  return `${head({ title: "Privacy & terms — pure.wise", desc: "Privacy and terms for The pure.wise Handbook: no accounts, no cookies, no personal data stored by this site.", og: "og-default.jpg", path: "legal/", depth: 1 })}
<body data-page="legal">${svgDefs}
${topbar("../")}
<main class="site"><div class="narrow legal" style="padding-top:2.4rem;padding-bottom:3rem">
  <p class="eyebrow">pure.wise</p>
  <h1 class="big" style="font-size:clamp(2.2rem,9vw,3rem)">Privacy & terms</h1>
  <p class="lede">Short and honest. Last updated: ${new Date().toISOString().slice(0, 10)}.</p>

  <h2>No accounts, no personal data</h2>
  <p>This website and the Handbook app do not ask you to create an account, and do not collect or store any personal data on a server. There is no server: the site is a set of static pages.</p>
  <p>Things you do in the app (saved quotes, ticked actions, evening mode, your access code, your reading position) are stored only on your own device, in your browser’s local storage. You can delete them at any time by clearing your browser’s data for this site.</p>

  <h2>No cookies, privacy-friendly statistics</h2>
  <p>This site does not use cookies. To understand which pages are useful, the public pages use GoatCounter, a privacy-friendly statistics service that counts page views without cookies and without collecting personal data. The Handbook app itself does not send any statistics.</p>

  <h2>Purchases</h2>
  <p>The Handbook is sold through Gumroad, which acts as the merchant of record. Your payment details, email address and any taxes (such as EU VAT) are handled by Gumroad under its own privacy policy and terms. pure.wise never sees your payment details.</p>

  <h2>Your access</h2>
  <p>Buying the Handbook gives you a personal licence to use the app and the PDF. Please don’t share your access code or the files publicly. Refunds follow the policy shown on the Gumroad product page.</p>

  <h2>Content</h2>
  <p>The quotes come from public-domain translations of Marcus Aurelius, Seneca and Epictetus; the sources are listed inside the app. The explanations, design and images in the Handbook are © pure.wise.</p>
  <p>This is a philosophy guide, not therapy or medical advice. If you’re going through something very heavy, please talk to someone you trust or a mental health professional, or contact a local helpline.</p>

  <h2>Contact</h2>
  <p>Questions? Write to <a href="mailto:${esc(email)}">${esc(email)}</a>.</p>
</div></main>
${footer("../")}
${scripts("../")}
</body></html>
`;
}

fs.writeFileSync("index.html", linksPage(0));
fs.mkdirSync("links", { recursive: true });
fs.writeFileSync("links/index.html", linksPage(1));
// pages that only send visitors on to the new address (old links keep working)
const redirect = (to, keepHash = false) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>pure.wise</title>
<meta name="robots" content="noindex"><link rel="canonical" href="${SITE}${to}">
<meta http-equiv="refresh" content="0; url=${to}">
<script>location.replace(${JSON.stringify(to)}${keepHash ? " + location.hash" : ""});</script></head>
<body style="font-family:Georgia,serif;padding:2rem">Moved to <a href="${to}">${SITE}${to}</a></body></html>
`;
const REDIRECTS = [["purewise", "/"], ["purewise/links", "/"], ["purewise/handbook", "/handbook/"],
  ["purewise/free", "/free/"], ["purewise/legal", "/legal/"], ["purewise/app", "/app/", true]];
for (const [dir, to, h] of REDIRECTS) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(`${dir}/index.html`, redirect(to, h)); }
// the old app address had its own offline service worker: replace it with one that removes itself and sends the phone to /app/
fs.writeFileSync("purewise/app/sw.js", `/* retired: the app moved to /app/ */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: "window" })) c.navigate("/app/" + new URL(c.url).hash);
})()));
`);
for (const [dir, fn] of [["handbook", salesPage], ["free", freePage], ["legal", legalPage]]) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/index.html`, fn());
}
console.log("site pages written: / (links), handbook/, free/, legal/ + redirects from old /purewise/ addresses");
