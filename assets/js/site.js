/* pure.wise — public site behaviour: theme, analytics (cookie-less), small interactions */
(function () {
  "use strict";
  var root = document.documentElement;
  // follow the phone's light/dark setting
  try { var mq = matchMedia("(prefers-color-scheme: dark)"); root.dataset.theme = mq.matches ? "night" : "day";
    mq.addEventListener("change", function (e) { root.dataset.theme = e.matches ? "night" : "day"; }); } catch (e) {}

  /* ---- GoatCounter (no cookies, no personal data) ---- */
  var gc = document.querySelector('meta[name="pw-goatcounter"]');
  var code = gc && gc.content;
  function track(name) {
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title: name, event: true });
  }
  if (code) {
    var s = document.createElement("script");
    s.async = true; s.src = "https://gc.zgo.at/count.js";
    s.setAttribute("data-goatcounter", "https://" + code + ".goatcounter.com/count");
    document.head.appendChild(s);
  }
  var page = document.body.dataset.page || "page";
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-track]");
    if (a) track(a.dataset.track + "-from-" + page);
  });

  /* ---- ink reveal for quote cards ---- */
  var cards = document.querySelectorAll(".ink-words");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("inked"); io.unobserve(x.target); } }); }, { threshold: .35 });
    cards.forEach(function (c) { io.observe(c); });
  } else cards.forEach(function (c) { c.classList.add("inked"); });

  /* ---- free chapter: "Why he said it" toggles ---- */
  document.querySelectorAll(".why-toggle, .orig-toggle").forEach(function (b) {
    b.addEventListener("click", function () {
      var open = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", open);
      document.getElementById(b.getAttribute("aria-controls")).classList.toggle("open", open);
      if (open) track("why-opened-" + page);
    });
  });
  /* free chapter read to the end */
  var end = document.getElementById("chapter-end");
  if (end && "IntersectionObserver" in window) {
    var seen = false;
    new IntersectionObserver(function (es) { if (!seen && es[0].isIntersecting) { seen = true; track("free-chapter-read-to-end"); } }).observe(end);
  }
  /* share this chapter */
  var sh = document.getElementById("shareChapter");
  if (sh) sh.addEventListener("click", function () {
    var url = location.href.split("#")[0];
    track("free-chapter-shared");
    if (navigator.share) { navigator.share({ title: document.title, url: url }).catch(function () {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () {
      sh.querySelector("span").textContent = "Link copied";
      setTimeout(function () { sh.querySelector("span").textContent = "Share this chapter"; }, 2200);
    }).catch(function () { prompt("Copy this link:", url); });
  });
})();
