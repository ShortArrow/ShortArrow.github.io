# README

This is SSG repo of my portfolio portal site.

<https://www.shortarrow.jp/>

## Development

Prerequisites are Hugo extended edition, Go, Git, and Node.js 22 or later with npm. The site uses Hugo and the hugo-coder theme as a Hugo module.

Run the setup script from the repository root once in an ordinary clone:

```sh
bash setup.sh
```

PowerShell users should run:

```powershell
.\setup.ps1
```

The script runs `npm ci`, copies Font Awesome web fonts into `static/webfonts/`, and installs `.githooks/pre-push`. The setup is for an ordinary clone, not a Git worktree. The hook builds the site with Hugo before each push and allows the push without a build when Hugo is not on `PATH`.

CI uses Hugo 0.147.0 in `.github/workflows/hugo.yml` and Hugo 0.147.7 in `.github/workflows/test.yml`.

## Tests

```sh
npm test
```

The tests need the same tools as Development plus Chrome. They build the site with Hugo and open pages in headless Chrome. Chrome is looked up at `C:/Program Files/Google/Chrome/Application/chrome.exe`, `/usr/bin/google-chrome`, and `/usr/bin/chromium`; set `CHROME_PATH` anywhere else, for example on macOS. Screenshots are written under `test-results/` unless `PORTFOLIO_SHOTS_DIR` or `FOOTER_SHOTS_DIR` points elsewhere.

## Deployment

Pushing to `main` runs `.github/workflows/hugo.yml`. It builds the site and deploys it to GitHub Pages at <https://shortarrow.github.io/>.

The same push also triggers Cloudflare Workers Builds. It builds and deploys the site to <https://www.shortarrow.jp/>. The static-asset settings are in `wrangler.jsonc`. The Workers Builds command is set in the Cloudflare dashboard, not in this repository.

After the Pages deployment, `.github/workflows/live.yml` checks both live hosts.
