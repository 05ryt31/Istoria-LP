import { createHash } from "node:crypto";
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const out = new URL("dist/", root);
const html = readFileSync(new URL("index.html", root), "utf8");
const scriptHashes = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), ([, script]) =>
  "'sha256-" + createHash("sha256").update(script).digest("base64") + "'"
);
const imagesAndVideo = [
  "arnolfini.jpg",
  "athens-v2-poster.jpg",
  "cand-athens.jpg",
  "cand-pearl.jpg",
  "cand-socrates.jpg",
  "istoria-icon.png",
  "istoria-wordmark.png",
  "seurat-grande-jatte-1280.jpg",
  "seurat-grande-jatte.jpg",
  "socrates-poster.jpg",
  "socrates-zoom.mp4",
];

rmSync(out, { recursive: true, force: true });
mkdirSync(new URL("assets/", out), { recursive: true });
writeFileSync(new URL("index.html", out), html);
for (const file of imagesAndVideo) {
  copyFileSync(new URL("assets/" + file, root), new URL("assets/" + file, out));
}
cpSync(new URL("assets/frames/", root), new URL("assets/frames/", out), { recursive: true });

const csp = [
  "default-src 'self'",
  "script-src " + scriptHashes.join(" "),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join("; ");

writeFileSync(new URL("_headers", out),
  "/*\n" +
  "  Content-Security-Policy: " + csp + "\n" +
  "  X-Content-Type-Options: nosniff\n" +
  "  Referrer-Policy: strict-origin-when-cross-origin\n"
);
writeFileSync(new URL("_routes.json", out),
  JSON.stringify({ version: 1, include: ["/api/waitlist"], exclude: [] }) + "\n"
);
