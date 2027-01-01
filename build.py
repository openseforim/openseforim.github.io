"""Build the openseforim.org landing page, sitemap.xml and robots.txt from the readers' work.json files.

py -3.13 build.py   (run from this folder; the reader clones are siblings in ..\\)
    The downloads and the search index of a reader are made by the reader's own build on GitHub Actions (build
    kit, since 18-Dec-2026 for every reader): this script makes none. downloads/<slug>/ here holds only the
    whole-work files of before that day, kept for old links.
py -3.13 build.py --next         (only /next/ and next/candidates.json, from works.json as it is; no reader clone needed.
                                  GitHub Actions runs this each day and after a manual start: .github/workflows/next.yml)
py -3.13 build.py --home         (the home page, works.json, the titles in os.js and /next/, from each reader's LIVE
                                  work.json at openseforim.org/<slug>/work.json; no reader clone needed. The workflow
                                  next.yml runs this each day, so a new status label of a reader comes to the home page
                                  with no local build.)
py -3.13 build.py --allow-unclean arukh,weiss   (or "all": read these readers though their clone is unclean)
A reader whose clone has files that are not committed, or commits that are not pushed or not pulled, is NOT read:
its pages can show another session's unfinished work. Its entry and sitemap lines stay as they are, and
the build says so (WARNING lines, and a list at the end). --only SLUG reads that reader in any state. Commit and
push a reader before the site build.
At the end the build names the works whose entry in works.json differs from the last commit: commit only your own.
Add a line to WORKS when a repo moves into the org. Rerun after a reader adds pages or changes work.json.
"""
import html, json, os, re, subprocess, sys
from datetime import date
from pathlib import Path

from oskit import titles
import contents_page
sys.stdout.reconfigure(encoding="utf-8")

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
# slug: (local folder, Pages source folder inside it)
WORKS = {
    "emden": ("emden-megillat-sefer", "docs"),
    "hyman": ("hyman-toldot", "."),
    "meiri-avot-introduction": ("meiri-avot-introduction", "docs"),
    "immanuel": ("immanuel-mahberot", "docs"),
    "golden-age-poems": ("golden-age-poems", "docs"),
    "hai-ben-mekitz": ("hai-ben-mekitz", "docs"),
    "tahkemoni": ("tahkemoni", "docs"),
    "meshal-ha-kadmoni": ("meshal-ha-kadmoni", "docs"),
    "even-bohan": ("even-bohan", "docs"),
    "yesod-olam": ("yesod-olam", "docs"),
    "maaseh-shimshon": ("maaseh-shimshon", "docs"),
    "migdal-oz": ("migdal-oz", "docs"),
    "la-yesharim-tehillah": ("la-yesharim-tehillah", "docs"),
    "iggerot-kenaot": ("iggerot-kenaot", "docs"),
    "ari-nohem": ("ari-nohem", "docs"),
    "tzitzat-novel-tzvi": ("tzitzat-novel-tzvi", "docs"),
    "maggid-meisharim": ("maggid-meisharim", "docs"),
    "mishnat-eretz-yisrael": ("mishnat-eretz-yisrael", "docs"),
    "kaftor-va-ferah": ("kaftor-va-ferah", "docs"),
    "maagal-tov": ("maagal-tov", "docs"),
    "glikl": ("glikl", "docs"),
    "zunz-namen": ("zunz-namen", "docs"),
    "zunz-vortraege": ("zunz-vortraege", "docs"),
    "weiss": ("weiss-dor-dor", "docs"),
    "frankel-mevo": ("frankel-mevo", "docs"),
    "frankel-darkhe": ("frankel-darkhe", "docs"),
    "rapoport-toladot": ("rapoport-toladot", "docs"),
    "krochmal-moreh": ("krochmal-moreh", "docs"),
    "arukh": ("arukh", "docs"),
    "geonic-glossaries": ("geonic-glossaries", "docs"),
    "meor-einayim": ("meor-einayim", "docs"),
    "bochart": ("bochart-hierozoicon", "docs"),
    "lewysohn": ("lewysohn-zoologie", "docs"),
    "loew": ("low-flora", "docs"),
    "krauss-lehnwoerter": ("krauss-lehnwoerter", "docs"),
    "krauss-archaeologie": ("krauss-archaeologie", "docs"),
    "barhebraeus": ("barhebraeus-chronography", "docs"),
    "defus": ("defus", "."),
    "bacher-tannaiten": ("bacher-tannaiten", "docs"),
    "bacher-pal-amoraeer": ("bacher-pal-amoraeer", "docs"),
    "tzarfati-yeriah": ("tzarfati-yeriah", "docs"),
}
# the home page lists the works by subject; a work not listed here goes to "Other"
GROUPS = [
    ("History of the Mishnah and the Talmud", ["zunz-vortraege", "weiss", "frankel-darkhe", "frankel-mevo", "bacher-tannaiten", "bacher-pal-amoraeer", "hyman", "mishnat-eretz-yisrael",
                                               "meiri-avot-introduction"]),
    ("Kabbalah, philosophy and controversy", ["tzarfati-yeriah", "maggid-meisharim", "ari-nohem", "tzitzat-novel-tzvi", "iggerot-kenaot", "meor-einayim", "krochmal-moreh"]),
    ("Memoirs and travel", ["emden", "maagal-tov", "glikl"]),
    ("Jewish history and names", ["rapoport-toladot", "zunz-namen"]),
    ("Hebrew literature", ["golden-age-poems", "hai-ben-mekitz", "tahkemoni", "meshal-ha-kadmoni", "immanuel", "even-bohan", "yesod-olam", "maaseh-shimshon", "migdal-oz", "la-yesharim-tehillah"]),
    ("Daily life, land, animals and plants", ["kaftor-va-ferah", "bochart", "lewysohn", "loew", "krauss-archaeologie"]),
    ("Source texts and tools", ["arukh", "krauss-lehnwoerter", "geonic-glossaries", "barhebraeus", "defus"]),
]
# the year a work was written or first printed (approximate): the order inside a subject, and the order by period.
# A work with no year here goes last.
YEAR = {
    "tzarfati-yeriah": 1350,
    "bacher-pal-amoraeer": 1892,
    "bacher-tannaiten": 1884,
    "geonic-glossaries": 987, "arukh": 1101, "golden-age-poems": 1140, "hai-ben-mekitz": 1139, "tahkemoni": 1220, "iggerot-kenaot": 1232, "meshal-ha-kadmoni": 1281, "barhebraeus": 1286, "meiri-avot-introduction": 1300, "even-bohan": 1322,
    "kaftor-va-ferah": 1322, "immanuel": 1328, "maggid-meisharim": 1550, "meor-einayim": 1573, "ari-nohem": 1639, "yesod-olam": 1642,
    "bochart": 1663, "tzitzat-novel-tzvi": 1665, "glikl": 1691, "maaseh-shimshon": 1724, "migdal-oz": 1727, "la-yesharim-tehillah": 1743, "emden": 1752, "maagal-tov": 1753,
    "rapoport-toladot": 1829, "zunz-vortraege": 1832, "zunz-namen": 1837, "krochmal-moreh": 1851, "lewysohn": 1858, "frankel-darkhe": 1859, "frankel-mevo": 1870, "weiss": 1871, "krauss-lehnwoerter": 1899, "krauss-archaeologie": 1910, "hyman": 1910, "loew": 1924,
    "mishnat-eretz-yisrael": 2008, "defus": 2026,
}
PERIODS = [(1500, "Medieval (to 1500)"), (1800, "Early modern (1500–1800)"), (10 ** 6, "Modern (from 1800)")]
# the language of the source text: work.json's source_lang (a code or a name); with none, Hebrew
LANG_NAMES = {"he": "Hebrew", "la": "Latin", "de": "German", "syr": "Syriac", "yi": "Yiddish"}
SOURCE_LANG = {"glikl": "Yiddish"}
SKIP_PARTS = {"pipeline", "node_modules", ".git", "scans"}
e = html.escape


