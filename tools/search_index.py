r"""Search index of each text work, for the search box in the strip (assets/os.js).

py -3.13 tools/search_index.py            every text work of build.py's WORKS
py -3.13 tools/search_index.py immanuel   one work

Writes search/<slug>.json:
  {"v": 1, "ch": [[page, title], ...], "u": [[chapter index, anchor id, English, source text, n], ...]}
One record for each aligned unit (a line in Immanuel, a paragraph in Weiss): the same units as the downloads
(tools/export.py collect()). The text is as it is shown, with vowels: os.js removes the points and the accents when it
compares. "n" is the place of the unit in its chapter (1-based), shown when the unit has no anchor id.
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE / "tools"))
sys.stdout.reconfigure(encoding="utf-8")
import build, export  # noqa: E402

MARK = re.compile("[-]")       # export's private-use marks of footnote numbers and page marks


def clean(s):
    return " ".join(MARK.sub(" ", s or "").split())


def one(slug, site):
    chs = export.collect(slug, site)
    out = {"v": 1, "ch": [], "u": []}
    for i, c in enumerate(chs):
        page = c["url"].split(f"/{slug}/", 1)[1]
        out["ch"].append([page, clean(c["title"])])
        for n, u in enumerate(c["units"], 1):
            en, src = clean(u["en"]), clean(u["src"])
            if en or src:
                out["u"].append([i, u["id"], en, src, n])
    return out


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    dest = HERE / "search"
    dest.mkdir(exist_ok=True)
    for w in build.load():
        slug = w["slug"]
        if w.get("kind") == "catalogue" or (only and slug != only):
            continue
        if w.get("_absent"):  # the reader's folder is not on this disk: its index stays as it is
            print(f"{slug}: folder not on disk, index kept", flush=True)
            continue
        d = one(slug, w["_base"])
        if not d["u"]:
            print(f"{slug}: no units, no index", flush=True)
            continue
        f = dest / f"{slug}.json"
        f.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        ids = sum(1 for u in d["u"] if u[1])
        print(f"{slug}: {len(d['ch'])} pages, {len(d['u'])} units ({ids} with an anchor), {f.stat().st_size / 1e6:.2f} MB",
              flush=True)


if __name__ == "__main__":
    main()
