# What a visitor can do, and what happens

Each row is one visitor action in one state, as Given / When / Then.
"Differs" says where the result is not what a visitor would expect; rows with a difference come first.
Two hosts serve the site: www.shortarrow.jp (Cloudflare Workers, built with the `baseURL` in `config.toml`) and shortarrow.github.io (GitHub Pages, built by `.github/workflows/hugo.yml` with the Pages URL as base).

## Rows where the result differs from what a visitor expects

| Given | When | Then | Differs |
|---|---|---|---|
| any page | the visitor shares the home page | `twitter:description` reads "ShortArrow 見出しへのリンク Who am I 見出しへのリンク ShortArrow" | the theme's hidden heading-link text leaks into the summary |
| a Japanese 404 page | the visitor reads it | the link says "Go Home" | English text on a Japanese page |

## Missing pages, feeds and headings

| Given | When | Then | Differs |
|---|---|---|---|
| either host | the visitor opens a URL that does not exist | the response is 404 and shows the "404" heading and a "Go Home" link | none on English pages; see above for Japanese |
| www.shortarrow.jp | a search engine reads `/sitemap.xml`, a feed reader reads `/index.xml`, or a page is shared | `<loc>`, item links and `og:url` are absolute `https://www.shortarrow.jp/…` URLs | none |
| a feed reader | it lists the items of `/index.xml` | every item has a title | none |
| any page | a screen reader lists headings | there is exactly one h1, and it has text | none |

## Links and language

| Given | When | Then | Differs |
|---|---|---|---|
| a Japanese page (`/`, `/about/`, `/portfolio/`, `/privacy/`, `/404.html`, `/tags/`, `/categories/`) | the visitor presses "English" | the same page in English opens | none |
| an English page | the visitor presses "Japanese" | the same page in Japanese opens | none; the label is English on English pages |
| any page | the visitor presses Portfolio or About | the link has no trailing slash; the host redirects (307 on www, 301 on github.io) to the slash form | one extra round trip |
| any page | the visitor presses Blog | blog.shortarrow.jp opens, in both languages | the blog has no language pair |
| any page | the visitor follows an outbound link on Portfolio or About | the target responds 200 (checked 27 Dec 2026), except the Figma link, which refuses automated requests and was not confirmed | |
| the footer of any page | the visitor presses the privacy policy link | the policy in the page's language opens | none |

## Old URLs and generated pages

| Given | When | Then | Differs |
|---|---|---|---|
| `/ja/` | the visitor opens it | a meta refresh sends them to `/` | none |
| `/tags/page/1/`, `/categories/page/1/` and the English ones | the visitor opens them | a meta refresh sends them to the list page | none |
| `/tags/`, `/categories/` | the visitor opens them | an empty list page | the site has no tags or categories; the pages exist only because Hugo makes them |
| search | the visitor looks for a search box | there is none | none |

## Narrow screens and no JavaScript

| Given | When | Then | Differs |
|---|---|---|---|
| a screen 600px wide or less | the visitor opens Portfolio | each card's platform badge stays inside the card and clear of the title (tests at 320 and 375px) | long titles break mid-word, e.g. "LineNumberDe / co" |
| a narrow screen | the visitor presses the menu button | the navigation opens; it is a CSS checkbox and needs no JavaScript | none |
| JavaScript off | the page loads | the colour scheme follows the system setting (`colorscheme-auto` on `body`) | the colour scheme button is shown but does nothing |
