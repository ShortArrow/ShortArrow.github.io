/**
 * The site's own stylesheets, portfolio.css and site.css, are linked on
 * www.shortarrow.jp and left out on shortarrow.github.io. The choice is
 * params.siteStylesheets in config.toml, which .github/workflows/hugo.yml
 * overrides for the Pages build; the second test builds with that override.
 *
 * Requires: hugo on PATH (see tests/support/site.mjs). Run: node --test tests/
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { REPO, buildSite } from "./support/site.mjs";

/** Builds the site and returns, for each page with the theme's <head>, which of the two stylesheets it links. */
function linkedStylesheets(env) {
  const buildDir = buildSite("styles-build-", env);
  try {
    const linked = {};
    for (const file of readdirSync(buildDir, { recursive: true }).filter((f) => f.endsWith(".html"))) {
      const head = readFileSync(join(buildDir, file), "utf8").match(/<head>[\s\S]*?<\/head>/)?.[0];
      if (!head || /http-equiv="?refresh/.test(head)) continue;
      const hrefs = head.match(/<link\b[^>]*>/g).filter((l) => /rel="?stylesheet/.test(l)).join("\n");
      assert.match(hrefs, /\/css\/coder\.min\./, `${file} does not link the theme's stylesheet`);
      linked[file] = ["portfolio.css", "site.css"].filter((css) => hrefs.includes(`/css/${css}`));
    }
    assert.ok(Object.keys(linked).length > 0, "no page has a <head>");
    return linked;
  } finally {
    rmSync(buildDir, { recursive: true, force: true });
  }
}

/** Every page of `linked`, each with the same `expected` list. */
const all = (linked, expected) => Object.fromEntries(Object.keys(linked).map((f) => [f, expected]));

test("every page of www.shortarrow.jp links portfolio.css and site.css", () => {
  const linked = linkedStylesheets();
  assert.deepEqual(linked, all(linked, ["portfolio.css", "site.css"]));
});

test("no page of shortarrow.github.io links portfolio.css or site.css", () => {
  const workflow = readFileSync(join(REPO, ".github", "workflows", "hugo.yml"), "utf8");
  const value = workflow.match(/^\s*HUGO_PARAMS_SITESTYLESHEETS: "(\w+)"/m)?.[1];
  assert.ok(value, "hugo.yml does not set HUGO_PARAMS_SITESTYLESHEETS");
  const linked = linkedStylesheets({ HUGO_PARAMS_SITESTYLESHEETS: value });
  assert.deepEqual(linked, all(linked, []));
});
