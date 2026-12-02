# SEO audit of https://openseforim.org/, 02-Dec-2026

## Applied 02-Dec-2026 (owner's OK: "apply the title, description and JSON-LD fixes, and whatever else makes sense")

- **Item 3:** landing title `Open Seforim: Hebrew and Judaica classics in English translation`, longer description
  (`build.py`).
- **Item 4:** `tools/postbuild.py` writes the title of each work's home page from `work.json`: book name, Hebrew
  title, author, "English translation" (or "Latin/German text and English translation"; "Syriac text" for
  Barhebraeus). New `work.json` keys: `source_lang` (default `he`; set to `la`, `de`, `de`, `syr` for Bochart,
  Lewysohn, Löw, Barhebraeus) and an optional `page_title` that overrides the made title.
- **Item 5:** Hyman MT pages: the description is the entry's own first English paragraph
  (`hyman-mt-test/build_site.py`, local repo, no remote), and the title is cut at about 60 characters.
- **Item 6:** empty description tags are removed (Lewysohn and Löw abbreviations had an empty tag before the
  generated one); a description the build gave to 3 or more pages is replaced by the page's own, with the h1 in
  front (Bochart concordance pages); inline tags (`<i>`, `<a>`...) and line breaks in the HTML source no longer cut
  a sentence in the description extractor (Taḥkemoni background).
- **Item 8:** `Book` JSON-LD has `alternateName` (Hebrew title), `inLanguage`, `translationOfWork` and `translator`;
  every inner page of a work has a `BreadcrumbList`.
- **Also:** the early theme script now comes after `<meta charset>`, so the charset is in the first 1,024 bytes
  (before, it came after about 1.1 KB of script).
- **Item 2 (partly):** "Read it online" link under the heading of the READMEs of Emden, Iggerot Kena'ot (its
  "in preparation" line fixed), Bochart, Lewysohn, Löw, Barhebraeus, Defus; the last four had the repo slug as
  heading, now the book title. Hyman's README not changed (it holds the build's status block).
- **Later the same day:** the duplicate Weiss title is fixed (the volume is added when two parts share a title).
  `postbuild.py` now gives one `<head>` layout for a fresh build and a re-run, so builds no longer change every page
  in git. Left-over uncommitted files in the repos were committed or ignored (Weiss review backups and crops).
