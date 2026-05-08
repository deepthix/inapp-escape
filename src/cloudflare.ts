/**
 * Cloudflare Worker adapter for @deepthix/inapp-escape.
 *
 * Drop into a Worker that fronts your origin:
 *
 *   import { createWorker } from "@deepthix/inapp-escape/cloudflare";
 *   export default createWorker();
 */

import { handle, type HandleOptions } from "./index.js";

export interface WorkerOptions extends HandleOptions {
  /**
   * Optional fetch override used to load the origin when the request is not
   * intercepted (default: global `fetch`). Useful for testing.
   */
  passthroughFetch?: typeof fetch;
}

/**
 * Build a Cloudflare Worker `default export` that intercepts in-app browser
 * traffic and serves the escape interstitial. Everything else passes through.
 */
export function createWorker(options: WorkerOptions = {}): ExportedHandler {
  const { passthroughFetch = fetch, ...handleOptions } = options;

  return {
    async fetch(request: Request): Promise<Response> {
      const result = handle(
        {
          url: request.url,
          userAgent: request.headers.get("user-agent") ?? "",
          method: request.method,
          accept: request.headers.get("accept") ?? "",
        },
        handleOptions,
      );

      if (!result) {
        return passthroughFetch(request);
      }

      return new Response(result.html, {
        status: result.status,
        headers: result.headers,
      });
    },
  };
}

/**
 * Lower-level helper: handle a single Cloudflare Worker `Request` and return
 * either a `Response` with the interstitial, or `null` if the request should
 * be forwarded to the origin.
 *
 * Useful when you already have a Worker with custom routing and just want to
 * plug the escape behavior in.
 */
export function handleRequest(
  request: Request,
  options: HandleOptions = {},
): Response | null {
  const result = handle(
    {
      url: request.url,
      userAgent: request.headers.get("user-agent") ?? "",
      method: request.method,
      accept: request.headers.get("accept") ?? "",
    },
    options,
  );

  if (!result) return null;

  return new Response(result.html, {
    status: result.status,
    headers: result.headers,
  });
}
