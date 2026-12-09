# Open Seforim: hygiene and consistency audit, 09-Dec-2026

Scope: the 19 works in `works.json`, their local clones, and the shared assets in `openseforim-site\assets\`.
Method: a script read one reading page, the style sheet, the scripts and the build scripts of each work; the
live pages were then checked in a browser. Not checked: outside links (for example the 143 links to
`ezrabrand.github.io/talmud-zoology-factcheck/`), page speed, accessibility.

## 1. The header fault (done)

| Fault | Cause | State |
|---|---|---|
| Text out of the window on the left, scan panel open | The margin rule (Bible verses, notes) did not count the width of the scan panel | Fixed, commit `7b43458` |
| Chapter header moved left, text did not | The header rule had no condition; the text rule applies only to `.blk .row` readers | Fixed, commit `bd2b92c` |

The second fault was possible in 9 readers: `even-bohan`, `frankel-mevo`, `frankel-darkhe`, `glikl`, `weiss`,
`maagal-tov`, `iggerot-kenaot`, `mishnat-eretz-yisrael`, `meiri-avot-introduction`. Each has `header.chapter`
and rows that are not in `.blk`. The early script in `<head>` sets `data-os-width` and `data-os-mv` on every page
of every work, so a choice made in Immanuel, Taḥkemoni or Me'or Einayim moved the header in these 9 readers.

Check on the live site, one page of each of 17 works: the header rule and the text rule now match the same pages
(Immanuel, Taḥkemoni, Me'or Einayim) and no other page.

## 2. Address stamps of the shared files (done)

Before this audit every page pointed to `os.css?v=948cd6cc`, and to three different `os.js` stamps (`9500d557`,
`b4b75d29`, `2729366d`). None was the current file. A browser then keeps the old file for some minutes after a
change. `tools\restamp.py` was run on 09-Dec-2026: 19 works, 3,152 pages, all pushed. The diff was checked in
six clones: only the `?v=` values changed.

**Changed later on 09-Dec-2026: the stamps of the shared files are gone.** GitHub Pages lets a browser keep every
file for 10 minutes (`Cache-Control: max-age=600`), the pages too, so a stamp helped only on a reload and cost a push
to 19 repositories for each shared change. Now the pages link `/assets/os.css`, `/assets/reader.css` and
`/assets/os.js` with no `?v=`, and `os.js` has a function `freshen`: 1.5 seconds after the page is shown it compares
the browser's copy of each shared file with the server's copy. A changed style sheet is put in again at once; a
changed script (`os.js`, `os-scan.js`, `os-verses.js`) is new from the next page. A shared change is one push to
`openseforim-site`. A work's own `style.css` and `app.js` keep their stamps (they are in the same repository as the
pages). `tools\restamp.py` is needed only after a change of `tools\postbuild.py` that must reach the built pages.

Test of `freshen`: on a local page, with the browser's copy of `os.css` replaced by an old text, the style sheet was
put in again and `reader.css` (not changed) was left. Not tested: a real change on the live site; the next shared
change is the first real case.

## 3. The readers are four families

| Family | Works | Page structure | Local files |
|---|---|---|---|
| A. Line-aligned | immanuel, tahkemoni, meor-einayim | `header.chapter` + `main` > `section.blk` > `.row` | `style.css`; meor-einayim also `app.js` (theme select, 10 lines) |
| B. Prose rows | even-bohan, frankel-mevo, frankel-darkhe, glikl, weiss, maagal-tov, iggerot-kenaot, mishnat-eretz-yisrael, meiri-avot-introduction | `header.chapter` + `main` (6 of 9 with class `prose`) > `.row` | `style.css` |
| C. Realia | bochart, lewysohn, loew | `header.site` + `main.doc` > `.row` | `style.css`, `app.js` |
| D. Single | emden (no `header`, no `main`, own `.bar`, own `search.js`), hyman (inline style, no build script in the clone), barhebraeus (inline style), defus (own palette) | each its own | emden: `style.css`, `app.js`, `search.js` |

## 4. Findings, by value

### 4.1 One style sheet for family B (high value, low risk)

**Done 09-Dec-2026:** `assets\reader.css` holds the shared rules. even-bohan, frankel-mevo, frankel-darkhe and glikl
have no local `style.css` now; weiss, maagal-tov, iggerot-kenaot, mishnat-eretz-yisrael and
meiri-avot-introduction keep a short one (5 to 30 lines). Check: 56 computed style properties of every element,
at 1400 px and 600 px, old sheet against new sheets, on 6 to 38 pages of each reader: no difference. Not in the
check: hover and target states, the dark palette, print (the rules for these were not changed).

- Four works have the same `style.css`, byte for byte: even-bohan, frankel-mevo, frankel-darkhe, glikl.
- All 9 works of family B share 62 rules. Each adds 13 to 27 rules of its own.
- 61 rules are in 10 or more of the 16 style sheets (families A and B together).
- Proposal: move the shared rules to `assets\reader.css` (or into `os.css`), and keep in each work only a short
  `style.css` with its own rules. A fix such as the header fault is then made in one place, and a new reader
  starts with no copied sheet.

### 4.2 One build library (high value, medium risk)

Each work has its own copy of the build script. The same function names occur in many copies, with different
bodies:

| Function | Works | Different bodies |
|---|---|---|
| `toc_html` | 10 | 8 |
| `fmt_en` | 10 | 9 |
| `page_label` | 9 | 5 |
| `index_page` | 9 | 6 |
| `work_json` | 8 | 5 |
| `_os_postbuild` | 7 | 7 |
| `read_blocks` | 7 | 2 |
| `background_page` | 6 | 3 |
| `fmt_he` | 6 | 3 |
| `part_page` | 6 | 6 |
| `seg_hash`, `seg_rows`, `hyphen` | 3–4 | 1 (identical copies) |

In even-bohan, frankel-mevo, frankel-darkhe and glikl every function name is one that 3 or more works have.
Proposal: a shared module `openseforim-site\tools\oslib.py` (the readers already import the post-build pass
from that folder) with `fmt_en`, `fmt_he`, `toc_html`, `page_label`, `index_page`, `work_json`, `read_blocks`,
`seg_*`, and one `_os_postbuild`. Start with family B, one work at a time, and compare the built pages before and
after (the output must be the same). Seven different bodies of `_os_postbuild` is the first thing to make one.

### 4.3 One page structure (medium value)

- `main` has class `prose` in 6 works of family B and no class in 3 (iggerot-kenaot, mishnat-eretz-yisrael,
  meiri-avot-introduction).
- Row classes differ: `row head` (weiss, maagal-tov, frankel-*), `row hd` (mishnat-eretz-yisrael), `row q`
  (bochart), `row note` (lewysohn).
- Page markers have three class names: `scanlink` (10 works), `pg` (family C), `pb` (meor-einayim). `os-scan.js`
  must know all three.
- emden has no `<main>` and no `<header>`, so it has no landmarks. The "Skip to text" link of `os.js` needs a
  main element; its behaviour on the emden pages was not tested.
- Proposal: write the structure down in `NEW_READER.md` as the contract (`header.chapter`, `main.prose`,
  `.row`, `.row.head`, `a.scanlink`) and move the works to it when they are next built.

### 4.4 Shared scripts (medium value)

- The early `<head>` script sets `data-os-width` and `data-os-mv` on all pages, but the Display panel shows these
  options only in family A. Set them only where `.blk .row` exists, or let the CSS be the only guard (it is now).
  `data-os-cols` and `data-os-mn` are set late by `os.js`, so a page of family A can change its layout after load.
- `os-scan.js` and `os-verses.js` are loaded with no `?v=` stamp. Let `os.js` add its own stamp to them.
- The margin widths are in two places: the media queries of `os.css` (1500, 1240, and now 2200, 1940) and
  `marginFits` in `os.js`. A CSS variable or a container query on `body` gives one source.
- meor-einayim `app.js` writes `os-theme` itself; `os.js` does this for all other works. Remove the local file.
- emden has its own `search.js`; the other works use the site search ("Search this work").

### 4.5 Housekeeping (low value, quick)

| Item | Where |
|---|---|
| Changed files not committed | meiri-avot-introduction: `.zenodo.json`, `CITATION.cff`, `HANDOFF.md` (new). weiss: `.zenodo.json` (longer description). mishnat-eretz-yisrael: `CITATION.cff`. frankel-mevo: `HANDOFF-antigravity-pilot.md`, `data\work\` (new). openseforim-site: `ux-review\` (new) |
| Page with no description, viewport, icon or shared script | `meiri-avot-introduction\docs\pilot.html` |
| No post-build pass in the clone | hyman (no build script in the clone at all), defus |
| Old address | hyman `index.html`: 1 link to `ezrabrand.github.io/abba-to-zebedee/` and 1 to `ezrabrand.github.io/talmud-zoology-factcheck/`. bochart, lewysohn: 142 links to the second address. These two projects are not on openseforim.org, so the links can be correct; they were not opened |
| Fonts | family C asks for `Noto Serif Hebrew` with no weights; the other works ask for `wght@400;600` |
| The word "draft" | 5 hits, all inside translated text: no change needed |

Good state: all pages of all works (but `pilot.html`) have canonical link, description, Open Graph title,
viewport, charset first, icon, JSON-LD and the shared files. No clone had commits that were not pushed.

## 5. Done after the audit (09-Dec-2026)

- **Style check tool:** `tools\style-check.html`. Start `py -3.13 tools\serve_all.py 8767` and open
  `http://localhost:8767/tools/style-check.html`. It checks the layout rules of each page in 8 display states
  (margin, narrow columns, one text, scan panel, and their combinations) and lists each computed style that differs
  from the live site. Test: with the old header rule put back in `os.css`, it reported the fault on the Even Boḥan
  pages ("header left 43, text left 211"). First run, 15 works: no broken layout rule (the run was stopped before
lewysohn, loew, barhebraeus and defus, which have no chapter header, so the layout rules do not apply to them).
- **Background link:** the link on a work's home page now has the title of the page it opens: "Background for the
  reader →" (even-bohan, maagal-tov, tahkemoni) or "Introduction →" (emden, meor-einayim, weiss).
