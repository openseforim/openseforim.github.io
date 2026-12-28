"""The right passages for each question, by a plain pass over all passages: truth.json.  py -3.13 -I truth.py"""
import json, pathlib, re, sys, unicodedata
sys.stdout.reconfigure(encoding="utf-8")
HERE = pathlib.Path(__file__).resolve().parent
FIVE = ["tahkemoni", "weiss", "maagal-tov", "arukh", "krauss-lehnwoerter"]
WORKS = sorted(p.stem for p in (HERE / "data").glob("*.json"))


def norm(t):
    t = unicodedata.normalize("NFD", t).replace("\u05be", " ").replace("-", " ")
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", re.sub("[\"'’‘ʼʾʿ`׳״“”]", "", t).lower().replace("ς", "σ"))


def main():
    qs = json.loads((HERE / "queries.json").read_text(encoding="utf-8"))["queries"]
    units = []
    for w in WORKS:
        d = json.loads((HERE / "data" / f"{w}.json").read_text(encoding="utf-8"))
        units += [(f"{w}/{d['ch'][u[0]][0]}#{u[1]}", norm(u[2]), norm(u[3])) for u in d["u"]]
    out = {}
    for q in qs:
        rx = re.compile(norm_rx(q["rx"]))
        out[q["id"]] = [k for k, en, src in units if rx.search(en) or rx.search(src)]
        by = {w: sum(k.startswith(w + "/") for k in out[q["id"]]) for w in WORKS}
        print(q["id"], q["q"], len(out[q["id"]]), {k: v for k, v in by.items() if v})
    (HERE / "truth.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print(len(units), "passages")


def norm_rx(rx):
    return rx.replace("\\bP", "\\b[ושהכלבמ]{0,3}").replace("ς", "σ")


if __name__ == "__main__":
    main()
