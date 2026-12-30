"""Local preview of one reader at its live path, with the site's shared files (/assets/...) from this repo.
Not used by a build.   py -3.13 tools/serve_reader.py <slug> <the reader's docs folder> [port]
(tools/serve_all.py serves every reader at once; this one is for a preview entry of a single reader.)

A work that is not yet on the site: os.js stops for a slug that its table TITLES does not know (no scan panel, no
search, no verse popups, no passage bar). So for such a slug both servers send os.js with the work's own title added
(from its docs/work.json). The file on disk is not changed.
"""
import functools
import http.server
import io
import json
import sys
from pathlib import Path
from urllib.parse import unquote

SITE = Path(__file__).resolve().parents[1]
MARK = "/*TITLES*/{"


def os_js(works, js=None):
    """The text of assets/os.js in which every slug of `works` ({slug: docs folder}) has a title."""
    js = (SITE / "assets/os.js").read_text(encoding="utf-8") if js is None else js
    if MARK not in js:
        raise ValueError(f"assets/os.js has no {MARK}")
    known = json.JSONDecoder().raw_decode(js, js.index(MARK) + len(MARK) - 1)[0]
    new = {}
    for slug, docs in works.items():
        w = Path(docs) / "work.json"
        if slug not in known and w.exists():
            d = json.loads(w.read_text(encoding="utf-8"))
            new[slug] = d.get("short_title") or d.get("title") or slug
    add = "".join(f"{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}, " for k, v in new.items())
    return js.replace(MARK, MARK + add, 1)


def send_js(handler, works):
    """Answer a request for /assets/os.js."""
    b = os_js(works).encode("utf-8")
    handler.send_response(200)
    handler.send_header("Content-Type", "text/javascript; charset=utf-8")
    handler.send_header("Content-Length", str(len(b)))
    handler.end_headers()
    return io.BytesIO(b)


def serve(slug, docs, port):
    docs = Path(docs)

    class Handler(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, path):
            p = unquote(path.split("?", 1)[0].split("#", 1)[0])
            if p.startswith(f"/{slug}/") or p == f"/{slug}":
                return str(docs / p[len(f"/{slug}/"):])
            return super().translate_path(path)

        def send_head(self):
            if self.path.split("?", 1)[0] == "/assets/os.js":
                return send_js(self, {slug: docs})
            return super().send_head()

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

    http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=str(SITE))).serve_forever()


if __name__ == "__main__":
    serve(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 8770)
