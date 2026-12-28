"""/contents/: every work with its chapters on one page, for people (sitemap.xml is for the search engines).

build.py calls write() in each run (the daily next.yml: --home). The chapters are read from the contents list (.os-toc) on the
LIVE home page of each work, so a new part comes here within a day. contents/toc.json keeps the last good list of each work: a
work that cannot be read, or that gives far fewer links than before, keeps its list. With no network, the page is made from that file.
"""
import html
import json
import re
from html.parser import HTMLParser
from urllib.parse import urljoin

from oskit import titles

MANY = 250  # a work with more pages than this shows its groups only (the letters of the Arukh, the page groups of Barhebraeus)
SKIP = ("toc-extra", "toc-note", "vh")  # front matter and registers, notes, the hidden heading
VOID = {"br", "img", "wbr", "hr", "input"}
e = html.escape


class Toc(HTMLParser):
    """The groups of a contents list: [{"t": title, "s": subtitle, "items": [["h", text] or ["a", href, inner html], ...]}]."""

    def __init__(self, base):
        super().__init__(convert_charrefs=True)
        self.base, self.stack, self.groups, self.out, self.on, self.skip = base, [], [], None, 0, 0

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            return
        a = dict(attrs)
        cls = (a.get("class") or "").split()
        end = None
        if not self.on:
            if "os-toc" in cls:
                self.on = len(self.stack) + 1
        elif self.skip or set(cls) & set(SKIP):
            self.skip += 1
            end = "skip"
        elif "grp" in cls:
            self.groups.append({"t": "", "s": "", "items": []})
        elif self.out is None and ("vt" in cls or "vs" in cls or tag in ("h3", "a")):
            self.out = []
            end = "t" if "vt" in cls else "s" if "vs" in cls else ("a", urljoin(self.base, a.get("href") or "")) if tag == "a" else "h"
        elif self.out is not None:
            keep = "".join(f' {k}="{e(a[k])}"' for k in ("class", "lang", "dir") if a.get(k))
            self.out.append(f"<{tag}{keep}>")
        self.stack.append((tag, end))

    def handle_data(self, data):
        if self.out is not None and not self.skip:
            self.out.append(e(data, quote=False))

    def handle_endtag(self, tag):
        if tag in VOID or tag not in [t for t, _ in self.stack]:
            return
        while True:
            t, end = self.stack.pop()
            if end == "skip":
                self.skip -= 1
            elif end:
                text = re.sub(r"\s+", " ", "".join(self.out)).strip()
                self.out = None
                if not self.groups:
                    self.groups.append({"t": "", "s": "", "items": []})
                g = self.groups[-1]
                if end in ("t", "s"):
                    g[end] = text
                elif end == "h":
                    g["items"].append(["h", text])
                else:
                    g["items"].append(["a", end[1], text])
            elif self.out is not None and not self.skip:
                self.out.append(f"</{t}>")
            if self.on and len(self.stack) < self.on:
                self.on = 0
            if t == tag:
                return


def links(groups):
    return sum(i[0] == "a" for g in groups for i in g["items"])


def refresh(works, old, live):
    """The lists, each from the live page of the work; the old one when that fails."""
    import urllib.request
    out = {}
    for w in works:
        slug, was = w["slug"], old.get(w["slug"], [])
        out[slug] = was
        try:
            with urllib.request.urlopen(f"{live}/{slug}/", timeout=30) as r:
                p = Toc(f"/{slug}/")
                p.feed(r.read().decode("utf-8"))
            now = [g for g in p.groups if g["items"]]
        except Exception as err:  # noqa: BLE001  (network, 404: keep the old list)
            print(f"contents: {slug}: page not read ({type(err).__name__}: {err}); list kept", flush=True)
            continue
        if links(now) < 0.75 * links(was):
            print(f"contents: {slug}: {links(now)} links now, {links(was)} before; list kept", flush=True)
            continue
        out[slug] = now
    return out


def row(href, inner):
    if 'class="t"' not in inner:
        inner = f'<span class="t">{inner}</span>'
    return f'<li><a href="{e(href)}">{inner}</a></li>'


