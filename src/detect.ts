/**
 * In-app browser detection from User-Agent string.
 * Order matters — Instagram UA also contains FBAV on some builds, so check IG first.
 */

export type App =
  | "instagram"
  | "threads"
  | "facebook"
  | "messenger"
  | "linkedin"
  | "tiktok"
  | "twitter"
  | "snapchat"
  | "pinterest"
  | "reddit";

export type Platform = "ios" | "android" | "other";

export interface DetectionResult {
  app: App | null;
  platform: Platform;
}

const PATTERNS: ReadonlyArray<readonly [RegExp, App]> = [
  [/Instagram/i, "instagram"],
  [/Threads/i, "threads"],
  [/FBAN|FBAV|FB_IAB|FBIOS/i, "facebook"],
  [/Messenger/i, "messenger"],
  [/LinkedInApp/i, "linkedin"],
  [/TikTok|BytedanceWebview|musical_ly|Bytedance/i, "tiktok"],
  [/Twitter/i, "twitter"],
  [/Snapchat/i, "snapchat"],
  [/Pinterest/i, "pinterest"],
  [/Reddit/i, "reddit"],
];

export function detectApp(ua: string): App | null {
  for (const [re, app] of PATTERNS) {
    if (re.test(ua)) return app;
  }
  return null;
}

export function detectPlatform(ua: string): Platform {
  if (/iPhone|iPad|iPod/.test(ua)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}

export function detect(ua: string): DetectionResult {
  return { app: detectApp(ua), platform: detectPlatform(ua) };
}
