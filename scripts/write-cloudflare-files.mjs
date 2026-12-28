// Runs after `next build`. Writes the Cloudflare Pages config files into out/:
//   _redirects  old product URLs -> category pages (from lib/removed-products.json),
//               and retired pages, the job next.config.js redirects() did on Vercel
//   _headers    long browser/CDN caching for hashed photo files, and noindex on
//               the pages.dev copy of the site so only www gets indexed
// Usage: node scripts/write-cloudflare-files.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs"

if (!existsSync("out")) {
  console.error("out/ is missing: run `next build` first.")
  process.exit(1)
}

// Pages that no longer exist, and where their visitors should land.
const RETIRED_PAGES = {
  "/vegan-motorcycle-street-wear": "/vegan-motorcycle-jackets",
}

const PAGES_DEV_HOST = `${process.env.CF_PAGES_PROJECT || "vegan-moto-club"}.pages.dev`

const removed = JSON.parse(readFileSync("lib/removed-products.json", "utf8"))
const redirects = [
  ...Object.entries(RETIRED_PAGES).map(([from, dest]) => `${from} ${dest} 308`),
  ...Object.entries(removed).map(([slug, dest]) => `/products/${slug} ${dest} 301`),
]
writeFileSync("out/_redirects", redirects.join("\n") + "\n")

// Photo names change whenever the photo does (see scripts/notion-snapshot.mjs), so they never go stale.
writeFileSync(
  "out/_headers",
  [
    "/photos/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
    `https://${PAGES_DEV_HOST}/*`,
    "  X-Robots-Tag: noindex",
    "",
  ].join("\n")
)

console.log(`[cloudflare] wrote ${redirects.length} redirects and _headers`)
