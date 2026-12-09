r"""Open Seforim: the shared build library of the prose readers (pages of a scan, two columns, a row per paragraph).

A reader's scripts/build_site.py imports it from the site clone that is beside the reader's clone:

    sys.path.insert(0, str(ROOT.parent / "openseforim-site" / "tools"))
    import oslib

What is here was the same code in several readers (even-bohan, frankel-darkhe, frankel-mevo, glikl, weiss). What
differs from work to work stays in the reader: the parsing of the checked pages, the English formatting, the part
page. A function takes the reader's own things (its root folder, its config module, its table of printed page
numbers) as arguments; nothing here is global to one work.

Rule for a change: the built pages of every reader that uses the function must stay the same, byte for byte,
unless the change is meant. Build each reader (py -3.13 -I scripts/build_site.py) and look at `git status`.
Standard library only (background_page also needs the `markdown` package, as before).
"""
import hashlib
import html
import json
import re
import subprocess
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
e = html.escape

_HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif:ital,wght@0,400;0,600;1,400&family=Noto+Serif+Hebrew:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/reader.css">
OWN<link rel="stylesheet" href="/assets/os.css">
<script src="/assets/os.js" defer></script>
</head>
<body>
"""
# the head of a page, to use as HEAD.format(title=...): the shared reader.css, then os.css and os.js
HEAD = _HEAD.replace("OWN", "")
# the same for a work that has rules of its own in docs/style.css
HEAD_OWN_CSS = _HEAD.replace("OWN", '<link rel="stylesheet" href="style.css">\n')


# ---- text files ----

def read_blocks(path):
    """The blocks of a text file: lines joined by a space, a blank line between two blocks."""
    blocks, cur = [], []
    for raw in path.read_text(encoding="utf-8").split("\n"):
        line = raw.strip()
        if line:
            cur.append(line)
        elif cur:
            blocks.append(" ".join(cur)); cur = []
    if cur:
        blocks.append(" ".join(cur))
    return blocks


def split_spec(spec):
    """'p023' -> ('p023', '', 0); 'p023-1' -> the page up to its 1st break; 'p023+1' -> the page from that break.
    What a break is (a heading, a paragraph break) is the reader's choice."""
    m = re.match(r"(p\d{3})(?:([+-])(\d+))?$", spec)
    return m.group(1), m.group(2) or "", int(m.group(3) or 0)


# ---- sentence alignment (data/seg/part-NN.seg.json, made by a reader's scripts/seg_align.py) ----

def seg_hash(s):
    return hashlib.sha1(s.encode("utf-8")).hexdigest()[:12]


def seg_rows(root, num):
    """The sentence alignment of part `num`; {} if the part has none."""
    f = root / "data" / "seg" / f"part-{num:02d}.seg.json"
    return json.loads(f.read_text(encoding="utf-8"))["rows"] if f.exists() else {}


def seg_split(text, cs):
    b = [0] + cs + [len(text)]
    return [text[b[k]:b[k + 1]].strip() for k in range(len(b) - 1)]


# ---- formatting ----

def italics(text):
    """*word* (as the agents write titles and transliterations) becomes <i>word</i>."""
    return re.sub(r"\*([^*\n]+)\*", r"<i>\1</i>", text)


def page_label(stem, printed):
    """The printed page number of a page file ('p023'): from the table of '@ N' first lines, else the file's number."""
    return printed.get(stem) or str(int(stem[1:]))


def fmt_he(text, tok, label, scan_url, scan_name):
    """Hebrew of a row: the page tokens ({page:p023}, matched by `tok`) become boxes that link to the scan and
    give the Scan panel its image (docs/scans/<stem>.jpg); ⟦n⟧ becomes a footnote call.
    `label(stem)` gives the printed page number, `scan_url(stem)` the address at the library."""
    out = e(text, quote=False)

    def box(m):
        stem = m.group(1)
        return (f'<a class="scanlink" href="{scan_url(stem)}" data-scan-img="scans/{stem}.jpg" '
                f'data-scan-label="p. {label(stem)}" title="Page {label(stem)} ({scan_name})">p. {label(stem)}</a>')
    out = tok.sub(box, out)
    return re.sub(r"⟦(\d+)⟧", lambda m: f'<sup class="fn"><a href="#fn-{m.group(1)}">{m.group(1)}</a></sup>', out)


# ---- pages that are the same in every config-driven reader ----
# C is the reader's scripts/config.py: SHORT, TITLE_HE, TITLE_HTML, SUBTITLE, ABOUT, INDEX_BODY, REST, WORK, PARTS

def toc():
    """The module of the shared contents layout (tools/toc.py)."""
    if str(TOOLS) not in sys.path:
        sys.path.insert(0, str(TOOLS))
    import toc as t
    return t


def toc_parts(parts, rest):
    """The contents of a work with one flat list of parts: one line per translated part; `rest` names what is
    not translated yet (None or '' for a complete work)."""
    items = [{"href": f"part-{k:02d}.html", "n": k, "title": e(parts[k][0])} for k in sorted(parts)]
    return toc().render([{"title": None, "sections": [{"label": "", "items": items}]}],
                        note=f"{rest}: not yet translated." if rest else None)


def index_page(root, docs, C, toc_html):
    """docs/index.html: the title, the link to the background page (if BACKGROUND.md is there), the contents."""
    bg = ('<p class="about-link"><a href="background.html">Background for the reader →</a></p>'
          if (root / "BACKGROUND.md").exists() else "")
    page = HEAD.format(title=f"{C.SHORT}: Hebrew and English") + f"""<header class="home">
<h1>{C.TITLE_HTML}</h1>
<p class="sub">{C.SUBTITLE} · <span lang="he" dir="rtl">{C.TITLE_HE}</span></p>
</header>
<article>
{bg}
{toc_html}

<details class="os-edition"><summary>About this book and edition: the author, the Hebrew text, the method, other translations</summary>
<p>{C.ABOUT}</p>
{C.INDEX_BODY}
</details>
</article>
</body>
</html>
"""
    (docs / "index.html").write_text(page, encoding="utf-8")
    print("wrote docs/index.html")


def background_page(root, docs, C):
    """docs/background.html from BACKGROUND.md (Markdown; its first '# ' line is replaced by the page's h1)."""
    if not (root / "BACKGROUND.md").exists():
        return
    import markdown
    md = re.sub(r"^# .*\n", "", (root / "BACKGROUND.md").read_text(encoding="utf-8"), count=1)
    page = HEAD.format(title=f"Background for the reader — {C.SHORT}") + f"""<header class="chapter">
<nav class="crumb" aria-label="Parts"><span><a href="index.html">All parts</a> · Background</span></nav>
<p class="title-he" lang="he" dir="rtl">{C.TITLE_HE}</p>
<h1>Background for the reader</h1>
</header>
<article class="bgnote">
{markdown.markdown(md, extensions=["extra"])}
</article>
</body>
</html>
"""
    (docs / "background.html").write_text(page, encoding="utf-8")
    print("wrote docs/background.html")


def work_json(docs, work):
    (docs / "work.json").write_text(json.dumps(work, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


# ---- the end of every build ----

def postbuild(slug, docs):
    """The shared post-build pass (tools/postbuild.py) over the built pages: head tags, footer, downloads."""
    subprocess.run([sys.executable, str(TOOLS / "postbuild.py"), slug, str(docs)], check=True)
