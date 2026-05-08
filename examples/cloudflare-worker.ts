/**
 * Minimal Cloudflare Worker example.
 * Deploy with `wrangler deploy` after pointing wrangler.toml at your domain.
 */
import { createWorker } from "@deepthix/inapp-escape/cloudflare";

export default createWorker({
  // All options are optional — defaults are sensible.
  // branding: false,                    // hide the "Powered by Deepthix" footer
  // buttonLabel: "Continuer",           // localize the CTA
  // fallbackDelayMs: 2000,              // wait longer before falling back to https
  // skipPathPrefixes: ["/api/", "/healthz"], // override the skip list
});
