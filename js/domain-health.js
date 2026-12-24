/* Chronicle & Quill — v4.1.1 Unauthorized-Domain Guard (drop-in)
   Load AFTER firebase compat scripts and BEFORE js/app.js.
   Builds the spec's View E diagnostic card whenever auth/unauthorized-domain
   (or preflight failure) occurs, and exposes CQDomainHealth for your existing
   handleAuthError() to call. No new dependencies. */
(function () {
  "use strict";
  const APP_VERSION = "4.1.1";

  function hostname() { return window.location.hostname || "(unknown)"; }
  function protocol() { return window.location.protocol; }
  function isHttps() { return protocol() === "https:" || hostname() === "localhost" || hostname() === "127.0.0.1"; }
  function preflightOk() { return isHttps(); }

  function ensureHost() {
    let host = document.getElementById("cqDomainGuard");
    if (!host) {
      host = document.createElement("div");
      host.id = "cqDomainGuard";
      host.setAttribute("role", "alert");
      host.setAttribute("aria-live", "assertive");
      host.style.cssText = "position:fixed;inset:0;z-index:1100;display:none;place-items:center;background:rgba(18,23,33,.55);backdrop-filter:blur(4px);padding:24px";
      document.body.appendChild(host);
    }
    return host;
  }

  function render(diag) {
    const host = ensureHost();
    const dom = diag.hostname;
    host.innerHTML =
      '<div style="width:min(560px,100%);background:#FAF8F3;border:1px solid rgba(20,22,26,.13);border-radius:12px;padding:32px;font-family:Inter,system-ui,sans-serif;color:#14161A">' +
        '<p style="margin:0 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#747C8E;font-family:JetBrains Mono,monospace">Auth &amp; domain health · v' + APP_VERSION + '</p>' +
        '<h2 style="margin:0 0 8px;font-family:Newsreader,Georgia,serif;font-size:26px;font-weight:600;letter-spacing:-.02em">Firebase can’t sign you in from this domain</h2>' +
        '<p style="margin:0 0 20px;color:#4A5160;font-size:15px;line-height:1.6">Your writing is safe locally. Fix takes about 30 seconds in the Firebase console — then press Retry.</p>' +
        '<div style="background:#EAE4D8;border-radius:8px;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px">' +
          '<code style="font-family:JetBrains Mono,monospace;font-size:15px;font-variant-numeric:tabular-nums;word-break:break-all" id="cqGuardDomain">' + dom.replace(/</g, "&lt;") + '</code>' +
          '<button id="cqGuardCopy" style="flex:none;padding:8px 14px;border-radius:8px;border:1px solid rgba(20,22,26,.24);background:#fff;font-size:13px;font-weight:600;cursor:pointer">Copy domain</button>' +
        '</div>' +
        '<ol style="margin:0 0 20px;padding-left:20px;color:#4A5160;font-size:15px;line-height:1.8">' +
          '<li>Open <strong>Firebase Console</strong> → project <strong>chronicle-and-quill</strong></li>' +
          '<li><strong>Authentication → Settings → Authorized domains → Add domain</strong></li>' +
          '<li>Paste the domain above, save, then come back here</li>' +
        '</ol>' +
        '<div style="display:flex;gap:12px;flex-wrap:wrap">' +
          '<button id="cqGuardRetry" style="padding:10px 18px;border-radius:8px;border:0;background:#1D4ED8;color:#fff;font-size:14px;font-weight:600;cursor:pointer">Retry sign-in</button>' +
          '<button id="cqGuardLocal" style="padding:10px 18px;border-radius:8px;border:1px solid rgba(20,22,26,.24);background:#fff;font-size:14px;font-weight:600;cursor:pointer">Continue in local draft mode</button>' +
        '</div>' +
        '<p style="margin:20px 0 0;font-family:JetBrains Mono,monospace;font-size:12px;color:#747C8E">protocol ' + protocol() + ' · ' + (isHttps() ? "https OK" : "https FAIL") + ' · storage: local cache active</p>' +
      '</div>';
    host.style.display = "grid";

    const copyBtn = host.querySelector("#cqGuardCopy");
    copyBtn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(dom); copyBtn.textContent = "Copied ✓"; }
      catch (e) { copyBtn.textContent = dom; }
      setTimeout(() => (copyBtn.textContent = "Copy domain"), 1600);
    });
    host.querySelector("#cqGuardLocal").addEventListener("click", () => {
      host.style.display = "none";
      document.dispatchEvent(new CustomEvent("cq:local-mode"));
      try { localStorage.setItem("cq-seen-landing", "1"); } catch (e) {}
    });
    host.querySelector("#cqGuardRetry").addEventListener("click", () => {
      host.style.display = "none";
      document.dispatchEvent(new CustomEvent("cq:retry-signin"));
    });
  }

  /* Wire the two events to your existing functions without touching app.js internals: */
  document.addEventListener("cq:retry-signin", () => {
    const btn = document.getElementById("googleSignInBtn");
    if (btn) btn.click();
    else if (typeof firebase !== "undefined" && firebase.auth()) {
      firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider());
    }
  });

  window.CQDomainHealth = {
    diagnose() {
      return { hostname: hostname(), protocol: protocol(), httpsOk: isHttps(),
               preflight: preflightOk(), version: APP_VERSION,
               firebaseState: (typeof firebase === "undefined") ? "SDK-missing"
                 : (firebase.auth().currentUser ? "authenticated" : "unauthenticated") };
    },
    showUnauthorizedDomain(diag) { render(diag || this.diagnose()); },
    hide() { const h = document.getElementById("cqDomainGuard"); if (h) h.style.display = "none"; },
    preflightOk
  };

  /* Auto-detect at boot: on a new Vercel/GH domain the very first popup attempt
     throws auth/unauthorized-domain — render the calm card, never a blank screen. */
  window.addEventListener("error", (ev) => {
    if (ev && ev.message && /unauthorized-domain/i.test(ev.message)) render(CQDomainHealth.diagnose());
  });
})();
