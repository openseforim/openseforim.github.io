# Checklist: from a candidate work to a new reader

A high-level standard procedure, written from the readers built so far (most recently *Ma'agal Tov*, 24-Nov-2026).
Candidate works and their research are in [openseforim/candidates](https://github.com/openseforim/candidates)
(shown at <https://openseforim.org/next/>). Local clones are expected side by side in one folder (a clone on another drive: a junction in that folder, see `judaica\tools\link_readers_on_d.py`). A reader whose clone is not on the disk does not stop `build.py`: its entry, downloads, search index and sitemap lines stay as they are. The same holds for a reader whose clone is unclean (files not committed, commits not pushed or not pulled): `build.py` does not read it and prints a WARNING, so another session's unfinished work does not reach the site; commit and push the reader first, or give `--allow-unclean <slug>`.

## 0. Research the work first: sources, editions, literature

Do this before the pilot, or in parallel with it (one subagent is enough). The result decides the base text, so it
comes before any OCR or translation run. Model: `maaseh-shimshon/RESEARCH.md` (10-Dec-2026).

- [ ] **Full source survey**, written to `RESEARCH.md` in the reader's folder, each item with a URL and what was
      seen there: the manuscripts (library, shelfmark, digitized images); every edition, with editor, year and
      copyright state; all scans of the base edition and their quality; typed texts online (Project Ben-Yehuda,
      Sefaria, Wikisource, Daat) and which edition each follows; translations into any language; the scholarship on
      the work. End with a list "open questions / not found".
- [ ] Rule for the survey: no fact from memory. Each fact has a source opened in the session; what could not be
      opened is marked "not verified". No invented shelfmarks, page numbers or dates.
- [ ] **Draft the background page** from the survey: `BACKGROUND.md` (see §9; models: tahkemoni, even-bohan). Only
      verified facts go in. It is published with the reader when the owner approves it.
- [ ] **Second search by another model.** Give the owner a prompt for GPT (with web search) that asks for the same
      survey: it sometimes finds a scan, an edition or an article that the first search did not find. Write the
      prompt to `GPT-SEARCH-PROMPT.md` in the reader's folder (model: `maaseh-shimshon/GPT-SEARCH-PROMPT.md`): the
      work and what is already known, the list of things to find, "give a URL for each item and say if you opened
      it", and "say what you could not find". When the owner brings the answer back, check each new item yourself
      (open the URL) before it goes into `RESEARCH.md`: the answer is a list of leads, not of facts.
- [ ] **Put the relevant works on disk before the first part** (owner's rule, 23-Dec-2026). List the works that this
      work quotes, answers or is about, the author's own other works, and the usual commentaries on them, from the
      survey and from a look through the text and its notes. For each one: is it in `judaica\CORPORA-ON-DISK.md`? If
      not, is it in `judaica\corpora\sefaria\export_index.txt`? Then add it to `GROUPS` in
      `judaica\tools\fetch_sefaria_texts.py`, fetch it (`CLOUDSDK_AUTH_DISABLE_CREDENTIALS=true`), run
      `py -3.13 -I tools\corpus_index.py build`, and add it to `CORPORA-ON-DISK.md`. A work that Sefaria lacks: look for
      an open text or scan, and give the owner a short download list. Keep the list, with what is still missing, in
      `RESEARCH.md`.
- [ ] Copy the findings that matter to the candidate file (`checked:` with the date) and tell the owner what they
      change: a better scan, a second manuscript, an existing translation, a later edition with a different text.

## 1. Choose and check the work

- [ ] Public domain: author died 70+ years ago (EU) and published before 1931 (US). A modern edition of an old text
      can be in copyright; use only its readings that the scan shows, never its notes or added passages.
- [ ] Existing text first: Project Ben-Yehuda (public-domain dump), Sefaria, Wikisource (he, de), Daat. A text layer
      in a PDF is not a text: test a page (the Daat layer of *Dor Dor ve-Dorshav* was reversed and scrambled).
- [ ] **The Dicta library, before any OCR of our own** (27-Dec-2026). Look for the work in our list of its 1,205 books,
      `judaica\corpora\dicta-library\dicta-library-index.csv` (search the Hebrew title and the author). Its texts are read
      from the prints by machine, with vowels added by machine, and are CC BY-SA 4.0: a text to publish may start from
      them, corrected against the scan, with Dicta named as the source. Even when we take another print as the base,
      Dicta's text is a free second witness. Read a page first: the column with the uncertain words (0.5% to 10%) shows
      the quality. The Otzaria library has most of the same books, but use it only to check, not as a source to publish.
- [ ] Existing translations: note them and their copyright in the candidate file. A reader adds value when it gives an
      open text with an open translation, not only when it is the first translation.
- [ ] Update the candidate file (`status: researched`, `checked:` with the date and what was checked).

## 2. Choose the scan, with a test before committing to it

- [ ] Prefer greyscale or colour page images of 400+ ppi (archive.org `_jp2.zip`, the original images).
      1-bit scans of about 300 dpi are poor for OCR (HebrewBooks *Ma'agal Tov*: 26% wrong words).
- [ ] OCR one typical page and score it against a hand transcription (`maagal-tov/scripts/eval_gt.py`).
      If the error rate is high, look for another scan or another work before trying model training.
- [ ] Keep downloads under `openseforim-scans/scans/<candidate-slug>/` (not in the reader repo).

## 3. OCR

- [ ] One script per page (Hebrew, Syriac, Latin): Kraken with the PP-OCRv6 medium model.
      For Rashi script, also test Dicta's Tesseract model *DictaRashi* on a few pages (github.com/Dicta-Israel-Center-for-
      Text-Analysis/dicta_ocr; Dicta reports 0.62% wrong letters; not tested by us; Tesseract must be installed first;
      licence CC BY-NC 4.0, so settle first whether it fits a text that we also sell).
      Find lines with the row-profile splitter and read with `ocr --no-segmentation -B 16 --base-dir R`
      (`maagal-tov/scripts/split_image.py`, `ocr_images.py`); Kraken's own segmenter drops lines on 1-bit print.
      `--base-dir R` gives logical order, with numbers the right way round.
- [ ] Mixed scripts on one line (German or Latin with Hebrew, Greek, Arabic): a vision model, or Kraken with a second pass.
- [ ] **Before any batch (cloud or long local run): read a sample of the actual output yourself**: 5–10 varied
      pages per book (chapter openings, pages with headings and footnotes), against the scan, and look at the number
      of lines per page across the run so far: it should form one cluster. Two clusters mean a fault (Weiss,
      24-Nov-2026: on about a third of the pages the line finder merged lines in pairs). Equal output on CPU and GPU
      proves only that the run is reproducible, not that it is right.
- [ ] Long runs: in the background, resumable (one output file per page, skip pages already done), with a log and a
      progress line; one OCR job at a time on a laptop. Do not hold a log file open with `tail -F` on Windows:
      it can stop the writer.

## 4. Check the text against the scan

- [ ] Line by line against the page image. Keep spelling, abbreviations and punctuation as printed; drop catchwords
      and running heads. Never "correct" a word from memory: if a word looks wrong, enlarge that line of the scan.
- [ ] Note the typical OCR errors of the type (for example צ read as ל) in the repo's notes.
- [ ] Keep raw OCR (`data/he_raw/`) and checked pages (`data/he/`) apart, so it is always clear what was checked.
- [ ] **A reader whose text is typed already** (Project Ben-Yehuda, Sefaria, Wikisource) still gets the scan check,
      and it comes **before** the translation of each part, not beside it (model: `krochmal-moreh`, 17-Dec-2026).
      When the two ran at the same time, a wrong letter gave wrong English (עוו for עוז: "iniquity" for "force"),
      the translators wrote "to be checked on the scan" notes that then had to be settled one by one, and every
      correction broke the sentence pairs. Set this up at the start of the reader, not at the third batch:
      1. **All page images one time.** Fetch the whole volume when the scan is chosen, not page by page as the
         parts come (Google Books: `judaica\tools\google_books_fetch.js` and `google_books_save.py`, through the
         chrome-devtools MCP; 428 pages in six calls).
      2. **Strips one time.** Cut every page into five strips with a small overlap, in one shared folder beside
         the page images (`scripts/scan_strips.py`). Agents that cut their own strips into a shared scratch folder
         overwrote each other's files.
      3. **A report with a fixed format, and a script that applies it.** The scan-check agent edits nothing; it
         writes `data/scan/part-NN.tsv` with lines `fix` (typed words → print words), `page` (row and first words
         of a printed page), `join` (a paragraph break that the print does not have) and `doubt` (not applied; a
         person looks at the image). `scripts/scan_apply.py` checks every line against the text (each fix found
         exactly one time, each page start in its row) and writes nothing when one line is at fault. The agent's
         brief is its own file (`SCAN_BRIEF.md`), beside the translation brief.
      4. **Look at the doubts yourself** before `--apply`: of about 45 findings of three agents, one was wrong
         (a comma that the print does have).
      5. About 2,500 words to one scan-check agent; it takes 2 to 5 minutes, so the translation waits little.
      Measured without this order: three parts, 9,420 Hebrew words, six Opus agents, about 1.05 million tokens,
      and four hand-written scripts to apply 24 corrections and 20 page starts.

## 5. Translate

- [ ] **Texts for the citation checks:** before each run, look again at the list of §0 for the works that the next parts
      cite, and fetch what is missing (the steps are there; lean toward fetching). **Every agent brief, for makers and
      reviewers, says:** a cited work that is not on disk goes under the heading "Works needed on disk" in the agent's
      report and in its last message (title, the places that need it, and its line in `export_index.txt` if there is
      one). The agent does not cite such a work from memory. The editor fetches these works between the waves, tells the
      agents that still run, and has the open references checked again. A cloud session has no `judaica\corpora`: its
      brief says which texts to take from Sefaria.
- [ ] One English unit per source unit (line, verse, paragraph or section, whatever the print gives), so the
      build can check that the counts agree.
- [ ] Biblical and rabbinic phrases: references in [gray brackets]. Uncertain renderings and unresolved
      abbreviations: ⚠n in the text and a note at the end of the page. Do not guess silently.
- [ ] **The rules for the English are in one place:** `openseforim-kit/docs/TRANSLATION-RULES.md` (close and literal
      style; plain modern names of peoples, lands and eras; a common-era year for every Jewish date; the end of a
      quotation; references checked on disk; `⚠` notes). The reader's `BRIEF.md` names that file and adds only what is
      special to the work. A new rule goes into that file.
- [ ] Several agents on one reader: `py -3.13 -I -m oskit.pagework check <reader> NN` before each part goes to its
      reviewer (counts, footnotes, note anchors, and the findings of `oskit.lint`); `pagework join` for pages that two
      parts share; `pagework cut` for a column or a doubtful word.
- [ ] Credit: "by Claude (Anthropic), directed and reviewed by Ezra Brand".
- [ ] The owner approves new translation text before it is published.
- [ ] A work translated by several agents at the same time (model: `maaseh-shimshon`, 10-Dec-2026): write a
      `BRIEF.md` in the reader (rules, fixed names, the commands), and give each agent one part. An agent writes
      only the files of its part: `data/part-NN.en.txt` (the English), `part-NN.notes.json` (the ⚠ notes),
      `part-NN.ed.en.json` (English of the editor's notes), `part-NN.fixes.json` (typing faults of the source
      text and the page starts, both read on the scan). The build script gives the agent two commands:
      `--show NN` (the source text of the part, as the build sees it) and `--check NN` (counts, note calls; it
      writes only that part's page). No agent runs git or the full build. Measured: four Opus agents, 928 lines
      of verse with the scan comparison and every Bible reference checked, 812,000 tokens (about 875 for a
      line), 10 to 17 minutes each, no rework.
- [ ] Compare vocalized Hebrew strings only after `unicodedata.normalize("NFC", …)` on both sides: the order of
      the vowel points and the dagesh differs between sources, and a search for a string then finds nothing.

### A long work by many agents (model: Löw's *Flora*, `loew`, volumes I to III, December 2026)

What made hundreds of printed pages go through. Set it up at the start, not at the third batch.

**The tools are in the kit since 0.20.0 (26-Dec-2026); do not copy the scripts of `loew`.** `oskit.pieces` cuts the work, checks and merges
the pieces, applies the lists of corrections and counts the footnote marks; `oskit.publish` is the one publish script; `oskit.scans` makes
the page images; `oskit.pagework view` shows a page or a line of a scan enlarged. The rules for the agents and the prompts are templates in
`openseforim-kit/docs/agent-rules/` (start with its README). `oskit.check --strict` stops a publish on a lost footnote mark, a gap in the
scan links, a double id or raw code. First user: `krauss-lehnwoerter`.

- [ ] **Cut the work before the first agent starts.** One script sets up a block of chapters: a dry run first (words, notes, unclear
      places, the proposed cuts), then `--write`. A chapter has at most about 5,000 words, a piece for one agent 2,000 to 3,500.
      Cut at a heading, never inside a story, a poem or a quotation: read the first words after each cut.
- [ ] **Compare the footnote marks with the notes by script before the translation**, page by page (as many marks as notes, no number
      twice on a page). A wrong mark is repaired one time in the set-up, not by each agent.
- [ ] **The rules stand in files, the prompt is short.** One file of common rules, one for translators, one for reviewers, one for
      notes; the prompt names them and adds only the piece, the work folder and the known hard places of that piece. A new rule goes
      into the file the same day.
- [ ] **Each agent has its own folder and never edits the source text.** Corrections go into a list beside the piece (page, reading,
      reason, `fix`, seen on the scan or not); a merge script applies them and refuses a fix that does not match exactly one time. A
      reviewer never runs the translator's build scripts: they write the piece again and remove the corrections.
- [ ] **One terms file decides for each family of chapters**, written early by the first agent; the others read it. The live chapters
      decide over all.
- [ ] **A second agent reviews every chapter whole**, against the scan, with the translator's own list of uncertain places in its
      prompt. The reviews find real faults: wrong senses, wrong letters in Syriac, false "corrections" of the author.
- [ ] **"The author is wrong" needs the text itself on the screen**, and "not on disk" needs a search in all the places (§0, the
      reference folder, `CORPORA-ON-DISK.md`, Sefaria's list, the Otzaria library). Both claims were wrong more than once.
- [ ] **Typed or machine-read source text can have invented words in rare scripts.** Read every Syriac, Arabic and Greek word on the
      enlarged scan, also those without a mark of doubt, and confirm it in a dictionary.
- [ ] **Addenda and corrections at the end of a volume**: make a list of them by page before the translation starts, and work each one
      into its chapter (a correction in the English, the source as printed; a useful addendum as a note).
- [ ] **Before you call the work complete, compare the whole source with the reader by script**: every run of five words of the source,
      addenda and corrections too, must stand somewhere in the reader's source text. In Löw's *Flora* this found eight pages of an
      addendum that were cut off in the notes; all other checks were green.
- [ ] **Publish in blocks with one script** that builds in a clean worktree, runs every check, stops on the first error, pushes only
      the files of the block and then cleans up. No merge and no change of the build scripts while it runs. Then check the live
      pages by script (status, rows, each note link has its target, each scan loads, no raw code) and the label on the home page.
- [ ] **A state file, one line for each step** (translated, reviewed, merged, live, what runs now, the points for the next reviewer):
      the work can stop at any moment and go on in another session.
- [ ] **Usage:** measure the first block and size the next with the figure. (Flora: 9 to 24 minutes and 130,000 to 370,000 tokens for
      an agent; about 26,000 words, the larger part translated and all of it reviewed, took about 3% of the weekly limit.) About
      eight agents at one time. When a limit is near, let the running agents finish, save the state and set a timer for the reset.
- [ ] **Wanted works:** collect them from the reports; check Sefaria's list, Otzaria and Wikisource first; then one GitHub issue for the
      owner with the English and the Hebrew name, the edition, and what it is needed for, most useful first (model: `loew` issues 5
      and 6).

## 6. Build the reader

- [ ] **Begin with the command, not with a copy of another reader** (since 30-Dec-2026, in `openseforim-kit`):
      `py -3.13 -I scripts/new_reader.py spec <slug> --candidate <file>`, fill in `new-reader.json`, then `make <slug>`. It makes every file of
      a play (`oskit.play`) or a prose reader (`oskit.prose`) and the entries in the kit, `build.py`, the candidate file and the preview list.
      `check <slug>` says what is missing or still TODO, and finds local paths and private addresses in files that go public; run it before the
      first push, and with `--live` after it. `steps <slug>` prints the commands that publish. For another kind of work, make the nearer one and change it.

- [ ] **Greek, Arabic, Syriac or other foreign letters in the work:** use the kit's `oskit.translit` (since 0.19.0): the word shows its
      transliteration when the reader points at it or taps it (Syriac in Hebrew letters, the others in Latin letters). Hebrew has
      none. In the English a bracket behind a foreign word is its *sense* and stays visible: do not let the build take it for a
      transliteration (Löw's reader hid some 1,600 of them until 26-Dec-2026).
**Use the shared builders of the build kit** (`oskit`, repo `openseforim/kit`, local clone `openseforim-kit`, installed
with `py -3.13 -m pip install --no-build-isolation -e ../openseforim-kit`). A new reader has a short `build_site.py`
(about 20 lines) and its settings in `scripts/config.py`. Do not copy the long build script of an older reader, and do
not copy a function that is in the kit. When a reader needs something of its own, make a small subclass in its
`build_site.py`; when several readers need it, the change goes into the kit (see its README: the rebuild check).

- [ ] A prose reader made from the pages of a scan (Hebrew page files, English beside them, footnotes, scan links,
      sentence view): the standard builder **`oskit.prose`**. Copy `scripts/build_site.py` and the shape of
      `scripts/config.py` from `maggid-meisharim` (plain) or `frankel-darkhe`; for a reader with something of its
      own see the subclass in `even-bohan` or `glikl`. Citation links: `from oskit import cite` (never a copy of
      `cite.py` in the reader).
- [ ] A German scholarly work with notes (Krauss, *Archäologie*; next Bacher): the builder **`oskit.german`** (kit 0.24.0). Copy
      `scripts/build_site.py` (150 lines) of `krauss-archaeologie`; the data files that it needs are listed at the top of the module.
- [ ] A play in verse (one row for each line; speakers and stage directions in rows of their own; notes of the
      edition): the builder **`oskit.play`**, with the files of the command above. The text goes into `source/text.txt` (marks: `@ACT`, `@SCENE`,
      `@SPEAKER`, `@STAGE`, `@PAGE`). A brief for the translators: `BRIEF.md` of `maaseh-shimshon`.
- [ ] Sentence alignment (the Display option "Sentences"): **`oskit.seg`**. Copy `scripts/seg_align.py` (25 lines)
      and `data/seg/AGENT_BRIEF.md` from `frankel-darkhe`; the commands are `dump`, `check`, `apply`, `refjobs`,
      `refapply`. Do not copy an old long `seg_align.py` or `seg_agent.py`.
- [ ] Another line-aligned reader (verse or rhymed prose that is not a play): the section "line-aligned readers" of
      `oskit.oslib` (page head, reading of the English file, the count check, references and ⚠ marks, the notes
      list, the pager, the background page, the contents). Keep in the reader only the parsing of the source text
      and the part page.
- [ ] Every build rebuilds the whole reader with one command and no arguments. Shared small tools:
      `py -3.13 -m oskit.verses` (Bible references against the Tanakh on disk) and `tools/serve_reader.py` (preview).
- [ ] Publishing: copy `.github/workflows/build.yml` from `frankel-darkhe` and set the slug (kit README, "Build a
      reader on GitHub Actions"). The workflow builds, makes the downloads and the search index, checks and
      publishes; the built pages are not committed.
- [ ] A kind that no shared builder covers: build on `oskit.oslib` and keep the reader's own part small; ask
      before a new long script. In every case `scripts/build_site.py` writes `docs/`,
      and `docs/work.json` (schema 1: slug, order, kind, title, author,
      status_label, start, start_label, summary, base_edition, method, cite, url, repo, licence).
      `status_label` starts with "In progress" from the first whole chapter or part, and then says what is done
      ("In progress · 11 of 22 letters (ד–נ)"). "Sample" is only for loose pages.
      `start` (the first reading page) makes the shared script show a "Start reading" button on the work's home page.
- [ ] **A work in progress says how much is done** (owner, 23-Dec-2026): the note under the contents of its index
      page ends "About N% of the work is done, counted in words." Count the words of the source text (tags off,
      without indexes and lists of abbreviations); where there is no full text, count printed pages and say "counted
      in pages". The build computes N from the parts that are done, never by hand (`percent_done()` in
      `arukh/scripts/config.py` and `low-flora/build_site.py`). Each new part changes the number; when the work is
      complete, take the line out.
- [ ] Style sheet of a prose reader (two columns, a paragraph or a line per row, as `even-bohan`, `glikl`, `weiss`):
      link the shared `/assets/reader.css`. Do not copy a `style.css` from another reader. Add a `docs/style.css`
      only for rules that this work alone needs, and link it after `reader.css`.
- [ ] Head of every page: `/assets/reader.css` (prose readers), the page's own CSS if it has one, then
      `/assets/os.css` and `/assets/os.js` (see README).
      The build ends with `oslib.postbuild(slug, DOCS)` (= `py -3.13 -m oskit.postbuild <slug> docs`).
- [ ] Page structure that the shared files read (the contract; a reader of any kind gets a shared function only
      if its pages have the element):

      | Element in the page | What the shared files do with it |
      |---|---|
      | `nav.crumb > span` with a link to `index.html` and the part's name (`All parts · Part 4`) | the floating strip with the current part and the contents menu (`os.js`) |
      | `nav.os-toc` on `index.html` (made by `oskit.toc`) | the contents menu of every page of the work |
      | `header.chapter` | where the floating strip starts to show |
      | a bar of the reader's own: `.bar` or `nav.where` | it keeps its place under the site bar |
      | `main` > `.blk` > `.row` with `.he` and `.en` (line-aligned readers) | the Display options Text, Columns, References, and the margin for Bible verses and notes |
      | `a.pg`, `a.pb`, `a.scanlink` or any element with `data-scan-img` (and `data-scan-label`) | the Scan button and panel (`os-scan.js`) |
      | `span.ref` (a Bible reference), `a.warn[href^="#n"]` (a note call) inside a row | the verse and the note in the margin (`os-verses.js`) |
      | a link `a.ref` to sefaria.org | the popup with the passage, from our own copy (`/texts/`, repository `openseforim/texts`), else from Sefaria's API. After a new reader or many new references: run `scripts\build_texts.py` there (its README) and push |
      | `data-label` on a row or note | the passage bar and the prefilled "Report a mistake" issue |

      Rule: the Display options that change the layout work only on pages with `main .blk .row`, and the panel
      shows them only there (checked for all 19 works on 09-Dec-2026). A style rule in `os.css` that depends on
      an option must name that structure (`main:has(.blk .row)`, `header.chapter:has(~ main .blk .row)`), not a
      bare `header.chapter`.
- [ ] Phone layout: the source text comes before the English when the columns stack.
- [ ] The same order in the notes: where a note of the edition is shown in both languages, the Hebrew of the note
      comes first and its English after it (owner, 10-Dec-2026).
- [ ] Scans: mark each printed page start in the text with a link to the scan (`a.pg`, or `a.scanlink` with
      `data-scan-img` for copies kept in the reader). The shared `os-scan.js` then adds the "Scan" button and the
      margin panel by itself. Test one link in the library's viewer: archive.org's viewer can leave out images.
- [ ] The Scan button needs an image address for each page. `os-scan.js` makes one from a link to MDZ, UB
      Frankfurt or archive.org. A scan from another place (HebrewBooks, a PDF on disk) has none: keep page
      images in the reader (`docs/scans/pNN.jpg`, 900 px wide, greyscale; `scripts/make_scans.py`) and give each
      page mark `data-scan-img` and `data-scan-label`. Without this the reader has no Scan button
      (`maaseh-shimshon`, first version). Put a mark on the first row of each part too, for the page on which
      the part starts. A page mark must look like a link (a border and the word "scan"), not small gray text.
- [ ] A text from Project Ben-Yehuda: link each chapter or scene heading to its section there
      (`https://benyehuda.org/read/<id>#ch<n>`; read the anchors from the page, do not count them), and the
      link at the top of a part to the first section of that part. Give the link the class `self`, which the
      export skips.
- [ ] Class names: check that a new class does not collide with one that the export (`oskit.export`, in the build kit) treats specially
      (scan-page links: use `scanlink`, which the export skips; `.pg` is a page citation in Bochart and Lewysohn and is kept).
- [ ] Give each row and note a `data-label` with its printed page or scan ("row 7, pp. 2–3", "note 2 (p. 3)"): the
      passage bar and the prefilled "Report a mistake" issue use it as the passage's name.
- [ ] Preview with `tools/serve_all.py` (all readers at their live paths). A work that is not yet in `WORKS` is an argument:
      `py -3.13 tools/serve_all.py 8767 <slug>=<docs folder>`; it gets the scan panel, the search and the popups too.

## 7. Publish

- [ ] Repo: `gh repo create openseforim/<slug> --public --source . --push`. `.gitignore` for scans, line images
      and OCR experiments. `LICENSE` (CC BY-SA 4.0 for texts and translation; MIT for code where the repo has much code),
      README with status table, sources, method, layout, licence.
- [ ] GitHub Pages from `main` `/docs`; topics `judaica`, `hebrew`, `open-seforim`, `translation`.
- [ ] Site: add the slug to `WORKS` in `build.py`, to one subject in `GROUPS`, and to `YEAR` (the year the work was
      written or first printed; it gives the order in the subject and the period). Without these the work goes
      to "Other" at the end of the home page. Run `tools/citation_files.py`, then `build.py`
      (home page list, `works.json`, sitemap).
- [ ] **English title** (since 27-Dec-2026): add the work to `openseforim-kit\src\oskit\data\titles.json`: `en` (the title in English) and `desc` (at most ten words that
      say what the book is), and release the kit. The home page shows it first, and the EPUB, PDF and text files carry it in their title and file name.
- [ ] **Addenda and corrections of the author** stand also as notes at their places in the text, not only on a page of their own (Krauss's *Archäologie*:
      `data/addenda-places.json`, `put_mark` and `add_section` in its `scripts/build_site.py`).
- [ ] Without a full local build: put the reader's `work.json` into `works.json` once (the workflow `next` only refreshes works that are
      already in it), push, and start `next`. Pages of a new repo: `gh api -X POST repos/openseforim/<slug>/pages -f build_type=workflow`.
- [ ] Until the work is in `works.json` and in `TITLES` of `assets/os.js`, its pages have no reference popups, no scan panel and no search: `os.js`
      stops for a slug that it does not know. So push the site at the same time as the reader; for a local test put both entries in first.
- [ ] Scan links to archive.org: open two of them (one near the end). The number in the viewer's address (`/page/nN`) can differ by one from the number
      of the image file in the zip.
- [ ] Read `git diff --stat` before committing: only the new work, `index.html`, `works.json`, `sitemap.xml`,
      `assets/os.js` and EPUB dates should change. Changes in other works' txt or TEI files mean a regression.
- [ ] Candidates: `status: started` and `reader:` URL, no `queue` and no `stage` line; run `py -3.13 tools/check.py --roadmap` there; push. /next/ is rebuilt by `py -3.13 build.py --next` here, or each day by the workflow `next`.
- [ ] Reading tools (28-Dec-2026): `tools\reading_test.js` on three pages at 390, 768 and 1440 px: each note mark opens its note in place, a passage has its link and citation on a phone too, and nothing moves the page.
      A new form of note mark needs a line in `os.js` (`noteBox`).
- [ ] Each passage and each note has an ID on the page (`id=` on its row), before the first publication: from then on it never changes (`oskit.ids`).
- [ ] The source has its true language tag (`yi`, `la`, `syr`, `de`), not `he` for every text from right to left.
- [ ] The status word is one of four: *Complete*, *Selected chapters*, *In progress*, *Prototype*. *Complete* = the whole work, or the whole work without a section that the label names.
- [ ] "Before you read" on the index page: three to five sentences: what the book is, how it is built, what a new reader must know.
- [ ] Check live after the Pages builds: rows, links, notes, canonical URL, the row on the home page (subject, status, language), /next/, downloads.

## 8. After publishing

- [ ] Zenodo: the owner switches the new repo on at <https://zenodo.org/account/settings/github/> (*Sync now*, then the switch); then make a release (`vYYYY.MM.DD`), add `doi`
      to `work.json`, rerun `citation_files.py` and `build.py`.
- [ ] Old URLs: only for a repo moved into the org (`EzraBrand.github.io` 404 map and `build_redirects.py`).
- [ ] Record the state (what is checked, translated, next part) in the repo README and in the candidate file.
- [ ] **After the pilot, before the next parts: brainstorm improvements** (owner, 15-Dec-2026, after the *Arukh*
      pilot). Give the owner a short ranked list in three groups: (a) changes to the method that every later part
      inherits: an independent review of the whole pilot with a fault count by type (it decides if each part needs a
      review pass), references not yet checked against the texts, a term list for recurring formulas in the brief,
      steps the pilot showed must be in the brief from the start; (b) features that make the reader useful for its
      genre: anchors and a list of entries, links between parts, links to Sefaria, comparison with other witnesses;
      (c) smaller items: search, Zenodo, outside readers, the size and order of the next parts with a time estimate
      from the pilot's figures. Recommend which to do before the next part, and do the agreed ones first.

## 9. Companion pieces: ask the owner about each one

For every work, consider these three and **ask the owner** whether to make them (and when: at the pilot, or when the
text is complete). Do not skip the question.

- [ ] **Blog post** on ezrabrand.com about the work and how the edition was made (the `blogpost-writing` skill).
- [ ] **Background page** for general readers (drafted in §0 from the source survey): `BACKGROUND.md` in the repo, built as `docs/background.html` and linked
      from the work's index (models: maagal-tov, tahkemoni). History, the author, the form, the world of the book,
      how to read this edition, further reading.
      For a reference work (a lexicon, a flora, a list of names), add **how an entry is built**: an agent reads some 20 finished
      entries of different size, notes what each paragraph does, tests the pattern over all entries by script, and describes the
      usual order with two or three linked examples (owner, 26-Dec-2026, for `loew`). Say what is a count and what is an impression.
- [ ] **Index of places and people** across the whole text (model: emden).
