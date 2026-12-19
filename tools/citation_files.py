"""Write CITATION.cff and .zenodo.json into each work's repo on this disk: a thin wrapper of the kit's oskit.citation.

py -3.13 -I tools/citation_files.py [--out DIR]   (reads WORKS from build.py)

Since kit 0.17.0 (19-Dec-2026) each reader's build on GitHub Actions writes the two files and commits them when
they changed, so this tool is needed only for a reader that is not built there, or to preview the files. The logic
and the subject keywords are in the kit: src/oskit/citation.py and src/oskit/data/keywords.json (one place; change
the keywords there and release the kit).

A reader whose folder is on this disk: the files are written into its clone, from its built work.json. A reader
with no clone: the files are written to DIR/<slug>/ (with --out), from its entry in works.json (the live work.json,
copied there by the daily home build). Without --out it is left out.
"""
import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE))
from build import WORKS  # noqa: E402
from oskit.citation import keywords, write  # noqa: E402


def main():
    out = Path(sys.argv[sys.argv.index("--out") + 1]) if "--out" in sys.argv else None
    live = {w["slug"]: w for w in json.loads((HERE / "works.json").read_text(encoding="utf-8"))}
    for slug, (folder, src) in WORKS.items():
        repo = HERE.parent / folder
        if (repo / src / "work.json").exists():
            w = json.loads((repo / src / "work.json").read_text(encoding="utf-8"))
            dest = repo
        elif out and slug in live:  # no clone on this disk: from the live work.json (works.json), into DIR/<slug>/
            w, dest = live[slug], out / slug
            dest.mkdir(parents=True, exist_ok=True)
        else:
            print(f"{slug}: folder not on disk, left out")
            continue
        changed = write(slug, w, dest)
        print("citation files:", slug, "->", dest, "(changed: " + ", ".join(changed) + ")" if changed else "(no change)",
              flush=True)
        if not keywords(slug):
            print(f"  {slug}: no subject keywords in the kit's data/keywords.json", flush=True)


if __name__ == "__main__":
    main()
