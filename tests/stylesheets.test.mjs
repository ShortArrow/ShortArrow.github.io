/**
 * Every built page that has the theme's <head> loads the site's own stylesheets.
 * The theme ships an empty-by-default head/custom-styles.html in layouts/_partials.
 * Hugo 0.147.0, which builds the Pages site, picks that one over the site's file of
 * the same name in the older layouts/partials; Hugo 0.147.7 picks the site's.
 * So the links are checked in the build, and the older folder is kept empty for
 * test runs whose Hugo would not show the difference.
 *
 * Requires: hugo on PATH (see tests/support/site.mjs). Run: node --test tests/
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { REPO, buildSite } from "./support/site.mjs";

const STYLESHEETS = ["/css/portfolio.css", "/css/site.css"];

let buildDir;

before(() => {
  buildDir = buildSite("styles-build-");
});

after(() => rmSync(buildDir, { recursive: true, force: true }));

test("every page loads portfolio.css and site.css", () => {
  const pages = readdirSync(buildDir, { recursive: true }).filter((f) => f.endsWith(".html"));
  let heads = 0;
  const missing = [];
  for (const file of pages) {
    const head = readFileSync(join(buildDir, file), "utf8").match(/<head>[\s\S]*?<\/head>/)?.[0];
    if (!head || /http-equiv="?refresh/.test(head)) continue;
    heads++;
    const links = head.match(/<link\b[^>]*>/g).filter((l) => /rel="?stylesheet/.test(l));
    for (const css of STYLESHEETS) if (!links.some((l) => l.includes(css))) missing.push(`${file}: ${css}`);
  }
  assert.ok(heads > 0, "no page has a <head>");
  assert.deepEqual(missing, []);
});

test("no template sits in layouts/partials, where the theme can win over it", () => {
  const old = join(REPO, "layouts", "partials");
  assert.deepEqual(existsSync(old) ? readdirSync(old, { recursive: true }).filter((f) => f.endsWith(".html")) : [], []);
});
