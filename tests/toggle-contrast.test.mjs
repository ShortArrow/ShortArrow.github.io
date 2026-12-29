/**
 * The colour-scheme button (hugo-coder's fixed `.float-container` link) must
 * show its icon at 7:1 against what lies behind it, at rest and under the
 * pointer, in the light and dark schemes.
 *
 * Opens the home page in headless Chrome, sets the body's scheme class, and
 * reads the rendered colours and opacity. The icon and the fill are composited
 * over the page background at the button's opacity before the ratio is taken.
 * Below 769px the theme keeps the resting colour under the pointer; that is
 * asserted too.
 *
 * Requires: see tests/support/site.mjs.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startSite } from "./support/site.mjs";

let site;
before(async () => { site = await startSite(); });
after(() => site?.close());

/** Runs in the page. Returns the button's centre and its rendered colours. */
function readButton() {
  const a = document.querySelector(".float-container a");
  const s = getComputedStyle(a);
  const r = a.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, color: s.color, fill: s.backgroundColor, opacity: Number(s.opacity), page: getComputedStyle(document.body).backgroundColor };
}

const rgb = (css) => css.match(/[\d.]+/g).slice(0, 3).map(Number);
const mix = (top, bottom, a) => top.map((v, i) => a * v + (1 - a) * bottom[i]);
const lum = (c) => c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

/** The icon's contrast as drawn: icon and fill each composited over the page at the button's opacity. */
function drawnRatio(m) {
  const page = rgb(m.page);
  const fill = mix(rgb(m.fill), page, m.opacity);
  const icon = mix(rgb(m.color), fill, m.opacity);
  return ratio(icon, mix(rgb(m.fill), page, m.opacity));
}

const SETTLE = "new Promise((ok) => setTimeout(ok, 600))"; // the theme eases colours over 0.25s

/** Puts the page in `scheme`, moves the pointer off the button, and reads the button at rest or under the pointer. */
async function measure(scheme, hover) {
  const { cdp } = site;
  const read = async () => (await cdp.send("Runtime.evaluate", { expression: `(${readButton})()`, returnByValue: true })).result.value;
  await cdp.send("Runtime.evaluate", { expression: `document.body.classList.remove("colorscheme-auto", "colorscheme-light", "colorscheme-dark"); document.body.classList.add("colorscheme-${scheme}")` });
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 });
  await cdp.send("Runtime.evaluate", { expression: SETTLE, awaitPromise: true });
  const at = await read();
  if (!hover) return at;
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y });
  await cdp.send("Runtime.evaluate", { expression: SETTLE, awaitPromise: true });
  return read();
}

for (const width of [375, 1280]) {
  for (const scheme of ["light", "dark"]) {
    test(`the colour-scheme button's icon reaches 7:1 at rest (${scheme}, ${width}px)`, async () => {
      await site.open("/", width);
      const m = await measure(scheme, false);
      const r = drawnRatio(m);
      assert.ok(r >= 7, `icon ${m.color} on ${m.fill} at opacity ${m.opacity} over ${m.page}: ${r.toFixed(2)}:1`);
    });

    test(`the colour-scheme button's icon under the pointer (${scheme}, ${width}px)`, async () => {
      await site.open("/", width);
      const rest = await measure(scheme, false);
      const m = await measure(scheme, true);
      if (width < 769) assert.equal(m.color, rest.color, "below 769px the icon keeps its resting colour under the pointer");
      const r = drawnRatio(m);
      assert.ok(r >= 7, `icon ${m.color} on ${m.fill} at opacity ${m.opacity} over ${m.page}: ${r.toFixed(2)}:1`);
    });
  }
}
