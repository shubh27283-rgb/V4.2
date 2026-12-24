/* ============================================================
   Chronicle & Quill — penguin.js
   Seasonal mascot layer. Strict placement budget, damped wobble,
   reduced-motion aware. Never overlaps the editor or primary CTAs.
   ============================================================ */
(function (global) {
  "use strict";
  var CQ = global.CQ = global.CQ || {};
  var MAX_DESKTOP = 3, MAX_MOBILE = 2, MOBILE_BP = 720;
  var _nodes = [];

  /* Crisp inline SVG so there are no jagged halos on any surface.
     Santa cap is optional and only drawn in the Christmas season.   */
  function penguinSVG(opts) {
    opts = opts || {};
    var cap = opts.cap !== false;
    return '' +
      '<svg class="pq-svg" viewBox="0 0 120 140" role="img" aria-label="' +
        (opts.label || "Penguin mascot") + '" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<linearGradient id="pqBody" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#2A3440"/><stop offset="1" stop-color="#111820"/>' +
        '</linearGradient>' +
        '<linearGradient id="pqBelly" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#FFFDF7"/><stop offset="1" stop-color="#E7E1D4"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<ellipse class="pq-shadow" cx="60" cy="131" rx="34" ry="6" fill="rgba(0,0,0,.28)"/>' +
      '<ellipse cx="60" cy="86" rx="40" ry="42" fill="url(#pqBody)"/>' +
      '<ellipse cx="60" cy="94" rx="26" ry="31" fill="url(#pqBelly)"/>' +
      '<ellipse class="pq-flip" cx="20" cy="90" rx="9" ry="26" fill="#1B232C" transform="rotate(8 20 90)"/>' +
      '<ellipse class="pq-flip" cx="100" cy="90" rx="9" ry="26" fill="#1B232C" transform="rotate(-8 100 90)"/>' +
      '<circle cx="60" cy="46" r="31" fill="#1B232C"/>' +
      '<ellipse cx="60" cy="52" rx="21" ry="17" fill="#FFFDF7"/>' +
      '<circle class="pq-eye" cx="50" cy="42" r="4.1" fill="#0D1117"/>' +
      '<circle class="pq-eye" cx="70" cy="42" r="4.1" fill="#0D1117"/>' +
      '<circle cx="51.4" cy="40.6" r="1.3" fill="#FFFFFF"/>' +
      '<circle cx="71.4" cy="40.6" r="1.3" fill="#FFFFFF"/>' +
      '<path d="M60 49 L69 55 L60 61 L51 55 Z" fill="#E8A33D"/>' +
      '<ellipse cx="46" cy="128" rx="13" ry="6" fill="#E8A33D"/>' +
      '<ellipse cx="74" cy="128" rx="13" ry="6" fill="#E8A33D"/>' +
      (cap ? (
        '<g class="pq-cap">' +
          '<path d="M31 30 C34 6 86 6 89 30 L89 34 C74 27 46 27 31 34 Z" fill="#C8322F"/>' +
          '<path d="M31 33 C46 26 74 26 89 33 L89 40 C74 33 46 33 31 40 Z" fill="#FFFDF7"/>' +
          '<path d="M86 12 C98 4 112 10 108 22 C104 32 90 30 88 22 Z" fill="#C8322F"/>' +
          '<circle cx="108" cy="23" r="7" fill="#FFFDF7"/>' +
        '</g>') : '') +
      '</svg>';
  }
  CQ.penguinSVG = penguinSVG;

  /* ── Placement budget ────────────────────────────────────── */
  function budget() { return global.innerWidth <= MOBILE_BP ? MAX_MOBILE : MAX_DESKTOP; }
  function prune() {
    var cap = budget();
    while (_nodes.length > cap) {
      var dead = _nodes.pop();
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead);
    }
  }

  /* Anchors are explicit, non-interactive slots. We never inject into
     the editor, modals, or the primary action row.                  */
  function mount(anchor, opts) {
    if (!anchor) return null;
    if (_nodes.length >= budget()) return null;
    if (anchor.querySelector(":scope > .pq")) return null;
    opts = opts || {};
    var wrap = document.createElement("div");
    wrap.className = "pq pq--" + (opts.placement || "peek") + " pq--" + (opts.size || "md");
    wrap.setAttribute("aria-hidden", opts.decorative === false ? "false" : "true");
    wrap.innerHTML = penguinSVG({ cap: opts.cap, label: opts.label });
    anchor.appendChild(wrap);
    _nodes.push(wrap);
    return wrap;
  }
  CQ.mountPenguin = mount;

  /* Damped wobble: a short, decaying tilt. No continuous jitter. */
  CQ.wobble = function (el, strength) {
    if (!el) return;
    if (global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.remove("pq-wobble");
    void el.offsetWidth;                       // restart the animation
    el.style.setProperty("--pq-wobble", (strength || 1).toFixed(2));
    el.classList.add("pq-wobble");
    setTimeout(function () { el.classList.remove("pq-wobble"); }, 720);
  };

  /* ── Declarative pass: fill every [data-penguin] slot ────── */
  function hydrate() {
    var season = CQ.season || document.documentElement.getAttribute("data-season");
    var slots = document.querySelectorAll("[data-penguin]");
    Array.prototype.forEach.call(slots, function (slot) {
      var placement = slot.getAttribute("data-penguin") || "peek";
      var size = slot.getAttribute("data-penguin-size") || "md";
      var cap = slot.getAttribute("data-penguin-cap") !== "none";
      if (season === "newyear") cap = false;   // Santa hat retires on Dec 26
      mount(slot, { placement: placement, size: size, cap: cap });
    });
    prune();
  }
  CQ.hydratePenguins = hydrate;

  /* Saved-entry celebration: a single damped wiggle, then still. */
  CQ.penguinCheer = function () {
    var live = _nodes.filter(function (n) { return n.isConnected; });
    if (!live.length) return;
    CQ.wobble(live[0], 1.35);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(hydrate, 60); });
  } else {
    setTimeout(hydrate, 60);
  }
  global.addEventListener("resize", prune);
})(window);