- **Not done:** item 1 (Search Console, Bing Webmaster Tools: needs the owner's sign-in; IndexNow needs an HTTP call
  from the build, which the laptop's policy blocks: a GitHub Action could do it), item 7 (long titles), item 9,
  item 10.
- Commits (all `[head-only]`, so the sitemap dates do not move): site c4c5b16; weiss 382b8d0, emden 6f85027,
  iggerot-kenaot 769aaf3, meor-einayim 9dfb1c1, tahkemoni fbf997c, immanuel 3ccf1e6, frankel-mevo 16b6d46,
  frankel-darkhe b88a906, bochart f156b34, lewysohn 417604e, loew 3365649, barhebraeus 7b68433, defus 3e67854,
  maagal-tov 7ea3669, hyman f82f469c, hyman-mt-test eb39689 (local).

## The audit

Read-only audit. Nothing was changed or pushed.

Method: a same-origin crawl of all 2,972 URLs in `sitemap.xml` from the built-in browser (status, title, meta
description, canonical, H1, `lang`, robots meta, JSON-LD, viewport, image alt, page size), manual checks of redirects
and the 404 page, `site:` and topic searches on DuckDuckGo (Bing index), and a read of `tools/postbuild.py` and
`build.py`.

Not checked: the Google index (google.com blocks automated searches), Search Console data (needs the owner's
sign-in), Core Web Vitals field data, and backlinks.

## What is good

- **All 2,972 sitemap URLs return 200.** No redirect chains, no `noindex`.
- **Canonical:** on every page, and always the page's own URL.
- **One H1** on every page. `lang` and viewport on every page. No image without `alt`.
- `robots.txt` allows all and names the sitemap. Sitemap `lastmod` comes from git dates.
- **Host redirects:** `http://`, `www.` and `openseforim.com/<path>` all go to `https://openseforim.org/<path>`.
  Old `ezrabrand.github.io/<repo>/` URLs go to the new page (instant meta refresh plus canonical: Google treats this
  as a permanent redirect).
- **404:** a missing page returns HTTP 404 with a useful page.
- Open Graph and Twitter tags, Google Scholar `citation_*` tags with DOIs, `Book` JSON-LD on each work's home page.
- Speed: home page TTFB 365 ms, first paint 0.9 s. Largest page 697 KB (`/lewysohn/mammals.html`); only 3 pages are
  above 500 KB.

## Findings, by priority

### High

1. **Almost nothing is indexed yet.** A `site:openseforim.org` search on DuckDuckGo (Bing index) gives 3 pages: the
   home page, `/lewysohn/mammals.html` and `/hyman/mt/`. The domain is 10 days old, so this is expected, but submission
   speeds it up.
   - Google Search Console: Domain property, submit `sitemap.xml` (if not done yet).
   - Bing Webmaster Tools: import the site from Search Console (one click). Bing also feeds DuckDuckGo and others.
   - IndexNow: put a key file in the site root and have `build.py` send the changed URLs after each build. Bing and
     Yandex then crawl new parts within hours.

2. **GitHub repositories outrank the site.** For "Dor Dor ve-Dorshav English translation", result 1 is
   `github.com/openseforim/weiss`; the reader itself is not in the top 10. For "Megillat Sefer Emden English
   translation", the site home page shows at no. 6, not `/emden/`.
   - Put a large "Read it here: https://openseforim.org/<slug>/" line at the top of each README (above the badges).
   - Check that each repo's "Website" field is the reader URL.
   - Update older posts on ezrabrand.com that link to `ezrabrand.github.io/...` so they link to `openseforim.org`
     directly. A redirect passes signal, but a direct link is better and is the strongest backlink the site has.

3. **The home page title is only "Open Seforim"** (12 characters, no search terms). Suggestion:
   `Open Seforim: Hebrew and Judaica classics in English translation`. The H1 can stay.

4. **Work home titles do not contain "translation" or the Hebrew title.** Example: `Weiss, Dor Dor ve-Dorshav: Hebrew
   and English`. People search "<title> English translation", and Hebrew users search the Hebrew title. Suggestion:
   `Dor Dor ve-Dorshav (דור דור ודורשיו) by I. H. Weiss: English translation`. Same pattern for the other 15 works.

5. **Hyman machine-translation pages are 64 % of the sitemap** (1,893 of 2,972), about 280 words each, with
   template descriptions ("Hyman on Agra: English machine translation and Hebrew."). Google can treat many short,
   templated, machine-translated pages as low value, and this can lower how it rates the whole site.
   - Make the description the first sentence of the entry's English (who the sage was, generation, where).
   - 19 pairs of entries share a description (two sages with one name, for example two "R' Zeira" pages). Add the
     generation or the Hebrew to the title and description to tell them apart.
   - After 4–6 weeks, look at Search Console "Crawled – currently not indexed". If most Hyman pages are there, think
     about `noindex` on the shortest entries, so that crawl goes to the human-checked works.

### Medium

6. **Meta descriptions.**
   - Missing on 2 pages: `/lewysohn/abbreviations.html`, `/loew/abbreviations.html`.
   - 26 Bochart pages share one description (the work summary): `abbreviations.html` and the 22 concordance pages
     `hebrew-<letter>.html` and others. Give each its own, for example "Bochart's Hebrew words that begin with
     alef, with the chapters where they are discussed".
   - `/tahkemoni/background.html` has the description ": the author, the form, the world of the book, and the
     editions". The text before the `<i>` in the source line was lost. The fault is in the description extractor
     (`tools/postbuild.py`, function near line 68), so other pages with a name in italics at the start of the first
     paragraph can have the same fault.

7. **Long titles.** 1,438 titles are longer than 65 characters; Google cuts or rewrites them. The order (page first,
   work last) is correct, so this is low risk. Shorten the worst ones: Weiss chapter titles that list a dozen sages
   (up to 235 characters) and Hyman titles that repeat a long English name and the Hebrew (up to 206).
   One duplicate title: `/weiss/part-57.html` and `/weiss/part-117.html` are both "Index of the Contents of the
   Work"; add the volume number.

8. **Structured data is only on the home page of each work.**
   - In the `Book` JSON-LD (`jsonld()` in `tools/postbuild.py`): add `inLanguage` (`["he","en"]` etc.),
     `alternateName` (the Hebrew title), and `translationOfWork` (the original, with its date and author), so Google
     knows that this is a translation.
   - On chapter pages: `BreadcrumbList` (Open Seforim › work › chapter) and a `Chapter` (or `CreativeWork`) with
     `isPartOf` pointing to the work. Breadcrumbs then show in results instead of the bare URL.

9. **Barhebraeus: 600 pages** of OCR Syriac with Hebrew-letter transliteration and no English, with titles like
   "Barhebraeus, Chronography, p. 100". Few searches will land on these. If the page has a running head (a reign or
   a year), put it in the title.

### Low

10. **Outside links.** The site has few backlinks so far. Natural places: the Seforim Blog, the Bekiut site, Sefaria
    (source sheets or its "related" links), AJS and H-Judaic lists, and the Zenodo records (they already link back).
    Do not add the site to Wikipedia articles yourself (conflict of interest); propose it on the talk page instead.
11. No `hreflang` is needed: each page is one page with both languages, not two language versions.

## Suggested order of work

1. Search Console + Bing Webmaster Tools + sitemap submission (owner, 15 minutes).
2. Titles for the home page and the 16 work home pages; README top links (one build).
3. Description fixes (items 5, 6) and JSON-LD additions (item 8) in `postbuild.py`, then one `build_all.py` run.
4. IndexNow in `build.py`.
5. In about 6 weeks: read the Search Console coverage report and decide on the Hyman pages.
