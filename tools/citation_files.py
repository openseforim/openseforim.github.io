"""Write CITATION.cff (GitHub "Cite this repository") and .zenodo.json (DOI metadata) into each work's repo.

py -3.13 -I tools/citation_files.py [--out DIR]   (reads WORKS from build.py; run again after work.json changes)

A reader whose folder is on this disk: the files are written into its clone, from its built work.json. A reader
with no clone: the files are written to DIR/<slug>/ (with --out), from its entry in works.json (the live work.json,
copied there by the daily home build); commit them with the GitHub contents API. Without --out it is left out.

Subject keywords: KEYWORDS below, one place for all readers (also the ones with no clone on disk), added to the
generic keywords and to the work.json "keywords" of a work that has them (Defus).
Languages (19-Dec-2026): English is the main language (Zenodo takes one "language"); the source language(s) of
work.json "source_lang" go into CITATION.cff "languages", into the Zenodo keywords (by name) and into a line of the
Zenodo description. A source edition (kind "source", Barhebraeus) has its source language as the main language.
The codes come from the kit (oskit.postbuild.source_langs), which also writes the citation_language tags.
"""
import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE))
from build import WORKS  # noqa: E402
from oskit.postbuild import source_langs, ISO3, LANG_LABELS  # noqa: E402

LIC = {"CC BY-SA 4.0": ("CC-BY-SA-4.0", "cc-by-sa-4.0")}
GENERIC = ["Judaica", "Hebrew", "digital humanities", "translation", "digital edition"]
# subject keywords of each work (3-6): author, title, genre, period, subject. One place for all readers.
KEYWORDS = {
    "emden": ["Jacob Emden", "Hebrew autobiography", "Emden–Eybeschütz controversy", "Sabbateanism", "Altona",
              "18th century"],
    "hyman": ["Aaron Hyman", "Tannaim", "Amoraim", "rabbinic prosopography", "biographical dictionary",
              "machine translation"],
    "meiri-avot-introduction": ["Menahem ha-Meiri", "Pirkei Avot", "chain of tradition", "Provence",
                                "medieval rabbinic literature"],
    "immanuel": ["Immanuel of Rome", "maqama", "rhymed prose", "medieval Hebrew poetry", "Italian Jewry"],
    "tahkemoni": ["Judah al-Harizi", "maqama", "rhymed prose", "medieval Hebrew literature", "Sephardic poetry"],
    "even-bohan": ["Kalonymus ben Kalonymus", "satire", "rhymed prose", "Provence", "medieval Hebrew literature"],
    "maaseh-shimshon": ["Moses Hayyim Luzzatto", "Ramhal", "Hebrew drama", "Samson", "verse drama"],
    "migdal-oz": ["Moses Hayyim Luzzatto", "Ramhal", "Hebrew drama", "allegory", "wedding play"],
    "iggerot-kenaot": ["Maimonidean controversy", "Maimonides", "Guide of the Perplexed", "medieval Jewish philosophy",
                       "Provence", "13th century"],
    "ari-nohem": ["Leone Modena", "Kabbalah", "Zohar", "anti-Kabbalah polemic", "Venice", "17th century"],
    "tzitzat-novel-tzvi": ["Sabbateanism", "Jacob Sasportas", "Shabbetai Tzvi", "messianism", "17th century"],
    "maggid-meisharim": ["Joseph Karo", "Kabbalah", "maggid", "mystical diary", "Safed", "16th century"],
    "mishnat-eretz-yisrael": ["Mishnah", "Land of Israel", "realia", "Mishnah commentary", "Shmuel Safrai",
                              "Ze'ev Safrai"],
    "kaftor-va-ferah": ["Estori ha-Parhi", "historical geography", "Land of Israel", "realia", "Transjordan",
                        "14th century"],
    "maagal-tov": ["Hayyim Yosef David Azulai", "Hida", "travel diary", "emissaries of the Land of Israel",
                   "18th century"],
    "glikl": ["Glikl of Hameln", "Western Yiddish", "memoirs", "women's history", "Hamburg", "Metz"],
    "zunz-namen": ["Leopold Zunz", "Jewish personal names", "onomastics", "Wissenschaft des Judentums", "Prussia"],
    "zunz-vortraege": ["Leopold Zunz", "Midrash", "Jewish preaching", "synagogue sermon",
                       "Wissenschaft des Judentums"],
    "weiss": ["Isaac Hirsch Weiss", "Oral Law", "history of halakhah", "Talmud", "rabbinic history"],
    "frankel-mevo": ["Zacharias Frankel", "Jerusalem Talmud", "Yerushalmi", "Amoraim", "Wissenschaft des Judentums"],
    "frankel-darkhe": ["Zacharias Frankel", "Mishnah", "Tannaim", "history of the Mishnah",
                       "Wissenschaft des Judentums"],
    "rapoport-toladot": ["Solomon Judah Rapoport", "Nathan ben Jehiel", "Arukh", "Jewish biography",
                         "Wissenschaft des Judentums"],
    "krochmal-moreh": ["Nachman Krochmal", "philosophy of history", "Jewish historiography", "Haskalah",
                       "Wissenschaft des Judentums"],
    "arukh": ["Nathan ben Jehiel", "Arukh", "Talmud lexicography", "Midrash", "Alexander Kohut", "dictionary"],
    "geonic-glossaries": ["Geonim", "Talmud lexicography", "Gittin", "Avodah Zarah", "Sherira Gaon", "Hai Gaon"],
    "meor-einayim": ["Azariah de' Rossi", "Imrei Binah", "Jewish historiography", "chronology", "Renaissance",
                     "Italian Jewry"],
    "bochart": ["Samuel Bochart", "Hierozoicon", "animals of the Bible", "biblical zoology", "Christian Hebraism",
                "17th century"],
    "lewysohn": ["Ludwig Lewysohn", "animals of the Talmud", "zoology", "realia", "Wissenschaft des Judentums"],
    "loew": ["Immanuel Löw", "plants", "botany", "Talmud realia", "Flora der Juden"],
    "barhebraeus": ["Barhebraeus", "Chronicon Syriacum", "Syriac chronicle", "Paul Bedjan", "OCR"],
    "defus": ["Hebrew printing", "Hebrew books"],
}