# Files that tools/citation_files.py of this repository writes into a reader clone: they do not make it "unclean".
OWN_WRITES = {"CITATION.cff", ".zenodo.json"}
HELD = {}  # slug -> why its clone was not read (filled by load)


def clone_state(repo):
    """Why the clone `repo` is not the published state of its reader: a list of reasons, empty when it is clean.
    Unclean = files changed or new and not committed, or commits not pushed, or commits of origin not pulled (as
    the local refs know them: no fetch is made here). The built pages are made from the working files, so pages of
    an unclean clone can show work that another session has not finished (17-Dec-2026: an Arukh letter in work
    came into the home page, the sitemap and works.json with a commit that added another reader)."""
    r = subprocess.run(["git", "-C", str(repo), "status", "--porcelain", "-b"], capture_output=True, text=True,
                       encoding="utf-8")
    if r.returncode:
        return []  # not a git repository: nothing to compare with
    lines = r.stdout.splitlines()
    why = []
    m = re.search(r"\[(.+)\]$", lines[0]) if lines else None
    if m:
        why.append(m.group(1) + " (commits against origin)")
    files = [l[3:].strip('"') for l in lines[1:] if l[3:].strip('"') not in OWN_WRITES]
    if files:
        why.append(f"{len(files)} file{'s' if len(files) > 1 else ''} not committed ({', '.join(files[:3])}{', ...' if len(files) > 3 else ''})")
    return why


def load(allow=()):
    """The works. `allow`: slugs whose clone is read also when it is unclean ("all" for every one)."""
    works = []
    # A reader whose folder is not on this disk keeps its entry of works.json, its downloads, its search index and
    # its lines of the sitemap as they are (they were made when the folder was here). So one reader can be built and
    # published without a clone of every other reader.
    kept = {w["slug"]: w for w in json.loads((HERE / "works.json").read_text(encoding="utf-8"))}
    for slug, (folder, src) in WORKS.items():
        base = (ROOT / folder / src).resolve()  # a clone can be a junction to another drive: one real path for all tools
        if not (base / "work.json").exists():
            if slug not in kept:
                sys.exit(f"{slug}: no {base / 'work.json'} and no entry in works.json")
            w = dict(kept[slug])
            w["_base"], w["_absent"] = None, True
            print(f"{slug}: folder not on disk; entry, downloads and sitemap lines kept as they are", flush=True)
            works.append(w)
            continue
        why = [] if slug in allow or "all" in allow else clone_state(ROOT / folder)
        if why:
            if slug not in kept:
                sys.exit(f"{slug}: a new reader, and its clone is unclean: {'; '.join(why)}.\n"
                         f"Commit and push the reader first, or give --allow-unclean {slug}")
            HELD[slug] = "; ".join(why)
            w = dict(kept[slug])
            w["_base"], w["_absent"] = None, True
            print(f"WARNING {slug}: clone unclean ({HELD[slug]}): NOT read; entry, downloads and sitemap lines "
                  f"kept as they are. To read it: --allow-unclean {slug}", flush=True)
            works.append(w)
            continue
        w = json.loads((base / "work.json").read_text(encoding="utf-8"))
        assert w["slug"] == slug, (slug, w["slug"])
        w["_base"] = base
        works.append(w)
    return sorted(works, key=lambda w: w.get("order", 999))


def ital(s):
    """Escape, then show *Book Title* in italics (work.json marks titles with asterisks)."""
    return re.sub(r"\*(.+?)\*", r"<i>\1</i>", e(s))


# "Find your way in" on the home page: (for whom, slug, title HTML, date and language, one-line reason).
# The owner chose these three on 15-Dec-2026.
HOME_PICKS = [
    ("For a first read", "tahkemoni", "Judah al-Ḥarizi, <i>The Book of Taḥkemoni</i>", "about 1220 · Hebrew",
     "Rhymed tales of wit, travel and wordplay: the Hebrew maqamat, with the English line by line."),
    ("For history and travel", "maagal-tov", "The Ḥida, <i>The Good Path</i> (<i>Ma'agal Tov</i>)", "1753–1778 · Hebrew",
     "A Jerusalem emissary’s diary of two journeys through Italy, France, Holland and England: "
     "communities, libraries and manuscripts."),
    ("For students of the Talmud", "weiss", "I. H. Weiss, <i>Each Generation and Its Interpreters</i> (<i>Dor Dor ve-Dorshav</i>)", "1871–1891 · Hebrew",
     "The classic history of the Oral Law, from the Bible to the sixteenth century, in five volumes."),
]


def home_facts(w):
    """What a row of the home page shows, and what its filters read."""
    st = w.get("status_label", "")
    word, _, extent = st.partition(" · ")
    # the four status words (28-Dec-2026): Complete = the whole work, or all of it but a section that the label names;
    # Selected chapters = finished, but only a part of the work; In progress; Prototype
    if word.startswith("In progress"):
        key, word = "progress", "In progress"
    elif word.startswith("Selected chapters"):
        key = "selected"
    elif word.startswith(("Sample", "Prototype")):
        key = "sample"
    else:
        key, word, extent = "complete", "Complete", (extent if word == "Complete" else st)
    m = re.match(r"(.*?)\s*\(([^()]*\d[^()]*)\)\s*$", w.get("author", ""))
    lang = w.get("source_lang") or SOURCE_LANG.get(w["slug"], "he")
    year = YEAR.get(w["slug"], 9999)
    return {"status": key, "word": word, "extent": extent, "author": m.group(1) if m else w.get("author", ""),
            "dates": m.group(2) if m else "", "lang": LANG_NAMES.get(lang, lang), "year": year,
            "period": next(i for i, (end, _) in enumerate(PERIODS) if year < end)}


def author_cell(f):
    """The author, the dates and (on a phone) the language, with a dot between those that are there."""
    who = (f'<b>{e(f["author"])}</b>' if f["author"] else "") + (f' · {e(f["dates"])}' if f["dates"] else "")
    return who + f'<span class="lgm">{" · " if who else ""}{e(f["lang"])}</span>'


