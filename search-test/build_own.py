"""Our own split index, from the search.json files: own/ (py -3.13 -I build_own.py).

own/meta.json      the works, their pages, the first key of each word file, the first passage of each text file
own/w/NNN.json     word files: {key: [passage numbers as steps]}; keys are sorted, so one key is in one known file
own/p/NNN.json     place files, cut as the word files: {key: [[places in the passage as steps], ...]}, read only for a phrase
own/t/NNN.json     text files: the passages themselves, for the shown lines
A Hebrew word stands under three keys: "word" as it is (no points), "~word" without up to three prefix letters, "=word"
also without ו and י inside (full and short spelling; three letters or more must stay). An English word: "word", and "~stem".
A "~" list that is the same as the list of the word itself is left out: the search then takes that one."""
import collections, gzip, json, pathlib, re, shutil, sys, time
sys.stdout.reconfigure(encoding="utf-8")
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from truth import WORKS, norm  # noqa: E402

WORD = re.compile(r"[^\W_]+")
FINAL = str.maketrans("ךםןףץ", "כמנפצ")
WORD_FILE, TEXT_FILE, COMMON = 60_000, 60_000, 0.12   # characters of a file before gzip; a word in more passages than this share is common


def keys(w):
    if "\u05d0" <= w[0] <= "\u05ea":
        w = w.translate(FINAL)
        out, s = {w}, w
        for _ in range(3):
            if len(s) > 3 and s[0] in "ושהכלבמ":
                s = s[1:]
                out.add("~" + s)
            else:
                break
        out.add("~" + w)
        for x in [k[1:] for k in out if k[0] == "~"]:
            sk = x[0] + re.sub("[וי]", "", x[1:])
            if len(sk) > 2:
                out.add("=" + sk)
        return out
    return {w, "~" + stem(w)}


MEMO = {}


def memo(w):
    if w not in MEMO:
        MEMO[w] = tuple(keys(w))
    return MEMO[w]


def stem(w):
    for a, b in (("ies", "y"), ("sses", "ss"), ("ing", ""), ("ed", ""), ("es", "e"), ("s", "")):
        if w.endswith(a) and len(w) - len(a) >= 4 and not w.endswith("ss"):
            return w[:-len(a)] + b
    return w


def main():
    t0 = time.time()
    out = HERE / "own"
    shutil.rmtree(out, ignore_errors=True)
    (out / "w").mkdir(parents=True); (out / "t").mkdir(); (out / "p").mkdir()
    places = collections.defaultdict(list)
    post, units, pages, works = collections.defaultdict(list), [], [], []
    for w in WORKS:
        d = json.loads((HERE / "data" / f"{w}.json").read_text(encoding="utf-8"))
        works.append([w, len(units), len(pages)])
        base = len(pages)
        pages += [c for c in d["ch"]]
        for u in d["u"]:
            n = len(units)
            units.append([base + u[0], u[1], u[2], u[3]])
            here, i = collections.defaultdict(list), 0
            for part in (u[2], u[3]):
                for x in WORD.findall(norm(part)):
                    for k in memo(x):
                        here[k].append(i)
                    i += 1
                i += 9                                    # the English and the original are not side by side
            for k, v in here.items():
                post[k].append(n)
                if k[0] == "~":
                    places[k].append(v)
    for k in [k for k in post if k[0] == "~"]:
        if k[1:] in post and post[k[1:]] == post[k]:
            del post[k]
            places[k[1:]] = places.pop(k)
    common = sorted(k for k in post if len(post[k]) > COMMON * len(units))
    size = {"w": [0, 0], "t": [0, 0], "p": [0, 0]}

    def put(kind, i, obj):
        b = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        (out / kind / f"{i:04d}.json").write_bytes(b)
        size[kind][0] += 1
        size[kind][1] += len(gzip.compress(b, 9))
    first, cur, n = [], {}, 0
    for k in sorted(post):
        p = post[k]
        v = [p[0]] + [b - a for a, b in zip(p, p[1:])]
        ln = len(k) + 5 + sum(len(str(x)) + 1 for x in v)
        if cur and n + ln > WORD_FILE:
            put("w", len(first) - 1, cur)
            cur, n = {}, 0
        if not cur:
            first.append(k)
        cur[k] = v
        n += ln
    put("w", len(first) - 1, cur)
    com = set(common)
    for f in sorted((out / "w").glob("*.json")):
        ks = json.loads(f.read_text(encoding="utf-8"))
        put("p", int(f.stem), {k: [[a[0]] + [y - x for x, y in zip(a, a[1:])] for a in places[k]] for k in ks if k in places and k not in com})
    tfirst, buf, n = [], [], 0
    for i, u in enumerate(units):
        if not buf:
            tfirst.append(i)
        buf.append(u)
        n += len(u[2]) + len(u[3])
        if n > TEXT_FILE or i == len(units) - 1:
            put("t", len(tfirst) - 1, buf)
            buf, n = [], 0
    meta = {"works": works, "pages": pages, "w": first, "t": tfirst, "n": len(units), "common": common}
    b = json.dumps(meta, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    (out / "meta.json").write_bytes(b)
    print(f"{len(units)} passages, {len(post)} keys, {time.time() - t0:.0f} s")
    print(f"start file {len(gzip.compress(b, 9)) / 1024:.0f} KB; words {size['w'][0]} files {size['w'][1] / 1e6:.1f} MB; places {size['p'][1] / 1e6:.1f} MB; text {size['t'][0]} files {size['t'][1] / 1e6:.1f} MB (gzip)")
    big = sorted(post.items(), key=lambda x: -len(x[1]))[:5]
    print("largest lists:", [(k, len(v)) for k, v in big])


if __name__ == "__main__":
    main()
