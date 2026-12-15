# openseforim.github.io

Landing site for https://openseforim.org (org site of the `openseforim` GitHub org).

- `CNAME` sets the custom domain. Every project repo in the org then serves at
  `https://openseforim.org/<repo>/` without its own CNAME.
- `assets/os.css` + `assets/os.js` are the shared theme (v1): one palette (light, paper, dark) mapped onto the
  readers' own variable names, the Open Seforim strip with one theme control (`localStorage` key `os-theme`),
  the display panel, the skip link, and the browser parts of the footer (copy citation, PDF, "accessed" date).
  Each reader's build script puts this before `</head>`, after its own CSS (`tools/postbuild.py` adds it when missing):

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
- The org profile on GitHub (<https://github.com/openseforim>, file `profile/README.md` of the repo
  `openseforim/.github`) is also made by `build.py`, from the same list as the home page: subjects from `GROUPS`,
  order from `YEAR`, and title, links and `status_label` from each `work.json`. It needs the clone
  `..\openseforim-dotgithub` beside this folder (`git clone https://github.com/openseforim/.github openseforim-dotgithub`).
  Every run of `build.py` writes it; `py -3.13 build.py --profile` writes only the profile. Then commit and push
  `profile/README.md` in that clone. Do not edit the file by hand.
- `tools/export.py` writes `downloads/<slug>/<slug>.txt|.tei.xml|.epub` from a work's built pages (build.py runs it for
  every text work; `py -3.13 build.py --no-export` skips it). The footer of each work links them.
- `oskit.postbuild` (in the build kit, repo `openseforim/kit`; `tools/postbuild.py` here only loads it; run by
  every reader's build, and the build stops if it fails) writes the head tags (canonical, Open
  Graph, Google Scholar `citation_*`, `?v=` stamps), the work's footer (edition, citation, licence, downloads of the
  whole work and of the chapter, corrections) and, for the chapters that `export.py` exported, `<link rel="prev/next">`
  and a shared pager when the page has no previous/next links of its own. `build.py` runs it again for a work whose
  download files changed.
- `tools/build_all.py` builds every reader, then `build.py`, `check_downloads.py` and a check of all local links, with
  a log in `logs/`; it stops at the first failure. `--only weiss,bochart`, `--postbuild-only`, `--no-site`,
  `--no-export`. Sitemap dates come from git; mark a commit that changes only `<head>` tags with `[head-only]`.
- `tools/citation_files.py` writes `CITATION.cff` and `.zenodo.json` into each work's repo, for GitHub's "Cite this
  repository" and Zenodo DOIs. Add `"doi"` to a work.json after Zenodo mints one; the footer and tags then use it.
- `assets/os.js`: set `GOATCOUNTER` to the GoatCounter site code to turn on page counts. A `#anchor` in the address
  shows a "This passage" bar with Copy citation / Copy link.
- `tools/check_downloads.py` tests every file in `downloads/`: EPUB (main epubcheck rules: mimetype, OPF, manifest, spine,
  well-formed XHTML, links, nav, cover), TEI (well-formed, header, ids, links, empty segments) and plain text (UTF-8,
  no HTML or interface text left). Run it after `build.py`.