def title_cell(w):
    """The titles of a row (since 27-Dec-2026): the English title (the link colour), a few words that say what the
    book is, then the original title and the Hebrew one. The list of the English titles is in the kit (oskit.titles)."""
    en, desc = titles.english(w)
    orig = titles.original(w)
    he = f'<span class="he" lang="he" dir="rtl">{e(w["title_he"])}</span>' if w.get("title_he") else ""
    if not en:
        return f'<span class="tt">{ital(orig)}</span><span class="ot">{he}</span>'
    ot = " · ".join(x for x in (ital(orig), he) if x)
    return (f'<span class="tt"><i>{e(en)}</i></span>' + (f'<span class="ds">{e(desc)}</span>' if desc else "")
            + (f'<span class="ot">{ot}</span>' if ot else ""))


def llms_txt(works):
    """/llms.txt, the entry for AI agents (site issue 50), from works.json: what the library is, how a passage is addressed and cited, and the
    works. The files that it names are made by the repository openseforim/data each day, for each work that has passages (not a catalogue)."""
    D = "https://openseforim.org/data"
    by = {w["slug"]: w for w in works}
    listed = {s for _, slugs in GROUPS for s in slugs}
    groups = [(t, [by[s] for s in slugs if s in by]) for t, slugs in GROUPS] + [("Other", [w for w in works if w["slug"] not in listed])]
    plain = lambda s: re.sub(r"\*(.+?)\*", r"\1", s or "").replace("[", "(").replace("]", ")")  # noqa: E731
    texts = [w for w in works if w.get("kind") != "catalogue"]
    out = ["# Open Seforim", "",
           f"> A free library of {len(texts)} Hebrew and Judaica works, and older scholarship about them: the original text (Hebrew, Aramaic, Yiddish, German, Latin, "
           "Syriac) with an English translation beside it, passage by passage.", "",
           "The original texts come from named printed editions. The English is made with AI models and corrected by the editor, Ezra Brand; ⚠ notes mark uncertain "
           "readings and renderings. Texts and translations: CC BY-SA 4.0.", "",
           "## Find a passage", "",
           f"1. Choose a work below. Its link is a Markdown list of its chapters. All the works with their files and numbers: {D}/works.json",
           f"2. Read the chapter in Markdown: the address of the page with `/data` before the work and `.md` for `.html`. The page "
           f"https://openseforim.org/weiss/part-18.html is {D}/weiss/part-18.md. In it, each passage has its ID in a heading (`### u5`), then the original and the English. "
           "A long chapter lists its parts at the top; each part has less than 50,000 characters and holds the notes on its passages.",
           f"3. To search by program: `{D}/<work>.jsonl` has one passage a line. The whole library, as JSONL, Parquet, and SQLite with a text index: see the guide.",
           "4. To search all the works at once, use JavaScript, in a browser or in Node: `const { openLibrary } = await import('https://openseforim.org/search/library.js'); "
           "const library = await openLibrary('https://openseforim.org/search/index/'); const found = await library.search('מים חיים'); "
           "await library.read(found.list.slice(0, 5))` gives the passages, with `href`, `en` and the original (Node: see the guide). "
           "The page for people: `https://openseforim.org/search/?q=living+water`",
           "5. Search in Hebrew and in English, and with synonyms: the translation can have another word than the one you think of.", "",
           "## Cite a passage", "",
           "- The address of a passage is `https://openseforim.org/<work>/<page>.html#<ID>`, for example https://openseforim.org/weiss/part-18.html#u5. It is lasting. Cite this "
           "address, not the Markdown copy.",
           "- Give the citation of the work, the chapter, the ID and the address. The line `cite` at the top of each Markdown chapter has them ready.",
           "- Quote only words that you have read in the file. Leave out the marks `[^n3]` (a note of the same page) and `[p. 343]` (a page of the printed book).",
           "- Say that the English is the translation of Open Seforim, and look at the notes on the passage: they say what is uncertain, and some are by the author, some by "
           "Open Seforim.", "",
           "## Guide", "",
           f"- [Guide for developers and AI agents]({D}/guide.md): all the files and fields, search with SQLite, examples, a check of a quotation", ""]
    for t, ws in groups:
        if not ws:
            continue
        out += [f"## {t}", ""]
        for w in sorted(ws, key=lambda w: YEAR.get(w["slug"], 9999)):
            en, desc = titles.english(w)
            f = home_facts(w)
            url = w.get("url") or f"https://openseforim.org/{w['slug']}/"
            name = plain(w["title"]) + (f" ({plain(en)})" if en and titles.key(en) not in titles.key(w["title"]) else "") + (f", {w['title_he']}" if w.get("title_he") else "")
            to = url if w.get("kind") == "catalogue" else f"{D}/{w['slug']}/index.md"
            bits = [plain(desc) or plain(w.get("summary")), f["lang"] if w.get("kind") != "catalogue" else "", plain(w.get("status_label") or f["word"]),
                    "a catalogue, with no text" if w.get("kind") == "catalogue" else f"to read: {url}"]
            out.append(f"- [{name}]({to}): " + "; ".join(b.rstrip(".") for b in bits if b))
        out.append("")
    return "\n".join(out)


def card(w):
    """One work, one row: the titles (title_cell); the author, the dates and the
    language; the status mark and the extent. The summary is in the row but hidden until "Summaries" is on."""
    f = home_facts(w)
    return (f'    <li data-st="{f["status"]}" data-lang="{e(f["lang"])}" data-y="{f["year"]}" data-p="{f["period"]}">'
            f'<a class="os-ct" href="/{w["slug"]}/"><span class="ti">{title_cell(w)}</span>'
            f'<span class="au">{author_cell(f)}</span>'
            f'<span class="lg">{e(f["lang"])}</span>'
            f'<span class="sx"><span class="os-st {f["status"]}">{e(f["word"])}</span><span class="ex">{ital(f["extent"])}</span></span>'
            f'<span class="sm">{ital(w.get("summary", ""))}</span></a></li>')


def by_subject(works):
    """[(subject, its works from the oldest to the newest)], for the home page and /contents/."""
    by = {w["slug"]: w for w in works}
    listed = {s for _, slugs in GROUPS for s in slugs}
    groups = [(t, [by[s] for s in slugs if s in by]) for t, slugs in GROUPS]
    groups.append(("Other", [w for w in works if w["slug"] not in listed]))
    return [(t, sorted(ws, key=lambda w: YEAR.get(w["slug"], 9999))) for t, ws in groups if ws]


def write_contents(works, network=True):
    contents_page.write(works, HERE, LIVE, by_subject(works), home_facts, ital, FOOT, network)


