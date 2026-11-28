/* ==========================================================================
   Keystone Power Holdings — interactions
   Preloader, header, menu, live counter,
   savings estimator, sector tabs, tile map, project filters,
   project enquiry wizard and the utility-scale land check.
   ========================================================================== */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};
  var doc = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var fmt = function (n) { return Math.round(n).toLocaleString("en-US"); };
  var money = function (n) {
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.?0+$/, "") + "M";
    if (n >= 1e4) return "$" + Math.round(n / 1e3) + "k";
    return "$" + fmt(n);
  };
  var moneyFull = function (n) { return "$" + fmt(n); };

  /* ---------- year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- preloader ---------- */
  function ready() { window.__kphReady = true; document.dispatchEvent(new CustomEvent("kph:ready")); }
  (function preloader() {
    var pre = $(".preloader");
    if (!pre || doc.classList.contains("no-preloader") || getComputedStyle(pre).display === "none") { ready(); return; }
    var bar = $(".preloader__bar i", pre), count = $(".preloader__count span", pre), track = $(".preloader__track", pre);
    var start = performance.now(), dur = reduce ? 200 : 1000, lastW = -1;
    (function tick(now) {
      var p = Math.min(1, (now - start) / dur);
      var e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      bar.style.transform = "scaleX(" + e + ")";
      count.textContent = String(Math.round(e * 100)).padStart(3, "0");
      var w = Math.min(3, Math.floor(e * 4));
      if (w !== lastW && track) { track.style.setProperty("--w", w); lastW = w; }
      if (p < 1) return requestAnimationFrame(tick);
      try { sessionStorage.setItem("kph_seen", "1"); } catch (err) {}
      setTimeout(function () { pre.classList.add("is-done"); setTimeout(ready, 300); }, 120);
    })(start);
  })();

  /* ---------- lead source: remembered from the first page of the visit ---------- */
  (function () {
    try {
      if (sessionStorage.getItem("kph_src")) return;
      var q = new URLSearchParams(location.search), utm = {};
      ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid"].forEach(function (k) { if (q.get(k)) utm[k] = q.get(k); });
      sessionStorage.setItem("kph_src", JSON.stringify({ landing_page: location.href, referrer: document.referrer || "direct", utm: utm }));
    } catch (err) {}
  })();

  /* ---------- page transitions: in-place swaps ----------
     The curtain covers the screen, the next page is fetched and swapped in
     underneath, then the curtain lifts. No full reload means no iPhone
     Chrome resize jump. Falls back to a normal load on any failure, on a
     new deploy, and with reduced motion. */
  var curtain = $(".curtain");
  var BUILD = ($('meta[name="kph-build"]') || {}).content || "";
  var swapping = false, current = location.pathname + location.search;
  function setTitle(name) {
    var box = curtain && $(".curtain__title", curtain); if (!box) return;
    box.setAttribute("aria-label", name); box.textContent = "";
    name.split("").forEach(function (ch, i) {
      var sp = document.createElement("span"); sp.textContent = ch; sp.style.setProperty("--i", i); box.appendChild(sp);
    });
  }
  if (curtain) setTitle(($(".curtain__title", curtain).textContent || "Keystone").trim());
  function pageName(path) {
    var f = (path.split("/").pop() || "index.html").replace(".html", "");
    return { index: "Home", "preview-pack": "Preview pack", solutions: "Solutions", "utility-scale": "Utility-scale", projects: "Projects", about: "About", news: "News", contact: "Start a project" }[f] || "Keystone";
  }
  function lift() {
    doc.classList.add("is-entering");
    curtain.classList.remove("is-covering");
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      curtain.classList.add("is-lifting");
      setTimeout(function () { doc.classList.remove("is-entering", "is-swapping"); curtain.classList.remove("is-lifting"); swapping = false; }, 1500);
    }); });
  }
  function hardGo(href, name) {
    try { sessionStorage.setItem("kph_nav", "1"); sessionStorage.setItem("kph_nav_t", name); } catch (err) {}
    location.href = href;
  }
  function scrollToHash(hash) {
    var t = hash && hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!t) return;
    if (window.__lenis) window.__lenis.scrollTo(t, { offset: -90, duration: 1.2 }); else t.scrollIntoView({ behavior: "smooth" });
  }
  function swapHead(next) {
    document.title = next.title;
    ["description"].forEach(function (n) { var a = $('meta[name="' + n + '"]'), b = next.querySelector('meta[name="' + n + '"]'); if (a && b) a.content = b.content; });
    $$('meta[property^="og:"], meta[name^="twitter:"]').forEach(function (m) {
      var k = m.getAttribute("property") ? 'meta[property="' + m.getAttribute("property") + '"]' : 'meta[name="' + m.getAttribute("name") + '"]';
      var b = next.querySelector(k); if (b) m.content = b.content;
    });
    var c = $('link[rel="canonical"]'), nc = next.querySelector('link[rel="canonical"]'); if (c && nc) c.href = nc.href;
    [".nav", ".menu__list"].forEach(function (sel) { var a = $(sel), b = next.querySelector(sel); if (a && b) a.replaceWith(document.adoptNode(b)); });
    document.body.setAttribute("data-page", next.body.getAttribute("data-page") || "");
  }
  function go(url, push) {
    if (swapping) return;
    swapping = true;
    var name = pageName(url.pathname);
    setTitle(name);
    if (doc.classList.contains("menu-open")) setMenu(false);
    doc.classList.add("is-swapping");
    curtain.classList.add("is-covering");
    var covered = new Promise(function (r) { setTimeout(r, 950); });
    var fetched = fetch(url.pathname + url.search, { credentials: "same-origin" }).then(function (r) { if (!r.ok) throw new Error("status"); return r.text(); });
    Promise.all([fetched, covered]).then(function (res) {
      var next = new DOMParser().parseFromString(res[0], "text/html");
      var nb = next.querySelector('meta[name="kph-build"]'), main = next.querySelector("main");
      if (!main || !nb || nb.content !== BUILD) throw new Error("deploy");
      if (window.KPH && window.KPH.motion) window.KPH.motion.stop();
      teardownPage();
      $("main").replaceWith(document.adoptNode(main));
      swapHead(next);
      if (push) history.pushState({ kph: 1 }, "", url.href);
      current = url.pathname + url.search;
      if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true, force: true });
      window.scrollTo(0, 0);
      initPage();
      if (window.KPH && window.KPH.motion) window.KPH.motion.start();
      if (url.hash) {
        var tgt = document.getElementById(decodeURIComponent(url.hash.slice(1)));
        if (tgt) {
          if (window.ScrollTrigger) window.ScrollTrigger.refresh();
          var ty = tgt.getBoundingClientRect().top + window.scrollY - 90;
          if (window.__lenis) window.__lenis.scrollTo(ty, { immediate: true, force: true }); else window.scrollTo(0, ty);
        }
      }
      lift();
    }).catch(function () { hardGo(url.href, name); });
  }
  if (curtain) {
    if (doc.classList.contains("is-entering")) {
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        curtain.classList.add("is-lifting");
        setTimeout(function () { doc.classList.remove("is-entering"); curtain.classList.remove("is-lifting"); }, 1500);
      }); });
    }
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) { curtain.classList.remove("is-covering"); doc.classList.remove("is-entering", "is-swapping"); swapping = false; }
    });
    if (!reduce && window.fetch && window.DOMParser && history.pushState) {
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      history.replaceState({ kph: 1 }, "", location.href);
      document.addEventListener("click", function (e) {
        var a = e.target.closest && e.target.closest("a[href]");
        if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
        var url = new URL(a.href, location.href);
        if (url.origin !== location.origin || !/(\.html|\/)$/.test(url.pathname)) return;
        e.preventDefault();
        if (url.pathname + url.search === current) { if (doc.classList.contains("menu-open")) setMenu(false); scrollToHash(url.hash); return; }
        go(url, true);
      });
      window.addEventListener("popstate", function () {
        var url = new URL(location.href);
        if (url.pathname + url.search === current) { scrollToHash(url.hash); return; }
        go(url, false);
      });
    }
  }

  /* ---------- header + dock (rAF-throttled, no layout reads) ---------- */
  var header = $(".site-header"), dock = $(".dock"), footer = $(".footer");
  var lastY = window.scrollY, nearFooter = false, ticking = false;
  if (dock && footer && "IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { nearFooter = en[0].isIntersecting; update(); }, { rootMargin: "0px 0px -40px 0px" }).observe(footer);
  }
  function update() {
    ticking = false;
    var y = window.scrollY;
    if (header) {
      header.classList.toggle("is-scrolled", y > 24);
      if (y > 320 && y > lastY + 2 && !doc.classList.contains("menu-open")) header.classList.add("is-hidden");
      else if (y < lastY - 2 || y <= 320) header.classList.remove("is-hidden");
    }
    if (dock) {
      if (nearFooter || y < 200) dock.classList.add("is-hidden");
      else if (y > lastY + 4) dock.classList.add("is-hidden");
      else if (y < lastY - 4) dock.classList.remove("is-hidden");
    }
    lastY = y;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();

  /* ---------- menu ---------- */
  var toggle = $(".menu-toggle"), menu = $("#site-menu");
  function setMenu(open) {
    doc.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) { menu.removeAttribute("inert"); } else { menu.setAttribute("inert", ""); }
    if (window.__lenis) { open ? window.__lenis.stop() : window.__lenis.start(); }
    /* lock the page on <html>, not <body>: a hidden-overflow body becomes its own scroller and the sticky header (with the close button) drops out of view */
  }
  if (toggle && menu) {
    toggle.addEventListener("click", function () { setMenu(!doc.classList.contains("menu-open")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && doc.classList.contains("menu-open")) { setMenu(false); toggle.focus(); } });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  }

  /* ---------- ?notes=1: explanation notes on the live preview ---------- */
  var notesOn = false;
  try {
    var nq = new URLSearchParams(location.search).get("notes");
    if (nq === "1") sessionStorage.setItem("kph_notes", "1");
    if (nq === "0") sessionStorage.removeItem("kph_notes");
    notesOn = sessionStorage.getItem("kph_notes") === "1";
  } catch (err) {}
  var NOTES = [
    [".topbar", "The free feasibility review is offered in the top bar of every page."],
    [".header-actions", "“Start a project” sits in the header on every page, and in a call bar at the bottom of the screen on phones."],
    [".hero__visual", "Featured project with client, size and module count; the live counter shows clean energy produced while you read."],
    [".manifesto", "The no-upfront model in one sentence and three steps."],
    ["[data-estimator]", "Savings estimator: pick a sector, set annual spend, see year-one and 25-year savings. The numbers carry into the enquiry form."],
    [".stack", "Each client type gets its own card, with proof from Keystone's own projects."],
    [".process", "From utility bill to power plant in four steps."],
    ["[data-plist]", "Featured projects with capacity, sector and state; hover a row to preview it."],
    [".reach", "Footprint map: every state Keystone has built in, plus the three offices."],
    [".sx__tiles", "Each sector jumps straight to its own section."],
    [".compare", "PPA vs buying panels, side by side, in plain English."],
    ["[data-landcheck]", "Land check for landowners: fit score and indicative MW, passed into the enquiry form."],
    [".phases", "Everything Keystone handles, grouped into develop, finance & build, and own & operate."],
    [".pboard", "All 19 featured projects as a filterable, sortable table with a live summary."],
    ["#cases", "Case studies in the clients' own words, from Keystone's press releases."],
    [".bio2", "Founder track records up front; the full bios fold away."],
    ["[data-wizard]", "4-step enquiry: sorts by sector, routes by state to the right office, tags Hot / Warm / Nurture, keeps estimator and land-check inputs plus the lead source, and autosaves."],
    [".ct__lines", "Direct lines for people who would rather call."]
  ];
  function addNotes() {
    if (!notesOn) return;
    NOTES.forEach(function (n) {
      var el = $(n[0]); if (!el || $(".note", el)) return;
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      var b = document.createElement("span"); b.className = "note"; b.setAttribute("tabindex", "0"); b.setAttribute("role", "note");
      b.innerHTML = '<span class="note__pin">i<em>Why this</em></span><span class="note__t"></span>';
      b.querySelector(".note__t").textContent = n[1];
      b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); b.classList.toggle("is-open"); });
      el.appendChild(b);
    });
  }
  if (notesOn) {
    doc.classList.add("notes-on");
    var bar = document.createElement("div"); bar.className = "notes-bar";
    bar.innerHTML = '<b>Preview notes</b><a href="preview-pack.html">Preview pack</a><a href="?notes=0" data-notes-off>Hide notes</a>';
    document.body.appendChild(bar);
    bar.querySelector("[data-notes-off]").addEventListener("click", function (e) { e.preventDefault(); try { sessionStorage.removeItem("kph_notes"); } catch (err) {} location.href = location.pathname; });
  }

  /* =================== per-page features ===================
     Everything below runs on first load and again after every in-place
     page swap; teardownPage() stops timers and observers first. */
  var cleanups = [];
  function teardownPage() { cleanups.forEach(function (f) { try { f(); } catch (err) {} }); cleanups = []; }
  function initPage() {
    addNotes();
    /* ---------- pause looping CSS animations while off screen ---------- */
    if ("IntersectionObserver" in window) {
      var idle = new IntersectionObserver(function (en) {
        en.forEach(function (x) { x.target.classList.toggle("is-paused", !x.isIntersecting); });
      });
      $$("[data-float], .ring, .pulse").forEach(function (el) { idle.observe(el); });
      cleanups.push(function () { idle.disconnect(); });
    }

    /* ---------- live kWh counter ----------
       23.9 MW featured portfolio x ~16% capacity factor = ~3,824 kW average
       output, i.e. ~1.06 kWh every second. */
    var live = $("[data-live-kwh]");
    if (live) {
      var t0 = performance.now(), perSec = 23900 * 0.16 / 3600, liveOn = true;
      if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { liveOn = en[0].isIntersecting; }).observe(live);
      var liveTimer = setInterval(function () {
        if (!liveOn) return;
        var v = (performance.now() - t0) / 1000 * perSec;
        live.textContent = v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      }, 100);
      cleanups.push(function () { clearInterval(liveTimer); });
    }

    /* ---------- savings estimator ---------- */
    var SECTORS = {
      municipal:  { low: .12, high: .18, rate: .12, label: "Municipality" },
      water:      { low: .12, high: .20, rate: .11, label: "Water / wastewater" },
      education:  { low: .10, high: .18, rate: .13, label: "School / university" },
      nonprofit:  { low: .15, high: .22, rate: .14, label: "Non-profit" },
      commercial: { low: .10, high: .20, rate: .11, label: "Commercial / industrial" }
    };
    var SITES = { Rooftop: { offset: .4, k: 1 }, Ground: { offset: .6, k: 1.05 }, Carport: { offset: .3, k: .95 } };
    var ESC = 0; for (var i = 0; i < 25; i++) ESC += Math.pow(1.025, i);

    function spendFromSlider(v) {
      var s = v <= 50 ? 25000 * Math.pow(10, v / 50) : 250000 * Math.pow(20, (v - 50) / 50);
      if (s < 100000) return Math.round(s / 1000) * 1000;
      if (s < 1000000) return Math.round(s / 5000) * 5000;
      return Math.round(s / 25000) * 25000;
    }
    function sliderFromSpend(s) {
      return s <= 250000 ? 50 * Math.log10(s / 25000) : 50 + 50 * Math.log(s / 250000) / Math.log(20);
    }

    $$("[data-estimator]").forEach(function (root) {
      var range = $("#est-spend", root) || $("input[type=range]", root);
      var out = {
        spend: $("[data-est-spend]", root), low: $("[data-est-low]", root), high: $("[data-est-high]", root),
        life: $("[data-est-life]", root), size: $("[data-est-size]", root), co2: $("[data-est-co2]", root),
        bars: $("[data-est-bars]", root), cta: $("[data-est-cta]", root)
      };
      var shown = { low: 0, high: 0, life: 0, pct: 0, g: 0 }, raf;

      /* 25-year bar chart: utility-only cost vs. cost with Keystone */
      var NS = "http://www.w3.org/2000/svg", uBars = [], kBars = [];
      if (out.bars) {
        for (var y = 0; y < 25; y++) {
          var u = document.createElementNS(NS, "rect"), k = document.createElementNS(NS, "rect");
          u.setAttribute("x", y * 20 + 2); u.setAttribute("width", 16); u.setAttribute("rx", 3); u.setAttribute("fill", "rgba(244,239,228,.22)");
          k.setAttribute("x", y * 20 + 5); k.setAttribute("width", 10); k.setAttribute("rx", 3); k.setAttribute("fill", "#F4B63F");
          out.bars.appendChild(u); out.bars.appendChild(k); uBars.push(u); kBars.push(k);
        }
      }
      function drawBars(pct, g) {
        var max = Math.pow(1.025, 24);
        for (var t = 0; t < 25; t++) {
          var uh = Math.pow(1.025, t) / max * 150 * g, kh = uh * (1 - pct);
          uBars[t].setAttribute("y", 160 - uh); uBars[t].setAttribute("height", Math.max(0, uh));
          kBars[t].setAttribute("y", 160 - kh); kBars[t].setAttribute("height", Math.max(0, kh));
        }
      }

      function calc() {
        var type = ($("input[name=est-type]:checked", root) || {}).value || "municipal";
        var site = ($("input[name=est-site]:checked", root) || {}).value || "Rooftop";
        var sec = SECTORS[type], st = SITES[site];
        var spend = spendFromSlider(+range.value);
        range.style.setProperty("--p", range.value + "%");
        out.spend.textContent = moneyFull(spend) + (+range.value >= 100 ? "+" : "");
        var low = spend * sec.low * st.k, high = spend * sec.high * st.k;
        var life = spend * ((sec.low + sec.high) / 2) * st.k * ESC;
        var kwh = spend / sec.rate * st.offset;
        var kw = kwh / 1350;
        out.size.textContent = kw >= 1000 ? (kw / 1000).toFixed(1) + " MW" : Math.round(kw / 10) * 10 + " kW";
        out.co2.textContent = fmt(kwh * 0.00037) + " t";
        if (out.cta) out.cta.href = "contact.html?sector=" + type + "&spend=" + spend + "&site=" + site;
        curSpend = spend; curPct = (sec.low + sec.high) / 2 * st.k;
        animate({ low: low, high: high, life: life, pct: curPct, g: 1 });
      }

      function animate(target) {
        cancelAnimationFrame(raf);
        var from = {}, t0 = performance.now(), d = reduce ? 1 : (shown.g < 1 ? 1200 : 600);
        Object.keys(target).forEach(function (k) { from[k] = shown[k]; });
        (function step(now) {
          var p = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - p, 3);
          Object.keys(target).forEach(function (k) { shown[k] = from[k] + (target[k] - from[k]) * e; });
          out.low.textContent = money(shown.low);
          out.high.textContent = money(shown.high);
          out.life.textContent = money(shown.life);
          if (out.bars) drawBars(shown.pct, shown.g);
          if (p < 1) raf = requestAnimationFrame(step);
        })(t0);
      }

      /* year-by-year readout on hover or touch */
      var curSpend = 0, curPct = 0, tip = $("[data-est-tip]", root);
      if (out.bars && tip) {
        var showTip = function (e) {
          var r = out.bars.getBoundingClientRect(), x = Math.max(0, Math.min(r.width - 1, e.clientX - r.left));
          var y = Math.floor(x / r.width * 25), u = curSpend * Math.pow(1.025, y), k = u * (1 - curPct);
          tip.innerHTML = "<b>Year " + (y + 1) + "</b><span>Utility only " + money(u) + "</span><span>With Keystone " + money(k) + "</span><em>Saved " + money(u - k) + "</em>";
          tip.hidden = false;
          tip.style.left = Math.min(Math.max(x, 70), r.width - 70) + "px";
          uBars.forEach(function (bar, i) { bar.style.opacity = i === y ? 1 : .45; });
          kBars.forEach(function (bar, i) { bar.style.opacity = i === y ? 1 : .55; });
        };
        var hideTip = function () { tip.hidden = true; uBars.concat(kBars).forEach(function (bar) { bar.style.opacity = ""; }); };
        out.bars.addEventListener("pointermove", showTip);
        out.bars.addEventListener("pointerdown", showTip);
        out.bars.addEventListener("pointerleave", hideTip);
      }

      root.addEventListener("input", calc);
      root.addEventListener("change", calc);
      calc();
    });

    /* ---------- project list: hovered or focused row drives the preview panel ---------- */
    $$("[data-plist]").forEach(function (list) {
      var rows = $$(".plist__row", list), imgs = $$(".plist__preview img", list);
      var capN = $("[data-cap-n]", list), capName = $("[data-cap-name]", list), capMeta = $("[data-cap-meta]", list);
      function show(i) {
        rows.forEach(function (r, k) { r.classList.toggle("is-active", k === i); });
        imgs.forEach(function (im, k) { im.classList.toggle("is-on", k === i); });
        var r = rows[i];
        if (capN) capN.textContent = $(".plist__n", r).textContent + " / 0" + rows.length;
        if (capName) capName.textContent = $(".plist__name", r).textContent;
        if (capMeta) capMeta.textContent = $(".plist__meta", r).textContent + " \u00b7 " + $(".plist__mw", r).textContent.replace("MW", " MW");
      }
      rows.forEach(function (r, i) {
        r.addEventListener("pointerenter", function () { show(i); });
        r.addEventListener("focus", function () { show(i); });
      });
    });

    /* ---------- sector tabs ---------- */
    $$("[data-tabs]").forEach(function (root) {
      var tabs = $$("[role=tab]", root), panels = $$("[role=tabpanel]", root);
      function select(i, focus) {
        tabs.forEach(function (t, k) {
          var on = k === i;
          t.classList.toggle("is-active", on); t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
          panels[k].hidden = !on; panels[k].classList.toggle("is-active", on);
        });
        if (focus) tabs[i].focus();
      }
      tabs.forEach(function (t, i) {
        t.addEventListener("click", function () { select(i); });
        t.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault(); select((i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length, true);
          }
        });
      });
    });

    /* ---------- quote slider ---------- */
    $$("[data-slider]").forEach(function (root) {
      var slides = $$("[data-slide]", root), idx = 0, timer;
      var dotsWrap = $("[data-slider-dots]", root), index = $("[data-slider-index]", root), total = $("[data-slider-total]", root);
      if (!slides.length) return;
      if (total) total.textContent = String(slides.length).padStart(2, "0");
      var dots = slides.map(function (_, i) {
        var b = document.createElement("button");
        b.type = "button"; b.setAttribute("aria-label", "Show quote " + (i + 1)); b.innerHTML = "<i></i>";
        b.addEventListener("click", function () { go(i); });
        dotsWrap && dotsWrap.appendChild(b);
        return b;
      });
      function go(i) {
        idx = (i + slides.length) % slides.length;
        slides.forEach(function (s, k) { s.classList.toggle("is-active", k === idx); s.setAttribute("aria-hidden", k !== idx); });
        dots.forEach(function (d, k) { d.classList.remove("is-active"); if (k === idx) { void d.offsetWidth; d.classList.add("is-active"); } });
        if (index) index.textContent = String(idx + 1).padStart(2, "0");
        restart();
      }
      function restart() { clearTimeout(timer); if (!reduce) timer = setTimeout(function () { go(idx + 1); }, 7000); }
      var prev = $("[data-slider-prev]", root), next = $("[data-slider-next]", root);
      prev && prev.addEventListener("click", function () { go(idx - 1); });
      next && next.addEventListener("click", function () { go(idx + 1); });
      var sx = null;
      root.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
      root.addEventListener("touchend", function (e) {
        if (sx === null) return; var dx = e.changedTouches[0].clientX - sx;
        if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1)); sx = null;
      });
      go(0);
    });

    /* ---------- tile map tooltip ---------- */
    $$(".tilemap").forEach(function (map) {
      var tip = $("[data-tilemap-tip]", map);
      function show(tile) {
        tip.innerHTML = "<b>" + tile.textContent.trim() + "</b>" + tile.getAttribute("data-tip");
        var mr = map.getBoundingClientRect(), tr = tile.getBoundingClientRect();
        var x = tr.left - mr.left + tr.width / 2;
        x = Math.max(tip.offsetWidth / 2, Math.min(mr.width - tip.offsetWidth / 2, x));
        tip.style.left = x + "px"; tip.style.top = (tr.top - mr.top) + "px";
        tip.classList.add("is-on");
      }
      function hide() { tip.classList.remove("is-on"); }
      $$("[data-tip]", map).forEach(function (t) {
        t.addEventListener("mouseenter", function () { show(t); });
        t.addEventListener("focus", function () { show(t); });
        t.addEventListener("click", function () { show(t); });
        t.addEventListener("mouseleave", hide);
        t.addEventListener("blur", hide);
      });
    });

    /* ---------- project filter & sort ---------- */
    $$("[data-projects]").forEach(function (root) {
      var grid = $("[data-pgrid]", root), tiles = $$(".prow", grid);
      var chips = $$("[data-filter]", root), sortSel = $("[data-sort]", root);
      var sumN = $("[data-sum-n]", root), sumMW = $("[data-sum-mw]", root), sumS = $("[data-sum-s]", root);
      var current = "all";
      function apply() {
        var shown = tiles.filter(function (t) {
          var ok = current === "all" || t.getAttribute("data-cat") === current;
          t.classList.toggle("is-hidden", !ok);
          return ok;
        });
        var how = sortSel ? sortSel.value : "size";
        shown.sort(function (a, b) {
          if (how === "state") return a.getAttribute("data-state").localeCompare(b.getAttribute("data-state")) || (+b.dataset.mw - +a.dataset.mw);
          if (how === "small") return +a.dataset.mw - +b.dataset.mw;
          return +b.dataset.mw - +a.dataset.mw;
        }).forEach(function (t) { grid.appendChild(t); });
        var mw = shown.reduce(function (s, t) { return s + +t.dataset.mw; }, 0);
        var states = {}; shown.forEach(function (t) { states[t.dataset.state] = 1; });
        if (sumN) sumN.textContent = shown.length;
        if (sumMW) sumMW.textContent = mw.toFixed(1);
        if (sumS) sumS.textContent = Object.keys(states).length;
        /* sector mix + per-state counts for the summary panel */
        var SEC = [["education", "Education"], ["municipal", "Municipal & water"], ["commercial", "Commercial"], ["nonprofit", "Non-profit"]];
        var stack = $("[data-sum-stack]", root), legend = $("[data-sum-legend]", root), stl = $("[data-sum-states]", root);
        if (stack && legend) {
          stack.innerHTML = ""; legend.innerHTML = "";
          SEC.forEach(function (sc, k) {
            var v = shown.filter(function (t) { return t.dataset.cat === sc[0]; }).reduce(function (a, t) { return a + +t.dataset.mw; }, 0);
            if (!v) return;
            var seg = document.createElement("i"); seg.className = "s" + k; seg.style.flexGrow = v; stack.appendChild(seg);
            var li = document.createElement("li"); li.innerHTML = '<i class="s' + k + '"></i><span></span><b></b>';
            li.children[1].textContent = sc[1]; li.children[2].textContent = v.toFixed(1) + " MW"; legend.appendChild(li);
          });
        }
        if (stl) {
          var counts = {}; shown.forEach(function (t) { counts[t.dataset.state] = (counts[t.dataset.state] || 0) + 1; });
          stl.innerHTML = "";
          Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); }).forEach(function (k) {
            var li = document.createElement("li"); li.innerHTML = "<b></b><span></span>";
            li.children[0].textContent = k; li.children[1].textContent = counts[k]; stl.appendChild(li);
          });
        }
        if (window.gsap && !reduce) window.gsap.fromTo(shown, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .5, stagger: .025, ease: "power3.out", overwrite: true });
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      }
      chips.forEach(function (c) {
        c.addEventListener("click", function () {
          current = c.getAttribute("data-filter");
          chips.forEach(function (x) { x.classList.toggle("is-active", x === c); x.setAttribute("aria-pressed", x === c); });
          apply();
        });
      });
      sortSel && sortSel.addEventListener("change", apply);
      // counts on chips
      chips.forEach(function (c) {
        var f = c.getAttribute("data-filter"), n = f === "all" ? tiles.length : tiles.filter(function (t) { return t.dataset.cat === f; }).length;
        var sup = document.createElement("sup"); sup.textContent = n; c.appendChild(sup);
      });
      apply();
    });

    /* ---------- project enquiry wizard ---------- */
    var MIDWEST = ["IL", "IN", "WI", "MI", "OH", "IA", "MN", "MO", "KS", "NE", "ND", "SD"];
    var SOUTHEAST = ["VA", "MD", "DC", "DE", "WV", "NC", "SC", "GA", "TN", "KY", "FL", "AL", "MS"];
    var SPEND_MID = { "<$50k": 35000, "$50k–$150k": 100000, "$150k–$500k": 300000, "$500k–$1M": 750000, "$1M+": 1500000 };

    $$("[data-wizard]").forEach(function (form) {
      var steps = $$(".wstep", form), rail = $$(".wizard__steps li", form.parentNode.parentNode);
      var bar = $(".wizard__progress i", form.parentNode), back = $("[data-w-back]", form), next = $("[data-w-next]", form);
      var nextLabel = $(".btn__label", next), err = $(".wizard__err", form), result = $(".result", form.parentNode);
      var summary = $("[data-w-summary]", form.parentNode.parentNode);
      var nav = $(".wizard__nav", form);
      var cur = 0;

      /* autosave: answers survive a refresh or a detour to another page */
      var SAVE = "kph_enquiry";
      try {
        var saved = JSON.parse(localStorage.getItem(SAVE) || "null");
        if (saved) Object.keys(saved).forEach(function (k) {
          var el = form.elements[k]; if (!el || !saved[k]) return;
          if (el.length && el[0] && el[0].type === "radio") { var rr = $("input[name='" + k + "'][value=\"" + saved[k].replace(/"/g, "") + "\"]", form); if (rr) rr.checked = true; }
          else el.value = saved[k];
        });
      } catch (err) {}
      function autosave() {
        try {
          var o = {}; $$("input[name], select[name], textarea[name]", form).forEach(function (el) {
            if (el.type === "radio") { if (el.checked) o[el.name] = el.value; } else if (el.type !== "hidden") o[el.name] = el.value;
          });
          localStorage.setItem(SAVE, JSON.stringify(o));
        } catch (err) {}
      }
      form.addEventListener("input", autosave);
      form.addEventListener("change", autosave);

      // prefill from estimator (?sector=&spend=&site=)
      var q = new URLSearchParams(location.search);
      var mapSector = { municipal: "Municipality", water: "Water / wastewater authority", education: "School district / K-12", nonprofit: "Non-profit", commercial: "Commercial / industrial" };
      if (q.get("sector") && mapSector[q.get("sector")]) { var r1 = $('input[name=sector][value="' + mapSector[q.get("sector")] + '"]', form); if (r1) r1.checked = true; }
      if (q.get("site")) { var mapSite = { Rooftop: "Rooftop", Ground: "Ground-mount", Carport: "Parking canopy" }; var r2 = $('input[name=site][value="' + mapSite[q.get("site")] + '"]', form); if (r2) r2.checked = true; }
      if (q.get("spend")) {
        var s = +q.get("spend"), sel = $("[name=scale]", form);
        if (sel) sel.value = s < 50000 ? "<$50k" : s < 150000 ? "$50k–$150k" : s < 500000 ? "$150k–$500k" : s < 1000000 ? "$500k–$1M" : "$1M+";
      }
      if (q.get("type") === "land") { var r3 = $('input[name=sector][value="Landowner (utility-scale)"]', form); if (r3) r3.checked = true; }
      if (q.get("acres")) {
        var ac = +q.get("acres"), asel = form.elements["acres"];
        var pickA = ac >= 500 ? "500+ acres" : ac >= 200 ? "200–500 acres" : ac >= 50 ? "50–200 acres" : "20–50 acres";
        if (asel && asel.length && asel[0].type === "radio") { var ra = $('input[name=acres][value="' + pickA + '"]', form); if (ra) ra.checked = true; }
        else if (asel) asel.value = pickA;
      }

      function val(name) {
        var el = form.elements[name]; if (!el) return "";
        if (el.length && el[0] && el[0].type === "radio") { var c = $("input[name='" + name + "']:checked", form); return c ? c.value : ""; }
        return (el.value || "").trim();
      }
      function isLand() { return /Landowner/.test(val("sector")); }
      function syncScale() {
        var land = isLand();
        $$("[data-for-land]", form).forEach(function (el) { el.hidden = !land; });
        $$("[data-for-load]", form).forEach(function (el) { el.hidden = land; });
      }
      function updateSummary() {
        if (!summary) return;
        var rows = [["Organization", val("sector")], ["Site", val("site")], ["Scale", isLand() ? val("acres") : val("scale")], ["State", val("state")], ["Timing", val("timeline")]];
        summary.innerHTML = rows.map(function (r) { return "<li><span>" + r[0] + "</span><b>" + (r[1] || "—") + "</b></li>"; }).join("");
      }
      function validate(i) {
        var step = steps[i], ok = true, msg = "";
        $$("[data-req]", step).forEach(function (el) {
          if (el.closest("[hidden]")) return;
          var name = el.getAttribute("data-req"), v = val(name);
          var wrap = el.closest(".input");
          var bad = !v || (name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
          if (wrap) wrap.classList.toggle("is-invalid", bad);
          if (bad && ok) { ok = false; msg = el.getAttribute("data-msg") || "Please complete this step."; }
        });
        err.textContent = ok ? "" : msg;
        return ok;
      }
      function show(i) {
        cur = i;
        steps.forEach(function (s, k) { s.classList.toggle("is-active", k === i); });
        rail.forEach(function (r, k) { r.classList.toggle("is-active", k === i); r.classList.toggle("is-done", k < i); });
        if (bar) bar.style.width = ((i + 1) / steps.length * 100) + "%";
        back.disabled = i === 0;
        nextLabel.textContent = i === steps.length - 1 ? "Send my project" : "Continue";
        err.textContent = "";
        syncScale(); updateSummary();
        var top = form.closest(".wizard").getBoundingClientRect().top;
        if (top < 0) { var y = window.scrollY + top - 100; window.__lenis ? window.__lenis.scrollTo(y) : window.scrollTo({ top: y, behavior: "smooth" }); }
        var first = $("input:not([type=hidden]), select, textarea", steps[i]);
        if (first && i > 0 && finePointer) setTimeout(function () { first.focus({ preventScroll: true }); }, 350);
      }
      form.addEventListener("change", function (e) {
        updateSummary(); syncScale();
        // auto-advance on single-choice card steps
        if (e.target.type === "radio" && e.target.closest(".cards") && steps[cur].hasAttribute("data-auto")) {
          setTimeout(function () { if (validate(cur)) show(cur + 1); }, 260);
        }
      });
      back.addEventListener("click", function () { if (cur > 0) show(cur - 1); });
      next.addEventListener("click", function () {
        if (!validate(cur)) return;
        if (cur < steps.length - 1) return show(cur + 1);
        submit();
      });
      form.addEventListener("submit", function (e) { e.preventDefault(); next.click(); });

      function route(state) {
        if (MIDWEST.indexOf(state) > -1) return CFG.offices.IL;
        if (SOUTHEAST.indexOf(state) > -1) return CFG.offices.VA;
        return CFG.offices.HQ;
      }
      function score() {
        var p = 0, tl = val("timeline"), sc = val("scale"), ac = val("acres");
        p += /Ready/.test(tl) ? 40 : /budget/.test(tl) ? 30 : /6/.test(tl) ? 18 : 6;
        if (isLand()) p += ({ "500+ acres": 40, "200–500 acres": 38, "50–200 acres": 28, "20–50 acres": 16 })[ac] || 10;
        else p += ({ "$1M+": 40, "$500k–$1M": 34, "$150k–$500k": 26, "$50k–$150k": 16, "<$50k": 6 })[sc] || 10;
        p += /Not sure/.test(val("site")) ? 4 : 12;
        p += val("phone") ? 8 : 0;
        return Math.min(100, p);
      }
      function sizeRange() {
        if (isLand()) {
          var a = { "20–50 acres": [3, 8], "50–200 acres": [8, 33], "200–500 acres": [33, 80], "500+ acres": [80, 150], "Not sure": null }[val("acres")];
          return a ? a[0] + "–" + a[1] + " MW" : "To be assessed";
        }
        var m = SPEND_MID[val("scale")]; if (!m) return "To be assessed";
        var kw = m / .12 * .4 / 1350, lo = kw * .7, hi = kw * 1.3;
        var f = function (x) { return x >= 1000 ? (x / 1000).toFixed(1) + " MW" : Math.round(x / 10) * 10 + " kW"; };
        return f(lo) + " – " + f(hi);
      }
      function submit() {
        var office = route(val("state")), pr = score();
        var data = {
          sector: val("sector"), site: val("site"), scale: isLand() ? val("acres") : val("scale"),
          state: val("state"), timeline: val("timeline"), name: val("name"), title: val("title"),
          organization: val("org"), email: val("email"), phone: val("phone"), notes: val("notes"),
          lead_tag: pr >= 70 ? "Hot" : pr >= 45 ? "Warm" : "Nurture", priority_score: pr,
          routed_to: office.name, indicative_size: sizeRange(),
          tool_inputs: (function () { var t = []; q.forEach(function (v, k) { if (!/^utm_|^gclid$/.test(k)) t.push(k + "=" + v); }); return t.join(", ") || "none"; })(),
          submitted_from: location.href, submitted: new Date().toISOString()
        };
        try {
          var src = JSON.parse(sessionStorage.getItem("kph_src") || "{}");
          data.landing_page = src.landing_page || ""; data.referrer = src.referrer || "";
          Object.keys(src.utm || {}).forEach(function (k) { data[k] = src.utm[k]; });
        } catch (err) {}
        $("[data-r-office]", result).textContent = office.name;
        $("[data-r-size]", result).textContent = data.indicative_size;
        $("[data-r-reply]", result).textContent = CFG.replyPromise || "within one business day";
        $("[data-r-name]", result).textContent = data.name.split(" ")[0] || "there";
        var book = $("[data-r-book]", result);
        if (book && CFG.bookingUrl) { book.href = CFG.bookingUrl; book.hidden = false; }
        next.disabled = true; nextLabel.textContent = "Sending…";

        var done = function () {
          try { localStorage.removeItem(SAVE); } catch (err) {}
          form.hidden = true; result.classList.add("is-active");
          var h = result.querySelector("h3"); h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true });
          var y = window.scrollY + form.closest(".wizard").getBoundingClientRect().top - 100;
          window.__lenis ? window.__lenis.scrollTo(y) : window.scrollTo({ top: y, behavior: "smooth" });
          if (bar) bar.style.width = "100%";
          rail.forEach(function (r) { r.classList.remove("is-active"); r.classList.add("is-done"); });
        };
        if (CFG.formEndpoint) {
          fetch(CFG.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
            .then(done).catch(function () { mailto(data); done(); });
        } else { mailto(data); done(); }
      }
      function mailto(d) {
        var body = Object.keys(d).map(function (k) { return k.replace(/_/g, " ") + ": " + d[k]; }).join("\n");
        var subj = "[" + d.lead_tag + "] New project enquiry: " + (d.organization || d.sector) + " · " + d.sector + " (" + d.state + ")";
        window.location.href = "mailto:" + (CFG.email || "") + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(body);
      }
      nav && show(0);
    });

    /* ---------- utility-scale land check ---------- */
    $$("[data-landcheck]").forEach(function (root) {
      var acres = $("#lc-acres", root), acresOut = $("[data-lc-acres]", root);
      var arc = $("[data-lc-arc]", root), valEl = $("[data-lc-score]", root);
      var vt = $("[data-lc-title]", root), vp = $("[data-lc-text]", root), mw = $("[data-lc-mw]", root), cta = $("[data-lc-cta]", root);
      var len = arc.getTotalLength ? arc.getTotalLength() : 440, shownScore = 0, raf;
      arc.style.strokeDasharray = len; arc.style.strokeDashoffset = len;
      function pick(n) { var c = $("input[name=" + n + "]:checked", root); return c ? +c.value : 0; }
      function calc() {
        var a = +acres.value;
        acres.style.setProperty("--p", ((a - +acres.min) / (+acres.max - +acres.min) * 100) + "%");
        acresOut.textContent = fmt(a) + (a >= +acres.max ? "+" : "") + " acres";
        var sa = a >= 200 ? 40 : a >= 100 ? 34 : a >= 50 ? 28 : a >= 20 ? 18 : 8;
        var score = Math.min(100, sa + pick("lc-grid") + pick("lc-land") + pick("lc-slope"));
        var cap = a / 6;
        mw.textContent = cap >= 1 ? "~" + (cap >= 10 ? Math.round(cap) : cap.toFixed(1)) + " MW" : "<1 MW";
        if (score >= 75) { vt.textContent = "Strong candidate"; vp.textContent = "Your land has the profile utility-scale projects look for. Let's run a free desktop study on interconnection and zoning."; }
        else if (score >= 50) { vt.textContent = "Promising site"; vp.textContent = "There's a real opportunity here. A few factors need a closer look, which our team can do at no cost."; }
        else { vt.textContent = "Worth a conversation"; vp.textContent = "Not every parcel suits utility-scale, but smaller community or distributed projects may still work. Let's talk it through."; }
        if (cta) cta.href = "contact.html?type=land&acres=" + a + "&fit=" + score + "&mw=" + cap.toFixed(1);
        cancelAnimationFrame(raf);
        var from = shownScore, t0 = performance.now();
        (function step(now) {
          var p = Math.min(1, (now - t0) / (reduce ? 1 : 700)), e = 1 - Math.pow(1 - p, 3);
          shownScore = from + (score - from) * e;
          valEl.textContent = Math.round(shownScore);
          arc.style.strokeDashoffset = len * (1 - shownScore / 100);
          if (p < 1) raf = requestAnimationFrame(step);
        })(t0);
      }
      root.addEventListener("input", calc);
      root.addEventListener("change", calc);
      calc();
    });
  }
  initPage();
  window.KPH = window.KPH || {};
  window.KPH.initPage = initPage;
})();
