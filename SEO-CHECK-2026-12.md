# SEO check of https://openseforim.org/, 18-Dec-2026

A general check of the live site, after the audits of 02-Dec-2026 and 15-Dec-2026 (`SEO-AUDIT-*.md`).
Every number below comes from a fetch, a Lighthouse run or a performance trace of 18-Dec-2026.

**Method.** One same-origin crawl from a browser of all 3,472 URLs of `https://openseforim.org/sitemap.xml`
(the home page, `/next/`, `/about/`, `/help/`, `/resources/`, 30 work home pages and 3,437 inner pages), with
a second fetch of each page that failed. From each page: status, redirect, `<title>`, meta description, `<h1>`,
canonical, robots meta, `<html lang>`, viewport, Open Graph and Twitter tags, JSON-LD, images, style sheets,
scripts, every link, and every text node in Hebrew, Syriac or Arabic letters. Then a `HEAD` request for each of
the 6,781 link targets on the site that are not in the sitemap, and for each of the 420 images on the site's own
host. Lighthouse (mobile) and a performance trace (mobile viewport, Slow 4G, CPU 4x slower) on three pages: `/`,
`/weiss/` and `/weiss/part-69.html`. The redirects were checked by navigation. The crawl script is
`logs/seo_crawl_18-Dec-2026.js` (a local file; `logs/` is not in git).

## 1. Table of the checks

