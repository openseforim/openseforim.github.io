"""Build the whole site in one run: every reader, the org site, the downloads, then the checks. Stops at the first failure.

py -3.13 tools/build_all.py                  every reader's build, then build.py, check_downloads.py, the link check
py -3.13 tools/build_all.py --only weiss,bochart     only these readers (then the site steps as above)
py -3.13 tools/build_all.py --postbuild-only  no reader builds: the post-build pass over every reader's pages only
py -3.13 tools/build_all.py --no-site         no build.py and no check_downloads.py (readers and the link check only)
py -3.13 tools/build_all.py --no-export       build.py without the downloads (as build.py --no-export)
py -3.13 tools/build_all.py --skip hyman      do not run these readers' build scripts (hyman: its pipeline data is not in the clone)

A reader whose clone is not on this disk is left out; so is one with no entry in BUILDS or no build script on disk.

Writes a log to logs/build_all_<YYYY-MM-DD_HHMM>.log as well as to the screen. The reader clones must be beside this
repo (paths in build.py WORKS). Nothing is committed or pushed.
"""
import html, re, subprocess, sys, time
from datetime import datetime
from pathlib import Path
from urllib.parse import unquote

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE))
from build import WORKS, ROOT  # noqa: E402

# each reader's build command, relative to its clone; the last element is run with the clone as working folder
BUILDS = {
    # meor-einayim is not here: its scripts/build_page.py builds one page for each call (not checked since the
    # clone is not on disk). immanuel and tahkemoni build every page with no arguments (since 10-Dec-2026).
    "immanuel": "scripts/build_page.py", "tahkemoni": "scripts/build_page.py",
    "emden": "scripts/build_site.py",
    "maagal-tov": "scripts/build_site.py", "weiss": "scripts/build_site.py",
    "frankel-mevo": "scripts/build_site.py", "frankel-darkhe": "scripts/build_site.py",
    "glikl": "scripts/build_site.py", "iggerot-kenaot": "scripts/build_site.py",
    "even-bohan": "scripts/build_site.py", "ari-nohem": "scripts/build_site.py", "maggid-meisharim": "scripts/build_site.py",
    "kaftor-va-ferah": "scripts/build_site.py", "maaseh-shimshon": "scripts/build_site.py", "migdal-oz": "scripts/build_site.py",
    "mishnat-eretz-yisrael": "scripts/build_site.py", "zunz-namen": "scripts/build_site.py", "zunz-vortraege": "scripts/build_site.py",
    "rapoport-toladot": "scripts/build_site.py", "krochmal-moreh": "scripts/build_site.py",
    "hyman": "pipeline/build_site.py",  # the machine-translation pages (mt/) come from ..\hyman-mt-test\build_site.py
    "bochart": "build_site.py", "lewysohn": "build_site.py", "loew": "build_site.py", "barhebraeus": "build_site.py",
    "defus": "../hebrew-print-inventory/portal/build_site.py",
}
SKIP = {"pipeline", "node_modules", ".git", "scans", "data", ".venv"}
LOG = HERE / "logs" / f"build_all_{datetime.now():%Y-%m-%d_%H%M}.log"


def say(msg):
    print(msg, flush=True)
    with LOG.open("a", encoding="utf-8") as f:
        f.write(msg + "\n")


def run(cmd, cwd):
    say(f"$ {' '.join(str(c) for c in cmd)}   (in {cwd})")
    t0 = time.time()
    p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    for line in (p.stdout + p.stderr).splitlines():
        say("  " + line)
    say(f"  -> exit {p.returncode}, {time.time() - t0:.0f} s")
    if p.returncode:
        say("STOPPED: the step above failed.")
        sys.exit(p.returncode)


def link_check(slugs):
    """Every local href/src in the built pages must point to a file (site paths /<slug>/... and /assets/... too)."""
    mounts = {s: ROOT / f / src for s, (f, src) in WORKS.items()}
    roots = [("", HERE)] + [(s, mounts[s]) for s in slugs]
    missing, n = [], 0
    for slug, base in roots:
        for page in base.rglob("*.html"):
            rel = page.relative_to(base)
            if SKIP & set(rel.parts[:-1]) or (not slug and rel.parts[0] in mounts):
                continue
            t = page.read_text(encoding="utf-8", errors="replace")
            for u in re.findall(r'(?:href|src)="([^"]+)"', t):
                u = html.unescape(u).split("#")[0].split("?")[0]
                if not u or re.match(r"^[a-z][a-z0-9+.-]*:|^//", u, re.I) or re.search(r"[{'+]", u):  # JS strings in pages
                    continue
                if u.startswith("/"):
                    first = u.lstrip("/").split("/", 1)
                    target = (mounts[first[0]] / (first[1] if len(first) > 1 else "")) if first[0] in mounts \
                        else HERE / u.lstrip("/")
                else:
                    target = page.parent / u
                target = Path(unquote(str(target)))
                n += 1
                if u.startswith("/") and first[0] in mounts and not mounts[first[0]].is_dir():
                    continue  # a link to a reader that is not on this disk cannot be checked
                if not (target.is_file() or (target.is_dir() and (target / "index.html").is_file())):
                    missing.append(f"{slug or '(site)'}/{rel.as_posix()}: {u}")
    say(f"link check: {n} local links, {len(missing)} missing")
    for m in sorted(set(missing))[:200]:
        say("  missing " + m)
    if missing:
        say("STOPPED: missing link targets.")
        sys.exit(1)


def main():
    LOG.parent.mkdir(exist_ok=True)
    args = sys.argv[1:]
    only = next((a.split("=", 1)[1] if "=" in a else args[args.index(a) + 1] for a in args if a.startswith("--only")), "")
    slugs = [s for s in WORKS if not only or s in only.split(",")]
    # a reader whose clone is not on this disk is left out (build.py keeps its entry and downloads as they are)
    absent = [s for s in slugs if not (ROOT / WORKS[s][0] / WORKS[s][1] / "work.json").exists()]
    nobuild = [s for s in slugs if s not in absent and s not in BUILDS and "--postbuild-only" not in args]
    if absent:
        say("not on disk, left out: " + ", ".join(absent))
    if nobuild:
        say("no entry in BUILDS, not built (pages as they are): " + ", ".join(nobuild))
    skip = next((x.split("=", 1)[1] if "=" in x else args[args.index(x) + 1] for x in args if x.startswith("--skip")), "")
    if skip:
        say("skipped on request (pages as they are): " + skip)
    slugs = [s for s in slugs if s not in absent]
    nobuild += [s for s in slugs if s in skip.split(",")]
    say(f"build_all {datetime.now():%d-%b-%Y %H:%M}: {', '.join(slugs)}")
    for s in slugs:
        folder, src = WORKS[s]
        clone = ROOT / folder
        if "--postbuild-only" in args:
            run([sys.executable, str(HERE / "tools" / "postbuild.py"), s, str(clone / src)], HERE)
        elif s in BUILDS and s not in nobuild:
            script = (clone / BUILDS[s]).resolve()
            if not script.exists():
                say(f"{s}: build script not on disk ({script}), not built (pages as they are)")
                continue
            run([sys.executable, str(script)], script.parent if s == "defus" else clone)
    if "--no-site" not in args:
        run([sys.executable, str(HERE / "build.py")] + (["--no-export"] if "--no-export" in args else []), HERE)
        run([sys.executable, str(HERE / "tools" / "check_downloads.py")], HERE)
    link_check(slugs)
    say(f"build_all: done. Log: {LOG}")


if __name__ == "__main__":
    main()
