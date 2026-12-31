/**
 * Holds the rows of docs/behaviour.md that only the live hosts can show:
 * status codes, redirects and what the deployed sitemap and outbound links say.
 * Each test name here is named in the Check column of the row it holds.
 *
 * Not run by `npm test`; run: node --test tests/live/site.live.mjs
 * LIVE_WWW and LIVE_PAGES override the two hosts (default: production).
 */
import { test } from "node:test";
import assert from "node:assert/strict";

const WWW = process.env.LIVE_WWW ?? "https://www.shortarrow.jp";
const PAGES = process.env.LIVE_PAGES ?? "https://shortarrow.github.io";
const HOSTS = [["www", WWW, 307], ["github.io", PAGES, 301]];

/** Outbound hosts that refuse automated requests; a refusal from them is not a dead link. */
const REFUSES_BOTS = ["www.figma.com"];

/**
 * crates.io answers 404 and npmjs.com 403 to a page request from a script,
 * so a package link is checked against the registry's API for that package.
 */
function probeFor(url) {
  const u = new URL(url);
  const crate = u.hostname === "crates.io" && u.pathname.match(/^\/crates\/([^/]+)/);
  if (crate) return `https://crates.io/api/v1/crates/${crate[1]}`;
  const pkg = u.hostname === "www.npmjs.com" && u.pathname.match(/^\/package\/(.+)$/);
  if (pkg) return `https://registry.npmjs.org/${pkg[1]}`;
  return url;
}

const get = (url, redirect = "follow") => fetch(url, { redirect, headers: { "user-agent": "site-behaviour-check" }, signal: AbortSignal.timeout(20000) });

for (const [name, base] of HOSTS) {
  test(`a missing URL returns 404 with the site's 404 page (${name})`, async () => {
    const res = await get(`${base}/no-such-page-${Date.now()}/`);
    assert.equal(res.status, 404);
    const html = await res.text();
    assert.match(html, /<h1[^>]*>\s*404\s*<\/h1>/, "no 404 heading");
    const link = html.match(/<a href=["']?([^"' >]+)["']?>Go Home<\/a>/);
    assert.ok(link, "no Go Home link");
    assert.ok(["/", `${base}/`].includes(link[1]), `Go Home points at ${link[1]}`);
  });
}

for (const [name, base, status] of HOSTS) {
  test(`Portfolio and About without a slash redirect to the slash form (${name})`, async () => {
    for (const path of ["/portfolio", "/about"]) {
      const res = await get(`${base}${path}`, "manual");
      assert.equal(res.status, status, `${path}: status`);
      assert.match(res.headers.get("location") ?? "", new RegExp(`${path}/$`), `${path}: location`);
    }
  });
}

test("the www sitemaps list absolute URLs", async () => {
  for (const path of ["/sitemap.xml", "/ja/sitemap.xml", "/en/sitemap.xml"]) {
    const locs = [...(await (await get(`${WWW}${path}`)).text()).matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
    assert.ok(locs.length > 0, `${path}: no <loc>`);
    for (const loc of locs) assert.match(loc, /^https:\/\/www\.shortarrow\.jp\//, `${path}: ${loc}`);
  }
});

test("outbound links on Portfolio and About respond", async () => {
  const links = new Set();
  for (const path of ["/portfolio/", "/about/", "/en/portfolio/", "/en/about/"]) {
    const html = await (await get(`${WWW}${path}`)).text();
    const content = html.match(/<div class=["']?content["']?>([\s\S]*)<\/div>/)?.[1] ?? "";
    for (const m of content.matchAll(/href=["']?(https?:\/\/[^"' >]+)/g)) {
      if (!new URL(m[1]).hostname.endsWith("shortarrow.jp")) links.add(m[1].replaceAll("&amp;", "&"));
    }
  }
  assert.ok(links.size >= 10, `only ${links.size} outbound links found`);
  const dead = [];
  for (const url of links) {
    if (REFUSES_BOTS.includes(new URL(url).hostname)) continue;
    let status;
    try { status = (await get(probeFor(url))).status; } catch (e) { status = e.name; }
    if (!(typeof status === "number" && status < 400)) dead.push(`${url} → ${status}`);
  }
  assert.deepEqual(dead, []);
});