| # | Check | Result | Count |
|---|---|---|---|
| 1 | Status 200 for each sitemap URL | Pass | 3,472 of 3,472 (one page, `/hyman/mt/381524.html`, gave 503 first and 200 on the second fetch) |
| 2 | No sitemap URL redirects | Pass | 0 redirects |
| 3 | `http://` to `https://`; `www.` to the apex; `/emden` to `/emden/` | Pass | 3 of 3 (GitHub Pages: HTTPS enforced = true) |
| 4 | `openseforim.com` (http, and https with www) to `.org`, path kept | Pass | 2 of 2 |
| 5 | A page that does not exist gives status 404 | Pass | `/no-such-page-xyz` = 404, title "Page not found · Open Seforim" |
| 6 | `<title>` present, one for each page | Pass | 3,472 |
| 7 | `<title>` unique | **Fail** | 6 groups, 17 pages (see finding 3) |
| 8 | `<title>` length | Warning | 1,894 above 60 characters; 197 above 70 (144 of them in Hyman); 2 below 15 (fixed, see section 3) |
| 9 | Meta description present, one for each page | Pass | 3,472 |
| 10 | Meta description unique | Warning | 2 groups, 4 pages (one group fixed) |
| 11 | Meta description length | Warning | 103 below 50 characters (97 Hyman, 5 Löw, 1 Lewysohn); 52 above 160 (42 Bochart); longest 232 |
| 12 | One `<h1>` | Pass | 3,472 with one; 0 with none; 0 with more |
| 13 | Canonical present and equal to the page's own URL | Pass | 3,472; `/emden/index.html` also points to `/emden/` |
| 14 | No `noindex`, no meta refresh in the sitemap | Pass | 0 |
| 15 | `<html lang="en">`, viewport, charset | Pass | 3,472 |
| 16 | `lang` on text in Hebrew, Syriac or Arabic letters | Pass, small gaps | 145,886 text nodes; 109 nodes on 86 pages have no `lang` (Hebrew quotations inside English notes) |
| 17 | Right-to-left direction on those nodes | Pass | 34,893 nodes have no `dir` attribute (Barhebraeus, Hyman), but the style sheet gives `direction: rtl` (checked on `/barhebraeus/p001.html`: 30 of 30; `/hyman/mt/333184.html`: 1 of 1) |
| 18 | Open Graph: title, description, URL, type, site name, image | Pass | 3,472 with all six; `og:url` = canonical on all |
| 19 | Open Graph image loads | Pass | `/assets/og.png`, 200, 1200 x 630, 44 KB; the same image on all 3,472 pages |
| 20 | Twitter card | Pass | `summary_large_image` on 3,350; `summary` on 122 (Bochart); no `twitter:title`/`image` (the `og:` tags are the fallback) |
| 21 | JSON-LD parses | Pass | 0 parse errors |
| 22 | JSON-LD type | Pass, with gaps | `WebSite` 1, `Book` 29, `Dataset` 1, `BreadcrumbList` 3,437; none on 4 pages (`/about/`, `/help/`, `/next/`, `/resources/`) |
| 23 | `robots.txt` | Pass | `User-agent: *`, `Allow: /`, `Sitemap:` line; nothing blocked |
| 24 | Sitemap: each URL answers 200 | Pass | 3,472 |
| 25 | Sitemap: no page of the site is missing | **Fail** | 5 live pages are missing: `/arukh/part-28.html` to `part-32.html` |
| 26 | Sitemap: `lastmod` is true to the content | **Fail** | 32 of 34 sections have one date for all their pages (Hyman: 1,893 pages, all `2026-12-09`) |
| 27 | Internal links answer 200 | Pass | 10,282 different targets: 3,501 are sitemap pages (some written with `index.html`), 6,781 are other files, each checked with `HEAD`; 0 broken, 0 redirected |
| 28 | Links to an anchor on the same page | **Fail**, small | 15 links on 8 pages point to an `id` that is not on the page |
| 29 | Pages that no page links to | Pass | 0 of 3,472 |
| 30 | Downloads as duplicate content | **Fail** | 6,749 download files are linked and open to crawlers (6,662 chapter files, 87 whole-work files) |
| 31 | Image `alt` | Pass | 1,856 `<img>` on 181 pages; 0 without `alt`; 1 empty `alt` (the logo on the home page, which is correct for decoration) |
| 32 | Image `width`/`height` | Warning | 1,852 of 1,856 have no `width`/`height` |
| 33 | Image weight (site's own host) | Pass | 420 images, all 200; median 11 KB; largest 94 KB (`/assets/home-reader.webp`); 416 are Me'or Einayim scan strips (4.6 MB in total, largest 13 KB) |
| 34 | Scan images on other hosts | Not checked | 1,301 image URLs (`api.digitale-sammlungen.de` 864, `sammlungen.ub.uni-frankfurt.de` 437); all but 4 images on the site have `loading="lazy"` |
| 35 | HTML weight | Pass | median 13 KB; 6 pages above 500 KB; largest `/lewysohn/mammals.html`, 698 KB |
| 36 | Lighthouse mobile, `/` | Pass | SEO 100, Accessibility 100, Best Practices 100 |
| 37 | Lighthouse mobile, `/weiss/` | Pass, 3 accessibility items | SEO 100, Accessibility 93, Best Practices 100 |
| 38 | Lighthouse mobile, `/weiss/part-69.html` | Pass | SEO 100, Accessibility 100, Best Practices 100 |
| 39 | Largest Contentful Paint (lab) | Warning | `/` 2,991 ms; `/weiss/` 2,137 ms; `/weiss/part-69.html` 3,860 ms (the "good" limit is 2,500 ms) |
| 40 | Layout shift (lab) | Pass | 0.00, 0.02, 0.01 |
| 41 | Render-blocking files | Warning | no blocking script on any page; style sheets: 2 on 608 pages, 3 on 2,478, 4 on 385, 5 on 1 |
| 42 | Mobile basics | Pass | viewport on all pages; on `/weiss/part-69.html` at 412 px: no sideways scroll, body text 16 px, smallest paragraph text 13.1 px |
| 43 | Old URLs at `EzraBrand.github.io` | Pass | 5 of 5 moved addresses go to the new page (see finding 11) |
| 44 | `indexnow.yml` | Works | last 8 runs succeeded; the run of 18-Dec-2026 sent 74 of 3,472 URLs, answer 200; key file is live |
| 45 | `crawl.yml` | Works, one run only | 1 run (by hand, 15-Dec-2026, success); the first scheduled run is Monday 21-Dec-2026 |
| 46 | GitHub repository "Website" link | Fixed | 2 of 30 reader repositories had none (see section 3) |

## 2. Findings, in the order of the expected effect on search

### 1. The download files are open to crawlers: 6,749 files beside 3,472 pages

- **Pages:** every part page that has "This chapter: Plain text · TEI XML" in its footer, and every work page
  with "Download the whole work".
- **Evidence:** the crawl found 6,749 different linked files under `/downloads/`: 3,360 `.txt`, 3,360 `.tei.xml`
  and 29 `.epub`. 6,662 of them are in `/downloads/<slug>/chapters/`. Their `Content-Length` values (the size as served) add up to
  124 MB. All answer 200. `robots.txt` is `Allow: /`. A `.txt` or `.xml` file has no canonical tag, and GitHub
  Pages cannot send a `Link: rel="canonical"` or `X-Robots-Tag` header.
- **Why it matters:** each chapter text is on the site three times (the page, the `.txt`, the TEI file). A crawler
  has twice as many download URLs as pages to fetch, and Google can show a bare `.txt` file in place of the reader
  page. The site is new and few pages are in the index, so crawl time is the scarce thing.
- **Fix (code, `openseforim-site\build.py`, function `sitemap()`, the `robots.txt` line near line 611):** write

  ```
  User-agent: *
  Allow: /
  Disallow: /downloads/*/chapters/
  Sitemap: https://openseforim.org/sitemap.xml
  ```

  This keeps the 87 whole-work files (EPUB, text, TEI) open and closes the 6,662 chapter files.
- **Fix 2 (code, `openseforim-kit\src\oskit\postbuild.py`, function `foot_html()`, the two `link(cb + ...)` calls
  for "This chapter"):** pass `' download rel="nofollow"'` as the third argument, so the links do not ask to be
  crawled.
- **Owner:** before and after, look at Search Console → Settings → Crawl stats → "By file type", and at
  Pages → "Duplicate without user-selected canonical".

### 2. The sitemap: `lastmod` is one date for a whole reader, and 5 live pages are missing

- **Evidence (lastmod):** of the 34 sections of the sitemap, 32 have exactly one `lastmod` value for all their
  pages: Hyman 1,893 pages `2026-12-09`, Barhebraeus 600 pages `2026-12-09`, Weiss 148 pages `2026-12-15`,
  Krochmal 28 pages `2026-12-18` (parts 2 to 11 did not change on that day). Only Immanuel (2 dates) and Kaftor
  va-Feraḥ (2 dates) differ.
- **Cause:** `build.py`, `lastmod()`: a reader that is built on GitHub Actions has no built pages in git, so every
  page gets `fallback`, the date of the reader's last content commit.
- **Why it matters:** Google uses `lastmod` only when it finds it reliable. A date that moves for 148 pages when
  one page changed teaches it to ignore the field. It also makes IndexNow send pages that did not change (the 74 URLs
  of 18-Dec-2026 are all 28 Krochmal pages, all 29 *Arukh* pages, all 15 Sasportas pages and 2 site pages).
- **Fix (code, `build.py`, `sitemap()` and `lastmod()`):** take the date of a page from the commit dates of its
  source files, not of the built page. The kit readers build `part-NN.html` from `data\he\NN*.txt`,
  `data\en\NN*.txt` (and the notes files): give `commit_dates()` result a lookup "part number → newest date of the
  source files with that number", and use the reader's last commit only for `index.html` and for pages with no
  source match. Alternative with less code: let each reader's CI build write a `docs\lastmod.json`
  (`{"part-12.html": "2026-12-18"}`) from `git log` of the sources, deploy it, and let `build.py` read it.
- **Evidence (missing pages):** `/arukh/part-28.html`, `part-29.html`, `part-30.html`, `part-31.html` and
  `part-32.html` ("The letter Dalet, part 1" to "part 5") answer 200 and `/arukh/` links to them, but the live
  sitemap does not list them. The reader's own deploy published them; the site build did not run after it.
- **Fix (process):** run `build.py` in the site repository after each reader push that adds pages. **Fix (code, `openseforim-kit\src\oskit\crawl.py`):** add a
  warning "page linked on the site, `text/html`, status 200, not in the sitemap", so the weekly crawl reports it.

### 3. Duplicate titles made by the title shortener: 15 pages in 5 groups

- **Pages and evidence** (the `<title>` now, and the full title that is in `og:title`):
  - `/krochmal-moreh/part-16.html` to `part-19.html`: all four are
    `Gate 11: The inquiry of the… — Krochmal, Moreh Nevukhei ha-Zeman` (full: "Gate 11: The inquiry of the
    fathers (1)" … "(4)").
  - `/krochmal-moreh/part-23.html` to `part-26.html`: all four are `Gate 13: The source of the… — Krochmal, …`.
  - `/krochmal-moreh/part-27.html`, `part-28.html`: `Gate 14: The aggadah and the… — Krochmal, …`.
  - `/kaftor-va-ferah/part-04.html`, `part-05.html`, `part-06.html`:
    `Chapter 6 (part 4, installment… — Estori ha-Parḥi, Kaftor va-Feraḥ`.
  - `/meiri-avot-introduction/baraitot-zeraim-and-moed.html` and `baraitot-nashim-nezikin-kodashim.html`:
    `Tannaim in Baraitot… · Menaḥem ha-Meiri’s Introduction to Avot`.
  - (A sixth group, `/hyman/mt/333743.html` and `333744.html`, is the same name for two sages: "R' Eliezer ben
    Yaakov". The Hebrew of the second has "(השני)", which the cut removes.)
- **Cause:** `postbuild.py`, `process()`, the block "a long `<title>` … is cut by search engines" (about lines
  500 to 518): the page part is cut to `70 − len(suffix) − 4` characters, and the number that tells the pages
  apart is at the end.
- **Fix (code, same block):** (a) before the cut, take a closing marker off the front and put it back after the
  cut: `m = re.search(r"\s*(\((?:\d+|part \d+[^)]*|השני)\))$", front)`; cut `front[:m.start()]` to
  `room − len(marker)` and write `f"{cut}… {marker}{sep}{suffix}"` → `Gate 11: The inquiry… (1) — Krochmal, …`.
  (b) in `run()`, after all pages are processed, group the pages by their new `<title>`; for a group of 2 or more,
  write the full title back (a long unique title is better than a short one that is the same on 4 pages).
  (c) For Kaftor, the reader's own title is better as "Ch. 6.4.1: Tisha b’Av and mourning for Jerusalem" (data,
  in that reader's part titles).

### 4. Three or four style sheets block the first paint; LCP 3.9 s on a long part page (lab)

- **Evidence (trace, mobile, Slow 4G, CPU 4x):** `/weiss/part-69.html`: LCP 3,860 ms, of which 566 ms is the
  server answer and 3,294 ms is "render delay"; 4 render-blocking style sheets
  (`fonts.googleapis.com/css2?family=Noto+Serif…`, `/assets/reader.css`, `/weiss/style.css`, `/assets/os.css`);
  estimated saving 2,259 ms. `/weiss/`: LCP 2,137 ms, 3 style sheets, estimated saving 2,235 ms. `/`: LCP 2,991 ms,
  2 style sheets, estimated saving 1,044 ms (first paint). In the crawl: 2,478 pages load 3 style sheets, 385
  load 4. The HTML of `part-69.html` is 357 KB (111 KB on the wire), 3,368 elements.
- **Limit of this number:** the test browser is behind the work VPN, which served all files with HTTP/1.1. A
  visitor gets HTTP/2 from GitHub Pages, so the real times are lower. There is no field data for the site in the
  Chrome UX Report.
- **Fix (code):**
  1. `postbuild.py`, `process()`, where the Google Fonts link is added (about line 586): add, before it,
     `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`; and load the font sheet without
     blocking: `<link rel="stylesheet" href="…" media="print" onload="this.media='all'">` with a `<noscript>` copy.
     The fonts already use `display=swap`. Better, but more work: put the font files in `/assets/fonts/` and
     the `@font-face` rules in `os.css` (one host less, one request less).
  2. `openseforim-site\assets\`: join `reader.css` into `os.css` at build time (or have the kit readers link one
     file), so that a kit page has 2 sheets, not 4.
  3. `build.py`, `landing()`, the hero image (line 243): the file `/assets/home-reader.webp` is 1200 x 677 and
     94 KB, and a phone shows it at 364 x 205 (87.8 KB more than needed). Make a 600 px copy
     (`tools\make_images.py`) and write `srcset="/assets/home-reader-600.webp 600w, /assets/home-reader.webp 1200w"
     sizes="(max-width: 700px) 92vw, 560px" fetchpriority="high"`.
  4. All files have `Cache-Control: max-age=600` (GitHub Pages; it cannot be changed there).

### 5. Titles above 60 characters on 1,894 pages (55 %); the work name takes half of the room

- **Evidence:** 1,894 titles are longer than 60 characters and 197 longer than 70. Google shows about 55 to 60.
  The suffix is long: ` — Krochmal, Moreh Nevukhei ha-Zeman` is 36 characters, ` — Hyman, Toldot Tannaim
  ve-Amoraim` is 36. 13 work home titles are above 70, for example
  `Kitzur Tzitzat Novel Tzvi (קצור ציצת נובל צבי) by Jacob Sasportas: English translation` (86) and
  `Toladot: Rabbi Nathan of Rome (…) by Solomon Judah Rapoport: English translation` (97).
- **Effect:** small for ranking (the page part comes first, which is right); it lowers the click rate when the
  result shows "…".
- **Fix (code, `postbuild.py`, `process()`):** set the limit of the cut to 65 and, when the title is still too
  long, shorten the suffix to the short title only (`Moreh Nevukhei ha-Zeman`, without the author).
  **Fix (data):** a `page_title` in `work.json` for the home pages above 70 characters, for example
  `Kitzur Tzitzat Novel Tzvi by Jacob Sasportas: English translation` (65; the Hebrew title stays in the `<h1>`
  and in JSON-LD `alternateName`). This is a choice of wording, so it is left to the owner.

### 6. Structured data: the `Book` name has the author in it; part pages have only a breadcrumb

- **Evidence:** `/krochmal-moreh/`: `"@type": "Book", "name": "Naḥman Krochmal, Moreh Nevukhei ha-Zeman"`, with
  `"author": {"name": "Naḥman Krochmal"}` beside it. All 29 `Book` blocks are built the same way. The 3,437 inner
  pages have `BreadcrumbList` only. `/about/`, `/help/`, `/next/` and `/resources/` have no JSON-LD.
- **Fix (code, `postbuild.py`):**
  - `jsonld()`, first line: `"name"` = the title without the author: use the same rule as `home_title()`
    (`short_title`, or the `*Title*` part of `work["title"]`).
  - `jsonld()`: add `"image": OG_IMAGE`, `"datePublished"` (a `published` key in `work.json`, else leave out) and
    `"sameAs"` = `work["repo"]` and the DOI URL for a `Book` too (now only for `Dataset`).
  - `process()`, where `breadcrumb_jsonld()` is added: for a chapter page add a second block
    `{"@type": "Chapter", "name": <h1>, "url": url, "isPartOf": {"@type": "Book", "name": …, "url": <work home>},
    "inLanguage": [src, "en"], "position": <index in the reading order>}`.
  - `process()`, last `elif`: for the site's own pages (`slug == ""`, not the home page) add a two-item
    `BreadcrumbList` (Open Seforim › page).
- **Effect:** low. Google shows breadcrumbs today; it does not show a rich result for `Book` without a buy or
  read action.

### 7. One share image for all 3,472 pages

- **Evidence:** `og:image` is `https://openseforim.org/assets/og.png` on every page (1200 x 630, 44 KB).
- **Fix (optional; code and images):** one image for each work (`/assets/og/<slug>.png`: title, Hebrew title,
  author on the site's paper colour; `tools\make_images.py`), and in `postbuild.py` (`OG_IMAGE` in `process()`)
  use it when the file exists. No effect on ranking; a better card when a page is shared.

### 8. Links to anchors that do not exist: 15 links on 8 pages

- **Pages and one example for each:** `/even-bohan/part-08.html` (2; `#fn-322`), `/bochart/achsub.html` (2;
  `#de-r7`), `/bochart/anapha.html` (2; `#de-r4`), `/bochart/dracones.html` (2; `#de-r40`),
  `/bochart/mel-cera.html` (1; `#en-r10`), `/bochart/pethen.html` (2; `#de-r1`), `/bochart/sis.html` (2; `#de-r5`),
  `/bochart/tseboa-serpens.html` (2; `#de-r2`).
- **Fix (data):** in each reader's source, the note mark has no note text (or the note has another number).
  **Fix (code, `oskit\check.py` or `crawl.py`):** add the check "`href="#x"` with no `id="x"` on the page" to
  the pre-deploy check; it is 10 lines.

### 9. Images without `width` and `height`: 1,852 of 1,856

- **Evidence:** only the 4 images of the home page and of two work pages have the attributes. 927 `<img>` are in
  Bochart, 475 in Me'or Einayim, 424 in Lewysohn (scan strips; `loading="lazy"`).
- **Effect:** each image that loads moves the text below it. The three traced pages have no scan images, so the
  layout shift of a scan page was **not measured**.
- **Fix (code, in each of the three readers' builders):** write `width` and `height` (the crop size is known at
  build time; for the IIIF URLs it is in the URL's region and size part), or set `aspect-ratio` in the CSS.

### 10. Descriptions: 103 short, 52 long, one pair the same

- **Evidence:** 103 below 50 characters (97 Hyman machine-translated entries, whose first sentence is the whole
  description, for example "(An Amora in Eretz Yisrael in the fourth generation)." on `/hyman/mt/333184.html`
  **and** `/hyman/mt/333357.html`); 52 above 160 (42 in Bochart, which writes its own); longest 232
  (`/resources/`, 222; `/mishnat-eretz-yisrael/`, 202).
- **Fix (code, `postbuild.py`, `first_english()`):** when the first chunk is shorter than 50 characters, join the
  next chunk; and put the `<h1>` before a description that is one bracketed phrase
  (`R' Avdimi. (An Amora in Eretz Yisrael in the fourth generation). …`).

### 11. Old addresses at `EzraBrand.github.io`

- **Evidence:** these went to the right new page: `/emden-megillat-sefer/` → `/emden/`;
  `/bochart-hierozoicon/achbar.html` → `/bochart/achbar.html`;
  `/hyman-toldot-translation/mt/333184.html` → `/hyman/mt/333184.html`; `/immanuel-mahberot/` → `/immanuel/`;
  `/defus/` → `/defus/`. The page is a "Moved to openseforim.org" page with a meta refresh and a canonical link,
  not a 301 (GitHub Pages cannot send one). `https://ezrabrand.github.io/maagal-tov/part-03.html` answers 404 with
  the title "Moved" and stays there; this check did not find out if that address was ever public.
- **Fix:** none needed. Google reads a meta refresh of 0 seconds as a permanent redirect.

### 12. Small things

- **Syriac marked as Hebrew:** on the 600 Barhebraeus pages the Syriac text (in Hebrew letters) is
  `<td class="heb" lang="he">`. Correct is `lang="syr-Hebr"`. Fix in that reader's `build_site.py` (the repo is
  not cloned on this disk).
- **109 Hebrew quotations with no `lang`** on 86 pages, inside English notes (`<li>`, `<p class="en">`), for
  example `/even-bohan/part-05.html`. `postbuild.py` adds `lang` only to elements with `dir="rtl"` or
  `class="he"`. Low effect.
- **Accessibility on a contents page (`/weiss/`, Lighthouse 93):** heading order (`h3` "BOOK ONE" with no `h2`
  before it, `nav.os-toc`), no `<main>` landmark, and 6 links in `details.toc-extra` that are 17 px high (the
  limit is 24 px). Fix in `oskit\toc.py` / `oslib.index_page()` and `assets\reader.css`
  (`.toc-extra li a {display: inline-block; padding: 4px 0}`).
- **`og:locale`** is on no page. Add `og:locale` = `en_US` in the `og` dictionary of `process()`. Low effect.
- **`crawl.yml` installs the kit at `v0.5.0`.** A new check in the kit reaches the weekly crawl only when this pin
  moves.
- **`indexnow.yml`:** the scheduled run is set for 04:30 UTC; GitHub started it at 15:31 UTC on 16-Dec-2026 and
  at 11:08 UTC on 17-Dec-2026. This is GitHub's queue, not a fault.

## 3. Fixes applied in this check (data only)

1. **`openseforim/hyman`, `r-abba-stam.html` and `r-yohanan.html`** (hand-written pages; commit `dda892ae`,
   marked `[head-only]`, pushed). The title was the bare name ("R' Abba (stam)", 14 characters) and both pages
   had the link row as the description ("Hebrew original on Wikisource · All entries · GitHub repository").
   Now: "R' Abba (stam) — Hyman, Toldot Tannaim ve-Amoraim", and a description from each page's own summary
   (136 and 124 characters), outside the `os:seo` block so that a later `postbuild` run keeps it.
2. **GitHub repositories `openseforim/krochmal-moreh` and `openseforim/tzitzat-novel-tzvi`:** both had no
   "Website" link and no description (the other 28 reader repositories have both). Set to the reader's URL and a
   one-line description. The repository page ranks for the book's name, so it must point to the reader.

Nothing else was changed. `postbuild.py`, `oslib.py` and `build.py` were only read.

## 4. Fixes for the code session (short list)

| # | File, function | Change |
|---|---|---|
| C1 | `openseforim-site\build.py`, `sitemap()` (the `robots.txt` write) | add `Disallow: /downloads/*/chapters/` |
| C2 | `openseforim-kit\src\oskit\postbuild.py`, `foot_html()` ("This chapter" links) | add `rel="nofollow"` |
| C3 | `build.py`, `lastmod()` / `sitemap()` | date of a CI-built page from its source files, not the reader's last commit |
| C4 | `oskit\crawl.py` | warning for a linked HTML page that is not in the sitemap; error for `#anchor` with no `id` |
| C5 | `postbuild.py`, `process()`, title cut | keep a closing "(1)", "(part 2)", "(השני)"; in `run()`, put the full title back when two pages get the same short title |
| C6 | `postbuild.py`, `process()`, Google Fonts link | `preconnect` to `fonts.gstatic.com`; load the sheet without blocking, or host the fonts |
| C7 | `build.py`, `landing()`, hero image | 600 px copy, `srcset`, `sizes`, `fetchpriority="high"` |
| C8 | `postbuild.py`, `jsonld()` | `name` without the author; `image`, `sameAs`; a `Chapter` block on part pages; breadcrumb on the 4 site pages |
| C9 | `postbuild.py`, `first_english()` | join the next chunk when the first is below 50 characters |
| C10 | `postbuild.py`, `process()`, title cut | limit 65; drop the author from the suffix when the title is still too long |
| C11 | `postbuild.py`, `process()` | `og:locale`; optional image for each work |
| C12 | `oskit\toc.py`, `assets\reader.css` | `<main>`, heading order, 24 px link height in `details.toc-extra` |

## 5. For the owner

- **Run the site build** so that the 5 new *Arukh* pages (letter Dalet) get into the sitemap (the site checkout
  had changed files of another session on 18-Dec-2026, so this check did not run it).
- **Google Search Console and Bing Webmaster Tools were not open to this check.** Look at:
  1. Pages → "Why pages aren't indexed": the counts of "Crawled – currently not indexed", "Discovered – currently
     not indexed" and "Duplicate without user-selected canonical" (finding 1), and which sections they are in
     (the 1,890 Hyman machine-translated pages are 54 % of the sitemap).
  2. Sitemaps: that `sitemap.xml` is read, and the "discovered pages" number (should be 3,472 or more).
  3. Settings → Crawl stats: requests by file type (how many go to `.txt` and `.xml`), and the response time.
  4. Performance: the queries with many impressions and a low position, and if the result for a book's name is
     the reader page or the GitHub repository.
  5. Core Web Vitals (mobile): real LCP and layout shift, to weigh finding 4 and finding 9.
  6. Enhancements: Breadcrumbs and Datasets (the "creator" fix of 15-Dec-2026: press "Validate fix").
  7. Bing Webmaster Tools: import the site from Search Console; look at IndexNow → submitted URLs.
- Decide the wording of shorter home titles (finding 5).

## 6. Not checked, and why

- **Search Console, Bing Webmaster, the Google index, backlinks:** need the owner's sign-in.
- **The Lighthouse performance score:** the tool here gives accessibility, best practices and SEO only. The
  performance numbers are from a trace of one load of each page, behind the VPN (HTTP/1.1), so they are a lab
  upper limit.
- **The 1,301 scan images on the libraries' hosts** (Munich, Frankfurt): status and weight not fetched (other
  origin; a crawl of them would load the libraries' servers).
- **Layout shift on a page with scan images** (Bochart, Lewysohn, Me'or Einayim): not traced.
- **External links** (to Sefaria, Wikisource, archive.org): not checked.
- **Anchors on other pages** (`part-03.html#n12`): only anchors on the same page were checked.
- **`http://` to `https://` as a server redirect:** the browser ended on `https://`; the GitHub Pages setting
  "Enforce HTTPS" is on (read from the API), but the 301 itself was not read.
- **The content of the download files** against the page text: the duplicate finding rests on how
  `tools\export.py` makes them, and on the file counts, not on a text comparison.
- **Pages that are on the site but that no crawled page links to** (a file in a reader's Pages folder with no
  link): cannot be found from the outside. `oskit.crawl` in CI has the same limit; a listing of each repository's
  built folder against the sitemap would find them.
