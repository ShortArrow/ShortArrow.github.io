/**
 * Every built page except Hugo's redirect stubs has exactly one h1, and it has
 * text: screen reader users jump to the h1 to learn where they are, and a page
 * with none, two, or an empty one leaves them without that landmark.
 *
 * Each page also has one main landmark, so "skip to main content" lands once.
 *
 * Builds the site with Hugo into a temporary directory.
 * Requires: hugo on PATH. Run: node --test tests/
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { REPO } from "./support/site.mjs";

let buildDir;

before(() => {
  buildDir = mkdtempSync(join(tmpdir(), "headings-build-"));
  const r = spawnSync("hugo", ["--quiet", "--destination", buildDir], { cwd: REPO, encoding: "utf8" });
  assert.equal(r.status, 0, `hugo failed:\n${r.stderr}`);
});

after(() => rmSync(buildDir, { recursive: true, force: true }));

test("every page has exactly one h1, and it has text", () => {
  const pages = readdirSync(buildDir, { recursive: true }).filter((f) => f.endsWith(".html")).map((f) => f.replaceAll("\\", "/"));
  const problems = [];
  for (const file of pages) {
    const html = readFileSync(join(buildDir, file), "utf8");
    if (/<meta[^>]+http-equiv=["']?refresh/i.test(html)) continue;
    const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => m[1].replace(/<[^>]*>/g, "").trim());
    if (h1s.length !== 1) problems.push(`${file}: ${h1s.length} h1 ${JSON.stringify(h1s)}`);
    else if (!h1s[0]) problems.push(`${file}: empty h1`);
  }
  assert.deepEqual(problems, []);
});

test("every page has exactly one main landmark", () => {
  const pages = readdirSync(buildDir, { recursive: true }).filter((f) => f.endsWith(".html")).map((f) => f.replaceAll("\\", "/"));
  const problems = pages
    .map((file) => [file, readFileSync(join(buildDir, file), "utf8")])
    .filter(([, html]) => !/<meta[^>]+http-equiv=["']?refresh/i.test(html))
    .map(([file, html]) => [file, (html.match(/<main\b/gi) || []).length])
    .filter(([, n]) => n !== 1)
    .map(([file, n]) => `${file}: ${n} main`);
  assert.deepEqual(problems, []);
});
