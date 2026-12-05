r"""Write the Hebrew Bible as one small JSON file per book, for the "verses in the margin" option of the readers.

  py -3.13 tools/tanakh_assets.py      -> assets/tanakh/<Sefaria_title>.json  ({"t": [[verse, ...], ...]})

Source: ..\corpora\sefaria\Tanakh\<Book>.json (Sefaria export; text "Miqra according to the Masorah", Hebrew
Wikisource, CC BY-SA). Kept: letters, vowel points, maqaf. Removed: accents, meteg, paseq, sof pasuq, section marks,
HTML tags. Chapter and verse numbers are Sefaria's (the Hebrew count). A reader page fetches a book only when a row
with a reference to it comes into view (assets/os-verses.js)."""
import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent.parent
SRC = HERE.parent / "corpora" / "sefaria" / "Tanakh"
OUT = HERE / "assets" / "tanakh"


def clean(s):
    s = re.sub(r"<[^>]+>", "", s)                        # tags (the maqaf inside a span stays)
    s = re.sub(r"&[a-z]+;", " ", s)
    s = re.sub(r"\{[ספ]\}", " ", s)            # section marks
    s = re.sub(r"[֑-ֽ֯׀׃]", "", s)   # accents, meteg, paseq, sof pasuq
    return re.sub(r"\s+", " ", s).strip()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for p in sorted(SRC.glob("*.json")):
        d = json.loads(p.read_text(encoding="utf-8"))
        t = [[clean(v) for v in ch] for ch in d["text"]]
        o = OUT / (d["title"].replace(" ", "_") + ".json")
        o.write_text(json.dumps({"t": t}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        total += o.stat().st_size
        print(f"{o.name}: {len(t)} chapters, {sum(len(c) for c in t)} verses, {o.stat().st_size // 1024} KB")
    print(f"{total / 1e6:.2f} MB in {len(list(OUT.glob('*.json')))} files")


if __name__ == "__main__":
    main()
