/**
 * Runs hugo with Dart Sass on PATH: node tools/hugo.mjs [hugo arguments]
 * (npm run build does this). Current Hugo has no Sass of its own.
 *
 * The sass command comes from the sass-embedded package of this platform, not
 * from node_modules/.bin: npm 10 also installs the pure JavaScript sass package,
 * whose command of the same name takes that place and cannot serve Hugo.
 */
import { spawnSync } from "node:child_process";
import { delimiter, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DART_SASS = resolve(import.meta.dirname, "..", "node_modules", `sass-embedded-${process.platform}-${process.arch}`, "dart-sass");

/** The environment for running hugo, with the sass command first on PATH. */
export function hugoEnv(extra = {}) {
  const path = Object.keys(process.env).find((k) => k.toUpperCase() === "PATH");
  return { ...process.env, [path]: DART_SASS + delimiter + process.env[path], ...extra };
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const r = spawnSync("hugo", process.argv.slice(2), { stdio: "inherit", env: hugoEnv() });
  if (r.error) console.error(`hugo did not start: ${r.error.message}`);
  process.exitCode = r.status ?? 1;
}
