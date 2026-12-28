"""The index of the library search, from the search.json files of the works.

    py -3.13 -I scripts/build_index.py <folder with <slug>.json files> <works.json> <out folder>

out/meta.json      the works (slug, titles, author, language, first passage), their pages, the first key of each word file and
                   the first passage of each text file, and the common words
out/w/NNNN.json    word files: {key: [passage numbers as steps]}. The keys are sorted, so the browser knows the one file of a key
out/p/NNNN.json    place files, cut as the word files: {key: [[places in the passage as steps], ...]}; read only for a phrase
out/s/NNNN.json    names by their sound: {consonants: [words]}, for a name typed in another English spelling (Shrira, Sherira); read only
                   when a word has few passages
out/t/NNNN.json    text files: [[page, id, English, original], ...]; read only for the passages that are shown

Keys of a word (norm(): no points, dots, capitals, quotation marks or apostrophes; ς = σ; final letters = the others):
    word     as it is
    ~word    Hebrew: without its prefixes (up to three of ושהכלבמ; Aramaic ד and א before four letters or more); English: its stem.
             A list that is the same as that of the word itself is left out; the search then takes that one
    =word    Hebrew: full and short spelling as one: no ו and י inside the word (the first and the last letter stay)
library.js has the same rules: change both, and run test/run.mjs."""
import collections, gzip, json, pathlib, re, shutil, sys, time, unicodedata

WORD = re.compile(r"[^\W_]+")
MARKS = re.compile("[\"'’‘ʼʾʿ`׳״“”]")
FINAL = str.maketrans("ךםןףץ", "כמנפצ")
FILE, COMMON = 60_000, 0.12      # characters of a file before gzip; a word in more passages than this share is common
PRE = "ושהכלבמ"


def norm(t):
    t = unicodedata.normalize("NFD", t).replace("\u05be", " ").replace("-", " ")
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", MARKS.sub("", t).lower().replace("ς", "σ"))


def bare(w):
    """The word without its prefixes, in all ways that can be meant."""
    out, s = [w], w
    for _ in range(3):
        if len(s) > 3 and s[0] in PRE:
            s = s[1:]
            out.append(s)
        else:
            break
    for x in list(out):                          # Aramaic: ד, א, אד, before four letters or more
        for a in ("אד", "ד", "א"):
            if x.startswith(a) and len(x) - len(a) >= 4:
                out.append(x[len(a):])
    return out


def skeleton(w):
    return w[0] + re.sub("[וי]", "", w[1:-1]) + w[-1] if len(w) > 2 else w


def stem(w):
    for a, b in (("ies", "y"), ("sses", "ss"), ("ing", ""), ("ed", ""), ("es", "e"), ("s", "")):
        if w.endswith(a) and len(w) - len(a) >= 4 and not w.endswith("ss"):
            return w[:-len(a)] + b
    return w


SOUND = [(re.compile(a), b) for a, b in ((r"(.)\1+", r"\1"), ("sch|sh", "S"), ("tch", "C"), ("tz|ts|cz", "z"), ("ph", "f"), ("ch|kh", "h"), ("ck|q|c", "k"), ("w", "v"), ("th", "t"), ("j", "y"),
                                           ("[aeiouy]+", ""), ("(?<=.)h$", ""))]


def sound(w):
    """The consonants of a name, so that its English spellings meet: Bruria, Beruriah -> brr."""
    for a, b in SOUND:
        w = a.sub(b, w)
    return w


MEMO = {}


def keys(w):
    if w not in MEMO:
        if "\u05d0" <= w[0] <= "\u05ea":
            w1 = w.translate(FINAL)
            b = bare(w1)
            MEMO[w] = tuple({w1} | {"~" + x for x in b} | {"=" + s for s in map(skeleton, b) if len(s) > 2})
        else:
            MEMO[w] = (w, "~" + stem(w))
    return MEMO[w]


def steps(a):
    return [a[0]] + [y - x for x, y in zip(a, a[1:])]


