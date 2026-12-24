
/* ── v4.1.1 drop-in (paste at the very END of js/app.js) ─────────────────
   Routes the unauthorized-domain path to the diagnostic card, keeps every
   existing notice for all other codes. */
(function () {
  "use strict";
  if (!window.CQDomainHealth) return;
  const _orig = handleAuthError;
  handleAuthError = function (err) {
    const code = (err && err.code) || "";
    if (code === "auth/unauthorized-domain") { CQDomainHealth.showUnauthorizedDomain(); return; }
    if (code === "auth/network-request-failed" && !navigator.onLine) { setAuthNotice("You appear to be offline. Reconnect, then try again.", "warn"); return; }
    return _orig(err);
  };
})();
