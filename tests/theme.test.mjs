/**
 * Checks parts of the theme's output that the site overrides: link contrast
 * and the list pagination markup.
 *
 * Builds the site twice with Hugo into temporary directories: once as it is,
 * once from a copy of the repository with probe posts added, so that lists paginate.
 * Requires: hugo on PATH.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { REPO } from "./support/site.mjs";

const PROBE_POSTS = 7;
let siteDir, pagedDir, sourceDir;

function build(source, destination) {
  const r = spawnSync("hugo", ["--quiet", "--destination", destination], { cwd: source, encoding: "utf8" });
  assert.equal(r.status, 0, `hugo failed:\n${r.stderr}`);
}

const SKIP = new Set([".git", "node_modules", "test-results", "public", "resources"]);

before(() => {
  siteDir = mkdtempSync(join(tmpdir(), "theme-build-"));
  build(REPO, siteDir);
  sourceDir = mkdtempSync(join(tmpdir(), "theme-source-"));
  cpSync(REPO, sourceDir, { recursive: true, filter: (src) => !SKIP.has(src.slice(REPO.length + 1).split(/[\\/]/)[0]) });
  for (const lang of ["ja", "en"]) {
    mkdirSync(join(sourceDir, "content", lang, "posts"), { recursive: true });
    for (let i = 1; i <= PROBE_POSTS; i++) {
      const file = join(sourceDir, "content", lang, "posts", `probe-${i}.md`);
      writeFileSync(file, `---\ntitle: "probe ${i}"\ndate: 2026-01-${String(i).padStart(2, "0")}\n---\nprobe\n`);
    }
  }
  pagedDir = mkdtempSync(join(tmpdir(), "theme-paged-"));
  build(sourceDir, pagedDir);
});

after(() => {
  for (const d of [siteDir, pagedDir, sourceDir]) rmSync(d, { recursive: true, force: true });
});

const cssFiles = (dir) => readdirSync(join(dir, "css")).filter((f) => f.endsWith(".css")).map((f) => join(dir, "css", f));
const allCss = (dir) => cssFiles(dir).map((f) => readFileSync(f, "utf8")).join("\n");

/** The colour declared by the first rule whose selector list is exactly `selector`. */
function ruleColour(css, selector, property) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`(?:^|\\})${escaped}\\{[^}]*?(?:^|;|\\{)?${property}:(#[0-9a-fA-F]{3,6})`));
  assert.ok(m, `no ${property} on "${selector}" in the built CSS`);
  return m[1];
}

function luminance(hex) {
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("links reach 7:1 against the background in the light and dark schemes", () => {
  const css = allCss(siteDir);
  const pairs = [
    ["light", ruleColour(css, "a", "color"), ruleColour(css, "body", "background-color")],
    ["dark", ruleColour(css, "body.colorscheme-dark a", "color"), ruleColour(css, "body.colorscheme-dark", "background-color")],
  ];
  for (const [scheme, fg, bg] of pairs) {
    const ratio = contrast(fg, bg);
    assert.ok(ratio >= 7, `${scheme}: link ${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
  }
});

test("list page links name the page they open, in the page's language", () => {
  const labels = {
    ja: ["最初のページ", "前のページ", "次のページ", "最後のページ"],
    en: ["First page", "Previous page", "Next page", "Last page"],
  };
  const page2 = { ja: "posts/page/2/index.html", en: "en/posts/page/2/index.html" };
  for (const lang of ["ja", "en"]) {
    const html = readFileSync(join(pagedDir, page2[lang]), "utf8");
    const list = html.match(/<ul class="?pagination"?[^>]*>[\s\S]*?<\/ul>/)?.[0];
    assert.ok(list, `${page2[lang]} has no pagination list`);
    for (const label of labels[lang]) {
      assert.match(list, new RegExp(`<a [^>]*aria-label="?${label}"?`), `${page2[lang]}: no link labelled "${label}"`);
    }
    assert.doesNotMatch(list, /class="?hidden"?/, `${page2[lang]}: an item carries class "hidden", which no stylesheet hides`);
  }
});
