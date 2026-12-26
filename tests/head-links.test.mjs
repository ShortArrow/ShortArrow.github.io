/**
 * The site's own <head> additions (layouts/_partials/head/custom-icons.html):
 * every built page with the theme's <head> links the favicon and the web app manifest,
 * and both files are in the build.
 *
 * Requires: hugo on PATH (see tests/support/site.mjs). Run: node --test tests/
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { buildSite } from "./support/site.mjs";

const LINKS = [
  { rel: "icon", href: "/favicon.ico", file: "favicon.ico" },
  { rel: "manifest", href: "/site.webmanifest", file: "site.webmanifest" },
];

let buildDir;

before(() => {
  buildDir = buildSite("head-build-");
});

after(() => rmSync(buildDir, { recursive: true, force: true }));

test("every page links the favicon and the manifest, and both are built", () => {
  const pages = readdirSync(buildDir, { recursive: true }).filter((f) => f.endsWith(".html"));
  let heads = 0;
  const missing = [];
  for (const file of pages) {
    const head = readFileSync(join(buildDir, file), "utf8").match(/<head>[\s\S]*?<\/head>/)?.[0];
    // Hugo's alias pages only redirect, through a meta refresh, and have none of the theme's head.
    if (!head || /http-equiv="?refresh/.test(head)) continue;
    heads++;
    for (const { rel, href } of LINKS) {
      if (!new RegExp(`<link rel="?${rel}"?[^>]*href="?${href.replaceAll(".", "\\.")}"?`).test(head)) missing.push(`${file}: ${rel}`);
    }
  }
  assert.ok(heads > 0, "no page has a <head>");
  assert.deepEqual(missing, []);
  for (const { file } of LINKS) assert.ok(existsSync(join(buildDir, file)), `${file} was not built`);
});
