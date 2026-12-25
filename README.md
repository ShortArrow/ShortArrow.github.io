# README

This is SSG repo of my portfolio portal site.

<https://www.shortarrow.jp/>

## Development

The site is built with [Hugo](https://gohugo.io/) (extended edition) and the hugo-coder theme, loaded as a Hugo module, so building also needs Go and Git.

Run the setup script from the repository root once after cloning:

```sh
./setup.sh      # or .\setup.ps1 in PowerShell
```

It runs `npm ci`, copies the Font Awesome web fonts into `static/webfonts/`, and, in a clone whose `.git` is a directory, installs `.githooks/pre-push`. The hook builds the site with Hugo before each push, and lets the push through without a build when Hugo is not on `PATH`.

## Tests

```sh
npm test
```

The tests build the site with Hugo and open pages in headless Chrome. They need Hugo on `PATH`, Node.js 22 or later, and Chrome; set `CHROME_PATH` if Chrome is not at its default location. Screenshots are written under `test-results/` unless `PORTFOLIO_SHOTS_DIR` or `FOOTER_SHOTS_DIR` points elsewhere.

## Deployment

Pushing to `main` runs `.github/workflows/hugo.yml`, which builds the site and deploys it to GitHub Pages.
