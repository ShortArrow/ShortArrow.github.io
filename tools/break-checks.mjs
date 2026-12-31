/**
 * Breaks the site once per test and confirms that test, and only that test,
 * fails: a test that still passes on a broken site holds nothing.
 *
 * Each entry names the test (a title prefix), the file it lives in, and one
 * change to the sources. The change is undone after the run whatever happens.
 * Live checks run against a local server that serves the built site the way a
 * broken host would, never against production.
 *
 * Run from the repository root: node tools/break-checks.mjs [title filter]
 * Requires: hugo on PATH, Chrome for the layout tests (as npm test does).
 * Exit status is 1 if any break leaves its test passing.
 */
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const REPO = resolve(import.meta.dirname, "..");
const p = (f) => join(REPO, f);

/** Returns a change that replaces every `from` with `to` in `file`; fails if `from` is absent. */
const replace = (file, from, to) => ({ file, from, to });
/** Returns a change that hides `file` for the run. */
const remove = (file) => ({ remove: file });
/** Returns a change that creates `file` with `content` for the run. */
const create = (file, content) => ({ create: file, content });

function themeHeader() {
  const r = spawnSync("hugo", ["config", "mounts"], { cwd: REPO, encoding: "utf8" });
  const dir = r.stdout.match(/"dir":\s*"([^"]*hugo-coder[^"]*)"/)?.[1].replaceAll("\\\\", "\\");
  return readFileSync(join(dir, "layouts", "_partials", "header.html"), "utf8");
}

/** Returns a change that leaves the footer out of the 404 pages. */
function footerExceptOn404() {
  const file = "layouts/_partials/footer.html";
  const footer = readFileSync(p(file), "utf8").match(/<footer class="footer">[\s\S]*<\/footer>/)[0];
  return replace(file, footer, `{{ if ne .Kind "404" }}${footer}{{ end }}`);
}

const B = "tests/behaviour.test.mjs";
const BREAKS = [
  [B, "the home page twitter:description", "the home text 'Who am I' becomes 'Who I am'", replace("content/ja/_index.md", "Who am I", "Who I am")],
  [B, "both 404 pages show", "the 404 link text becomes 'Back'", replace("layouts/404.html", "Go Home", "Back")],
  [B, "every feed item has a title", "About loses its title", replace("content/ja/about.md", "title: About", "")],
  [B, "each language link opens", "the English privacy page is removed", remove("content/en/privacy.md")],
  [B, "navigation links to Portfolio and About", "the English Portfolio menu link gets a trailing slash", replace("config.toml", 'url = "/en/portfolio"', 'url = "/en/portfolio/"')],
  [B, "the Blog link opens", "the English Blog menu link points elsewhere", replace("config.toml", 'url = "https://blog.shortarrow.jp"', 'url = "https://example.com"')],
  [B, "redirect stubs send", "Japanese moves into /ja/ (the config key's typo fixed)", replace("config.toml", "defaultContetLanguageInSubdir", "defaultContentLanguageInSubdir")],
  [B, "the tags and categories pages list nothing", "About gets a tag", replace("content/ja/about.md", "title: About", 'title: About\ntags: ["x"]')],
  [B, "no page has a search box", "the footer gets a search box", replace("layouts/_partials/footer.html", "{{- /*", '<input type="search">\n{{- /*')],
  [B, "the menu opens through a checkbox", "the header loses the menu checkbox", () => create("layouts/_partials/header.html", themeHeader().replace(/<input type="checkbox" id="menu-toggle"[^>]*>/, ""))],
  [B, "pages start in the system colour scheme", "the colour scheme is fixed to dark", replace("config.toml", 'colorScheme = "auto"', 'colorScheme = "dark"')],
  [B, "portfolio card text may break", "card text no longer breaks inside words", replace("static/css/portfolio.css", "overflow-wrap: anywhere", "overflow-wrap: normal")],
  ["tests/headings.test.mjs", "every page has exactly one h1", "About gets a second h1", replace("content/ja/about.md", "## どんな性格？", "# Dup\n\n## どんな性格？")],
  ["tests/headings.test.mjs", "every page has exactly one main landmark", "the 404 page gets a second main", replace("layouts/404.html", '<section id="main">', '<main></main><section id="main">')],
  ["tests/absolute-urls.test.mjs", "sitemaps, feeds and og:url", "baseURL becomes '/'", replace("config.toml", "baseURL = 'https://www.shortarrow.jp/'", "baseURL = '/'")],
  ["tests/privacy-page.test.mjs", "privacy policy describes Cloudflare Web Analytics", "the Japanese policy stops naming Cloudflare Web Analytics", replace("content/ja/privacy.md", "Cloudflare Web Analytics", "an analytics service")],
  ["tests/privacy-page.test.mjs", "every page links the privacy policy", "the footer always links the English policy", replace("layouts/_partials/footer.html", '"privacy/" | relLangURL', '"en/privacy/" | relURL')],
  ["tests/privacy-page.test.mjs", "every page but a redirect stub", "the Japanese link reads 'Privacy Policy'", replace("i18n/ja.toml", "プライバシーポリシー", "Privacy Policy")],
  ["tests/privacy-page.test.mjs", "every page but a redirect stub", "the 404 page loses the footer", () => footerExceptOn404()],
  ["tests/footer-layout.test.mjs", "colour scheme toggle does not cover", "the footer loses the room kept for the toggle", replace("static/css/site.css", "padding-bottom: 5rem;", "")],
  ["tests/portfolio-layout.test.mjs", "portfolio cards keep links inside", "the card title loses the room under the badge", replace("static/css/portfolio.css", "padding-top: 1.5rem;", "")],
  ["tests/internal-links.test.mjs", "every link and asset inside the site resolves", "site.css is removed", remove("static/css/site.css")],
  ["tests/head-links.test.mjs", "every page links the favicon and the manifest", "the manifest link is removed", replace("layouts/_partials/head/custom-icons.html", '<link rel="manifest" href="{{ "/site.webmanifest" | relURL }}">', "")],
  ["tests/head-links.test.mjs", "every page links the favicon and the manifest", "favicon.ico is removed", remove("static/favicon.ico")],
  ["tests/stylesheets.test.mjs", "every page loads portfolio.css and site.css", "the site.css link is removed", replace("layouts/_partials/head/custom-styles.html", '<link rel="stylesheet" href="{{ "css/site.css" | relURL }}" media="screen">', "")],
  ["tests/stylesheets.test.mjs", "no template sits in layouts/partials", "a template is put in layouts/partials", create("layouts/partials/head/extra.html", "")],
  ["tests/behaviour-table.test.mjs", "every row of docs/behaviour.md", "a row names a test that does not exist", replace("docs/behaviour.md", "`every feed item has a title`", "`every feed item has a heading`")],
  ["tests/behaviour-table.test.mjs", "every row of docs/behaviour.md", "a row's Check cell is emptied", replace("docs/behaviour.md", " `no page has a search box` |", " |")],
  ["tests/behaviour-table.test.mjs", "every row of docs/behaviour.md", "a test the table names is renamed", replace(B, 'test("no page has a search box"', 'test("no page offers search"')],
];