def landing(works):
    groups = by_subject(works)
    sections = "\n".join(f'  <h2 class="os-cat-h">{e(t)}<span class="n">{len(ws)}</span></h2>\n  <ul class="os-cat-list">\n'
                         + "\n".join(card(w) for w in ws)
                         + "\n  </ul>" for t, ws in groups)
    facts = [home_facts(w) for w in works]
    st_opts = "".join(f'<option value="{k}">{name} ({n})</option>' for k, name in
                      (("complete", "Complete"), ("selected", "Selected chapters"), ("progress", "In progress"), ("sample", "Prototype"))
                      if (n := sum(f["status"] == k for f in facts)))
    langs = {}
    for f in facts:
        langs[f["lang"]] = langs.get(f["lang"], 0) + 1
    lang_opts = "".join(f'<option value="{e(l)}">{e(l)} ({n})</option>' for l, n in sorted(langs.items(), key=lambda x: -x[1]))
    periods = e(json.dumps([t for _, t in PERIODS], ensure_ascii=False))
    ways = "".join(
        f'<li><a href="/{s}/"><span class="w">{e(w)}</span><span class="t">{t}</span><span class="m">{e(m)}</span>'
        f'<span class="r">{e(r)}</span></a></li>' for w, s, t, m, r in HOME_PICKS)
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Open Seforim: Hebrew and Judaica classics in English translation</title>
<meta name="description" content="Free English translations of classic Hebrew and Judaica books (Weiss, Hyman, Frankel, Emden, the Ḥida and more), beside the original text and the page scans.">
<meta property="og:title" content="Open Seforim"><meta property="og:type" content="website">
<link rel="canonical" href="https://openseforim.org/">
<link rel="stylesheet" href="/assets/os.css">
<script src="/assets/os.js" defer></script>
<script src="/assets/os-home.js" defer></script>
</head><body class="os-landing">
<main class="wrap os-hm" id="works">
  <section class="hero os-hero2">
    <div class="os-hero-t">
      <h1>Most of these books were never in English.<br>Now you can read them, free.</h1>
      <ul class="os-gains">
        <li><b>In English</b>, most of them for the first time.</li>
        <li><b>The original as digital text</b>, not only a scan: search it, copy it, set the font and the size.</li>
        <li><b>Open and online</b>, even where a printed translation exists: no paywall, no sign-up, an open license.</li>
      </ul>
      <p class="os-cta"><a class="os-btn" href="#os-cat">Browse the works</a> <a href="/about/">How the editions are made</a></p>
      <p class="os-cont" id="os-cont" hidden></p>
    </div>
    <figure class="os-hero-i"><a href="/maagal-tov/full-09.html#fr84-1" aria-label="Open this page of the Ḥida’s diary"><img src="/assets/home-reader.webp" srcset="/assets/home-reader-600.webp 600w, /assets/home-reader.webp 1200w" sizes="(max-width: 760px) 92vw, 560px" fetchpriority="high" alt="A reader page in the sentence view: each sentence of the Ḥida’s Hebrew diary beside its English, at his visit to Venice in 1776" width="1200" height="677"></a></figure>
  </section>
  <form class="os-hm-s" role="search" action="/search/">
    <input name="q" type="search" dir="auto" autocomplete="off" enterkeyhint="search" placeholder="Search inside all the works" aria-label="Search inside all the works">
    <button type="submit">Search</button>
  </form>
  <h2 class="os-ways-h">Find your way in</h2>
  <ul class="os-ways">{ways}</ul>
  <div class="os-ed"><span class="os-av" aria-hidden="true">EB</span><p><b>Edited by Ezra Brand,</b> who chooses the works and checks the editions. The English is made with AI models from named printed editions, and it is open to correction. <a href="/about/">About the project</a></p></div>
  <div class="os-cat-bar" id="os-cat-bar" hidden>
    <input id="os-cat-q" type="search" placeholder="Find a title or an author" aria-label="Find a work by title or author">
    <select id="os-cat-order" aria-label="Order of the list"><option value="subject">By subject</option><option value="period">By period</option><option value="title">By title, A–Z</option></select>
    <select id="os-cat-status" aria-label="Status"><option value="">Any status</option>{st_opts}</select>
    <select id="os-cat-lang" aria-label="Language of the source text"><option value="">Any language</option>{lang_opts}</select>
    <button id="os-cat-sum" type="button" aria-pressed="false">Summaries</button>
    <span class="os-cat-count" id="os-cat-count" aria-live="polite"></span>
  </div>
  <div id="os-cat" data-periods="{periods}">
{sections}
  </div>
