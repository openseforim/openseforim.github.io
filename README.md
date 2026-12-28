# openseforim.github.io

Landing site for https://openseforim.org (org site of the `openseforim` GitHub org).

- `CNAME` sets the custom domain. Every project repo in the org then serves at
  `https://openseforim.org/<repo>/` without its own CNAME.
- `assets/os.css` + `assets/os.js` are the shared theme (v1): one palette (light, paper, dark) mapped onto the
  readers' own variable names, the Open Seforim strip with one theme control (`localStorage` key `os-theme`),
  the display panel, the skip link, and the browser parts of the footer (copy citation, PDF, "accessed" date).
  Each reader's build script puts this before `</head>`, after its own CSS (the post-build pass of the build kit, `oskit.postbuild`, adds it when missing):

  ```html
  <link rel="stylesheet" href="/assets/os.css">
  <script src="/assets/os.js" defer></script>
  ```

  A site with its own palette (Defus) adds `class="os-own-palette"` to `<html>`. Pages still work without
  these files (for example in a local preview); they only lose the strip and the shared colours.
- Add a work: give its repo a `work.json`, add it to `WORKS` in `build.py`, and to `GROUPS` (its subject on the home
  page) and `YEAR` (the year it was written or first printed), then run `py -3.13 build.py`. A work that is not in
  `GROUPS` goes to "Other" at the end of the home page; a work with no `YEAR` goes last in its subject.
  The whole procedure, from candidate to live reader: [NEW_READER.md](NEW_READER.md).
- `build.py` makes `index.html`, `works.json` and `sitemap.xml` from each reader's `work.json`. The home page is one
  list, one row for each work, by subject and by year in each subject; `assets/os-home.js` gives the find box, the
  order (subject, period, title) and the filters for status and language. A row shows `short_title` (or `title`),
  `title_he`, `author`, the language (`source_lang`; Hebrew if there is none) and `status_label`: a label that
  starts with "In progress" gets the in-progress mark, and the text after " · " is the extent.
- The site part of the footer (three groups of links, on every page and in every work) is written by `assets/os.js`: change the links there, once. The line of links in the
  HTML (`FOOT` in `build.py`; `os-brand` in the kit) is the fallback without JavaScript.
- `contents_page.py` makes `/contents/`, every work with its chapters, for people. The daily workflow reads the chapters from the contents list (`.os-toc`) on the live
  home page of each work; `contents/toc.json` keeps the last good lists, and a local build uses them. The find box is `assets/os-contents.js`.
- `build.py` also writes `llms.txt`, the entry for AI agents, from `works.json` (the daily workflow does it too). The files that it names, and the guide at
  <https://openseforim.org/data/>, are made each day by the repository [openseforim/data](https://github.com/openseforim/data).
- The org profile on GitHub (<https://github.com/openseforim>, file `profile/README.md` of the repo
  `openseforim/.github`) is also made by `build.py`, from the same list as the home page: subjects from `GROUPS`,
  order from `YEAR`, and title, links and `status_label` from each `work.json`. It needs the clone
  `..\openseforim-dotgithub` beside this folder (`git clone https://github.com/openseforim/.github openseforim-dotgithub`).
  Every run of `build.py` writes it; `py -3.13 build.py --profile` writes only the profile. Then commit and push
  `profile/README.md` in that clone. Do not edit the file by hand.
- The downloads (`.txt`, `.tei.xml`, `.epub`) and the search index of a reader are made by the reader's own build
  on GitHub Actions (`oskit.export`, `oskit.search_index`), published at `/<slug>/downloads/` and
  `/<slug>/search.json`. `downloads/<slug>/` here holds only the whole-work files of before 18-Dec-2026, kept
  for old links; `build.py` makes none.
- `oskit.postbuild` (in the build kit, repo `openseforim/kit`; run by
  every reader's build, and the build stops if it fails) writes the head tags (canonical, Open
  Graph, Google Scholar `citation_*`, `?v=` stamps), the work's footer (edition, citation, licence, downloads of the
  whole work and of the chapter, corrections) and, for the chapters that the export made, `<link rel="prev/next">`
  and a shared pager when the page has no previous/next links of its own. `build.py` runs it again for a work whose
  download files changed.
- The readers build on GitHub Actions (the kit's `build-reader.yml`), each with its own download files and search
  index. To build every reader on this disk in one run, for a check of a kit change:
  `py -3.13 openseforim-kit/scripts/rebuild_readers.py` (in the kit). `build.py` here makes the home page, and the
  downloads and search index of the few readers that are not built on GitHub Actions.
- `tools/citation_files.py` writes `CITATION.cff` and `.zenodo.json` into each work's repo, for GitHub's "Cite this
  repository" and Zenodo DOIs. Add `"doi"` to a work.json after Zenodo mints one; the footer and tags then use it.
- `assets/os.js`: set `GOATCOUNTER` to the GoatCounter site code to turn on page counts. A `#anchor` in the address
  shows a "This passage" bar with Copy citation / Copy link.
