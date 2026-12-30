"""Serve the org site and every reader at their live paths, for local checks.

py -3.13 tools/serve_all.py [port] [slug=docs folder ...]   -> http://localhost:8765/ , /emden/ , /bochart/ ...
The reader folders come from build.py WORKS (local clones are siblings of this repo). A work that is not yet in WORKS is
given as an argument (yesod-olam=../yesod-olam/docs); it gets the scan panel, the search and the popups too (serve_reader.os_js).
"""
import functools, http.server, sys
from urllib.parse import unquote
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE))
from build import WORKS, ROOT  # noqa: E402
sys.path.insert(0, str(HERE / "tools"))
from serve_reader import send_js  # noqa: E402

MOUNTS = {slug: ROOT / folder / src for slug, (folder, src) in WORKS.items()}
MOUNTS["texts"] = Path("D:/Claude/judaica/openseforim-texts/docs")      # the texts of the reference popups (repository openseforim/texts)
MOUNTS["search"] = ROOT / "openseforim-search/site"                     # the library search (its own repository)

EXTRA = {k: Path(v).resolve() for k, v in (a.split("=", 1) for a in sys.argv[1:] if "=" in a)}  # works not yet in WORKS
READERS = {slug: ROOT / folder / src for slug, (folder, src) in WORKS.items()} | EXTRA
MOUNTS.update(EXTRA)


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        parts = path.split("?", 1)[0].split("#", 1)[0].lstrip("/").split("/", 1)
        if parts[0] in MOUNTS:
            base = MOUNTS[parts[0]]
            rest = parts[1] if len(parts) > 1 else ""
            return str(base / unquote(rest))
        return super().translate_path(path)

    def send_head(self):
        if self.path.split("?", 1)[0] == "/assets/os.js":
            return send_js(self, READERS)
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    port = next((int(a) for a in sys.argv[1:] if a.isdigit()), 8765)
    h = functools.partial(Handler, directory=str(HERE))
    http.server.ThreadingHTTPServer(("127.0.0.1", port), h).serve_forever()
