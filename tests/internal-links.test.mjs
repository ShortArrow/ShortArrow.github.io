/**
 * Every link and asset reference inside the built site that points at the
 * site itself (a root-relative path or the configured baseURL) resolves to a
 * file in the build. A renamed page or a deleted image otherwise ships as a
 * 404 that no other test notices.
 *
 * Builds the site with Hugo into a temporary directory.
 * Requires: hugo on PATH. Run: node --test tests/
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { REPO } from "./support/site.mjs";

const SITE = "https://www.shortarrow.jp/";
let buildDir;

before(() => {
  buildDir = mkdtempSync(join(tmpdir(), "links-build-"));
  const r = spawnSync("hugo", ["--quiet", "--destination", buildDir], { cwd: REPO, encoding: "utf8" });
  assert.equal(r.status, 0, `hugo failed:\n${r.stderr}`);
});

after(() => rmSync(buildDir, { recursive: true, force: true }));

/** The build-relative path a reference points at, or null when it leaves the site. */
function sitePath(ref) {
  let path;
  if (ref.startsWith(SITE)) path = ref.slice(SITE.length - 1);
  else if (ref.startsWith("/") && !ref.startsWith("//")) path = ref;
  else return null;
  return decodeURIComponent(path.split(/[?#]/)[0]);
}

function resolves(path) {
  const target = join(buildDir, path);
  if (!existsSync(target)) return false;
  return statSync(target).isFile() || existsSync(join(target, "index.html"));
}

test("every link and asset inside the site resolves to a built file", () => {
  const pages = readdirSync(buildDir, { recursive: true })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => f.endsWith(".html"));
  assert.ok(pages.length > 0, "the build produced no HTML");
  const broken = [];
  for (const page of pages) {
    const html = readFileSync(join(buildDir, page), "utf8");
    for (const [, ref] of html.matchAll(/\b(?:href|src)=["']?([^"'\s>]+)/g)) {
      const path = sitePath(ref);
      if (path !== null && !resolves(path)) broken.push(`${page} -> ${ref}`);
    }
  }
  assert.deepEqual(broken, []);
});
