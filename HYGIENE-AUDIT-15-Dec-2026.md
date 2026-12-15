# Code hygiene audit of the Judaica workspace, 15-Dec-2026

Scope: every git repository in `C:\Users\ezrab\Ezra Brandt\Claude\judaica\` (30 repos, with the junctions to
`D:\Claude\judaica\`), the workspace `tools\` folder, and the folders that are not repositories. The 09-Dec-2026
audit (`HYGIENE-AUDIT-09-Dec-2026.md`) covered page structure and shared CSS; this one covers the state of the
repositories and the code. The owner said no other session was working, so every uncommitted change was reviewed
and settled.

Method: `git fetch` + status of every repo (uncommitted, untracked, behind/ahead, stashes, branches); a review of
each uncommitted change; a scan of tracked files and of all history for API keys; the largest tracked files and repo
sizes; a stdlib check of every tracked `.py` file (`tools\hygiene_check.py`: syntax errors, unused imports, absolute
paths that do not exist); a grep for old paths from before the 29-Nov-2026 move; a comparison of the scripts that
are copied between readers; references to each script in `openseforim-site\tools\`.

## Settled

| Repo | What was there | Decision |
|---|---|---|
| ari-nohem, frankel-darkhe | `scripts\mt_refs.py` (new) and a 4-line `cite.py` change, uncommitted since 11-Dec-2026. The same files are committed in 5 other readers. The pages had never been built with them | Committed. Both readers rebuilt: Frankel Darkhe got 21 Mishneh Torah links to Sefaria (the diff was checked: the only change in the pages is the new links); Ari Nohem's pages did not change |
| kaftor-va-ferah | Clone 19 commits behind GitHub; the same two files, equal to the ones on GitHub; my SEO head changes | Reset to GitHub, the post-build pass run again, committed |
| rapoport-toladot | `data\work\refcheck.tsv` (reference-check results, 14-Dec-2026) untracked | Committed (9 KB, a record of the checks) |
| openseforim-site | `ux-review\` untracked since 05-Dec-2026 (UX review, home-page prototypes, screenshots) | Added to `.gitignore`: this repo is the live site, so a commit would publish the draft pages at openseforim.org/ux-review/. The repo already keeps `REVIEW-*.md` local |
| openseforim-candidates, talmud-nlp-indexer | 1 and 19 commits behind GitHub, no local changes | Pulled |
| openseforim-site | Local `.git` 786 MB (688 MB of loose objects) | `git gc`: now 181 MB. Nothing changed on GitHub |

After this, all 30 repos are clean and level with GitHub (but `hyman-mt-test`, which has no remote by design).

## Fixed in code

- **Post-build pass (`tools\postbuild.py`)**: on a re-run, an old, longer `og:title` replaced the new home title, so
  5 works kept "…: text and English translation" in `og:title` after the SEO fix of this morning. A work home's made
  title now always wins. The description extractor now treats a list of numbers ("Pp. 114, 115, 116") as one mark,
  so the numbered layout line is found as boilerplate on every page (Even Boḥan, Frankel Darkhe, Kaftor). All
  readers on disk were run again and pushed.
- **Unused imports** removed from the live build scripts: `hashlib` in 4 `build_site.py` (left over from the
  move to `oslib.py`), `re` in Immanuel's `build_page.py`, `re` in `tools\citation_files.py`, `date` in
  `tools\export.py`. Even Boḥan was built after the change: no page changed. 30 more unused imports are in one-off
  scripts (`data\work\` of ari-nohem and frankel-darkhe, `talmud-nlp-indexer`) and were left.
- No syntax errors, and no absolute path to a folder that does not exist, in any tracked `.py` file. No old
  `Claude\<name>` path (from before the move) in any script.

## Secrets

- No API key in any tracked file, in any repo. The full history of all 30 repos (all branches) has no OpenRouter, Anthropic, Google or GitHub key either (`git log --all -G` with the key patterns).
- The key files are in the workspace root, which is not a repository: `openseforim-key.txt`, `goatcounter-token.txt`,
  `NLI_API_KEY.txt`, `nli-api.txt`, and **`bochart-hierozoicon.txt`, which is an OpenRouter key with a misleading
  name**. Rename it (for example `openrouter-key-bochart.txt`) or delete it if it is the same key as
  `openseforim-key.txt`. During this audit its first bytes were printed in the session transcript by mistake
  (nothing was sent to an outside service); rotate the key if you want to be safe.
- `ari-nohem\data\work\part4\N*.keys.txt` are note keys (Hebrew lemmas), not secrets.

## Open, by value

1. **One copy of `cite.py` and `mt_refs.py` (high value, medium risk).** `cite.py` is in 8 readers in 3 versions:
   Frankel Darkhe and Rapoport do not link the short Bible book names ("Gen", "Isa", "1 Kgs") that the newer copy
   links outside brackets; Even Boḥan has a third version. `mt_refs.py` is in 7 readers (one version). Move both to
   `openseforim-site\tools\` beside `oslib.py`, import them from there, rebuild the 8 readers and check each diff
   (new links only). Same pattern, lower value: `verses.py` (5 copies, 2 versions), `seg_align.py` (4 copies,
   4 versions), `make_scans.py` (11 copies, 6 versions).
2. **Site repo growth (watch).** `openseforim/openseforim.github.io` is 186 MB on GitHub; the tree is 386 MB, of
   which `downloads\` is 315 MB and `search\` 66 MB. Each build that changes a work commits its new 15 MB TEI and
   text files again (the downloads changed on 7 of the last 9 days). GitHub's soft limit is about 1 GB. If it
   passes 500 MB: publish the downloads as GitHub release assets or in a separate repo.
3. **Readers not on disk**: emden, weiss, maagal-tov, meor-einayim, bochart, barhebraeus (as AGENTS.md says);
   also the private `hebrew-print-inventory` repo, which builds Defus (`D:` has only its `raw\` data). AGENTS.md now
   says so.
4. **Logs tracked in Git**: `glikl\data\mt\run_*.log` (5 files, 68 KB). Harmless records of the 04-Dec-2026 run;
   leave them.
5. **Workspace `tools\` folder**: 9 one-off scripts of the 29-Nov-2026 move (`split_*.py`, `move_*.py`,
   `cleanup_29-Nov-2026.py`, `fix_*_after_split.py`) and 4 helper scripts of this morning's SEO pass
   (`_seo_*.py`; the delete was not allowed in this session). Move the move scripts to `tools\archive\` and delete
   `_seo_*.py`.
6. `openseforim-site\tools\indexnow.py` has no reference in the code because the GitHub Action
   `.github\workflows\indexnow.yml` calls it; it works (last 6 runs succeeded).
7. **Sefaria API key (to do; added 15-Dec-2026 at the owner's request).** Sefaria has had API keys since
   14-Dec-2026: one key per project, sent in an `x-api-key` header. Today only the new semantic search endpoint
   needs one; later all API endpoints will (Sefaria emails before the limits start). The owner made a key.
   - Where it is: `C:\Users\ezrab\Ezra Brandt\Claude\judaica\openseforim-kit\.secrets\sefaria-api-key.txt`
     (moved from the Desktop; `.secrets/` is in the kit's `.gitignore`, checked with `git check-ignore`).
   - To do: (a) test the key with one call to the API (a text call and a semantic search call); (b) find every
     place that calls the Sefaria API (the corpora come from the public storage bucket through `gcloud`, which
     needs no key; the readers only link to sefaria.org, which needs none); (c) add one helper to the kit, for example
     `oskit.sefaria.get(path)`, that reads the key from `OSKIT_SEFARIA_KEY` or the `.secrets` file and sends the
     header, and use it in those places; in CI the key is a GitHub Actions secret. Never put the key in a page's
     JavaScript: anyone can read it there. (d) Optional: "Publish project" on
     https://www.sefaria.org/settings/developer. Docs: https://developers.sefaria.org/reference/getting-started
   - The other key files in the workspace root (`openseforim-key.txt`, `goatcounter-token.txt`, `NLI_API_KEY.txt`,
     `nli-api.txt`, `bochart-hierozoicon.txt`) could move to the same `.secrets\` folder (item of the Secrets section).

## Done after the audit (15-Dec-2026)

- **Open item 1 is done: the build kit.** `oskit` (repo `openseforim/kit`, local `openseforim-kit`) holds `oslib`,
  `postbuild`, `toc`, `verses` (moved from `tools\`) and one copy of `cite` and `mt_refs` (the reader copies are
  deleted). 21 readers import `from oskit import ...`; the old files in `tools\` only load the kit. Check: all 17
  readers with a build script, plus Immanuel, Taḥkemoni and Hyman, rebuilt through the kit: identical pages, but
  Frankel Darkhe (17 new Bible links) and Rapoport (11), from the newest `cite`; and Kaftor part 22, where a
  Yerushalmi link to a halakhah that Sefaria does not have (Ḥallah 4:8) now goes to the chapter (the same result
  with the old tools: the committed page was built in another session).
- **Open item 1 (CI builds) is done for 9 readers:** `even-bohan` (pilot), `frankel-mevo`, `frankel-darkhe`,
  `glikl`, `weiss`, `maagal-tov`, `iggerot-kenaot`, `mishnat-eretz-yisrael`, `meiri-avot-introduction` build and
  publish on GitHub Actions; their built pages are no longer in git. Check runs: 0 differences; live: 361 of 361
  files equal the local builds. Families C and D still commit their pages.
- **Item 7 (Sefaria key), done:** kit 0.3.0 has `oskit.sefaria` (`get`, `post`, `text`, `knn_search`; key
  from `OSKIT_SEFARIA_KEY` or the git-ignored `.secrets` file, header `x-api-key`) and the workflow
  `sefaria-check.yml` (run by hand). Callers found: no build script calls the API today; `assets/os-verses.js` calls
  `/api/v3/texts/` from the browser with no key (it must never get this key; later, a second key limited to
  openseforim.org); `talmud-nlp-indexer` (not Open Seforim) calls `/api/texts/` with `requests`. A CI run without
  a key: text call ok, semantic search 401 `api_key_required`, as expected. The owner set the secret
  `SEFARIA_API_KEY` on `openseforim/kit`; the `sefaria-check` run with it: key found, text call ok, semantic search
  ok (3 results). (A `primary_category: Talmud` filter gave 0 results; the check uses no filter.) Optional: "Publish project" on Sefaria's developer page.
- **Architecture item 5 (automatic checks), done:** kit 0.4.0 `oskit.check` runs before every CI deploy (titles,
  JSON-LD, work.json, every internal link and image, download links; against the live site: no page may vanish, no
  page may lose more than 25% of its text; an error stops the deploy; "allow-shrink" on a hand-started run for a
  change that is meant). All 21 readers on disk pass; 2 warnings, both real: Even Boḥan note 322 (missing in the
  print) and Lewysohn `mammals.html`, where note mark 69 occurs twice and 70 is missing. Kit 0.5.0 `oskit.crawl` +
  site workflow `crawl.yml` (weekly, Monday): first run 3,378 sitemap pages and 7,168 linked files, 0 errors.
- **Item 1 finished for every reader on disk:** the 12 family C/D readers (Ari Nohem, Immanuel, Kaftor, Lewysohn,
  Löw, Ma'aseh Shimshon, Maggid Meisharim, Migdal Oz, Rapoport, Taḥkemoni, Zunz *Namen*, Zunz *Vorträge*) also
  build and publish on GitHub Actions: 21 readers in all. Live: 329 of 329 files equal the local builds. Faults
  found and fixed on the way: paths by the repo's folder name (Lewysohn, Löw: the post-build pass did nothing on
  CI, caught by the pre-deploy check), a fixed corpora path (Zunz *Vorträge*: Yerushalmi links fell back to the
  Mishnah, caught by the check run), next links that depended on files in `docs/` (Immanuel, caught by the live
  hash check), `requests` and the IIIF manifests (Lewysohn, Löw). Kit 0.5.1 (input `pip`), 0.5.2 (the post-build
  pass stops on a folder with no pages).
- **Cleanups (15-Dec-2026, evening):** kit 0.6.0 moves every workflow to the current GitHub action versions
  (Node.js 24; no more deprecation warnings), and all 21 readers use it; the site's `crawl.yml` and `indexnow.yml`
  too. Lewysohn note 70 has its mark again (the page mark `[p. 151]` stood after the note mark in the English; the
  German was right). `hyman-mt-test` has a remote now: the private repo `openseforim/hyman-mt`. Left for the owner:
  delete `judaica\tools\_seo_*.py`; rotate the OpenRouter key (in `judaica\bochart-hierozoicon.txt`).
