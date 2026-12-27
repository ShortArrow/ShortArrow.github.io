# What a visitor can do, and what happens

Each row is one visitor action in one state, as Given / When / Then.
"Differs" says where the result is not what a visitor would expect; rows with a difference come first.
Two hosts serve the site: www.shortarrow.jp (Cloudflare Workers, built with `baseURL = '/'` from `config.toml`) and shortarrow.github.io (GitHub Pages, built by `.github/workflows/hugo.yml` with the Pages URL as base).

## Rows where the result differs from what a visitor expects

| Given | When | Then | Differs |
|---|---|---|---|
| www.shortarrow.jp | the visitor opens a URL that does not exist | the response is 404 with an empty body | the browser shows its own blank error page; there is no way back to the site |
| shortarrow.github.io | the visitor opens a URL that does not exist | the 404 page shows only the navigation and the footer | the "404" heading and the "Go Home" link in `layouts/404.html` never render: the layout defines `main`, a block the theme's base layout does not call |
| www.shortarrow.jp | a search engine reads `/sitemap.xml` | every `<loc>` is a path such as `/about/` | a sitemap needs absolute URLs; relative ones are rejected |
| www.shortarrow.jp | a feed reader subscribes to `/index.xml` or `/en/index.xml` | each item's link is a path such as `/about/` | readers that do not resolve against the feed URL open nothing |
| www.shortarrow.jp | the visitor shares a page | `og:url` is a path such as `/about/` | the share card may not link back to the page |
| any page | the visitor shares the home page | `twitter:description` reads "ShortArrow 見出しへのリンク Who am I 見出しへのリンク ShortArrow" | the theme's hidden heading-link text leaks into the summary |
| a feed reader | it lists the items of `/index.xml` | the About and Portfolio items have an empty title | those pages carry their title as a Markdown heading, not in front matter |
| About or Portfolio | a screen reader lists headings | there are two h1, the first empty | the theme's title h1 has no text |
| Privacy | the page loads | the title appears twice, once as the theme title and once as the content's own h1 | |
| a Japanese 404 page | the visitor reads it | the link says "Go Home" | English text on a Japanese page |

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
