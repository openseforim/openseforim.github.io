"""Local preview of one reader at its live path, with the site's shared files (/assets/...) from this repo.
Not used by a build.   py -3.13 tools/serve_reader.py <slug> <the reader's docs folder> [port]
(tools/serve_all.py serves every reader at once; this one is for a preview entry of a single reader.)"""
import functools
import http.server
import sys
from pathlib import Path
from urllib.parse import unquote

SITE = Path(__file__).resolve().parents[1]


def serve(slug, docs, port):
    docs = Path(docs)

    class Handler(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, path):
            p = unquote(path.split("?", 1)[0].split("#", 1)[0])
            if p.startswith(f"/{slug}/") or p == f"/{slug}":
                return str(docs / p[len(f"/{slug}/"):])
            return super().translate_path(path)

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

    http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=str(SITE))).serve_forever()


if __name__ == "__main__":
    serve(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 8770)
