# What a visitor can do, and what happens

Each row is one visitor action in one state, as Given / When / Then.
"Differs" says where the result is not what a visitor would expect; rows with a difference come first.
"Check" names the tests that fail when the row stops being true: tests in `tests/*.test.mjs` run on the built site (`npm test`), and tests in `tests/live/site.live.mjs` request the two live hosts.
A row that no test holds says `none:` and why; `tests/behaviour-table.test.mjs` fails when a row names neither, or names a test that does not exist.
That test matches a row to a test by the start of the test's title only: it does not notice when a test keeps its title but stops asserting the row's Then.
`node tools/break-checks.mjs` covers that gap: it changes the sources once per test, in the way the row's Then would stop being true, and fails if the test still passes; run it after changing a test or a row.
Two hosts serve the site: www.shortarrow.jp (Cloudflare Workers, built with the `baseURL` in `config.toml`) and shortarrow.github.io (GitHub Pages, built by `.github/workflows/hugo.yml` with the Pages URL as base).

## Rows where the result differs from what a visitor expects

| Given | When | Then | Differs | Check |
|---|---|---|---|---|
| any page | the visitor shares the home page | `twitter:description` reads "ShortArrow 見出しへのリンク Who am I 見出しへのリンク ShortArrow" | the theme's hidden heading-link text leaks into the summary | `the home page twitter:description carries the hidden heading-link text` |
| a Japanese 404 page | the visitor reads it | the link says "Go Home" | English text on a Japanese page | `both 404 pages show a 404 heading and a Go Home link to the top` |

## Missing pages, feeds and headings

| Given | When | Then | Differs | Check |
|---|---|---|---|---|
| either host | the visitor opens a URL that does not exist | the response is 404 and shows the "404" heading and a "Go Home" link | none on English pages; see above for Japanese | `both 404 pages show a 404 heading and a Go Home link to the top`, `a missing URL returns 404 with the site's 404 page` |
| www.shortarrow.jp | a search engine reads `/sitemap.xml`, a feed reader reads `/index.xml`, or a page is shared | `<loc>`, item links and `og:url` are absolute `https://www.shortarrow.jp/…` URLs | none | `sitemaps, feeds and og:url carry absolute URLs`, `the www sitemaps list absolute URLs` |
| a feed reader | it lists the items of `/index.xml` | every item has a title | none | `every feed item has a title` |
| any page | a screen reader lists headings | there is exactly one h1, and it has text | none | `every page has exactly one h1, and it has text` |

## Links and language

| Given | When | Then | Differs | Check |
|---|---|---|---|---|
| a Japanese page (`/`, `/about/`, `/portfolio/`, `/privacy/`, `/404.html`, `/tags/`, `/categories/`) | the visitor presses "English" | the same page in English opens | none | `each language link opens the same page in the other language` |
| an English page | the visitor presses "Japanese" | the same page in Japanese opens | none; the label is English on English pages | `each language link opens the same page in the other language` |
| any page | the visitor presses Portfolio or About | the link has no trailing slash; the host redirects (307 on www, 301 on github.io) to the slash form | one extra round trip | `navigation links to Portfolio and About have no trailing slash`, `Portfolio and About without a slash redirect to the slash form` |
| any page | the visitor presses Blog | blog.shortarrow.jp opens, in both languages | the blog has no language pair | `the Blog link opens blog.shortarrow.jp on every page` |
| any page | the visitor follows an outbound link on Portfolio or About | the target responds below 400; crates.io and npm links are checked through their registry APIs, which answer scripts | none for the Figma link | `outbound links on Portfolio and About respond`; none for the Figma link: Figma answers every script with 403 whether the file exists or not |
| any page | the visitor follows a link, or the browser loads a stylesheet, script or image, inside the site | the target exists in the build | none | `every link and asset inside the site resolves to a built file` |
| any page with the theme's `<head>` | the browser reads the page's `<head>` | the page links the favicon and the web app manifest, and both files exist in the build | none | `every page links the favicon and the manifest, and both are built` |
| any page with the theme's `<head>` on www.shortarrow.jp | the browser reads the page's `<head>` | the page links portfolio.css and site.css | none | `every page of www.shortarrow.jp links portfolio.css and site.css` |
| any page with the theme's `<head>` on shortarrow.github.io | the browser reads the page's `<head>` | the page links neither, so Portfolio cards and the footer keep the theme's plain look | the two hosts look different on purpose, set by `params.siteStylesheets` | `no page of shortarrow.github.io links portfolio.css or site.css` |
| the footer of any page | the visitor presses the privacy policy link | the policy in the page's language opens | none | `every page links the privacy policy of its language from the footer` |
| any page except a redirect page | the visitor looks at the footer | the footer is there and its policy link reads プライバシーポリシー on Japanese pages and Privacy Policy on English pages | none | `every page but a redirect stub has a footer whose policy link is labelled in its language` |

## Old URLs and generated pages

| Given | When | Then | Differs | Check |
|---|---|---|---|---|
| `/ja/` | the visitor opens it | a meta refresh sends them to `/` | none | `redirect stubs send /ja/ to the top and page 1 of a list to the list` |
| `/tags/page/1/`, `/categories/page/1/` and the English ones | the visitor opens them | a meta refresh sends them to the list page | none | `redirect stubs send /ja/ to the top and page 1 of a list to the list` |
| any redirect page | a search engine reads it | it carries `noindex` and names the page it sends to as canonical | none | `every redirect stub asks search engines not to index it and names its target as canonical` |
| `/tags/`, `/categories/` | the visitor opens them | an empty list page | the site has no tags or categories; the pages exist only because Hugo makes them | `the tags and categories pages list nothing` |
| search | the visitor looks for a search box | there is none | none | `no page has a search box` |

## Narrow screens and no JavaScript

| Given | When | Then | Differs | Check |
|---|---|---|---|---|
| a screen 600px wide or less | the visitor opens Portfolio | each card's platform badge stays inside the card and clear of the title (tests at 320 and 375px) | long titles break mid-word, e.g. "LineNumberDe / co" | `portfolio cards keep links inside and "/" beside them`, `portfolio card text may break anywhere inside a word` |
| a narrow screen | the visitor presses the menu button | the navigation opens; it is a CSS checkbox and needs no JavaScript | none | `the menu opens through a checkbox, without JavaScript` |
| JavaScript off | the page loads | the colour scheme follows the system setting (`colorscheme-auto` on `body`) | the colour scheme button is shown but does nothing | `pages start in the system colour scheme, and the toggle is a link with no target` |
