"""Make the self-hosted web fonts of openseforim.org from the sources in Google's font repository (OFL).
Writes assets/fonts/*.woff2 and assets/fonts/fonts.css.txt (the @font-face rules for the top of os.css)."""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
sys.stdout.reconfigure(encoding="utf-8")
SRC = Path(r"D:\Claude\judaica\fonts-src")
OUT = Path(r"C:\Users\ezrab\Ezra Brandt\Claude\judaica\openseforim-site\assets\fonts")
OUT.mkdir(exist_ok=True)
R = {
 "latin": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
 "latin-ext": "U+0100-0130,U+0132-0151,U+0154-024F,U+0259,U+02B0-02BA,U+02BD-02C5,U+02C7-02D9,U+02DB,U+02DD-02FF,U+0300-036F,U+1E00-1EFF,U+2113,U+2190,U+2192",
 "greek": "U+0370-03FF,U+1F00-1FFF",
 "cyrillic": "U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116",
 "hebrew": "U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F",
}
def codes(r):
    out = set()
    for p in r.split(","):
        a, _, b = p[2:].partition("-")
        out.update(range(int(a, 16), int(b or a, 16) + 1))
    return out
# family, file stem, source, axis limits, css weight, style, ranges
JOBS = [
 ("Noto Serif", "noto-serif", "NotoSerif.ttf", {"wdth": 100, "wght": (400, 600)}, "400 600", "normal", ["latin", "latin-ext", "greek", "cyrillic"]),
 ("Noto Serif", "noto-serif-italic", "NotoSerif-Italic.ttf", {"wdth": 100, "wght": 400}, "400", "italic", ["latin", "latin-ext", "greek", "cyrillic"]),
 ("Noto Serif Hebrew", "noto-serif-hebrew", "NotoSerifHebrew.ttf", {"wdth": 100, "wght": (400, 600)}, "400 600", "normal", ["hebrew", "latin"]),
 ("Frank Ruhl Libre", "frank-ruhl-libre", "FrankRuhlLibre.ttf", {"wght": (400, 600)}, "400 600", "normal", ["hebrew", "latin"]),
 ("David Libre", "david-libre-400", "DavidLibre-Regular.ttf", None, "400", "normal", ["hebrew", "latin"]),
 ("David Libre", "david-libre-500", "DavidLibre-Medium.ttf", None, "500", "normal", ["hebrew", "latin"]),
]
css, total = [], 0
for fam, stem, src, limits, weight, style, ranges in JOBS:
    base = TTFont(SRC / src)
    if limits:
        base = instancer.instantiateVariableFont(base, limits)
    tmp = OUT / "_tmp.ttf"
    base.save(tmp)
    have = set(base.getBestCmap())
    for rn in ranges:
        want = codes(R[rn]) & have
        if len(want) < 20:
            print(f"  {stem}-{rn}: only {len(want)} glyphs, left out")
            continue
        f = TTFont(tmp)
        opt = subset.Options()
        opt.flavor = "woff2"
        opt.layout_features = ["*"]
        opt.notdef_outline = True
        opt.name_IDs = [1, 2, 3, 4, 6, 13, 14]
        s = subset.Subsetter(opt)
        s.populate(unicodes=sorted(want))
        s.subset(f)
        f.flavor = "woff2"
        name = f"{stem}-{rn}.woff2"
        f.save(OUT / name)
        n = (OUT / name).stat().st_size
        total += n
        print(f"{name}: {len(want)} characters, {n:,} bytes")
        css.append(f'@font-face{{font-family:"{fam}";font-style:{style};font-weight:{weight};font-display:swap;'
                   f'src:url(/assets/fonts/{name}) format("woff2");unicode-range:{R[rn]}}}')
    tmp.unlink()
(OUT / "fonts.css.txt").write_text("\n".join(css) + "\n", encoding="utf-8", newline="\n")
print(f"{len(css)} files, {total:,} bytes")
