r"""Run the post-build pass over every reader, then commit and push only the pages that this pass changed.
Use it after a change of tools/postbuild.py that must reach the built pages (a new head tag, a new footer).
It is NOT needed after a change of a shared asset (assets/os.js, os.css, reader.css): since 09-Dec-2026 the pages
link these files with no ?v= stamp, and os.js gets a new copy by itself. Before the push of a shared asset, check
the readers with tools/style-check.html (see its first lines).

py -3.13 tools/restamp.py                 every reader
py -3.13 tools/restamp.py weiss glikl     these readers
py -3.13 tools/restamp.py --dry           show the counts, no commit (the pages stay changed in the clones)
py -3.13 tools/restamp.py --include-dirty commit also the .html files that were changed before the pass (after --dry)

A file that was already changed in a clone before the pass (work of another session) is left out of the commit.
"""
import subprocess, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE))
from build import WORKS, ROOT  # noqa: E402

MSG = ("Pages: new address of the shared script and style sheet (post-build pass)\n\n"
       "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>")


def git(clone, *a, **kw):
    return subprocess.run(["git", "-c", "core.quotepath=off", *a], cwd=clone, capture_output=True, text=True,
                          encoding="utf-8", **kw)


def dirty(clone):
    out = git(clone, "status", "--porcelain", "-z").stdout
    return {x[3:] for x in out.split("\0") if x and not x.startswith("??")}


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry = "--dry" in sys.argv
    done = 0
    for slug, (folder, src) in WORKS.items():
        if args and slug not in args:
            continue
        clone = ROOT / folder
        if not (clone / src).is_dir():
            print(f"{slug}: folder not on disk, left out", flush=True)
            continue
        before = set() if "--include-dirty" in sys.argv else dirty(clone)
        r = subprocess.run([sys.executable, str(HERE / "tools" / "postbuild.py"), slug, str(clone / src)], cwd=HERE,
                           capture_output=True, text=True, encoding="utf-8")
        if r.returncode:
            print(f"{slug}: postbuild FAILED: {r.stderr.strip()[-300:]}", flush=True)
            continue
        new = sorted(f for f in dirty(clone) - before if f.endswith(".html"))
        note = f" ({len(before)} files were changed before the pass: left out)" if before else ""
        if not new or dry:
            print(f"{slug}: {len(new)} pages changed{note}", flush=True)
            continue
        lst = clone / ".git" / "restamp-files.txt"
        lst.write_text("\n".join(new), encoding="utf-8")
        a = git(clone, "add", f"--pathspec-from-file={lst}")
        c = git(clone, "commit", "-q", "-m", MSG, f"--pathspec-from-file={lst}")
        p = git(clone, "push", "-q")
        lst.unlink()
        ok = not (a.returncode or c.returncode or p.returncode)
        done += ok
        print(f"{slug}: {len(new)} pages, " + ("pushed" if ok else
              f"FAILED: {(a.stderr + c.stderr + p.stderr).strip()[-300:]}") + note, flush=True)
    print(f"done: {done} readers pushed", flush=True)


if __name__ == "__main__":
    main()
