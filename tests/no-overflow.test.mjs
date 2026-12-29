/**
 * No page may be wider than a narrow phone screen: a wider page makes the
 * visitor scroll sideways to read each line.
 *
 * Opens every built page that is not a redirect stub at 320px and 375px in
 * headless Chrome and compares the page's width with the window's.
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

const isStub = (html) => /<meta[^>]+http-equiv=["']?refresh/i.test(html);

test("no page is wider than a 320px or 375px screen", async () => {
  const dir = site.buildDir;
  const pages = readdirSync(dir, { recursive: true })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => f.endsWith(".html") && !isStub(readFileSync(join(dir, f), "utf8")))
    .map((f) => "/" + f.replace(/index\.html$/, ""));
  assert.ok(pages.length > 5, `only ${pages.length} pages found`);
  const wide = [];
  for (const path of pages) {
    for (const width of [320, 375]) {
      await site.open(path, width, { allowWiderPage: true });
      const { result } = await site.cdp.send("Runtime.evaluate", { expression: "document.documentElement.scrollWidth", returnByValue: true });
      if (result.value > width) wide.push(`${path} at ${width}px is ${result.value}px wide`);
    }
  }
  assert.deepEqual(wide, []);
});
