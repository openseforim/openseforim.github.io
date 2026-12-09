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

Rule for the future: after each change of `assets\os.css`, `os.js`, run `py -3.13 tools\restamp.py`.
`os-scan.js` and `os-verses.js` are loaded by `os.js` with no stamp (see 4.4).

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

## 5. Proposed order

1. Shared `reader.css` for family B (4.1), with a before/after screenshot of one page per work.
2. One `_os_postbuild`, then `oslib.py` for family B (4.2).
3. The small script items of 4.4 and the housekeeping of 4.5.
4. The structure contract in `NEW_READER.md` (4.3); families C and D stay as they are until they are rebuilt.