def work_html(w, groups, facts, ital):
    en, _ = titles.english(w)
    orig = ital(titles.original(w))
    title = f"<i>{e(en)}</i>" if en else orig
    sub = " · ".join(x for x in (orig if en else "", e(facts["author"]), ital(facts["extent"]) or facts["word"]) if x)
    head = f'<span class="vt">{title}</span><span class="vs">{sub}</span>'
    home = f'/{w["slug"]}/'
    he = f' data-he="{e(w["title_he"])}"' if w.get("title_he") else ""  # for the find box
    if not links(groups):
        return f'<div class="grp flat os-ct-one" id="{w["slug"]}"{he}><a href="{home}">{head}</a></div>'
    body = []
    if links(groups) > MANY:
        firsts = [(g, next(i[1] for i in g["items"] if i[0] == "a")) for g in groups if links([g])]
        body = ['<ol class="ch">'] + [row(h, f'<span class="t">{g["t"]}</span>' + (f'<span class="os-ct-s">{g["s"]}</span>' if g["s"] else ""))
                                      for g, h in firsts] + ["</ol>"]
    else:
        for g in groups:
            if g["t"]:
                body.append(f'<h3 class="os-ct-g">{g["t"]}</h3>')
            is_open = False
            for i in g["items"]:
                if i[0] == "h":
                    body += (["</ol>"] if is_open else []) + [f"<h4>{i[1]}</h4>"]
                    is_open = False
                    continue
                if not is_open:
                    body.append('<ol class="ch">')
                    is_open = True
                body.append(row(i[1], i[2]))
            if is_open:
                body.append("</ol>")
    return (f'<details class="grp" id="{w["slug"]}"{he}><summary>{head}</summary>\n<p class="os-ct-go"><a href="{home}">Open the work</a></p>\n'
            + "\n".join(body) + "\n</details>")


def page(groups, lists, home_facts, ital, foot):
    parts, toc = [], []
    for name, ws in groups:
        anchor = re.sub(r"[^a-z]+", "-", name.lower()).strip("-")
        toc.append(f'<a href="#{anchor}">{e(name)}</a>')
        parts.append(f'<section class="os-ct-sec"><h2 class="os-cat-h" id="{anchor}">{e(name)}<span class="n">{len(ws)}</span></h2>\n'
                     + "\n".join(work_html(w, lists.get(w["slug"], []), home_facts(w), ital) for w in ws) + "\n</section>")
    n = sum(len(ws) for _, ws in groups)
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>All contents: every work and its chapters · Open Seforim</title>
<meta name="description" content="The contents of all the works of Open Seforim on one page: open a book to see its chapters, and go straight to the one you want.">
<link rel="canonical" href="https://openseforim.org/contents/">
<link rel="stylesheet" href="/assets/os.css">
<script src="/assets/os.js" defer></script>
<script src="/assets/os-contents.js" defer></script>
</head><body class="os-landing">
<main class="wrap os-ct">
  <section class="hero">
    <h1>All contents</h1>
    <p>All {n} works by subject. Click a work to see its chapters.</p>
    <p class="res-toc">{" · ".join(toc)}</p>
  </section>
  <p class="os-ct-find" id="os-ct-find" hidden><input id="os-ct-q" type="search" dir="auto" autocomplete="off" placeholder="Find a work or a chapter title" aria-label="Find a work or a chapter title"> <span id="os-ct-n" aria-live="polite"></span></p>
  <div class="os-toc" id="os-ct-list">
{chr(10).join(parts)}
  </div>
  <p class="os-hm-more">These are the titles only. To find words in the texts: <a href="/search/">search all the works</a>.</p>
</main>
{foot}
</body></html>
'''


def write(works, here, live, groups, home_facts, ital, foot, network=True):
    d = here / "contents"
    d.mkdir(exist_ok=True)
    store = d / "toc.json"
    old = json.loads(store.read_text(encoding="utf-8")) if store.exists() else {}
    lists = refresh(works, old, live) if network else {w["slug"]: old.get(w["slug"], []) for w in works}
    if network:
        store.write_text(json.dumps(lists, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    (d / "index.html").write_text(page(groups, lists, home_facts, ital, foot), encoding="utf-8", newline="\n")
    none = [s for s, g in lists.items() if not links(g)]
    print(f"contents/index.html: {len(works)} works, {sum(map(links, lists.values()))} pages; no list: {', '.join(none) or 'none'}", flush=True)
