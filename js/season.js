/* ============================================================
   Chronicle & Quill — season.js
   Automated seasonal cutover: Christmas (through Dec 25)
   → New Year (from Dec 26). Local-date discipline, no UTC drift.
   Loaded in <head> BEFORE styles.css so there is no flash.
   Precedence: manual override > QA simulation > date resolver.
   ============================================================ */
(function (global) {
  "use strict";

  var CQ = global.CQ = global.CQ || {};
  var KEY_OVERRIDE = "cq-season-override";   // "christmas" | "newyear" | "" (auto)
  var KEY_SIM      = "cq-season-sim";        // "2026-12-25" style, QA only
  var CUTOVER_DAY  = 26;                     // Dec 26 ⇒ New Year

  /* ── Local calendar date, never raw UTC midnight ─────────── */
  function localDate(d) {
    d = d || new Date();
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), dow: d.getDay() };
  }

  /* Resolve the season for a given local date.
     Christmas window: Dec 1 – Dec 25. New Year: Dec 26 – Jan 6.
     Outside the window we keep the neutral editorial look.      */
  function seasonFor(date) {
    var t = localDate(date), m = t.m, d = t.d;
    if (m === 12 && d >= 1 && d < CUTOVER_DAY) return "christmas";
    if ((m === 12 && d >= CUTOVER_DAY) || (m === 1 && d <= 6)) return "newyear";
    return "neutral";
  }

  /* Precedence: explicit manual override → QA simulation → date */
  function resolve(date) {
    var override = null;
    try { override = localStorage.getItem(KEY_OVERRIDE); } catch (e) {}
    if (override === "christmas" || override === "newyear" || override === "neutral") {
      return { season: override, source: "override" };
    }
    var sim = null;
    try { sim = localStorage.getItem(KEY_SIM); } catch (e) {}
    if (sim && /^\d{4}-\d{2}-\d{2}$/.test(sim)) {
      var parts = sim.split("-").map(Number);
      return { season: seasonFor(new Date(parts[0], parts[1] - 1, parts[2])), source: "simulation", sim: sim };
    }
    return { season: seasonFor(date), source: "date" };
  }

  var LABEL = { christmas: "Christmas", newyear: "New Year", neutral: "Journal" };

  /* ── Paint the season onto <html> ────────────────────────── */
  function applySeason(season, opts) {
    opts = opts || {};
    var root = document.documentElement;
    root.setAttribute("data-season", season);
    root.classList.toggle("is-christmas", season === "christmas");
    root.classList.toggle("is-newyear", season === "newyear");
    root.classList.toggle("is-neutral", season === "neutral");

    // Snow belongs to Christmas, starlight to New Year. Both honour an
    // explicit user switch; otherwise they follow the season.
    var snowPref = null;
    try { snowPref = localStorage.getItem("cq-snow"); } catch (e) {}
    var snowOn = snowPref === null ? season === "christmas" : snowPref === "1";
    root.setAttribute("data-snow", snowOn ? "on" : "off");

    var starPref = null;
    try { starPref = localStorage.getItem("cq-starlight"); } catch (e) {}
    var starOn = starPref === null ? season === "newyear" : starPref === "1";
    root.setAttribute("data-starlight", starOn ? "on" : "off");

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      var META = { christmas: "#0B1F16", newyear: "#0A0C12", neutral: "#F3EFE6" };
      meta.setAttribute("content", META[season] || "#F3EFE6");
    }
    var badge = document.getElementById("seasonBadge");
    if (badge) {
      badge.textContent = LABEL[season] || "Journal";
      badge.setAttribute("data-season", season);
    }
    if (!opts.silent && global.CQ.onSeasonApplied) {
      try { global.CQ.onSeasonApplied(season); } catch (e) {}
    }
    return season;
  }

  /* ── Boot: resolve and paint before first paint ──────────── */
  function boot() {
    var r = resolve();
    CQ.season = r.season;
    CQ.seasonSource = r.source;
    applySeason(r.season, { silent: true });
    return r;
  }

  /* ── Public controls (used by Settings + command palette) ── */
  CQ.setSeasonOverride = function (season) {
    try {
      if (!season || season === "auto") localStorage.removeItem(KEY_OVERRIDE);
      else localStorage.setItem(KEY_OVERRIDE, season);
    } catch (e) {}
    var r = resolve();
    CQ.season = r.season;
    CQ.seasonSource = r.source;
    return applySeason(r.season);
  };
  CQ.simulateDate = function (iso) {
    try {
      if (iso) localStorage.setItem(KEY_SIM, iso);
      else localStorage.removeItem(KEY_SIM);
    } catch (e) {}
    var r = resolve();
    CQ.season = r.season;
    return applySeason(r.season);
  };
  CQ.seasonFor = seasonFor;
  CQ.seasonLabel = function (s) { return LABEL[s || CQ.season] || "Journal"; };

  /* ── Seasonal writing prompts ────────────────────────────── */
  var PROMPTS = {
    christmas: [
      "What did this year give me that I did not ask for, and would not now return?",
      "Describe the room you are in as if you were a candle burning in it.",
      "Who did I think about today, and what would I say if they were across the table?",
      "One small kindness I received this year that I never thanked anyone for.",
      "What am I carrying into the new year — and what am I leaving under the tree?",
      "Write the quietest hour of this December, minute by minute.",
      "If this winter had a smell, a sound and a colour, what would they be?"
    ],
    newyear: [
      "What am I leaving in the old year, and what am I carrying across the threshold?",
      "Write a letter to yourself on this same date, one year from now.",
      "Name three things that got quieter this year — and whether you miss them.",
      "What would you attempt if the coming year were guaranteed to be kind?",
      "The smallest habit that changed the most. Describe it honestly.",
      "What does the first hour of a good year look like, in detail?",
      "Which promise to yourself is actually worth keeping this time?"
    ],
    neutral: [
      "Begin where you are. What is true right now?",
      "What did today ask of you, and what did you give it?",
      "Describe something ordinary you would miss if it vanished."
    ]
  };
  CQ.seasonalPrompt = function (season) {
    var list = PROMPTS[season || CQ.season] || PROMPTS.neutral;
    return list[Math.floor(Math.random() * list.length)];
  };
  CQ.seasonalPrompts = function (season) {
    return (PROMPTS[season || CQ.season] || PROMPTS.neutral).slice();
  };

  /* ── New Year starlight layer (mirrors the snow engine) ──── */
  var _starTimer = null, _starResize = null;
  function starDensity() {
    var w = global.innerWidth;
    if (w < 520) return 22;
    if (w < 900) return 40;
    return 64;
  }
  function buildStars() {
    var layer = document.getElementById("starLayer");
    if (!layer) return;
    var n = starDensity(), frag = document.createDocumentFragment();
    for (var i = 0; i < n; i++) {
      var s = document.createElement("span");
      s.className = "star";
      var size = (Math.random() * 2.6 + 1.2).toFixed(2);
      s.style.width = size + "px";
      s.style.height = size + "px";
      s.style.left = (Math.random() * 100).toFixed(2) + "vw";
      s.style.top = (Math.random() * 100).toFixed(2) + "vh";
      s.style.opacity = (Math.random() * 0.5 + 0.3).toFixed(2);
      s.style.animationDuration = (Math.random() * 4 + 3).toFixed(2) + "s";
      s.style.animationDelay = (-Math.random() * 7).toFixed(2) + "s";
      frag.appendChild(s);
    }
    layer.innerHTML = "";
    layer.appendChild(frag);
  }
  function startStarlight() {
    var layer = document.getElementById("starLayer");
    if (!layer) return;
    if (global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      layer.innerHTML = ""; return;
    }
    if (_starTimer) return;
    buildStars();
    _starResize = function () {
      if (document.documentElement.getAttribute("data-starlight") === "on") buildStars();
    };
    global.addEventListener("resize", _starResize);
    _starTimer = setInterval(function () {
      var l = document.getElementById("starLayer");
      if (l && l.childElementCount < starDensity() / 2) buildStars();
    }, 12000);
  }
  function stopStarlight() {
    var layer = document.getElementById("starLayer");
    if (layer) layer.innerHTML = "";
    if (_starTimer) { clearInterval(_starTimer); _starTimer = null; }
    if (_starResize) { global.removeEventListener("resize", _starResize); _starResize = null; }
  }
  CQ.applyStarlight = function (on) {
    document.documentElement.setAttribute("data-starlight", on ? "on" : "off");
    if (on) startStarlight(); else stopStarlight();
  };
  CQ.setStarlight = function (on) {
    try { localStorage.setItem("cq-starlight", on ? "1" : "0"); } catch (e) {}
    CQ.applyStarlight(on);
  };

  /* ── Re-check the date at local midnight + on tab focus ──── */
  function scheduleMidnightCheck() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 30);
    var ms = Math.max(30000, next - now);
    setTimeout(function () {
      if (CQ.seasonSource === "date") {
        var r = resolve();
        if (r.season !== CQ.season) { CQ.season = r.season; applySeason(r.season); }
      }
      scheduleMidnightCheck();
    }, ms);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible" || CQ.seasonSource !== "date") return;
    var r = resolve();
    if (r.season !== CQ.season) { CQ.season = r.season; applySeason(r.season); }
  });

  /* ── Run immediately (head-time), then finish on DOM ready ─ */
  boot();
  scheduleMidnightCheck();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      applySeason(CQ.season, { silent: true });
      if (document.documentElement.getAttribute("data-starlight") === "on") startStarlight();
    });
  } else {
    if (document.documentElement.getAttribute("data-starlight") === "on") startStarlight();
  }
})(window);
