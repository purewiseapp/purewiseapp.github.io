/* ============================================================
   pure.wise — The Handbook (app)
   Vanilla JS, hash routing, everything stored on the device.
   ============================================================ */
(function () {
  "use strict";

  const CONTENT_URL = "../content/handbook.json";
  const CFG = window.PW_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const view = $("#view");
  const store = {
    get(k, d) { try { const v = localStorage.getItem("pw." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("pw." + k, JSON.stringify(v)); } catch (e) {} },
  };

  let BOOK = null;
  let ALL_QUOTES = [];

  /* ---------- helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const todayKey = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const dayNumber = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
  const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"];
  const ordinal = ["", "One", "Two", "Three", "Four", "Five", "Six"];
  const chapterById = (id) => BOOK.chapters.find((c) => c.id === id);
  const ready = (c) => c && Array.isArray(c.quotes) && c.quotes.length > 0;
  const tiktok = () => CFG.TIKTOK_LINK || "https://www.tiktok.com/@pure.wise5";

  const ICON = {
    star: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.8 2.45 5.1 5.55.72-4.07 3.85 1.02 5.5L12 16.3l-4.95 2.67 1.02-5.5L4 9.62l5.55-.72Z"/></svg>',
    chev: '<svg class="icon chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9.5 6 6 6-6"/></svg>',
    arrow: '<svg class="icon arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h14.5M13.5 6.5 19 12l-5.5 5.5"/></svg>',
    share: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5V4M7.8 8.2 12 4l4.2 4.2M6.5 11.5H5.2v8.3h13.6v-8.3h-1.3"/></svg>',
    scroll: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h11.5v13a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2v-1.5H14v1.5a2 2 0 0 0 2 2"/><path d="M7 4.5a2 2 0 0 0-2 2V16M9.5 8.5h6M9.5 11.5h6"/></svg>',
    search: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>',
    column: '<svg class="icon colmark" viewBox="0 0 24 24" aria-hidden="true"><use href="#column"/></svg>',
    box: '<svg class="box" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="1.5"/><path d="M6.5 12.5 10.5 16.5 18 7.5"/></svg>',
  };

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ---------- theme ---------- */
  function setTheme(t, save) {
    document.documentElement.dataset.theme = t;
    if (save) store.set("theme", t);
    $("#themeToggle").setAttribute("aria-label", t === "night" ? "Day mode" : "Evening mode");
  }
  $("#themeToggle").addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "night" ? "day" : "night", true));
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => { if (!store.get("theme")) setTheme(e.matches ? "night" : "day"); });
  setTheme(document.documentElement.dataset.theme || "day");

  /* ---------- quote card (words wrapped so the ink can soak in) ---------- */
  function inkWords(text) {
    return text.split(/\s+/).map((w, i) => `<span class="w" style="--i:${i}">${esc(w)}</span>`).join(" ");
  }
  function quoteCard(q, opts = {}) {
    const n = q.text.split(/\s+/).length;
    return `
      <figure class="qcard ink-words${opts.cls ? " " + opts.cls : ""}" style="--n:${n}">
        <blockquote aria-label="${esc(q.text)}">${inkWords(q.text)}</blockquote>
        <figcaption class="author">- ${esc(q.author)}</figcaption>
      </figure>`;
  }
  function quoteRef(q) {
    return `<p class="qref"><span class="work">${esc(q.work)}</span> ${esc(q.reference)} · tr. ${esc(q.translator)}${
      q.adapted ? `<span class="adapted">adapted from ${esc(q.translator)}’s translation</span>` : ""}</p>`;
  }
  // cards ink themselves in when they scroll into view
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("inked"); io.unobserve(e.target); } });
  }, { threshold: 0.35 }) : null;
  function watchInk(root) {
    root.querySelectorAll(".ink-words:not(.inked)").forEach((el) => io ? io.observe(el) : el.classList.add("inked"));
  }

  /* ---------- favorites ---------- */
  const favs = () => store.get("favs", []);
  function toggleFav(id) {
    const f = favs(); const i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.unshift(id);
    store.set("favs", f); return i < 0;
  }
  function bindFavs(root) {
    root.querySelectorAll("[data-fav]").forEach((b) => b.addEventListener("click", () => {
      const on = toggleFav(b.dataset.fav);
      b.setAttribute("aria-pressed", on);
      const l = b.querySelector(".lbl"); if (l) l.textContent = on ? "Saved" : "Save";
      toast(on ? "Saved to your collection" : "Removed from saved");
    }));
  }

  /* ---------- share ---------- */
  async function shareQuote(q) {
    const text = `“${q.text}”\n- ${q.author}, ${q.work} ${q.reference} (tr. ${q.translator})\n\nfrom The pure.wise Handbook`;
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text); toast("Quote copied");
    } catch (e) { /* user cancelled */ }
  }

  /* ---------- quote of the day: deterministic by date ---------- */
  function quoteOfTheDay() {
    if (!ALL_QUOTES.length) return null;
    return ALL_QUOTES[(dayNumber() * 7919) % ALL_QUOTES.length];
  }

  /* ---------- search (basic; full synonym list + fuzzy in phase 3) ---------- */
  const normalize = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const m = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  }
  const STOP = new Set("i me my a an the to and or of in on at is am are was be been it its this that they them their he she his her you your we our with for so just about im dont do does did not no".split(" "));
  function wordHit(w, x) {
    if (x === w) return 1.2;
    if (w.length > 3 && Math.min(x.length, w.length) > 3 && (x.startsWith(w) || w.startsWith(x))) return .7;
    if (w.length > 4 && lev(w, x) <= 1) return .6;
    return 0;
  }
  function searchChapters(qs) {
    const q = normalize(qs); if (q.length < 2) return [];
    const words = q.split(" ").filter((w) => !STOP.has(w));
    return BOOK.chapters.map((c) => {
      const phrases = [c.title, c.card_subtitle, ...(c.search_keywords || [])].map(normalize);
      let score = 0;
      for (const p of phrases) {
        if (p && q.includes(p)) score += 6 + p.split(" ").length;
        else if (p && p.includes(q)) score += 5;
        for (const w of words) for (const x of p.split(" ")) if (!STOP.has(x)) score += wordHit(w, x);
      }
      return { c, score };
    }).filter((r) => r.score >= 1.2).sort((a, b) => b.score - a.score).slice(0, 4).map((r) => r.c);
  }
  function searchQuotes(qs) {
    const words = normalize(qs).split(" ").filter((w) => w.length > 2 && !STOP.has(w));
    if (!words.length) return [];
    return ALL_QUOTES.map((q) => {
      const hay = normalize(q.text + " " + q.author).split(" ");
      let s = 0; for (const w of words) for (const x of hay) s += wordHit(w, x);
      return { q, s };
    }).filter((r) => r.s >= 1.2).sort((a, b) => b.s - a.s).slice(0, 5).map((r) => r.q);
  }

  /* ============================================================
     VIEWS
     ============================================================ */

  /* ---------- TODAY ---------- */
  function renderToday() {
    const q = quoteOfTheDay();
    const d = new Date();
    const dateLine = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
    const qc = q && chapterById(q.chapter);
    const actIdx = qc ? dayNumber() % qc.actions.length : 0;
    const doneKey = qc ? "actions." + todayKey() + "." + qc.id : "";
    const done = qc ? store.get(doneKey, []) : [];
    const last = store.get("last", null);
    const lastCh = last && chapterById(last.id);
    const isFav = q && favs().includes(q.id);
    const mini = ALL_QUOTES.slice(0, 3);

    view.innerHTML = `
      <section class="today">
        <p class="eyebrow date">${esc(dateLine)}</p>
        <h1 class="today-title">Today’s line</h1>
        ${q ? `
        <div class="hero-wrap">
          ${quoteCard(q, { cls: "hero" })}
        </div>
        ${quoteRef(q)}
        <div class="hero-actions">
          <a class="btn-ink" href="#/c/${q.chapter}/q/${q.id}">Why he said it ${ICON.arrow}</a>
          <button class="btn-line" type="button" data-fav="${q.id}" aria-pressed="${isFav}">${ICON.star}<span class="lbl">${isFav ? "Saved" : "Save"}</span></button>
          <button class="btn-line" type="button" id="shareToday">${ICON.share}<span>Share</span></button>
        </div>` : ""}
      </section>

      <a class="something rise" href="#/search">
        <span class="eyebrow">Something happened?</span>
        <span class="big">Tell the Handbook what’s going on.</span>
        <span class="go">${ICON.search}<span>Find what the Stoics would do</span>${ICON.arrow}</span>
      </a>

      ${lastCh ? `
      <a class="continue paper-card rise" href="#/c/${lastCh.id}">
        <span class="emboss-num" aria-hidden="true">${ROMAN[lastCh.number]}</span>
        <span class="eyebrow">Continue reading</span>
        <span class="t">${esc(lastCh.title)}</span>
        <span class="s">${esc(lastCh.card_subtitle)}</span>
      </a>` : `
      <a class="continue paper-card rise" href="#/situations">
        <span class="emboss-num" aria-hidden="true">XIV</span>
        <span class="eyebrow">Start here</span>
        <span class="t">The 14 situations</span>
        <span class="s">Open the one you’re in right now.</span>
      </a>`}

      ${qc ? `
      <section class="practice">
        <p class="eyebrow">Today’s practice</p>
        <label class="todo-one">
          <input type="checkbox" id="practice" ${done.includes(actIdx) ? "checked" : ""}>
          ${ICON.box}
          <span class="txt">${esc(qc.actions[actIdx])}</span>
        </label>
        <p class="from">From <a href="#/c/${qc.id}">${esc(qc.title)}</a></p>
      </section>` : ""}

      <a class="tiktok rise" href="${esc(tiktok())}" target="_blank" rel="noopener">
        <span class="fan" aria-hidden="true">
          ${mini.map((m, i) => `<span class="mini paper-card m${i}">${i === 2 ? `<span>${esc(m.text.split(/\s+/).slice(0, 9).join(" "))}…</span><em>- ${esc(m.author)}</em>` : ""}</span>`).join("")}
        </span>
        <span class="tt-text">
          <span class="eyebrow">On TikTok</span>
          <span class="big">One Stoic quote a day.</span>
          <span class="handle">Follow @pure.wise5 ${ICON.arrow}</span>
        </span>
      </a>

      <footer class="today-foot">
        ${ICON.column}
        <p class="motto">Nothing is yours but your mind.</p>
        <p class="links"><a href="#/stoics">The Stoics</a> · <a href="#/about">About</a> · <a href="#/sources">Sources</a></p>
      </footer>`;

    if (q) {
      $("#shareToday").addEventListener("click", () => shareQuote(q));
      bindFavs(view);
      requestAnimationFrame(() => $(".hero").classList.add("inked"));
    }
    const p = $("#practice");
    if (p) p.addEventListener("change", () => {
      const s = new Set(store.get(doneKey, []));
      p.checked ? s.add(actIdx) : s.delete(actIdx);
      store.set(doneKey, [...s]);
      if (p.checked) toast("Done. That’s the work.");
    });
  }

  /* ---------- SITUATIONS ---------- */
  function renderSituations() {
    view.innerHTML = `
      <header class="page-head">
        <p class="eyebrow">The pure.wise Handbook</p>
        <h1>The 14 situations</h1>
        <p class="lede">Open the one you’re in. Each one is a short lesson: real quotes, who said them and why, and what to do today.</p>
      </header>
      <ul class="grid">
        ${BOOK.chapters.map((c, i) => `
          <li style="animation-delay:${0.05 + i * 0.035}s">
            <a class="sit paper-card${ready(c) ? "" : " draft"}" href="#/c/${c.id}">
              <span class="emboss-num" aria-hidden="true">${ROMAN[c.number]}</span>
              <h3>${esc(c.title)}</h3>
              <p>${esc(c.card_subtitle)}</p>
              ${ready(c) ? "" : `<span class="soon">In progress</span>`}
            </a>
          </li>`).join("")}
      </ul>`;
  }

  /* ---------- SEARCH ---------- */
  const SUGGEST = [
    "My friend talks behind my back",
    "Someone disrespected me",
    "My ex blocked me",
    "I feel like quitting",
    "Everyone is ahead of me",
    "I’m scared it’ll all go wrong",
    "I can’t stop thinking about revenge",
    "I failed and I feel ashamed",
  ];
  function renderSearch() {
    view.innerHTML = `
      <header class="page-head">
        <p class="eyebrow">Search</p>
        <h1>What’s happening to you?</h1>
        <p class="lede">Write it the way you’d say it to a friend.</p>
      </header>
      <div class="search" role="search">
        <div class="search-field">
          ${ICON.search}
          <input id="q" type="search" autocomplete="off" enterkeyhint="search" aria-label="What’s happening to you?" placeholder="e.g. they only call when they need something">
        </div>
      </div>
      <div id="searchOut">
        <p class="eyebrow chips-label">Or start from one of these</p>
        <ul class="chips">${SUGGEST.map((s) => `<li><button type="button" class="chip">${esc(s)}</button></li>`).join("")}</ul>
      </div>`;
    const input = $("#q"), out = $("#searchOut");
    const initial = out.innerHTML;
    const run = () => {
      const v = input.value.trim();
      if (v.length < 2) { out.innerHTML = initial; bindChips(); return; }
      const cs = searchChapters(v), qs = searchQuotes(v);
      out.innerHTML = `
        ${cs.length ? `<p class="eyebrow res-label">Situations</p>
        <ul class="results">${cs.map((c) => `<li><a href="#/c/${c.id}"><span class="n">${ROMAN[c.number]}</span><span><span class="t">${esc(c.title)}</span><span class="s">${esc(c.card_subtitle)}</span></span></a></li>`).join("")}</ul>` : ""}
        ${qs.length ? `<p class="eyebrow res-label">Lines</p>
        <ul class="results lines">${qs.map((q) => `<li><a href="#/c/${q.chapter}/q/${q.id}"><span><span class="qt">“${esc(q.text)}”</span><span class="s">- ${esc(q.author)} · ${esc(q.chapterTitle)}</span></span></a></li>`).join("")}</ul>` : ""}
        ${!cs.length && !qs.length ? `<p class="none">Nothing matches those words yet. <a href="#/situations">Browse all 14 situations →</a></p>` : ""}`;
    };
    function bindChips() {
      out.querySelectorAll(".chip").forEach((b) => b.addEventListener("click", () => { input.value = b.textContent; run(); }));
    }
    bindChips();
    input.addEventListener("input", run);
    if (!matchMedia("(hover: none)").matches) input.focus();
  }

  /* ---------- CHAPTER ---------- */
  function renderChapter(id, quoteId) {
    const c = chapterById(id);
    if (!c) return renderNotFound();
    const idx = BOOK.chapters.indexOf(c);
    const prev = BOOK.chapters[idx - 1], next = BOOK.chapters[idx + 1];
    const head = (extra = "") => `
      <header class="ch-head">
        <span class="emboss-num big" aria-hidden="true">${ROMAN[c.number]}</span>
        <p class="eyebrow">Situation ${c.number} of ${BOOK.chapters.length}</p>
        <h1>${esc(c.title)}</h1>
        ${c.intro ? `<p class="ch-intro">${esc(c.intro)}</p>` : ""}
        ${extra}
      </header>`;
    if (!ready(c)) {
      view.innerHTML = head(`<p class="ch-intro">This chapter is being written. Every quote is checked against the original translation before it goes in.</p>`) + pager(prev, next);
      return;
    }
    store.set("last", { id: c.id });
    const f = favs();
    const doneKey = "actions." + todayKey() + "." + c.id;
    const done = store.get(doneKey, []);
    view.innerHTML = `
      ${head()}

      <section class="recognize">
        <h2>You’ll recognize this if…</h2>
        <ul>${c.recognize.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
      </section>

      ${c.quotes.map((q, i) => `
      <article class="quote" id="q-${q.id}">
        <span class="count">${ordinal[i + 1] || i + 1} of ${c.quotes.length}</span>
        ${quoteCard(q)}
        ${quoteRef(q)}
        <div class="quote-actions">
          <button class="btn-line why-toggle" type="button" aria-expanded="false" aria-controls="why-${q.id}">Why he said it ${ICON.chev}</button>
          <button class="btn-line icon-only" type="button" data-share="${q.id}" aria-label="Share">${ICON.share}</button>
          <button class="btn-line icon-only fav" type="button" data-fav="${q.id}" aria-pressed="${f.includes(q.id)}" aria-label="Save">${ICON.star}</button>
        </div>
        <div class="collapse" id="why-${q.id}">
          <div><div class="inner">
            <section class="why-block"><h3>Who he was</h3><p>${esc(q.who_he_was)}</p></section>
            <section class="why-block"><h3>Why he said it</h3><p>${esc(q.why)}</p></section>
            <section class="why-block"><h3>What it really means</h3><p>${esc(q.meaning)}</p></section>
            <section class="why-block"><h3>How to use it today</h3><p>${esc(q.today)}</p></section>
          </div></div>
        </div>
        ${q.adapted ? `
        <button class="btn-line orig-toggle" type="button" aria-expanded="false" aria-controls="orig-${q.id}">${ICON.scroll} Original translation</button>
        <div class="collapse" id="orig-${q.id}"><div><div class="inner original">
          <p>“${esc(q.original)}”</p>
          ${q.adaptation_note ? `<p class="note">${esc(q.adaptation_note)}</p>` : ""}
        </div></div></div>` : ""}
      </article>`).join("")}

      <section class="block">
        <h2>Three things to do today</h2>
        <ul class="todo">
          ${c.actions.map((a, i) => `
          <li><label>
            <input type="checkbox" data-act="${i}" ${done.includes(i) ? "checked" : ""}>
            ${ICON.box}
            <span class="txt">${esc(a)}</span>
          </label></li>`).join("")}
        </ul>
        <p class="todo-note">Your ticks are kept for today, on this phone only.</p>
      </section>

      <section class="block question">
        <h2>A question to sit with</h2>
        <p>${esc(c.question)}</p>
      </section>

      <section class="closing">
        ${ICON.column}
        <p>${esc(c.closing)}</p>
      </section>

      ${pager(prev, next)}`;

    view.querySelectorAll(".why-toggle, .orig-toggle").forEach((b) => b.addEventListener("click", () => {
      const open = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", open);
      $("#" + b.getAttribute("aria-controls")).classList.toggle("open", open);
    }));
    bindFavs(view);
    view.querySelectorAll("[data-share]").forEach((b) => b.addEventListener("click", () => shareQuote(ALL_QUOTES.find((q) => q.id === b.dataset.share))));
    view.querySelectorAll("[data-act]").forEach((cb) => cb.addEventListener("change", () => {
      const s = new Set(store.get(doneKey, []));
      cb.checked ? s.add(+cb.dataset.act) : s.delete(+cb.dataset.act);
      store.set(doneKey, [...s]);
    }));
    watchInk(view);

    requestAnimationFrame(() => {
      if (quoteId && $("#q-" + quoteId)) $("#q-" + quoteId).scrollIntoView({ block: "start" });
      else { const pos = store.get("pos." + c.id, 0); window.scrollTo(0, pos > 200 ? pos : 0); }
    });
    currentChapter = c.id;
  }

  function pager(prev, next) {
    return `<nav class="pager" aria-label="Chapters">
      ${prev ? `<a class="prev" href="#/c/${prev.id}"><small>← Previous</small><span>${esc(prev.title)}</span></a>` : ""}
      ${next ? `<a class="next" href="#/c/${next.id}"><small>Next →</small><span>${esc(next.title)}</span></a>` : ""}
    </nav>`;
  }

  /* ---------- SAVED ---------- */
  function renderSaved() {
    const f = favs().map((id) => ALL_QUOTES.find((q) => q.id === id)).filter(Boolean);
    view.innerHTML = f.length ? `
      <header class="page-head"><p class="eyebrow">Your collection</p><h1>Saved</h1>
      <p class="lede">${f.length} ${f.length === 1 ? "line" : "lines"} you wanted to keep.</p></header>
      ${f.map((q) => `
        <a class="saved-item" href="#/c/${q.chapter}/q/${q.id}">
          ${quoteCard(q, { cls: "small" })}
          <p class="qref"><span><span class="work">${esc(q.work)}</span> ${esc(q.reference)}</span><span class="open">${esc(q.chapterTitle)} →</span></p>
        </a>`).join("")}` : `
      <section class="empty">
        <p class="eyebrow">Saved</p>
        <h1>Nothing kept yet.</h1>
        <p>When a line stops you, tap the star under it. It will wait for you here, for the day you need it again.</p>
        <p><a href="#/situations">Open the 14 situations →</a></p>
      </section>`;
    watchInk(view);
  }

  /* ---------- THE STOICS ---------- */
  let STOICS = [];
  const quoteById = (id) => ALL_QUOTES.find((q) => q.id === id);
  // portrait plates (public-domain images turned into ink on paper, see tools/portraits.mjs)
  const plate = (s, cls = "") => s && s.portrait ? `<picture class="plate ${cls}"><source srcset="../assets/portraits/${s.portrait.src}.webp" type="image/webp"><img src="../assets/portraits/${s.portrait.src}.jpg" alt="${esc(s.portrait.caption)}" loading="lazy" decoding="async" width="900" height="1125"></picture>` : "";
  const bust = (id, cls = "") => plate(STOICS.find((x) => x.id === id), cls);

  function renderStoics() {
    view.innerHTML = `
      <header class="page-head"><p class="eyebrow">The Stoics</p><h1>Three men, one question</h1>
      <p class="lede">An emperor, an adviser to a tyrant, and a former slave. All three asked how to live well when you control so little.</p></header>
      <ul class="people">${STOICS.map((s) => `
        <li><a class="person paper-card" href="#/stoics/${s.id}">
          ${bust(s.id)}
          <span class="d">${esc(s.dates)}</span><h3>${esc(s.name)}</h3><p>${esc(s.tagline)}</p>
        </a></li>`).join("")}
      </ul>
      <ul class="menu">
        <li><a href="#/sources">${ICON.scroll}<span>Sources: every quote and where it comes from</span>${ICON.arrow}</a></li>
        <li><a href="#/about">${ICON.column}<span>About the Handbook</span>${ICON.arrow}</a></li>
        <li><a href="#/install">${ICON.share}<span>Add the app to your home screen</span>${ICON.arrow}</a></li>
        <li><a href="${esc(tiktok())}" target="_blank" rel="noopener">${ICON.arrow}<span>pure.wise on TikTok</span>${ICON.arrow}</a></li>
      </ul>`;
  }

  function renderStoic(id) {
    const s = STOICS.find((x) => x.id === id);
    if (!s) return renderNotFound();
    const q = quoteById(s.signature_quote);
    view.innerHTML = `
      <header class="page-head bio-head">
        <figure class="bio-fig">${bust(s.id, "big")}<figcaption>${esc(s.portrait ? s.portrait.caption : "")} <span class="credit">${esc(s.portrait ? s.portrait.credit : "")}</span></figcaption></figure>
        <p class="eyebrow">${esc(s.dates)}</p>
        <h1>${esc(s.name)}</h1>
        <p class="lede">${esc(s.tagline)}</p>
      </header>
      ${s.sections.map((sec) => `<section class="bio"><h2>${esc(sec.h)}</h2>${sec.p.map((p) => `<p>${esc(p)}</p>`).join("")}</section>`).join("")}
      ${q ? `<section class="bio"><h2>In his words</h2>
        <a class="saved-item" href="#/c/${q.chapter}/q/${q.id}">${quoteCard(q)}${quoteRef(q)}</a></section>` : ""}
      <nav class="pager" aria-label="The Stoics">${STOICS.filter((x) => x.id !== id).map((x, i) => `<a class="${i ? "next" : "prev"}" href="#/stoics/${x.id}"><small>The Stoics</small><span>${esc(x.name)}</span></a>`).join("")}</nav>`;
    watchInk(view);
  }

  /* ---------- SOURCES ---------- */
  function renderSources() {
    const rows = BOOK.chapters.map((c) => `
      <section class="src-ch"><h2><span class="n">${ROMAN[c.number]}</span> ${esc(c.title)}</h2>
        <ol>${(c.quotes || []).map((q) => `
          <li><a href="#/c/${c.id}/q/${q.id}">“${esc(q.text.length > 90 ? q.text.slice(0, 88).replace(/\s+\S*$/, "") + "…" : q.text)}”</a>
          <span class="m">${esc(q.author)}, <em>${esc(q.work)}</em> ${esc(q.reference)} · tr. ${esc(q.translator)} · ${q.adapted ? "adapted" : "exact"} · <a href="${esc(q.source_url)}" target="_blank" rel="noopener">source</a></span></li>`).join("")}
        </ol></section>`).join("");
    view.innerHTML = `
      <header class="page-head"><p class="eyebrow">Sources</p><h1>Every quote is real</h1>
      <p class="lede">Every line in this Handbook was checked word for word against a public-domain translation. Here is each one, with its source.</p></header>
      <section class="bio">
        <h2>The translations</h2>
        <ul class="trans">
          <li><strong>Marcus Aurelius</strong>, <em>Meditations</em>, translated by George Long (1862). <a href="https://www.gutenberg.org/ebooks/15877" target="_blank" rel="noopener">Project Gutenberg</a></li>
          <li><strong>Seneca</strong>, <em>Moral Letters to Lucilius</em>, translated by Richard M. Gummere (1917–1925). <a href="https://en.wikisource.org/wiki/Moral_letters_to_Lucilius" target="_blank" rel="noopener">Wikisource</a></li>
          <li><strong>Seneca</strong>, <em>On Anger</em>, <em>On the Firmness of the Wise Man</em>, <em>On the Shortness of Life</em>, translated by Aubrey Stewart (1889). <a href="https://www.gutenberg.org/ebooks/64576" target="_blank" rel="noopener">Project Gutenberg</a></li>
          <li><strong>Epictetus</strong>, <em>Enchiridion</em> and <em>Discourses</em>, translated by George Long (1877). <a href="https://www.gutenberg.org/ebooks/10661" target="_blank" rel="noopener">Project Gutenberg</a> · <a href="https://en.wikisource.org/wiki/The_Discourses_of_Epictetus;_with_the_Encheiridion_and_Fragments" target="_blank" rel="noopener">Wikisource</a></li>
        </ul>
        <h2>Images</h2>
        <p>The portraits of the three Stoics are public-domain images from Wikimedia Commons, printed here in ink on paper: a photograph of an ancient bust of Marcus Aurelius (Glyptothek, Munich), a 19th-century engraving of the Berlin double herm of Seneca, and an imagined portrait of Epictetus from 1715. No ancient portrait of Epictetus survives.</p>
        <h2>“Exact” and “adapted”</h2>
        <p><strong>Exact</strong> means the words are the translator’s, unchanged. <strong>Adapted</strong> means a light change for readability, never for meaning: usually “thou” and “thy” become “you” and “your,” or the translator’s own notes in [square brackets] are left out. Under every adapted quote you can open the <em>Original translation</em> to read the translator’s exact words.</p>
        <p>No quote in this Handbook comes from the internet’s collection of “Stoic quotes” that nobody can find in the books. If a line could not be found in the original, it was not used.</p>
      </section>
      ${rows}`;
  }

  /* ---------- ABOUT ---------- */
  function renderAbout() {
    view.innerHTML = `
      <header class="page-head"><p class="eyebrow">About</p><h1>The pure.wise Handbook</h1>
      <p class="lede">${esc(BOOK.subtitle)}.</p></header>
      <section class="bio">
        <h2>A book to keep at hand</h2>
        <p>Almost two thousand years ago, a student of Epictetus wrote down his teacher’s core ideas in a small book called the <em>Enchiridion</em>. The word means “handbook”: something you keep at hand, to open in the moment you need it.</p>
        <p>This Handbook does the same for modern life. When something happens to you (a friend lets you down, someone disrespects you, you fail, you lose someone) you open it, find your situation, and read what the Stoics would do. Real quotes, who said them and why, what they mean, and what to do today.</p>
      </section>
      <section class="bio">
        <h2>From pure.wise</h2>
        <p>pure.wise is a page that shares one Stoic quote a day, on rough paper, in plain ink. This Handbook is what those quotes look like when you have time to go deeper.</p>
        <p><a href="${esc(tiktok())}" target="_blank" rel="noopener">Follow @pure.wise5 on TikTok →</a></p>
      </section>
      <section class="bio note-box">
        <h2>Please note</h2>
        <p>This is a philosophy guide, not therapy or medical advice. If you’re going through something very heavy, please talk to someone you trust or a mental health professional, or contact a local helpline.</p>
      </section>
      <ul class="menu">
        <li><a href="#/sources">${ICON.scroll}<span>Sources and how quotes are checked</span>${ICON.arrow}</a></li>
        <li><a href="#/install">${ICON.share}<span>Add the app to your home screen</span>${ICON.arrow}</a></li>
        <li><button type="button" id="replayWelcome">${ICON.column}<span>Show the welcome again</span>${ICON.arrow}</button></li>
      </ul>
      <p class="version">Version ${esc(BOOK.version || "")}. Your saved lines and ticks stay on this device only.</p>`;
    $("#replayWelcome").addEventListener("click", () => showWelcome(true));
  }

  /* ---------- INSTALL GUIDE ---------- */
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const DRAW = {
    iosShare: `<svg viewBox="0 0 120 80" class="draw" aria-hidden="true"><rect x="6" y="6" width="108" height="68" rx="10"/><path d="M6 54h108"/><path d="M60 64.5V58M56.5 61 60 57.5 63.5 61"/><rect x="55" y="59.5" width="10" height="9" rx="1" stroke-dasharray="2 2"/><circle cx="60" cy="63" r="10" class="hl"/><path d="M28 63h12M80 63h12"/></svg>`,
    iosAdd: `<svg viewBox="0 0 120 80" class="draw" aria-hidden="true"><rect x="6" y="6" width="108" height="68" rx="10"/><path d="M16 26h88M16 42h88M16 58h88"/><rect x="18" y="31" width="7" height="7" rx="1.5"/><path d="M21.5 32.5v4M19.5 34.5h4"/><path d="M30 34.5h42"/><rect x="12" y="28" width="96" height="13" rx="3" class="hl"/></svg>`,
    androidMenu: `<svg viewBox="0 0 120 80" class="draw" aria-hidden="true"><rect x="6" y="6" width="108" height="68" rx="10"/><path d="M6 22h108"/><rect x="14" y="10" width="76" height="8" rx="4"/><circle cx="103" cy="11" r="1.2" class="dot"/><circle cx="103" cy="14" r="1.2" class="dot"/><circle cx="103" cy="17" r="1.2" class="dot"/><circle cx="103" cy="14" r="7" class="hl"/></svg>`,
    androidInstall: `<svg viewBox="0 0 120 80" class="draw" aria-hidden="true"><rect x="6" y="6" width="108" height="68" rx="10"/><rect x="52" y="14" width="56" height="54" rx="4"/><path d="M60 26h40M60 40h40M60 54h40"/><path d="M60 39.5h3M61.5 37.5v4"/><rect x="55" y="33" width="50" height="13" rx="3" class="hl"/></svg>`,
  };
  function installSteps(kind) {
    return kind === "ios" ? `
      <div class="install-card">
        <p class="eyebrow">iPhone · Safari</p>
        <ol class="steps">
          <li>${DRAW.iosShare}<span>Open this page in <strong>Safari</strong> and tap the <strong>Share</strong> button (the square with an arrow).</span></li>
          <li>${DRAW.iosAdd}<span>Scroll down and tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</span></li>
        </ol>
      </div>` : `
      <div class="install-card">
        <p class="eyebrow">Android · Chrome</p>
        <ol class="steps">
          <li>${DRAW.androidMenu}<span>Open this page in <strong>Chrome</strong> and tap the <strong>⋮</strong> menu at the top right.</span></li>
          <li>${DRAW.androidInstall}<span>Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>), then confirm.</span></li>
        </ol>
      </div>`;
  }
  function installGuide() {
    const first = isIOS() ? "ios" : "android";
    return `${isStandalone() ? `<p class="lede">You’re already using the installed app. It works offline.</p>` : ""}
      ${deferredPrompt ? `<button class="btn-ink" type="button" id="installNow">Install pure.wise ${ICON.arrow}</button>` : ""}
      ${installSteps(first)}
      <details class="other"><summary>${first === "ios" ? "On Android instead?" : "On iPhone instead?"}</summary>${installSteps(first === "ios" ? "android" : "ios")}</details>
      <p class="todo-note">Once it’s on your home screen, the Handbook opens like an app and works without internet.</p>`;
  }
  function bindInstall(root) {
    const b = root.querySelector("#installNow");
    if (b) b.addEventListener("click", async () => { deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; b.remove(); });
  }
  function renderInstall() {
    view.innerHTML = `<header class="page-head"><p class="eyebrow">Install</p><h1>Keep it on your home screen</h1>
      <p class="lede">So it’s there the moment something happens.</p></header>${installGuide()}`;
    bindInstall(view);
  }
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredPrompt = e; });

  /* ---------- WELCOME (first open) ---------- */
  function showWelcome(force) {
    if (!force && store.get("welcomed", false)) return;
    const steps = [
      ["Something happened?", "Open the Handbook."],
      ["Choose your situation", "or type what’s happening."],
      ["Read what the Stoics would do", "and act today."],
    ];
    const ov = document.createElement("div");
    ov.className = "overlay paper-page";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Welcome");
    let i = 0;
    const draw = () => {
      const last = i === steps.length;
      ov.innerHTML = `<div class="ov-inner view-enter">
        <svg class="icon ov-mark" aria-hidden="true"><use href="#column"/></svg>
        ${last ? `<h1>Keep it at hand</h1><p class="lede">Add the Handbook to your home screen.</p>${installGuide()}` : `
          <p class="eyebrow">${i + 1} of ${steps.length}</p>
          <h1>${steps[i][0]}</h1><p class="ov-sub">${steps[i][1]}</p>`}
        <div class="ov-dots" aria-hidden="true">${[0, 1, 2, 3].map((d) => `<span class="${d === i ? "on" : ""}"></span>`).join("")}</div>
        <div class="ov-actions">
          ${last ? `<button class="btn-ink" type="button" data-go="done">Open the Handbook ${ICON.arrow}</button>`
                 : `<button class="btn-line" type="button" data-go="skip">Skip</button><button class="btn-ink" type="button" data-go="next">Next ${ICON.arrow}</button>`}
        </div></div>`;
      bindInstall(ov);
      ov.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
        const g = b.dataset.go;
        if (g === "next") { i++; draw(); }
        else if (g === "skip") { i = steps.length; draw(); }
        else { store.set("welcomed", true); ov.classList.add("out"); setTimeout(() => ov.remove(), 350); }
      }));
      const f = ov.querySelector(".btn-ink"); if (f) f.focus({ preventScroll: true });
    };
    draw();
    document.body.appendChild(ov);
  }

  /* ---------- ACCESS GATE ----------
     Mode "gumroad": every buyer gets a personal licence key from Gumroad, checked online once per device
                     (POST api.gumroad.com/v2/licenses/verify), with a device limit and refund check.
     Mode "code":    one shared access code from config.js.
     Mode "none":    no gate. */
  const normCode = (s) => String(s || "").trim().toUpperCase().replace(/\s+/g, "");
  const GATE_MODE = CFG.GUMROAD_PRODUCT_ID ? "gumroad" : CFG.ACCESS_CODE ? "code" : "none";
  const MAX_DEVICES = Number(CFG.MAX_DEVICES) || 3;
  const RECHECK_DAYS = 30;
  function hasAccess() {
    if (GATE_MODE === "none") return true;
    if (GATE_MODE === "code") return normCode(store.get("access", "")) === normCode(CFG.ACCESS_CODE);
    const lic = store.get("license", null);
    return !!(lic && lic.key && lic.product === CFG.GUMROAD_PRODUCT_ID && !lic.revoked);
  }
  async function gumroadVerify(key, increment) {
    const body = new URLSearchParams({ product_id: CFG.GUMROAD_PRODUCT_ID, license_key: key, increment_uses_count: increment ? "true" : "false" });
    let res;
    try { res = await fetch("https://api.gumroad.com/v2/licenses/verify", { method: "POST", body }); }
    catch (e) { return { status: "offline" }; }
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok || !data.success) return { status: res.status === 404 || data.success === false ? "invalid" : "error" };
    const p = data.purchase || {};
    if (p.refunded || p.chargebacked || p.disputed) return { status: "refunded" };
    return { status: "ok", uses: data.uses || 0 };
  }
  // quietly re-check an existing licence now and then (never locks anyone out when offline)
  async function recheckLicense() {
    if (GATE_MODE !== "gumroad" || !navigator.onLine) return;
    const lic = store.get("license", null);
    if (!lic || Date.now() - (lic.checked || 0) < RECHECK_DAYS * 864e5) return;
    const r = await gumroadVerify(lic.key, false);
    if (r.status === "ok") store.set("license", Object.assign(lic, { checked: Date.now() }));
    else if (r.status === "invalid" || r.status === "refunded") { store.set("license", Object.assign(lic, { revoked: true })); location.reload(); }
  }
  function showGate(onOk) {
    const lic = GATE_MODE === "gumroad";
    const ov = document.createElement("div");
    ov.className = "overlay paper-page gate";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Enter your access code");
    const wasRevoked = lic && (store.get("license", null) || {}).revoked;
    ov.innerHTML = `<form class="ov-inner view-enter" novalidate>
      <svg class="icon ov-mark" aria-hidden="true"><use href="#column"/></svg>
      <p class="eyebrow">The pure.wise Handbook</p>
      <h1>Enter your access code</h1>
      <p class="ov-sub">${lic ? "It’s the licence key in your Gumroad receipt: your personal code." : "You’ll find it in your purchase receipt from Gumroad."}</p>
      <label class="sr-only" for="code">Access code</label>
      <input id="code" class="code-input${lic ? " long" : ""}" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="${lic ? "XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX" : "Access code"}">
      <p class="gate-err" id="gateErr" role="alert">${wasRevoked ? "This code is no longer active. If you think this is a mistake, please get in touch." : ""}</p>
      <div class="ov-actions"><button class="btn-ink" type="submit">Open the Handbook ${ICON.arrow}</button></div>
      <p class="todo-note">You only need to do this once on this device${lic ? ", with internet" : ""}.${CFG.CONTACT_EMAIL && /@/.test(CFG.CONTACT_EMAIL) ? ` Lost your code? Write to <a href="mailto:${esc(CFG.CONTACT_EMAIL)}">${esc(CFG.CONTACT_EMAIL)}</a>.` : ""}</p>
    </form>`;
    document.body.appendChild(ov);
    const form = ov.querySelector("form"), input = ov.querySelector("#code"), err = ov.querySelector("#gateErr"), btn = ov.querySelector("button[type=submit]");
    setTimeout(() => input.focus(), 300);
    const fail = (msg) => { err.textContent = msg; form.classList.remove("shake"); void ov.offsetWidth; form.classList.add("shake"); };
    const pass = () => { ov.classList.add("out"); setTimeout(() => { ov.remove(); onOk(); }, 350); };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = input.value.trim();
      if (!v) return fail("Please type your access code.");
      if (!lic) {
        if (normCode(v) === normCode(CFG.ACCESS_CODE)) { store.set("access", normCode(v)); return pass(); }
        return fail("That code doesn’t match. Check your receipt and try again, letter by letter.");
      }
      btn.disabled = true; err.textContent = "Checking…";
      const r = await gumroadVerify(v, true);
      btn.disabled = false;
      if (r.status === "ok" && r.uses <= MAX_DEVICES) {
        store.set("license", { key: v, product: CFG.GUMROAD_PRODUCT_ID, checked: Date.now() });
        return pass();
      }
      if (r.status === "ok") return fail(`This code is already in use on ${MAX_DEVICES} devices. If it’s yours, please get in touch and we’ll reset it.`);
      if (r.status === "offline") return fail("No internet connection. Connect once to unlock the Handbook; after that it works offline.");
      if (r.status === "refunded") return fail("This purchase was refunded, so the code is no longer active.");
      if (r.status === "invalid") return fail("That code doesn’t match. Copy it from your Gumroad receipt and try again.");
      return fail("Something went wrong while checking the code. Please try again in a moment.");
    });
  }

  function renderNotFound() {
    view.innerHTML = `<section class="empty"><p class="eyebrow">pure.wise</p><h1>Page not found</h1><p><a href="#/">Back to today →</a></p></section>`;
  }

  /* ---------- router ---------- */
  let currentChapter = null;
  function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/");
    const inChapter = parts[0] === "c";
    const TAB_OF = { c: "situations", sources: "stoics", about: "stoics", install: "stoics" };
    const tab = TAB_OF[parts[0]] || parts[0] || "today";
    document.querySelectorAll(".tabbar a").forEach((a) => {
      if (a.dataset.tab === tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    $("#back").hidden = !inChapter;
    $("#wordmark").hidden = inChapter;
    currentChapter = null;

    view.classList.remove("view-enter"); void view.offsetWidth; view.classList.add("view-enter");
    if (!inChapter) window.scrollTo(0, 0);
    const p0 = parts[0] || "today";
    if (inChapter) renderChapter(parts[1], parts[2] === "q" ? parts[3] : null);
    else if (p0 === "today") renderToday();
    else if (p0 === "situations") renderSituations();
    else if (p0 === "search") renderSearch();
    else if (p0 === "saved") renderSaved();
    else if (p0 === "stoics") parts[1] ? renderStoic(parts[1]) : renderStoics();
    else if (p0 === "sources") renderSources();
    else if (p0 === "about") renderAbout();
    else if (p0 === "install") renderInstall();
    else renderNotFound();
  }

  // remember reading position per chapter
  let t = 0;
  window.addEventListener("scroll", () => {
    if (!currentChapter) return;
    clearTimeout(t);
    const id = currentChapter;
    t = setTimeout(() => store.set("pos." + id, Math.round(window.scrollY)), 250);
  }, { passive: true });

  /* ---------- offline: service worker ---------- */
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  /* ---------- boot ---------- */
  Promise.all([fetch(CONTENT_URL).then((r) => r.json()), fetch("../content/stoics.json").then((r) => r.json())])
    .then(([data, stoics]) => {
      BOOK = data;
      STOICS = stoics;
      ALL_QUOTES = data.chapters.flatMap((c) => (c.quotes || []).map((q) => Object.assign({ chapter: c.id, chapterTitle: c.title }, q)));
      window.addEventListener("hashchange", route);
      const start = () => { route(); showWelcome(false); };
      if (hasAccess()) { start(); recheckLicense(); } else { document.body.classList.add("locked"); showGate(() => { document.body.classList.remove("locked"); showWelcome(false); }); route(); }
    })
    .catch(() => { view.innerHTML = `<section class="empty"><h1>Can’t open the Handbook</h1><p>Please check your connection and try again.</p></section>`; });
})();