</main>
{FOOT}
</body></html>
'''


# ---- the org profile on GitHub (github.com/openseforim): profile/README.md of the repo openseforim/.github,
# local clone ..\openseforim-dotgithub. Made from the same list as the home page, so it cannot go stale.
PROFILE = ROOT / "openseforim-dotgithub" / "profile" / "README.md"


def profile_md(works):
    by = {w["slug"]: w for w in works}
    listed = {s for _, slugs in GROUPS for s in slugs}
    groups = [(t, [by[s] for s in slugs if s in by]) for t, slugs in GROUPS]
    groups.append(("Other", [w for w in works if w["slug"] not in listed]))
    cell = lambda s: s.replace("|", "\\|")
    out = ["# Open Seforim", "",
           "Free English translations of Hebrew and Judaica classics, beside the original text and the page scans. "
           "Read them at **[openseforim.org](https://openseforim.org/)**.", "",
           "[**Watch the 43-second tour of Open Seforim**](https://openseforim.org/about/#tour)", "",
           "[![Open Seforim video tour](https://openseforim.org/assets/Open-Seforim-poster.jpg)](https://openseforim.org/about/#tour)", "",
           "Why: so that readers who do not read the original language can read these books, with the source always "
           "beside the English. The English is made with AI models from named printed editions, and it is open to "
           "correction: [how the editions are made](https://openseforim.org/about/).", "",
           "To help: found a mistake? Open an issue on the work's repository. To suggest a book, open an issue at "
           "[openseforim/candidates](https://github.com/openseforim/candidates).", ""]
    for t, ws in groups:
        if not ws:
            continue
        out += [f"## {t}", "", "| Work | Reader | Repository | Status |", "|---|---|---|---|"]
        for w in sorted(ws, key=lambda w: YEAR.get(w["slug"], 9999)):
            url = w.get("url") or f"https://openseforim.org/{w['slug']}/"
            repo = w.get("repo") or f"https://github.com/openseforim/{w['slug']}"
            st = w.get("status_label") or home_facts(w)["word"]
            out.append(f"| {cell(w['title'])} | [{url.split('://', 1)[1].rstrip('/')}]({url}) "
                       f"| [{repo.rstrip('/').rsplit('/', 1)[1]}]({repo}) | {cell(st)} |")
        out.append("")
    out += ["Texts and translations are under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); code is "
            "under MIT. To cite a work, use the citation in the footer of its reader (with its Zenodo DOI where there is one). "
            "Edited by [Ezra Brand](https://www.ezrabrand.com/).", "",
            "<!-- Made by openseforim.github.io/build.py from the readers' work.json files. Do not edit by hand. -->", ""]
    return "\n".join(out)


def write_profile(works):
    if not PROFILE.parent.parent.is_dir():
        print(f"org profile: no clone at {PROFILE.parent.parent}; not written", flush=True)
        return
    PROFILE.parent.mkdir(exist_ok=True)
    PROFILE.write_text(profile_md(works), encoding="utf-8", newline="\n")
    print(f"org profile: {PROFILE} ({len(works)} works)", flush=True)


FOOT = ('<footer class="os-foot"><div class="os-foot-in"><div class="os-brand"><p>Open Seforim — open readers for Hebrew '
        'and Judaica texts, by Ezra Brand · <a href="/about/">About</a> · <a href="/help/">Help</a> · <a href="/contents/">All contents</a> · '
        '<a href="/next/">Planned works</a> · <a href="/resources/">Resources</a> · <a href="/data/">For developers and AI</a> · '
        '<a href="https://www.ezrabrand.com/">ezrabrand.com</a> · <a href="https://github.com/openseforim">GitHub</a></p></div></div></footer>')

# ---- /next/: planned and proposed works, from the openseforim/candidates repo (local clone ..\openseforim-candidates)
CANDIDATES = ROOT / "openseforim-candidates"
CAND_REPO = "https://github.com/openseforim/candidates"
# the sections of the page, in order: key, heading, status mark (word, class of .os-st), note
STATES = [("started", "In progress", ("In progress", "progress"), "A reader on this site that is not complete yet."),
          ("queued", "Next in the queue", ("Queued", "queued"), "The works that come next, in this order."),
          ("researched", "Researched", ("Researched", "researched"), "Scans and existing work checked; ready for a pilot."),
          ("proposed", "Proposed", ("Proposed", "sample"), "Not checked yet: the details must be verified."),
          ("done", "Complete", ("Complete", "complete"), "A reader on this site, complete in its planned extent."),
          ("set-aside", "Set aside", ("Set aside", "sample"), "Not a target for now, for the reason given.")]
ROADMAP = f"{CAND_REPO}/issues/1"


def md_inline(s):
    """*italics*, **bold**, `code` and [links](url) in candidate files, after escaping."""
    s = e(s, quote=False)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    s = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", lambda m: f'<a href="{m.group(2)}" rel="noopener">{m.group(1)}</a>', s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    return re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<i>\1</i>", s)


def note_block(para):
    """One paragraph of the notes. A block in which each line starts with | is a table (first row = the heads)."""
    lines = para.splitlines()
    if len(lines) < 2 or not all(x.lstrip().startswith("|") for x in lines):
        return f"<p>{md_inline(para)}</p>"
    cells = [[md_inline(x.strip()) for x in re.split(r"(?<!\\)\|", line.strip().strip("|"))] for line in lines]
    body = [r for r in cells[1:] if not all(re.fullmatch(r":?-+:?", x) for x in r)]
    tr = lambda r, tag: "<tr>" + "".join(f"<{tag}>{x}</{tag}>" for x in r) + "</tr>"  # noqa: E731
    return (f'<div class="nx-tw"><table><thead>{tr(cells[0], "th")}</thead>'
            f'<tbody>{"".join(tr(r, "td") for r in body)}</tbody></table></div>')


def load_candidates():
    out = []
    for p in sorted((CANDIDATES / "candidates").glob("*.md")):
        t = p.read_text(encoding="utf-8")
        m = re.match(r"---\n(.*?)\n---\n?(.*)", t, re.S)
        if not m:
            continue
        c = dict(line.split(": ", 1) for line in m.group(1).splitlines() if ": " in line)
        c["slug"], c["notes"] = p.stem, m.group(2).strip()
        out.append(c)
    return out


def list_date():
    """The day of the last change of the candidate files (the last commit of that clone), so that a build with no
    change of the list writes the same page again. With no git history: today."""
    r = subprocess.run(["git", "-C", str(CANDIDATES), "log", "-1", "--format=%cs", "--", "candidates"],
                       capture_output=True, text=True)
    if subprocess.run(["git", "-C", str(CANDIDATES), "status", "--porcelain", "--", "candidates"],
                      capture_output=True, text=True).stdout.strip():
        return date.today()  # a change that is not committed yet
    try:
        return date.fromisoformat(r.stdout.strip())
    except ValueError:
        return date.today()


def candidates_json(cands, works=()):
    """next/candidates.json: the list as data (the header keys of each file, the notes, and the section of the page)."""
    labels = {w["url"]: w.get("status_label", "") for w in works if w.get("url")}
    rows = []
    for c in cands:
        f = cand_facts(c, labels)
        rows.append({"slug": c["slug"], "section": f["key"], "language_group": f["lang"], "stage_shown": f["stage"],
                     **{k: v for k, v in c.items() if k != "slug"},
                     "page": f"https://openseforim.org/next/#{c['slug']}",
                     "source": f"{CAND_REPO}/blob/main/candidates/{c['slug']}.md"})
    return json.dumps({"about": "Candidate works of Open Seforim, from github.com/openseforim/candidates (CC BY-SA 4.0)",
                       "state": list_date().isoformat(), "works": rows}, ensure_ascii=False, indent=1) + "\n"


def write_next(ws):
    """/next/ and its data file; then the check of the candidate files (tools/check.py of that repository)."""
    cands = load_candidates()
    (HERE / "next").mkdir(exist_ok=True)
    (HERE / "next" / "index.html").write_text(next_page(cands, ws), encoding="utf-8")
    (HERE / "next" / "candidates.json").write_text(candidates_json(cands, ws), encoding="utf-8")
    print(f"next/index.html, next/candidates.json: {len(cands)} candidates", flush=True)
    check = CANDIDATES / "tools" / "check.py"
    if check.exists():
        r = subprocess.run([sys.executable, str(check), "--works", str(HERE / "works.json")], capture_output=True,
                           text=True, encoding="utf-8")
        faults = [line for line in r.stdout.splitlines() if line.startswith(("ERROR", "WARN"))]
        print("\n".join(["candidate files, to correct:"] + ["  " + x for x in faults]) if faults
              else "candidate files: no fault", flush=True)


def cand_facts(c, labels):
    """What a row of /next/ shows. A work with a `queue` number that is not yet a reader stands in the queue section.
    The extent of a reader comes from its status line in works.json, so it is never older than the home page."""
    key = c.get("status", "proposed")
    if c.get("queue") and key in ("researched", "proposed"):
        key = "queued"
    m = re.match(r"(.*?)\s*\(([^()]*\d[^()]*)\)\s*$", c.get("author", ""))
    lang = re.split(r"[ ,(]", c.get("language", "Hebrew"), maxsplit=1)[0]
    stage = c.get("stage", "")
    if not stage and c.get("reader") in labels:
        stage = labels[c["reader"]].partition(" · ")[2] or labels[c["reader"]]
    t = re.match(r"[^*]+, (\*.+)$", c["title"])  # "Author, *Title*": the author has a column of its own
    return {"key": key, "author": m.group(1) if m else c.get("author", ""), "dates": m.group(2) if m else "",
            "lang": {"Western": "Yiddish"}.get(lang, lang), "stage": stage, "title": t.group(1) if t else c["title"],
            "queue": int(c["queue"]) if key == "queued" else 0}


def cand_row(c, f, mark):
    he = f'<span class="he" lang="he" dir="rtl">{e(c["title_he"])}</span>' if c.get("title_he") else ""
    qn = f'<span class="qn">{f["queue"]}</span>' if f["queue"] else ""
    rows = [f'<p>{md_inline(c.get("why", ""))}</p>']
    for key, label in (("published", "Editions"), ("language", "Language"), ("scans", "Scans"),
                       ("existing", "Existing work"), ("reason", "Set aside because")):
        if c.get(key):
            rows.append(f'<p><b>{label}:</b> {md_inline(c[key])}</p>')
    rows.extend(note_block(para.strip()) for para in re.split(r"\n\s*\n", c["notes"]) if para.strip())
    rows.append(f'<p class="cmeta">Checked: {e(c.get("checked", "not checked"))} · added {e(c.get("added", ""))} · '
                f'<a href="{CAND_REPO}/blob/main/candidates/{c["slug"]}.md">Source file</a></p>')
    if c.get("reader"):
        rows.insert(0, f'<p><a class="open" href="{e(c["reader"])}">Open the reader →</a></p>')
    return (f'    <details class="os-nx" id="{c["slug"]}" data-st="{f["key"]}" data-lang="{e(f["lang"])}">'
            f'<summary><span class="ti"><span class="tt">{qn}{md_inline(f["title"])}</span>{he}</span>'
            f'<span class="au">{author_cell(f)}</span>'
            f'<span class="lg">{e(f["lang"])}</span>'
            f'<span class="sx"><span class="os-st {mark[1]}">{mark[0]}</span><span class="ex">{md_inline(f["stage"])}</span></span></summary>'
            f'<div class="nx-d">{"".join(rows)}</div></details>')


def next_page(cands, works=()):
    labels = {w["url"]: w.get("status_label", "") for w in works if w.get("url")}
    facts = [(c, cand_facts(c, labels)) for c in cands]
    plain = lambda s: re.sub(r"[^a-z ]", "", s.lower())  # noqa: E731
    parts, n_st = [], {}
    for key, label, mark, note in STATES:
        cs = sorted((cf for cf in facts if cf[1]["key"] == key),
                    key=lambda cf: (cf[1]["queue"], plain(cf[1]["author"]), plain(cf[1]["title"])))
        n_st[key] = len(cs)
        if cs:
            parts.append(f'  <section class="os-nx-sec" data-st="{key}">\n'
                         f'  <h2 class="os-cat-h">{label}<span class="n">{len(cs)}</span><span class="nt">{note}</span></h2>\n'
                         + "\n".join(cand_row(c, f, mark) for c, f in cs) + "\n  </section>")
    langs = {}
    for _, f in facts:
        langs[f["lang"]] = langs.get(f["lang"], 0) + 1
    lang_opts = "".join(f'<option value="{e(l)}">{e(l)} ({n})</option>' for l, n in sorted(langs.items(), key=lambda x: -x[1]))
    st_opts = "".join(f'<option value="{k}">{label} ({n_st[k]})</option>' for k, label, _, _ in STATES if n_st[k])
    today = list_date().strftime("%d-%b-%Y")
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Planned and proposed works · Open Seforim</title>
<meta name="description" content="What Open Seforim is working on, what comes next, and the works that could become new readers: where the scans are, and what is already translated.">
<link rel="canonical" href="https://openseforim.org/next/">
<link rel="alternate" type="application/json" href="/next/candidates.json" title="The list as data">
<link rel="stylesheet" href="/assets/os.css">
<script src="/assets/os.js" defer></script>
<link rel="stylesheet" href="/assets/os-next.css">
<script src="/assets/os-next.js" defer></script>
</head><body class="os-landing">
<main class="wrap os-hm" id="works">
  <section class="hero">
    <h1>Planned and proposed works</h1>
    <p>What is in work, what comes next, and the works that could become new readers. Each must be in the public domain, and should not already have a good open translation.</p>
    <p class="os-hero-method">{n_st["started"]} in progress · {n_st["queued"]} in the queue · {n_st["researched"] + n_st["proposed"]} more candidates · {n_st["done"]} complete. State of the list: {today}. Select a work to see its scans and the existing translations.</p>
    <p class="hero-actions"><a class="open" href="{CAND_REPO}/issues/new?template=suggest-a-work.yml">Suggest a work</a> <a href="{ROADMAP}">The roadmap, with the details of each step</a> <a href="{CAND_REPO}">The list on GitHub</a> <a href="/next/candidates.json">The list as data (JSON)</a></p>
  </section>
  <div class="os-cat-bar" id="os-cat-bar" hidden>
    <input id="os-cat-q" type="search" placeholder="Find a title or an author" aria-label="Find a work by title or author">
    <select id="os-cat-status" aria-label="Status"><option value="">Any status</option>{st_opts}</select>
    <select id="os-cat-lang" aria-label="Language of the source text"><option value="">Any language</option>{lang_opts}</select>
    <span class="os-cat-count" id="os-cat-count" aria-live="polite"></span>
  </div>
  <div id="os-nx">
{chr(10).join(parts)}
  </div>
</main>
{FOOT}
</body></html>
'''