- **Display note:** when the scan panel hides the margin, the Display panel says so.
- **Correction to 4.2:** the 7 bodies of `_os_postbuild` differ only in the slug and the path; each is 8 lines that
  call the one shared `tools\postbuild.py`. There is nothing to gain there. The real copies are `fmt_en`,
  `toc_html`, `page_label`, `index_page` and `work_json`.

- **Build library, first step:** `tools\oslib.py` holds the code that was the same in several build scripts: the
  page head, `read_blocks`, `split_spec`, the sentence-alignment helpers, `italics`, `page_label`, `fmt_he`, the
  flat contents list, the home page, the background page, `work.json`, and the call of the post-build pass.

  | Reader | `build_site.py` before | after | Uses from the library |
  |---|---|---|---|
  | even-bohan | 323 lines | 228 | all of the above |
  | frankel-darkhe | 321 | 226 | all of the above |
  | frankel-mevo | 279 | 199 | all but the alignment helpers and `italics` (it has none) |
  | glikl | 285 | 216 | head, `read_blocks`, `page_label`, `fmt_he`, home, background, `work.json`, post-build (its contents list has books) |
  | weiss | 369 | 331 | head, `read_blocks`, alignment helpers, post-build |

  Check: each reader was built before the change (the build gave the committed pages, no difference) and after
  it: no file in `docs\` changed in any of the five. The helper scripts that import `build_site` (`f_assemble.py`,
  `seg_align.py`, `remap_refine.py`) still find the same names.
  Still in each reader, because it differs from work to work: `parse_pages`, `fmt_en`, `part_page`.
- **Build library, second step:** maagal-tov (head, `read_blocks`, the alignment helpers of `build_full.py`,
  `work.json`, post-build; 45 lines less), iggerot-kenaot and mishnat-eretz-yisrael (head, `work.json`, post-build;
  19 lines less each), meiri-avot-introduction (`work.json` and post-build only: its page head is its own, with no
  web fonts). Same check: build before, build after, no file outside `scripts\` changed. The gain is small here:
  these four scripts are of another line of code, and what is left in them (`fmt_en`, the page functions, the
  indexes of Ma'agal Tov) is the work's own.
  Not moved: families A, C and D.

## 6. Where the scans come from

| Source | Works | Notes |
|---|---|---|
| Full page images in the work's own repository (`docs\scans\`, attribute `data-scan-img`); the mark links to the library | weiss (1,402 files, 135 MB), frankel-darkhe (347, 70 MB), glikl (356, 49 MB), maagal-tov (72, 13 MB), frankel-mevo (57, 7 MB), meiri-avot-introduction (36, 5 MB), even-bohan (23, 3 MB) | The marks link to Daat PDF, HathiTrust, NLI, Potsdam, RSL and archive.org. `os-scan.js` can build an image address only for MDZ, UB Frankfurt and archive.org, so the other libraries need a local copy (not checked: whether each of them has an image service) |
| Small thumbnails in the repository; the panel image comes from the library | meor-einayim (416 thumbnails, 4 MB; panel from archive.org) | |
| Full page images in the repository (1,094 px wide), shown until 09-Dec-2026 in a scan column of the reader's own | emden (226 files, 8 MB; the mark links to HebrewBooks) | Corrected: these are full pages, not thumbnails. Since 09-Dec-2026 the shared Scan panel shows them (see section 8) |
| Loaded from the library at reading time (IIIF or archive.org), nothing in the repository | bochart (MDZ Munich), lewysohn and loew (UB Frankfurt), iggerot-kenaot and barhebraeus (archive.org) | Depends on the library server; no storage cost |
| No scans | immanuel, tahkemoni, mishnat-eretz-yisrael, hyman | The Hebrew text is from Ben-Yehuda, Sefaria or Wikisource, not from a scan |

Points to decide:

- Three attribute names for the same thing (`data-scan-img`; `div.scans` thumbnails; an address built from the
  link). One rule, "each page mark has `data-scan-img`", makes `os-scan.js` simpler and removes the guess from the link.
- weiss and frankel-darkhe carry 205 MB of images in Git. GitHub Pages has a soft limit of 1 GB for a site and for a
  repository. A separate `scans` repository (or the D: drive folder published as one) keeps the text repositories small.
- emden: done, see section 8 (the first survey was wrong: the full images were there).

## 7. Proposed order

1. Shared `reader.css` for family B (4.1), with a before/after screenshot of one page per work.
2. One `_os_postbuild`, then `oslib.py` for family B (4.2).
3. The small script items of 4.4 and the housekeeping of 4.5.
4. The structure contract in `NEW_READER.md` (4.3); families C and D stay as they are until they are rebuilt.

## 8. Design items (09-Dec-2026, after the build library)

| Item | Finding | Action |
|---|---|---|
| Display options that follow the reader into works where the panel does not show them | Test of one reading page in each of the 19 works, at 1,536 px: each option (Text, Columns, margin for verses, margin for notes, References) was set on the page, and the positions of the header, the main block and the first rows were compared with the page without it. An option changes the layout only in immanuel, tahkemoni and meor-einayim, and there the panel shows all five controls. No work has an option with an effect and no control. The header fix of this morning (section 1) had closed the last such case | None needed. The rule is now written in `NEW_READER.md` (section 6, the structure table) |
| emden: scan | The reader had a scan column of its own (a check box "Scan", a third column 475 px wide at a 1,536 px window, its own storage key). The images are full pages | Moved to the shared Scan panel: the page mark has `data-scan-img` and `data-scan-label`; the own check box, column, script block and style rules are removed. The image is now 603 px wide at the same window and follows the page that is read. On a phone the shared panel is off, as in all works: the link to HebrewBooks stays, the inline image under the text is gone |
| One page structure | Families C and D have other structures (`header.site` + `main.doc`; emden with no `main`). A rebuild of their pages changes every page of three long works for no visible gain | Not rebuilt. The contract is a table in `NEW_READER.md`: which element a shared function needs. A reader gets the function if it has the element |
| Scans in Git | weiss: 1,402 PNG files with a palette, 900 px wide, 135 MB (about 96 KB each), pack 203 MB. frankel-darkhe: 347 JPEG, 900 px, 70 MB. glikl: 356 JPEG, 49 MB. The largest repository (weiss) is at about a fifth of the 1 GB soft limit of GitHub Pages | No move. The images are already at reading size. Rule for a new work: 900 px wide; if the library has an image server (IIIF, archive.org), load from it and keep nothing in Git; open the question again when a repository comes near 500 MB |

## 9. Scan on a phone (09-Dec-2026)

- In a window narrower than 1,000 px there is no scan panel. Now a tap on a page marker opens the scan over the page
  (`os-scan.js`, class `os-scanview`): the image at the width of the window, a tap on it for a larger image that
  scrolls, buttons for the page before and after, the link "Library viewer", and a close button. The Back button of
  the phone closes it.
- It works for every work that has the scan panel: the works with images in their repository, and the works that
  load from a library (tested: lewysohn, loew, iggerot-kenaot).
- Test at 375 px, local: emden, weiss, glikl, even-bohan, maagal-tov (1885 parts), meiri, both Frankel readers,
  lewysohn, loew, iggerot-kenaot: the view opens, the image loads, zoom, next page and close work, the address of
  the page does not change. Live: glikl.
- First real test of the loader of section 2: a page that had the old `os.css` in the browser's cache changed to the
  new sheet by itself about 2 seconds after the load. Limit seen: a script is not changed in the open page. With the
  old `os-scan.js` in the cache (at most 10 minutes after a deploy), a tap still opens the library, as before.
