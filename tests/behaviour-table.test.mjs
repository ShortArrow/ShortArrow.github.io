/**
 * Ties docs/behaviour.md to the tests: every table row must name, in its
 * Check column, tests that exist, or say `none:` and why. A row naming a
 * test that was renamed or removed fails here, so the table cannot drift
 * away from what is checked.
 *
 * Run: node --test tests/
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { REPO } from "./support/site.mjs";

const TEST_FILES = [
  ...readdirSync(join(REPO, "tests")).filter((f) => f.endsWith(".test.mjs")).map((f) => join("tests", f)),
  ...readdirSync(join(REPO, "tests", "live")).filter((f) => f.endsWith(".live.mjs")).map((f) => join("tests", "live", f)),
];
const SOURCES = TEST_FILES.map((f) => readFileSync(join(REPO, f), "utf8")).join("\n");

/** True when some `test(` call's title starts with `name`. */
const testExists = (name) => ["`", '"'].some((q) => SOURCES.includes(`test(${q}${name}`));

function tableRows() {
  const lines = readFileSync(join(REPO, "docs", "behaviour.md"), "utf8").split(/\r?\n/);
  const rows = [];
  let checkIndex = -1;
  for (const line of lines) {
    if (!line.startsWith("|")) { checkIndex = -1; continue; }
    const cells = line.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());
    if (checkIndex === -1) { checkIndex = cells.indexOf("Check"); assert.notEqual(checkIndex, -1, `table without a Check column: ${line}`); continue; }
    if (/^-+$/.test(cells[0])) continue;
    rows.push({ line, check: cells[checkIndex] ?? "" });
  }
  return rows;
}

test("every row of docs/behaviour.md names a test that exists, or says none and why", () => {
  const rows = tableRows();
  assert.ok(rows.length >= 15, `only ${rows.length} rows`);
  const problems = [];
  for (const { line, check } of rows) {
    const names = [...check.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    const none = /none[^:]*:\s*\S/.test(check);
    if (names.length === 0 && !none) problems.push(`no check: ${line}`);
    for (const name of names) if (!testExists(name)) problems.push(`no test named "${name}": ${line}`);
  }
  assert.deepEqual(problems, []);
});
