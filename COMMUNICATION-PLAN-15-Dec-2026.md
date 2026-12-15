# How Open Seforim tells new visitors what it is: plan, 15-Dec-2026

The owner asked for advice "as a general expert and consultant for this kind of not-for-profit project" on how the
project communicates with new users (home page, GitHub READMEs and the rest), and approved all of it. This file is
the work list. Mark each item done here, with the date, when it is done.

## What is already good

- The AI disclosure is honest and early (second line of the home page: "The English is made with AI models from
  named printed editions, and it is open to correction").
- The about page (`about/index.html`) explains the method clearly: scan, digitize, translate, publish.
- Every work has a DOI (Zenodo), a licence (CC BY-SA 4.0 for texts, MIT for code), and an issue tracker.
- The repos have descriptions and topics (with the gaps listed in item 3).

The weak point is the first ten seconds, on the site and on GitHub.

## A. Quick fixes on GitHub (a few hours) — first

1. **The org profile on GitHub is stale.** `openseforim/.github`, file `profile/README.md`, is the first thing people
   see at <https://github.com/openseforim>. It lists 9 works, among them Bochart, Barhebraeus and Defus, which are not
   among the home page's readers; most of the 25 works on the home page are missing. Generate it from the same list
   as the home page (the `work.json` files that `openseforim-site/build.py` reads), so it cannot go stale again, and
   add three lines: what the project is, why it exists, how to help.
   - [x] done 15-Dec-2026: `build.py` writes `profile/README.md` (all works by subject, with reader, repo and status) into the clone `..\openseforim-dotgithub`; `py -3.13 build.py --profile` writes only the profile (see the site README). Pushed.
2. **The reader READMEs start with build plumbing.** Since 15-Dec-2026 the first paragraph under each title is the
   CI note ("The pages are built by GitHub Actions ..."). A new visitor should see, in this order:
   1. one sentence on what the book is and why it matters;
   2. a prominent "Read it" link;
   3. the status;
   4. how to cite (DOI);
   5. "Found a mistake?" with a link to open an issue;
   6. last, under "For developers": the build details (the CI note, local preview, scripts).

   Write the top block as a template in the kit (`openseforim-kit`) so the 21 READMEs stay alike. Do not change
   the description of the work or the translation notes themselves beyond moving them; the owner decides wording.
   - [x] done 15-Dec-2026: the kit README has the template ("A reader's README"); `openseforim-kit/scripts/readme_top_block.py` writes the top block (Read it, status, cite, "Found a mistake?") from `works.json` between markers and moved the build note to `## For developers` in all 21 readers. The descriptions are not changed. All 21 CI builds succeeded.
3. **Repo details.** Gaps found on 15-Dec-2026:
   - `kaftor-va-ferah`: no description, no homepage link;
   - `maggid-meisharim`, `zunz-vortraege`: no homepage link;
   - `mishnat-eretz-yisrael`, `kit`: no topics.

   Use one shared set of topics on every reader repo, so they are found together: `judaica`, `hebrew`,
   `english-translation`, `digital-humanities`, `open-access` (plus the work's own, such as `talmud`, `kabbalah`).
   - [x] done 15-Dec-2026: description and homepage set; topics `judaica`, `hebrew`, `english-translation`, `digital-humanities`, `open-access`, `open-seforim` added to the 25 reader repos with an English translation (Barhebraeus: no `hebrew`, no `english-translation`); `german`, `yiddish`, `aramaic`, `mishnah`, `geography` added where they apply; `kit` has topics.

## B. The home page (the main front door)

4. **Lead with the gap, not the method.** Now: "Hebrew and Judaica books in English, beside the original text and
   the page scans." Accurate, but general. What is special is that most of these works were never in English. For
   example: "Classic works of Jewish scholarship, most never translated into English, free to read beside the
   original and the page scan." (Wording: the owner's decision.)
   - [x] done 15-Dec-2026: the hero says "Most of these books were never in English. Now you can read them, free.", with three gains: in English (most for the first time), the original as digital text (search, copy, font and size), open and online also where a printed translation exists.
5. **Help a first visit before the catalogue.** The page goes straight to filters and 25 cards: good for a returning
   reader, hard for a new one. Above the catalogue:
   - a small picture of a reader page (the side-by-side view explains itself);
   - one line on who it is for (students, scholars, curious readers);
   - "Start here": three picks, each with a one-line reason (for example Glikl's memoirs, *Ari Nohem*, Weiss).
     (The picks: the owner's decision.)
   - [x] done 15-Dec-2026: picture of a reader page in the sentence view (the Ḥida in Venice, `assets/home-reader.webp`), "Browse the works" button, and "Find your way in" with three picks chosen by the owner: Taḥkemoni, Ma'agal Tov, Weiss (`HOME_PICKS` in `build.py`).
6. **Answer the trust question.** A reader's first question about an AI translation is "can I rely on this?". Give
   each work one short label for how much a person has checked it, for example "machine translation", "checked by
   the editor", "reviewed in full". Hyman already makes the distinction; make it the same everywhere (a field in
   `work.json`), and link the label to how corrections work. (The labels: the owner's decision.)
   - [ ] not done: the owner decided on 15-Dec-2026 to show no review labels for now.
7. **Show the person.** The editor's name is at the bottom of the about page. On a small non-profit project, one
   line on the home page ("Edited by Ezra Brand, who chooses the works and checks the editions") builds more trust
   than method text.
   - [x] done 15-Dec-2026: editor line on the home page, with the sentence on how the English is made.

## C. Keeping readers and growing

8. **A way to follow the project.** New parts come out often, but a visitor cannot follow them. A "What's new" page
   and an RSS feed (both can be made by `build.py` from the git history or the `work.json` status lines), and a link
   to the Substack.
   - [ ] done
9. **A clear way to help.** A short "Help" page: report a mistake, suggest a book, point to a better scan. An issue
   template for corrections in each reader repo (`.github/ISSUE_TEMPLATE/correction.md`). Volunteers come when the
   first step is small and clear.
   - [x] done 15-Dec-2026: `/help/` (reading a work, reporting a mistake, other ways to help), linked from the menu, the Display panel, the footers, About and the home page. One form for all repos, in the org repo `openseforim/.github` (`.github/ISSUE_TEMPLATE/`: `correction.yml`, `better-scan.yml`, `config.yml` with Suggest a book and Help); labels `correction` and `scan` in every public repo. "Report a mistake" (`os.js`, kit `postbuild`) opens the form with the passage filled in.
10. **A one-page explainer for partners.** The diagram (`openseforim-kit/docs/how-it-works.svg`) plus three numbers
    (works, pages, languages), for libraries, Sefaria, teachers of university courses, possible funders.
    - [ ] done
11. **Measure the first visit.** GoatCounter is in place. Watch two numbers: the share of home-page visitors who open
    a reader, and the number of correction issues. Then a home-page change can be judged.
    - [ ] done

## Order

A (items 1–3) first: fast, free, and the stale org profile is the most visible fault. Then B, where items 4–6 need
the owner's choices (wording, picks, labels): propose drafts, do not publish them unasked. Then C.
