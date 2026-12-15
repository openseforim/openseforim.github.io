# SEO audit of https://openseforim.org/, 15-Dec-2026

Follow-up to `SEO-AUDIT-02-Dec-2026.md`. Started by a Search Console report: Datasets, "Missing field
'creator'" on `/defus/` (first detected 15-Dec-2026).

Method: a same-origin crawl of all 3,379 sitemap URLs from the browser (status, title, description, canonical,
robots meta, H1, `lang`, og:image, JSON-LD parse and types, image `alt`, size, word count;
`logs/seo_crawl_15-Dec-2026.js`, result in `logs/seo_crawl_15-Dec-2026.json`), and Lighthouse (mobile) on the home page.
Not checked: Search Console data beyond the one report (needs the owner's sign-in), the Google index, backlinks.

## Fixed and pushed 15-Dec-2026

1. **Dataset `creator`** (the Search Console issue). `jsonld()` in `tools/postbuild.py` now gives a `Dataset`
   `creator` (Ezra Brand, with URL), `identifier` (DOI URL), `sameAs` (repo), and, from new `work.json` keys,
   `keywords`, `temporalCoverage` (`temporal_coverage`) and `distribution` (`data_download`: `data/editions.json`).
   Defus `work.json` has these keys, and a `page_title` (the old title was "Defus Print Index").
   **Owner:** press "Validate fix" in Search Console.
2. **Work home titles with a double space and no language** ("…by Leone Modena:  text and English translation"):
   9 works give `source_lang` as a name ("Hebrew", "Hebrew and Aramaic", "German"), and the title code wanted a code.
   `src_lang()` now maps both; Hebrew works get "English translation", Zunz "German text and English translation".
   The JSON-LD `inLanguage` is now a code too.
3. **Author twice in the Meiri title** ("Menaḥem ha-Meiri, Introduction to Avot … by Menaḥem ha-Meiri"): with no
   `short_title`, the title is now the `*Title*` part of `work.json` `title`.
4. **Redirect page in the sitemap** (`/meiri-avot-introduction/pilot.html`, a meta refresh with no H1): removed;
   `build.py` now leaves meta-refresh pages out of the sitemap.
5. **One description on many pages**: 24 Mishnat Eretz Yisrael tractate pages, 16 Immanuel maḥberot, and the
   Migdal Oz, Iggerot Kena'ot and Frankel Darkhe pages got a layout or credit line ("203 rows of verse. One row
   is…"). The description extractor now passes over any English text that 3 or more pages of the work repeat
   (numbers ignored), and margin marks inside a paragraph (row number, scan page, Sefaria link, ⚠). Each page now
   has a description from its own text.

All readers on disk were run through `postbuild.py` again (this also gave them the `referrer` tag of commit
8a2f62d, which most had not had yet). Commits are `[head-only]`, so sitemap dates do not move.

## Still open

- **Kaftor va-Feraḥ** (`/kaftor-va-ferah/`): its home title still has the double space. The local clone is
  19 commits behind and has uncommitted `scripts/cite.py` and `scripts/mt_refs.py` (also in `ari-nohem` and
  `frankel-darkhe`), so it was not touched. The next build of that reader fixes it by itself.
- **Duplicate titles**, small: 3 Kaftor parts ("Chapter 6 (part 4, installment…"), 2 Meiri baraita pages, 2 Hyman
  entries for R' Eliezer ben Yaakov (333743, 333744). Add the part or a distinguishing word.
- **Long titles**: 199 above 70 characters (was 1,438 above 65 on 02-Dec-2026). Low risk.
- **Short Hyman descriptions**: 103 entries under 50 characters; they are the whole first sentence of a short entry.
- **CLS 0.114** on the home page in a Lighthouse mobile run (limit 0.1). A second throttled run recorded no layout
  shift, so it may be font loading; check with field data in Search Console (Core Web Vitals) before work on it.
- IndexNow is done (correction, same day): `.github/workflows/indexnow.yml` (03-Dec-2026) sends the changed
  sitemap URLs on each push and daily; its last 6 runs succeeded.
- From 02-Dec-2026, still open: Bing Webmaster Tools (import from Search Console),
  README "Read it here" lines in the newer readers, and the Hyman machine-translation pages (56 % of the sitemap):
  look at "Crawled – currently not indexed" in Search Console.

## What is good

- 3,377 of 3,379 URLs gave 200 (the 2 others gave a passing 503 from GitHub Pages and 200 on a second fetch).
- Every page but the redirect has a title, description, self canonical, one H1, `lang`, og:image; no `noindex`;
  no image without `alt`; JSON-LD parses on every page (`BreadcrumbList` on inner pages, `Book` on work homes,
  `WebSite` on the home page, `Dataset` on Defus).
- Lighthouse mobile on the home page: SEO 100, Accessibility 100, Best Practices 100.
