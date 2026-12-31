/**
 * The colour-scheme button is fixed to the bottom right of the window and drawn
 * opaque. Content under it can be scrolled clear of it everywhere except at
 * the end of the page. There it must not hide any text, image or control
 * other than the footer, which css/site.css pads clear of it.
 *
 * Opens every built page that is not a redirect stub at 375px and 1280px,
 * and lists the visible elements whose box meets the button's box with the
 * page scrolled to the end.
 *
 * Requires: see tests/support/site.mjs.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { startSite } from "./support/site.mjs";

let site;
before(async () => { site = await startSite(); });
after(() => site?.close());

/** Runs in the page. Returns what the button covers at the end of the page, as text. */
function coveredContent() {
  const button = document.querySelector(".float-container a");
  if (!button) return ["no colour-scheme button"];
  const shown = (el) => { const s = getComputedStyle(el); return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0; };
  const content = [...document.body.querySelectorAll("*")].filter((el) =>
    !el.closest(".float-container, footer, script, style, noscript") && shown(el) &&
    (el.matches("img, svg, video, iframe, input, button, select, textarea") || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())));
  const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const found = new Set();
  for (const y of [document.documentElement.scrollHeight]) {
    window.scrollTo(0, y);
    const box = button.getBoundingClientRect();
    for (const el of content) {
      const boxes = [...el.getClientRects()];
      if (boxes.some((r) => r.width > 0 && r.height > 0 && meets(r, box))) {
        found.add(`<${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? ` class="${el.className}"` : ""}> "${(el.textContent || el.getAttribute("alt") || "").trim().slice(0, 40)}"`);
      }
    }
  }
  return [...found];
}

const isStub = (html) => /<meta[^>]+http-equiv=["']?refresh/i.test(html);

test("the colour-scheme button covers nothing but the footer on any page", async (t) => {
  const { cdp } = site;
  const dir = site.buildDir;
  const pages = readdirSync(dir, { recursive: true })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => f.endsWith("index.html") || f === "404.html" || f.endsWith("/404.html"))
    .filter((f) => !isStub(readFileSync(join(dir, f), "utf8")))
    .map((f) => "/" + f.replace(/index\.html$/, ""));
  assert.ok(pages.length > 5, `only ${pages.length} pages found`);
  const problems = [];
  for (const path of pages) {
    for (const width of [375, 1280]) {
      await site.open(path, width, { allowWiderPage: true });
      const { result } = await cdp.send("Runtime.evaluate", { expression: `(${coveredContent})()`, returnByValue: true });
      for (const what of result.value) problems.push(`${path} at ${width}px: ${what}`);
    }
  }
  assert.deepEqual(problems, []);
});
