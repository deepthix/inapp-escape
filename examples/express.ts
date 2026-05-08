/**
 * Express middleware example.
 * Mount before your route handlers so in-app browsers get the interstitial first.
 */
import express from "express";
import { handle } from "@deepthix/inapp-escape";

const app = express();

app.use((req, res, next) => {
  const proto = (req.headers["x-forwarded-proto"] as string | undefined) ?? "https";
  const host = req.headers.host ?? "localhost";
  const fullUrl = `${proto}://${host}${req.originalUrl}`;

  const result = handle({
    url: fullUrl,
    userAgent: (req.headers["user-agent"] as string | undefined) ?? "",
    method: req.method,
    accept: (req.headers["accept"] as string | undefined) ?? "",
  });

  if (!result) return next();

  for (const [k, v] of Object.entries(result.headers)) res.setHeader(k, v);
  res.status(result.status).send(result.html);
});

app.get("/", (_req, res) => res.send("Hello from origin"));

app.listen(3000, () => console.log("listening on :3000"));
