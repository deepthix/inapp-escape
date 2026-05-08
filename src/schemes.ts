import type { App } from "./detect.js";

/**
 * Apps whose WKWebView intercepts JS-initiated redirects to system schemes.
 * For these we serve a button-only interstitial — the user must tap, which
 * creates the gesture context the app's webview requires.
 */
export const NEEDS_USER_GESTURE: ReadonlySet<App> = new Set<App>([
  "twitter",
  "tiktok",
  "snapchat",
  "linkedin",
  "pinterest",
  "reddit",
]);

/**
 * Build the iOS scheme that asks the host app (or system) to open the URL
 * in the user's default browser.
 *
 * - Instagram / Threads: `instagram://extbrowser/?url=…` is intercepted by the
 *   Instagram app itself (not WKWebView), which then opens Safari. This bypasses
 *   the gesture requirement that blocks `x-safari-https://` on Instagram.
 * - Facebook / Messenger / others: `x-safari-https://…` (Apple's private scheme).
 *   Their WKWebView is permissive enough to forward it without a gesture.
 */
export function iosScheme(app: App, url: string): string {
  const enc = encodeURIComponent(url);
  switch (app) {
    case "instagram":
    case "threads":
      return `instagram://extbrowser/?url=${enc}`;
    default:
      // Format: x-safari-https://example.com/path  (no :// after x-safari-)
      return `x-safari-${url}`;
  }
}

/**
 * Build the Android intent:// URL that opens <url> in the user's default browser.
 * Intentionally omits `package=com.android.chrome` — hardcoding a package fails
 * on devices where Chrome isn't installed (Samsung Internet, Brave, etc.).
 * The S.browser_fallback_url ensures graceful degradation.
 */
export function androidIntent(url: string): string {
  const u = new URL(url);
  return (
    `intent://${u.host}${u.pathname}${u.search}` +
    `#Intent;scheme=https;S.browser_fallback_url=${encodeURIComponent(url)};end`
  );
}