/** Applies a change and returns a function that undoes it. */
function apply(change) {
  if (typeof change === "function") change = change();
  if (change.remove) { renameSync(p(change.remove), p(change.remove) + ".broken"); return () => renameSync(p(change.remove) + ".broken", p(change.remove)); }
  if (change.create) { mkdirSync(dirname(p(change.create)), { recursive: true }); writeFileSync(p(change.create), change.content); return () => rmSync(p(change.create)); }
  const before = readFileSync(p(change.file), "utf8");
  if (!before.includes(change.from)) throw new Error(`${change.file} does not contain ${JSON.stringify(change.from)}`);
  writeFileSync(p(change.file), before.replaceAll(change.from, change.to));
  return () => writeFileSync(p(change.file), before);
}

/** Runs the tests in `file` whose title starts with `name`; returns whether one failed and the output. */
function runTest(file, name, env = {}) {
  const pattern = "^" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const r = spawnSync(process.execPath, ["--test", "--test-concurrency=1", "--test-reporter=tap", `--test-name-pattern=${pattern}`, file], { cwd: REPO, encoding: "utf8", env: { ...process.env, ...env } });
  const ran = (r.stdout.match(/^(?:not )?ok \d+ - .*/gm) ?? []);
  return { failed: ran.some((l) => l.startsWith("not ok") && l.includes(name)), ran: ran.length, out: r.stdout + r.stderr };
}

/** Serves a build like a broken host: empty 404, no slash redirects, relative sitemap URLs, a dead outbound link. */
function brokenHost(buildDir) {
  const server = createServer((req, res) => {
    const path = new URL(req.url, "http://x").pathname;
    let file = join(buildDir, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) return res.writeHead(404).end();
    let body = readFileSync(file, "utf8");
    if (path.endsWith("sitemap.xml")) body = body.replaceAll("https://www.shortarrow.jp/", "/");
    if (path === "/portfolio/") body = body.replace('<div class="content">', '<div class="content"><a href="https://crates.io/crates/no-such-crate-zz9q">x</a>');
    res.writeHead(200).end(body);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}

const LIVE = "tests/live/site.live.mjs";
const LIVE_BREAKS = [
  [LIVE, "a missing URL returns 404 with the site's 404 page", "the host answers a missing URL with an empty 404"],
  [LIVE, "Portfolio and About without a slash redirect", "the host serves /portfolio without redirecting"],
  [LIVE, "the www sitemaps list absolute URLs", "the host's sitemaps use relative URLs"],
  [LIVE, "outbound links on Portfolio and About respond", "Portfolio links a crate that does not exist"],
];

const filter = process.argv[2] ?? "";
const results = [];
for (const [file, name, what, change] of BREAKS) {
  if (!name.includes(filter) && !what.includes(filter)) continue;
  const undo = apply(change);
  let r;
  try { r = runTest(file, name); } finally { undo(); }
  results.push({ name, what, ok: r.failed, ran: r.ran });
  console.log(`${r.failed ? "fails as it should" : "STILL PASSES     "} | ${name} | ${what}`);
}

const liveWanted = LIVE_BREAKS.filter(([, name, what]) => name.includes(filter) || what.includes(filter));
if (liveWanted.length) {
  const buildDir = mkdtempSync(join(tmpdir(), "break-live-"));
  const b = spawnSync("hugo", ["--quiet", "--destination", buildDir], { cwd: REPO, encoding: "utf8" });
  if (b.status !== 0) throw new Error(b.stderr);
  const host = await brokenHost(buildDir);
  try {
    for (const [file, name, what] of liveWanted) {
      const r = runTest(file, name, { LIVE_WWW: host.url, LIVE_PAGES: host.url });
      results.push({ name, what, ok: r.failed, ran: r.ran });
      console.log(`${r.failed ? "fails as it should" : "STILL PASSES     "} | ${name} | ${what}`);
    }
  } finally { host.close(); rmSync(buildDir, { recursive: true, force: true }); }
}

const survived = results.filter((r) => !r.ok);
console.log(`\n${results.length - survived.length} of ${results.length} breaks were caught.`);
process.exitCode = survived.length ? 1 : 0;