def main(src, works_json, out):
    t0, out = time.time(), pathlib.Path(out)
    ws = json.loads(pathlib.Path(works_json).read_text(encoding="utf-8"))
    ws = ws if isinstance(ws, list) else ws["works"]
    for k in "wpts":
        shutil.rmtree(out / k, ignore_errors=True)
        (out / k).mkdir(parents=True)
    post, places, names = collections.defaultdict(list), collections.defaultdict(list), set()
    size, works, pages, tfirst, buf, n, total = {k: [0, 0] for k in "wpts"}, [], [], [], [], 0, 0

    def put(kind, i, obj):
        b = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        (out / kind / f"{i:04d}.json").write_bytes(b)
        size[kind][0] += 1
        size[kind][1] += len(gzip.compress(b, 6))
    for w in ws:
        f = pathlib.Path(src) / f"{w['slug']}.json"
        if not f.is_file():
            print("no search.json:", w["slug"], flush=True)
            continue
        d = json.loads(f.read_text(encoding="utf-8"))
        works.append({"slug": w["slug"], "title": w.get("title", ""), "short": w.get("short_title", ""), "author": w.get("author", ""), "first": total})
        base = len(pages)
        pages += d["ch"]
        for u in d["u"]:
            here, i = collections.defaultdict(list), 0
            names.update(norm(x) for x in re.findall(r"[^\W\d_][^\W\d_'’ʼʾʿ]{2,}", u[2]) if x[0].isupper())
            for part in (u[2], u[3]):
                for x in WORD.findall(norm(part)):
                    for k in keys(x):
                        here[k].append(i)
                    i += 1
                i += 9                              # the English and the original are not side by side
            for k, v in here.items():
                post[k].append(total)
                if k[0] == "~":
                    places[k].append(steps(v))
            if not buf:
                tfirst.append(total)
            buf.append([base + u[0], u[1], u[2], u[3]])
            n += len(u[2]) + len(u[3])
            total += 1
            if n > FILE:
                put("t", len(tfirst) - 1, buf)
                buf, n = [], 0
    if buf:
        put("t", len(tfirst) - 1, buf)
    for k in [k for k in post if k[0] == "~"]:
        if k[1:] in post and post[k[1:]] == post[k]:
            del post[k]
            places[k[1:]] = places.pop(k)
    common = {k for k in post if len(post[k]) > COMMON * total}
    first, cur, n = [], {}, 0

    def flush():
        put("w", len(first) - 1, cur)
        put("p", len(first) - 1, {k: places[k] for k in cur if k in places and k not in common})
    for k in sorted(post):
        v = steps(post[k])
        ln = len(k) + 5 + sum(len(str(x)) + 1 for x in v)
        if cur and n + ln > FILE:
            flush()
            cur, n = {}, 0
        if not cur:
            first.append(k)
        cur[k] = v
        n += ln
    flush()
    snd = collections.defaultdict(list)
    for x in sorted(names):
        if re.fullmatch("[a-z]{3,}", x) and len(sound(x)) > 1:
            snd[sound(x)].append(x)
    sfirst, cur, n = [], {}, 0
    for k in sorted(snd):
        if cur and n > FILE / 2:
            put("s", len(sfirst) - 1, cur)
            cur, n = {}, 0
        if not cur:
            sfirst.append(k)
        cur[k] = snd[k]
        n += sum(len(x) + 3 for x in snd[k])
    put("s", len(sfirst) - 1, cur)
    meta = {"works": works, "pages": pages, "w": first, "t": tfirst, "s": sfirst, "n": total, "common": sorted(common)}
    b = json.dumps(meta, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    (out / "meta.json").write_bytes(b)
    print(f"{len(works)} works, {total} passages, {len(post)} keys, {time.time() - t0:.0f} s; start file {len(gzip.compress(b)) / 1024:.0f} KB; "
          + "; ".join(f"{k}: {c} files {s / 1e6:.1f} MB" for k, (c, s) in size.items()) + " (gzip)", flush=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(*sys.argv[1:4])