def q(s):
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'


def files(slug, w):
    """(CITATION.cff text, .zenodo.json text) of one work.json."""
    title = w["title"].replace("*", "")
    full = title if w.get("kind") == "catalogue" else f"{title}: reading edition with English translation"
    if w.get("kind") == "source":
        full = f"{title}: reading edition"
    summary = (w.get("summary") or "").replace("*", "")
    abstract = summary + (" " + w["method"] if w.get("method") else "")
    spdx, zen = LIC["CC BY-SA 4.0"]
    src = source_langs(w)  # [] for a catalogue
    names = [LANG_LABELS[c] for c in src]
    keywords = []
    for k in GENERIC + KEYWORDS.get(slug, []) + w.get("keywords", []) + names:
        if k.lower() not in {x.lower() for x in keywords}:
            keywords.append(k)
    langs = [ISO3[c] for c in src] if w.get("kind") == "source" else ["eng"] + [ISO3[c] for c in src]
    cff = ["cff-version: 1.2.0",
           'message: "If you use this edition, please cite it as below."',
           f"title: {q(full)}",
           "type: dataset",
           "authors:",
           "  - family-names: Brand",
           "    given-names: Ezra",
           f"abstract: {q(abstract)}",
           f"license: {spdx}",
           f"url: {q(w['url'])}",
           f"repository-code: {q(w['repo'])}",
           "languages:"] + [f"  - {c}" for c in langs] + ["keywords:"] + [f"  - {q(k)}" for k in keywords]
    if w.get("doi"):
        cff.append(f"doi: {q(w['doi'])}")
    lang_line = ""
    if names:
        joined = " and ".join(names) if len(names) < 3 else ", ".join(names[:-1]) + " and " + names[-1]
        lang_line = (f"<p>Language: {joined} text" + ("" if w.get("kind") == "source" else " with an English translation")
                     + f" (ISO 639-3: {', '.join(langs[1:] + langs[:1])}).</p>")
    zj = {"title": full, "upload_type": "publication", "publication_type": "book" if w.get("kind") != "catalogue" else "other",
          "description": f"<p>{summary}</p><p>{w.get('method', '')}</p>{lang_line}<p>Read online: <a href=\"{w['url']}\">{w['url']}</a></p>",
          "creators": [{"name": "Brand, Ezra"}], "license": zen, "access_right": "open", "keywords": keywords,
          "language": langs[0],
          "related_identifiers": [{"identifier": w["url"], "relation": "isDocumentedBy", "resource_type": "publication-other"}]}
    if w.get("base_edition", {}).get("scan_url"):
        zj["related_identifiers"].append({"identifier": w["base_edition"]["scan_url"], "relation": "isDerivedFrom",
                                          "resource_type": "publication-book"})
    return "\n".join(cff) + "\n", json.dumps(zj, ensure_ascii=False, indent=2) + "\n"


def main():
    out = Path(sys.argv[sys.argv.index("--out") + 1]) if "--out" in sys.argv else None
    live = {w["slug"]: w for w in json.loads((HERE / "works.json").read_text(encoding="utf-8"))}
    for slug, (folder, src) in WORKS.items():
        repo = HERE.parent / folder
        if (repo / src / "work.json").exists():
            w = json.loads((repo / src / "work.json").read_text(encoding="utf-8"))
            dest = repo
        elif out and slug in live:  # no clone on this disk: from the live work.json (works.json), into DIR/<slug>/
            w, dest = live[slug], out / slug
            dest.mkdir(parents=True, exist_ok=True)
        else:
            print(f"{slug}: folder not on disk, left out")
            continue
        cff, zj = files(slug, w)
        (dest / "CITATION.cff").write_text(cff, encoding="utf-8")
        (dest / ".zenodo.json").write_text(zj, encoding="utf-8")
        print("citation files:", slug, "->", dest, flush=True)
        if slug not in KEYWORDS:
            print(f"  {slug}: no subject keywords in KEYWORDS", flush=True)


if __name__ == "__main__":
    main()
