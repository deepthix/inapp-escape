import type { App } from "./detect.js";

export interface PageOptions {
  primary: string;
  fallbackUrl: string;
  app: App;
  gestureOnly: boolean;
  /** Optional ms before falling back to https when auto-redirecting. Default 1500. */
  fallbackDelayMs?: number;
  /** Optional brand label shown subtly in the footer. Default: "Powered by Deepthix". */
  branding?: string | false;
  /** Optional override for the CTA button label. Default: "Continue". */
  buttonLabel?: string;
}

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });

/**
 * Render the interstitial HTML page that triggers the escape.
 *
 * In auto-redirect mode (gestureOnly=false): JS fires the scheme on load,
 * with a setTimeout fallback that reloads in https after `fallbackDelayMs`.
 *
 * In gesture-only mode (gestureOnly=true): no auto-redirect. The user must
 * tap the visible button — required by Twitter/X, TikTok, etc.
 */
export function renderEscapePage(opts: PageOptions): string {
  const {
    primary,
    fallbackUrl,
    app,
    gestureOnly,
    fallbackDelayMs = 1500,
    branding = "Powered by Deepthix",
    buttonLabel = "Continue",
  } = opts;

  const autoRedirect = !gestureOnly;
  const safePrimary = escapeHtml(primary);
  const safeBtn = escapeHtml(buttonLabel);

  return `<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Loading…</title>
<meta name="robots" content="noindex,nofollow">
<style>
  *{box-sizing:border-box}
  body{font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;color:#222;text-align:center;padding:20px;background:#fafafa}
  .wrap{max-width:320px;display:flex;flex-direction:column;align-items:center;gap:28px}
  .spinner{width:56px;height:56px;border:4px solid #e5e5e5;border-top-color:#000;border-radius:50%;animation:spin 0.9s linear infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
  a.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:18px 40px;background:#000;color:#fff;border-radius:12px;text-decoration:none;font-weight:600;font-size:17px;min-width:220px;box-shadow:0 2px 8px rgba(0,0,0,0.12);-webkit-tap-highlight-color:transparent}
  a.btn:active{transform:scale(0.98)}
  a.btn svg{width:18px;height:18px;flex-shrink:0}
  .brand{position:fixed;bottom:18px;left:0;right:0;font-size:11px;color:#aaa;letter-spacing:0.04em}
  .brand a{color:inherit;text-decoration:none}
</style>
</head><body>
<div class="wrap">
  <div class="spinner" aria-hidden="true"></div>
  <a class="btn" href="${safePrimary}" id="cta">
    ${safeBtn}
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
  </a>
</div>
${
  branding === false
    ? ""
    : `<div class="brand"><a href="https://deepthix.com" target="_blank" rel="noopener">${escapeHtml(branding)}</a></div>`
}
<script>
(function(){
  var app = ${JSON.stringify(app)};
  var primary = ${JSON.stringify(primary)};
  var fallback = ${JSON.stringify(fallbackUrl)};
  var autoRedirect = ${JSON.stringify(autoRedirect)};
  var delay = ${JSON.stringify(fallbackDelayMs)};
  console.log("[inapp-escape] app=" + app + " gestureOnly=" + ${JSON.stringify(gestureOnly)} + " primary=" + primary);
  if (autoRedirect) {
    try { window.location.href = primary; }
    catch (e) { console.log("[inapp-escape] primary scheme threw:", e); }
    setTimeout(function(){
      console.log("[inapp-escape] timeout fallback to https");
      window.location.href = fallback;
    }, delay);
  }
})();
</script>
${autoRedirect ? `<noscript><meta http-equiv="refresh" content="0;url=${safePrimary}"></noscript>` : ""}
</body></html>`;
}