# ---- /resources/: open scans, texts and catalogues (data in resources.json)
def res_card(r):
    he = f'\n      <div class="he" lang="he" dir="rtl">{e(r["he"])}</div>' if r.get("he") else ""
    tip = f'\n      <p class="tip">{md_inline(r["tip"])}</p>' if r.get("tip") else ""
    return f'''    <article class="card">
      <h3><a href="{e(r["url"])}" rel="noopener">{e(r["name"])}</a></h3>{he}
      <div class="meta">{e(r["access"])}</div>
      <p>{md_inline(r["what"])}</p>{tip}
    </article>'''


def resources_page(data):
    parts = [f'  <h2 class="sect" id="{re.sub(r"[^a-z]+", "-", s["title"].lower()).strip("-")}">{e(s["title"])} '
             f'<span class="count">{len(s["items"])}</span></h2>\n  <p class="sect-note">{e(s["note"])}</p>\n'
             f'  <section class="grid">\n' + "\n".join(res_card(r) for r in s["items"]) + "\n  </section>"
             for s in data["sections"]]
    toc = " · ".join(f'<a href="#{re.sub(r"[^a-z]+", "-", s["title"].lower()).strip("-")}">{e(s["title"])}</a>'
                     for s in data["sections"])
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Open resources: scans, texts and catalogues · Open Seforim</title>
<meta name="description" content="Where to find open scans and digital texts of Hebrew and Judaica books: Internet Archive, HathiTrust, the National Library of Israel, Sefaria and more.">
<link rel="canonical" href="https://openseforim.org/resources/">
<link rel="stylesheet" href="/assets/os.css">
<script src="/assets/os.js" defer></script>
</head><body class="os-landing">
<main class="wrap">
  <section class="hero">
    <h1>Open resources</h1>
    <p>Where to find scans and digital texts of Hebrew and Judaica books. These are the libraries and projects that
    Open Seforim works from, with a short note on each from our own use: what it is good for, and what to watch for.
    Click a name (↗) to open the site.
    For a much fuller survey, see the <a href="https://ezrabrand.github.io/jewish-online-resources/">Guide to Online
    Resources for Scholarly Jewish Study and Research</a>.</p>
    <p class="res-toc">{toc}</p>
  </section>
{chr(10).join(parts)}
  <p class="sect-note">Notes checked {e(data["checked"])}. A missing resource or a broken link?
  <a href="https://github.com/openseforim/openseforim.github.io/issues/new">Tell us on GitHub</a>.</p>
