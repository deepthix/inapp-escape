/**
 * @deepthix/inapp-escape
 * Escape in-app browsers (Instagram, Facebook, TikTok, X…) and open links
 * in the user's real browser.
 *
 * Built by Deepthix — https://deepthix.com
 */

import { detect, type App, type Platform } from "./detect.js";
import { iosScheme, androidIntent, NEEDS_USER_GESTURE } from "./schemes.js";
import { renderEscapePage } from "./page.js";

export { detect, detectApp, detectPlatform } from "./detect.js";
export type { App, Platform, DetectionResult } from "./detect.js";
export { iosScheme, androidIntent, NEEDS_USER_GESTURE } from "./schemes.js";
export { renderEscapePage } from "./page.js";
export type { PageOptions } from "./page.js";

/** Query param appended to the fallback URL to short-circuit the loop guard. */
export const ESCAPED_FLAG = "_inapp_escaped";

export interface HandleInput {
  /** Full request URL (e.g. `https://example.com/foo?bar=1`). */
  url: string;
  /** Request User-Agent header value. */
  userAgent: string;
  /** HTTP method. Only GET is processed; everything else returns null. */
  method?: string;
  /** Accept header. Only requests accepting `text/html` are processed. */
  accept?: string;
}

export interface HandleResult {
  /** Rendered interstitial HTML. */
  html: string;
  /** HTTP status — always 200 (we do NOT redirect; in-app browsers block 302 to custom schemes). */
  status: 200;
  /** Headers to set on the response. */
  headers: Record<string, string>;
  /** Detected app. */
  app: App;
  /** Detected platform. */
  platform: Platform;
  /** Whether the page requires a user gesture (no auto-redirect). */
  gestureOnly: boolean;
  /** The custom scheme URL the page will trigger. */
  primary: string;
  /** The https URL used as a timeout fallback (carries the escape flag). */
  fallbackUrl: string;
}

export interface HandleOptions {
  /** Path prefixes to skip (e.g. /api/, /_next/). Defaults are sensible. */
  skipPathPrefixes?: ReadonlyArray<string>;
  /** Regex matched against the pathname to skip static assets. Has a sensible default. */
  skipExtensions?: RegExp;
  /** ms before falling back to https when auto-redirecting. Default 1500. */
  fallbackDelayMs?: number;
  /**
   * Branding label rendered in the footer.
   * Pass `false` to hide. Defaults to "Powered by Deepthix".
   * If you ship to production, leaving the brand on is appreciated 🙌
   */
  branding?: string | false;
  /** CTA button label. Default: "Continue". */
  buttonLabel?: string;
  /** Override the auto-redirect / gesture-only decision per-app. */
  needsUserGesture?: ReadonlySet<App>;
  /** Hook for logging — receives a structured event. Defaults to console.log. */
  onEvent?: (event: HandleEvent) => void;
}

export type HandleEvent =
  | { type: "skip"; reason: "method" | "path" | "extension" | "accept" | "loop-guard" | "no-app" | "unsupported-platform"; url: string }
  | { type: "escape"; app: App; platform: Platform; gestureOnly: boolean; primary: string; ua: string };

const DEFAULT_SKIP_PATH_PREFIXES = [
  "/api/",
  "/_next/",
  "/static/",
  "/favicon",
  "/robots.txt",
  "/sitemap",
  "/.well-known/",
  "/auth/",
];

const DEFAULT_SKIP_EXTENSIONS =
  /\.(?:js|mjs|css|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|map|json|xml|txt|mp4|webm|pdf)(?:$|\?)/i;

/**
 * Framework-agnostic core. Inspect a request and return either:
 *  - a `HandleResult` with the interstitial HTML to serve, or
 *  - `null` if the request should pass through unchanged.
 *
 * This function performs NO I/O — it just inspects strings and returns a plan.
 * Adapters (Cloudflare Worker, Express, Next.js middleware) wrap this.
 */
export function handle(input: HandleInput, options: HandleOptions = {}): HandleResult | null {
  const {
    skipPathPrefixes = DEFAULT_SKIP_PATH_PREFIXES,
    skipExtensions = DEFAULT_SKIP_EXTENSIONS,
    fallbackDelayMs = 1500,
    branding = "Powered by Deepthix",
    buttonLabel = "Continue",
    needsUserGesture = NEEDS_USER_GESTURE,
    onEvent = (e) => console.log("[inapp-escape]", e),
  } = options;

  const url = new URL(input.url);

  if ((input.method ?? "GET") !== "GET") {
    onEvent({ type: "skip", reason: "method", url: input.url });
    return null;
  }
  if (skipPathPrefixes.some((p) => url.pathname.startsWith(p))) {
    onEvent({ type: "skip", reason: "path", url: input.url });
    return null;
  }
  if (skipExtensions.test(url.pathname)) {
    onEvent({ type: "skip", reason: "extension", url: input.url });
    return null;
  }
  if (input.accept !== undefined && !input.accept.includes("text/html")) {
    onEvent({ type: "skip", reason: "accept", url: input.url });
    return null;
  }
  if (url.searchParams.has(ESCAPED_FLAG)) {
    onEvent({ type: "skip", reason: "loop-guard", url: input.url });
    return null;
  }

  const { app, platform } = detect(input.userAgent);
  if (!app) {
    onEvent({ type: "skip", reason: "no-app", url: input.url });
    return null;
  }
  if (platform === "other") {
    onEvent({ type: "skip", reason: "unsupported-platform", url: input.url });
    return null;
  }

  const fallback = new URL(url);
  fallback.searchParams.set(ESCAPED_FLAG, "1");
  const fallbackUrl = fallback.toString();

  const primary =
    platform === "ios" ? iosScheme(app, url.toString()) : androidIntent(url.toString());

  const gestureOnly = needsUserGesture.has(app);

  onEvent({ type: "escape", app, platform, gestureOnly, primary, ua: input.userAgent });

  const html = renderEscapePage({
    primary,
    fallbackUrl,
    app,
    gestureOnly,
    fallbackDelayMs,
    branding,
    buttonLabel,
  });

  return {
    html,
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
    app,
    platform,
    gestureOnly,
    primary,
    fallbackUrl,
  };
}
