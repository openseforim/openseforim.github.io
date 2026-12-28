"""The right passages for each question of test/queries*.json, by a plain pass over all passages: test/truth.json.
   py -3.13 -I test/truth.py <folder with <slug>.json files>.  In the expressions, \\bP = up to three Hebrew prefix letters."""
import json, pathlib, re, sys
sys.stdout.reconfigure(encoding="utf-8")
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "scripts"))
from build_index import norm  # noqa: E402


def main(data):
    units = []
    for f in sorted(pathlib.Path(data).glob("*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        units += [(f"{f.stem}/{d['ch'][u[0]][0]}" + (f"#{u[1]}" if u[1] else ""), norm(u[2]), norm(u[3])) for u in d["u"]]
    out = {}
    for f in sorted(HERE.glob("queries*.json")):
        for q in json.loads(f.read_text(encoding="utf-8"))["queries"]:
            rx = re.compile(q["rx"].replace("\\bP", "\\b[ושהכלבמ]{0,3}").replace("ς", "σ"))
            assert q["id"] not in out, q["id"]
            out[q["id"]] = [k for k, en, src in units if rx.search(en) or rx.search(src)]
            print(q["id"], q["q"], len(out[q["id"]]), flush=True)
    (HERE / "truth.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print(len(units), "passages")


main(sys.argv[1])