</main>
{FOOT}
</body></html>
'''


HEAD_ONLY = "[head-only]"  # in a commit subject: the commit changed only tags in <head>, not the text (no new lastmod)


def commit_dates(repo):
    """{absolute path: YYYY-MM-DD of the last commit that changed it}, from one git log of the repo.
    Commits marked [head-only] are skipped, so a site-wide tag pass does not make every page look new."""
    out = subprocess.run(["git", "-C", str(repo), "log", "--format=%x00%cs %s", "--name-only"],
                         capture_output=True, text=True, encoding="utf-8").stdout
    dates = {}
    # one resolve() for the repo, then plain joins: resolve() on every name of the history (74,000 calls) took ~18 s
    root = str(repo.resolve())
    for entry in out.split("\0")[1:]:
        lines = entry.strip("\n").split("\n")
        day, _, subject = lines[0].partition(" ")
        if HEAD_ONLY in subject:
            continue
        for name in lines[1:]:
            if name:
                dates.setdefault(os.path.normcase(os.path.normpath(os.path.join(root, name))), day)
    return dates


def lastmod(page, dates, fallback=None):
    """The page's last content commit. A page that is not in git (a reader built on GitHub Actions, whose built pages
    are not committed): `fallback`, the reader's last content commit; else (the site's own pages) the file date."""
    return (dates.get(os.path.normcase(str(page.resolve()))) or fallback
            or date.fromtimestamp(page.stat().st_mtime).isoformat())


def is_redirect(page):
    """A meta-refresh page (an old name kept for its links) is not a page of its own: keep it out of the sitemap."""
    with open(page, encoding="utf-8", errors="replace") as f:
        return bool(re.search(r'(?i)<meta\s+http-equiv="refresh"', f.read(3000)))


# The chapter download files (6,662 .txt and TEI files on 18-Dec-2026) are the text of the pages again, and a text
# file cannot name its page as canonical: keep crawlers out of them. The whole-work files stay open.
# The Markdown and JSONL copies under /data/ are open to all programs, but closed to the search engines: they are the same text as the pages, and
# GitHub Pages cannot send a canonical or noindex header for them (README of openseforim/data).
ENGINES = ("Googlebot", "Bingbot", "DuckDuckBot", "Slurp", "YandexBot", "Baiduspider", "Applebot")
_NO_CHAPTERS = "Allow: /\nDisallow: /downloads/*/chapters/\nDisallow: /*/downloads/chapters/\n"
ROBOTS = ("User-agent: *\n" + _NO_CHAPTERS + "\n" + "".join(f"User-agent: {x}\n" for x in ENGINES) + _NO_CHAPTERS
          + "Disallow: /data/*.md\nDisallow: /data/*.jsonl\n\n"
          "Sitemap: https://openseforim.org/sitemap.xml\n")
SM_LINE = re.compile(r"<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>")


def write_sitemap(urls):
    body = "".join(f"  <url><loc>{u}</loc><lastmod>{d}</lastmod></url>\n" for u, d in urls)
    (HERE / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
                                      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                      + body + "</urlset>\n", encoding="utf-8", newline="\n")


def sitemap(works):
    site_dates = commit_dates(HERE)
    urls = [(f"https://openseforim.org/{rel}", lastmod(HERE / rel / "index.html", site_dates))
            for rel in ("", "about/", "help/", "contents/", "next/", "resources/")]
    urls.append(("https://openseforim.org/search/", "2026-12-28"))   # the library search: its own repository
    urls.append(("https://openseforim.org/data/", "2026-12-28"))     # the guide for developers and AI agents: its own repository
    old_map = HERE / "sitemap.xml"
    old = SM_LINE.findall(old_map.read_text(encoding="utf-8")) if old_map.exists() else []
    old_date = dict(old)
    for w in works:
        if w.get("_absent"):
            keep = [(u, d) for u, d in old if u.startswith(f"https://openseforim.org/{w['slug']}/")]
            urls += keep
            print(f"{w['slug']}: {len(keep)} pages (kept from the last sitemap)", flush=True)
            continue
        base = w["_base"]
        dates = commit_dates(ROOT / WORKS[w["slug"]][0])
        last = max(dates.values(), default=None)  # the reader's last content commit (not [head-only])
        pages = sorted(p for p in base.rglob("*.html")
                       if not SKIP_PARTS & set(p.relative_to(base).parts) and p.name != "404.html"
                       and not is_redirect(p))
        for p in pages:
            rel = p.relative_to(base).as_posix()
            rel = "" if rel == "index.html" else rel.removesuffix("index.html")
            u = f"https://openseforim.org/{w['slug']}/{rel}"
            # a page that is not in git (built on GitHub Actions): the date that the sitemap has for it (the daily
            # workflow sets it from the reader's own lastmod.json, see refresh_sitemap); a new page: the reader's
            # last content commit
            urls.append((u, lastmod(p, dates, old_date.get(u) or last)))
        print(f"{w['slug']}: {len(pages)} pages", flush=True)
    write_sitemap(urls)
    (HERE / "robots.txt").write_text(ROBOTS, encoding="utf-8")
    print(f"sitemap.xml: {len(urls)} URLs", flush=True)


def changed_entries(ws):
    """Slugs whose entry in works.json differs from the last commit of this repository."""
    old = subprocess.run(["git", "-C", str(HERE), "show", "HEAD:works.json"], capture_output=True, text=True,
                         encoding="utf-8").stdout
    try:
        old = {w["slug"]: w for w in json.loads(old)}
    except ValueError:
        return []
    return [w["slug"] for w in ws if old.get(w["slug"]) != {k: v for k, v in w.items() if not k.startswith("_")}]


LIVE = os.environ.get("OS_LIVE_BASE", "https://openseforim.org")  # a file:// folder with <slug>/work.json, for a test


def refresh_from_live(kept):
    """The entries of works.json, each replaced by the reader's live work.json when that can be read and is sound
    (a JSON object with the same slug and a title). A reader that cannot be read keeps its entry. For CI: on the
    owner's laptop Python HTTP is not allowed by policy; there the local build reads the clones."""
    import urllib.request
    out, changed = [], []
    for w in kept:
        slug, new = w["slug"], None
        try:
            with urllib.request.urlopen(f"{LIVE}/{slug}/work.json", timeout=30) as r:
                new = json.loads(r.read().decode("utf-8"))
        except Exception as err:  # noqa: BLE001  (network, 404, not JSON: keep the entry)
            print(f"{slug}: live work.json not read ({type(err).__name__}: {err}); entry kept", flush=True)
        if new is not None and not (isinstance(new, dict) and new.get("slug") == slug and new.get("title")):
            print(f"{slug}: live work.json is not this work's; entry kept", flush=True)
            new = None
        if new is not None and new != w:
            keys = sorted(k for k in set(w) | set(new) if w.get(k) != new.get(k))
            print(f"{slug}: entry changed ({', '.join(keys)})"
                  + (f": {w.get('status_label')} -> {new.get('status_label')}" if "status_label" in keys else ""), flush=True)
            changed.append(slug)
        out.append(new if new is not None else w)
    print(f"works.json: {len(out)} works, {len(changed)} changed from the live readers: {', '.join(changed) or 'none'}", flush=True)
    return sorted(out, key=lambda w: w.get("order", 999))


def refresh_sitemap(ws):
    """sitemap.xml brought up to date from the readers' live lastmod.json (openseforim.org/<slug>/lastmod.json,
    written by the reader's build on GitHub Actions: python -m oskit.lastmod). For each reader that has the file:
    its sitemap lines become the pages of the file, each with the day its text last changed. So a new page is in
    the sitemap within a day, and <lastmod> is the date of the page, not of the whole reader. A reader with no
    file, or with a file that is not sound or that lists far fewer pages than the sitemap, keeps its lines."""
    import urllib.request
    sm = HERE / "sitemap.xml"
    old = SM_LINE.findall(sm.read_text(encoding="utf-8"))
    out, done, notes = [], set(), []
    slugs = {w["slug"] for w in ws}

    def fresh(slug, lines):
        try:
            with urllib.request.urlopen(f"{LIVE}/{slug}/lastmod.json", timeout=30) as r:
                d = json.loads(r.read().decode("utf-8"))
            pages = d["pages"]
            new = [(f"https://openseforim.org/{slug}/{rel}", v["d"]) for rel, v in sorted(pages.items())]
            if d.get("slug") != slug or "" not in pages or not all(re.fullmatch(r"\d{4}-\d\d-\d\d", x) for _, x in new):
                raise ValueError("not sound")
        except Exception as err:  # noqa: BLE001  (no file yet, network, not JSON: keep the lines)
            if "404" not in str(err):
                notes.append(f"{slug}: lastmod.json not read ({type(err).__name__}: {err}); lines kept")
            return lines
        if len(new) < 0.75 * len(lines):
            notes.append(f"{slug}: lastmod.json lists {len(new)} pages, the sitemap {len(lines)}; lines kept")
            return lines
        was = dict(lines)
        added = [u for u, _ in new if u not in was]
        gone = [u for u in was if u not in dict(new)]
        dated = sum(1 for u, x in new if u in was and was[u] != x)
        if added or gone or dated:
            notes.append(f"{slug}: {len(added)} pages added, {len(gone)} removed, {dated} dates changed"
                         + (": " + ", ".join(u.rsplit("/", 1)[1] or "(home)" for u in added[:8]) if added else ""))
        return new

    pre = "https://openseforim.org/"

    def section(u):
        s = u[len(pre):].split("/", 1)[0] if "/" in u[len(pre):] else ""
        return s if s in slugs else ""

    by = {}
    for u, d in old:
        by.setdefault(section(u), []).append((u, d))
    for u, d in old:  # the order of the sections stays
        s = section(u)
        if not s:
            out.append((u, d))
        elif s not in done:
            done.add(s)
            out += fresh(s, by[s])
    for w in ws:  # a reader that the sitemap does not have yet
        if w["slug"] not in done:
            out += fresh(w["slug"], [])
    for x in notes:
        print(x, flush=True)
    if out != old:
        write_sitemap(out)
    print(f"sitemap.xml: {len(out)} URLs ({len(old)} before); {len(notes)} readers with a note", flush=True)


def write_titles(ws):
    """Short titles for the strip, for os.js (shown at once, with no flash of the slug)."""
    js = HERE / "assets" / "os.js"
    titles = json.dumps({w["slug"]: w.get("short_title", w["title"]) for w in ws}, ensure_ascii=False)  # *...* = italics, rendered by os.js
    t = js.read_text(encoding="utf-8")
    t = re.sub(r"/\*TITLES\*/.*?/\*END\*/", lambda m: "/*TITLES*/" + titles + "/*END*/", t, flags=re.S)
    js.write_text(t, encoding="utf-8")


if __name__ == "__main__":
    if "--home" in sys.argv:  # home page, works.json, titles and /next/ from the readers' live work.json (next.yml)
        ws = refresh_from_live(json.loads((HERE / "works.json").read_text(encoding="utf-8")))
        (HERE / "index.html").write_text(landing(ws), encoding="utf-8")
        (HERE / "works.json").write_text(json.dumps(ws, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        (HERE / "llms.txt").write_text(llms_txt(ws), encoding="utf-8", newline="\n")
        write_titles(ws)
        write_next(ws)
        write_contents(ws)
        refresh_sitemap(ws)
        subprocess.run([sys.executable, "-m", "oskit.postbuild", "", str(HERE)], check=True)
        sys.exit(0)
    if "--next" in sys.argv:  # only /next/, from works.json as it is: needs no reader clone (the workflow next.yml)
        write_next(json.loads((HERE / "works.json").read_text(encoding="utf-8")))
        # the tags in <head> of the site's own pages (theme script, Open Graph), as at the end of a full build
        subprocess.run([sys.executable, "-m", "oskit.postbuild", "", str(HERE)], check=True)
        sys.exit(0)
    # --allow-unclean SLUG[,SLUG] (or "all"): read these readers though their clone has changes that are not
    # committed or not pushed; --only SLUG allows that reader too (the one in work).
    allow = set(sys.argv[sys.argv.index("--allow-unclean") + 1].split(",")) if "--allow-unclean" in sys.argv else set()
    if "--only" in sys.argv:
        allow.add(sys.argv[sys.argv.index("--only") + 1])
    ws = load(allow)
    write_profile(ws)
    if "--profile" in sys.argv:  # only the org profile
        sys.exit(0)
    (HERE / "index.html").write_text(landing(ws), encoding="utf-8")
    (HERE / "works.json").write_text(json.dumps([{k: v for k, v in w.items() if not k.startswith("_")} for w in ws],
                                                ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (HERE / "llms.txt").write_text(llms_txt(ws), encoding="utf-8", newline="\n")
    print(f"index.html, llms.txt: {len(ws)} works", flush=True)
    write_next(ws)
    write_contents(ws, network=False)  # the lists come from the live pages: the daily next.yml reads them
    res = json.loads((HERE / "resources.json").read_text(encoding="utf-8"))
    (HERE / "resources").mkdir(exist_ok=True)
    (HERE / "resources" / "index.html").write_text(resources_page(res), encoding="utf-8")
    print(f"resources/index.html: {sum(len(s['items']) for s in res['sections'])} resources", flush=True)
    write_titles(ws)
    sitemap(ws)
    subprocess.run([sys.executable, "-m", "oskit.postbuild", "", str(HERE)], check=True)
    if HELD:
        print(f"\nWARNING: {len(HELD)} readers were NOT read, because their clone is unclean (their pages can show "
              "unfinished work):", flush=True)
        for k, v in HELD.items():
            print(f"  {k}: {v}", flush=True)
    ch = changed_entries(ws)
    if ch:
        print("works.json entries that differ from the last commit: " + ", ".join(ch)
              + "  (another session's work can be among them)", flush=True)
