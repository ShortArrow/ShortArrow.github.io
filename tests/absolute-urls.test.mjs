/**
 * The default build (the one www.shortarrow.jp serves) writes absolute URLs
 * where readers of the file need them: sitemap <loc>, feed <link>, and og:url.
 * Search engines reject relative sitemap entries, and feed readers and share
 * cards may not resolve a bare path.
 *
 * Builds the site with Hugo into a temporary directory.
 * Requires: hugo on PATH. Run: node --test tests/
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { buildSite } from "./support/site.mjs";

let buildDir;

before(() => {
  buildDir = buildSite("absurl-build-");
});

after(() => rmSync(buildDir, { recursive: true, force: true }));

test("sitemaps, feeds and og:url carry absolute URLs", () => {
  const files = readdirSync(buildDir, { recursive: true }).map((f) => f.replaceAll("\\", "/"));
  const relative = [];
  for (const file of files) {
    const pattern = file.endsWith("sitemap.xml") ? /<loc>([^<]*)/g
      : file.endsWith("index.xml") ? /<link>([^<]*)/g
      : file.endsWith(".html") ? /property="og:url" content="([^"]*)"/g : null;
    if (!pattern) continue;
    for (const [, url] of readFileSync(join(buildDir, file), "utf8").matchAll(pattern)) {
      if (!/^https:\/\//.test(url)) relative.push(`${file}: ${url}`);
    }
  }
  assert.deepEqual(relative, []);
});
