# README

This is SSG repo of my portfolio portal site.

<https://www.shortarrow.jp/>

## Development

Prerequisites are Hugo 0.170.0 or later, Go, Git, and Node.js 22 or later with npm. Hugo 0.147.7 still requires the extended edition. The site uses Hugo and the hugo-coder theme as a Hugo module.

Run the setup script from the repository root once in an ordinary clone:

```sh
bash setup.sh
```

PowerShell users should run:

```powershell
.\setup.ps1
```

The script runs `npm ci`, copies Font Awesome web fonts into `static/webfonts/`, and installs `.githooks/pre-push`. The setup is for an ordinary clone, not a Git worktree. The hook builds the site with Hugo before each push and allows the push without a build when Hugo is not on `PATH`.

After the setup script, run only `npm run build` to build the site. After changing `.githooks/pre-push`, run the setup script again because it copies the hook into `.git/hooks`. Do not run bare `hugo`: Hugo 0.173.2 needs Dart Sass, and `npm ci` installs it as `sass-embedded`; `npm run build` puts the `sass` command on Hugo's `PATH`. Pass Hugo arguments after `--`, for example `npm run build -- --minify`. CI uses Hugo 0.173.2 for the GitHub Pages build and one test job, and Hugo 0.147.7 for the other test job that covers the Cloudflare Workers Build for www.shortarrow.jp.

## Tests

```sh
npm test
```

The tests need the same tools as Development plus Chrome. They build the site with Hugo and open pages in headless Chrome. Chrome is looked up at `C:/Program Files/Google/Chrome/Application/chrome.exe`, `/usr/bin/google-chrome`, and `/usr/bin/chromium`; set `CHROME_PATH` anywhere else, for example on macOS. Screenshots are written under `test-results/` unless `PORTFOLIO_SHOTS_DIR` or `FOOTER_SHOTS_DIR` points elsewhere.

## Deployment

Pushing to `main` runs `.github/workflows/hugo.yml`. It builds the site and deploys it to GitHub Pages at <https://shortarrow.github.io/>. The Pages build turns off links to `css/portfolio.css` and `css/site.css` by setting `params.siteStylesheets` to false.

The same push also triggers Cloudflare Workers Builds. It builds and deploys the site to <https://www.shortarrow.jp/>. The static-asset settings are in `wrangler.jsonc`. The Workers Builds command is set in the Cloudflare dashboard, not in this repository.

After the Pages deployment, `.github/workflows/live.yml` checks both live hosts.
