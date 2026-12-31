/**
 * Holds the rows of docs/behaviour.md that the built site alone can show:
 * each test name here is named in the Check column of the row it holds.
 * Rows that need the live hosts are held by tests/live/site.live.mjs.
 *
 * Builds the site with Hugo into a temporary directory.
 * Requires: hugo on PATH. Run: node --test tests/
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { buildSite } from "./support/site.mjs";

const BASE = "https://www.shortarrow.jp";
let buildDir;

before(() => {
  buildDir = buildSite("behaviour-build-");
});

after(() => rmSync(buildDir, { recursive: true, force: true }));

const read = (file) => readFileSync(join(buildDir, file), "utf8");
const isStub = (html) => /<meta[^>]+http-equiv=["']?refresh/i.test(html);
const htmlFiles = () => readdirSync(buildDir, { recursive: true }).filter((f) => f.endsWith(".html")).map((f) => f.replaceAll("\\", "/"));
const pages = () => htmlFiles().filter((f) => !isStub(read(f)));

/** Maps a site path such as "/en/about/" or "/about" to its built file. */
function fileFor(href) {
  const path = href.startsWith(BASE) ? href.slice(BASE.length) : href;
  const clean = path.replace(/^\//, "");
  if (clean === "" ) return "index.html";
  if (clean.endsWith(".html")) return clean;
  return `${clean.replace(/\/$/, "")}/index.html`;
}

test("the home page twitter:description carries the hidden heading-link text", () => {
  const m = read("index.html").match(/<meta name=["']?twitter:description["']? content="([^"]*)"/);
  assert.ok(m, "no twitter:description");
  assert.equal(m[1], "ShortArrow 見出しへのリンク Who am I 見出しへのリンク ShortArrow");
});

test("both 404 pages show a 404 heading and a Go Home link to the top", () => {
  for (const [file, home] of [["404.html", "/"], ["en/404.html", "/en/"]]) {
    const html = read(file);
    assert.match(html, /<h1[^>]*>\s*404\s*<\/h1>/, `${file}: no 404 heading`);
    const link = html.match(/<a href=["']?([^"' >]+)["']?>Go Home<\/a>/);
    assert.ok(link, `${file}: no Go Home link`);
    assert.ok([home, "/", `${BASE}${home}`].includes(link[1]), `${file}: Go Home points at ${link[1]}`);
  }
});

test("every feed item has a title", () => {
  for (const feed of ["index.xml", "en/index.xml"]) {
    const items = read(feed).split("<item>").slice(1);
    assert.ok(items.length > 0, `${feed}: no items`);
    for (const item of items) assert.match(item, /<title>[^<\s][^<]*<\/title>/, `${feed}: an item has an empty title`);
  }
});

test("each language link opens the same page in the other language", () => {
  const checked = [];
  for (const file of pages()) {
    const html = read(file);
    const lang = html.match(/<html lang=["']?([a-z]+)/)[1];
    const link = html.match(/<a href=["']?([^"' >]+)["']?>(English|Japanese)<\/a>/);
    assert.ok(link, `${file}: no language link`);
    const target = fileFor(link[1]);
    assert.ok(existsSync(join(buildDir, target)), `${file}: ${link[2]} points at ${link[1]}, which is not built`);
    const otherLang = read(target).match(/<html lang=["']?([a-z]+)/)[1];
    assert.equal(otherLang, link[2] === "English" ? "en" : "ja", `${file}: ${link[2]} opens a ${otherLang} page`);
    assert.notEqual(otherLang, lang);
    const strip = (f) => f.replace(/^en\//, "");
    assert.equal(strip(target), strip(file), `${file}: ${link[2]} opens ${target}, a different page`);
    checked.push(file);
  }
  assert.ok(checked.length >= 10, `only ${checked.length} pages have a language link`);
});

test("navigation links to Portfolio and About have no trailing slash", () => {
  for (const file of pages()) {
    const html = read(file);
    for (const name of ["Portfolio", "About"]) {
      const link = html.match(new RegExp(`<a class=["']?navigation-link[^>]*href=["']?([^"' >]+)["']?>${name}</a>`));
      assert.ok(link, `${file}: no ${name} link`);
      assert.match(link[1], new RegExp(`/${name.toLowerCase()}$`), `${file}: ${name} points at ${link[1]}`);
    }
  }
});

test("the Blog link opens blog.shortarrow.jp on every page", () => {
  for (const file of pages()) {
    assert.match(read(file), /<a class=["']?navigation-link[^>]*href=["']?https:\/\/blog\.shortarrow\.jp\/?["']?>Blog<\/a>/, `${file}: Blog link`);
  }
});

test("redirect stubs send /ja/ to the top and page 1 of a list to the list", () => {
  const expected = {
    "ja/index.html": "/",
    "tags/page/1/index.html": "/tags/",
    "categories/page/1/index.html": "/categories/",
    "en/tags/page/1/index.html": "/en/tags/",
    "en/categories/page/1/index.html": "/en/categories/",
  };
  for (const [file, to] of Object.entries(expected)) {
    const m = read(file).match(/http-equiv=["']?refresh["']? content=["']?0; url=([^"' >]+)/);
    assert.ok(m, `${file}: not a redirect stub`);
    assert.equal(m[1], `${BASE}${to}`, `${file}: redirects to ${m[1]}`);
  }
});

test("every redirect stub asks search engines not to index it and names its target as canonical", () => {
  const stubs = readdirSync(buildDir, { recursive: true }).filter((f) => f.endsWith(".html") && /http-equiv=["']?refresh/.test(read(f)));
  assert.ok(stubs.length > 0, "the build has no redirect stub");
  for (const file of stubs) {
    const html = read(file);
    assert.match(html, /<meta name=["']?robots["']? content=["']?noindex["']?>/, `${file}: no noindex`);
    const target = html.match(/http-equiv=["']?refresh["']? content=["']?0; url=([^"' >]+)/)[1];
    assert.equal(html.match(/<link rel=["']?canonical["']? href=["']?([^"' >]+)/)?.[1], target, `${file}: canonical is not the redirect target`);
  }
});

test("the tags and categories pages list nothing", () => {
  for (const file of ["tags/index.html", "categories/index.html", "en/tags/index.html", "en/categories/index.html"]) {
    const list = read(file).match(/<section class=["']?container list["']?>([\s\S]*?)<\/section>/);
    assert.ok(list, `${file}: no list`);
    assert.match(list[1], /<ul>\s*<\/ul>/, `${file}: the list is not empty`);
  }
});

test("no page has a search box", () => {
  for (const file of pages()) assert.doesNotMatch(read(file), /type=["']?search|role=["']?search/i, `${file} has a search box`);
});

test("the menu opens through a checkbox, without JavaScript", () => {
  const css = readdirSync(join(buildDir, "css")).filter((f) => f.startsWith("coder.min.")).map((f) => read(`css/${f}`)).join("");
  assert.match(css, /#menu-toggle:checked/, "no CSS rule opens the menu from the checkbox");
  for (const file of pages()) {
    const html = read(file);
    assert.match(html, /<input type=["']?checkbox["']? id=["']?menu-toggle/, `${file}: no menu checkbox`);
    assert.match(html, /<label[^>]*for=["']?menu-toggle/, `${file}: no menu button`);
  }
});

test("pages start in the system colour scheme, and the toggle is a link with no target", () => {
  for (const file of pages()) {
    const html = read(file);
    assert.match(html, /<body class=["']?[^"'>]*colorscheme-auto/, `${file}: body is not colorscheme-auto`);
    const toggle = html.match(/<a[^>]*id=["']?dark-mode-toggle[^>]*>/);
    assert.ok(toggle, `${file}: no colour scheme toggle`);
    assert.doesNotMatch(toggle[0], /href=/, `${file}: the toggle has a target`);
  }
});

test("portfolio card text may break anywhere inside a word", () => {
  assert.match(read("css/portfolio.css"), /\.portfolio-item-content\s*\{[^}]*overflow-wrap:\s*anywhere/);
});
