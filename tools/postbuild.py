"""Moved to the Open Seforim build kit on 15-Dec-2026: module oskit.postbuild (repo openseforim/kit, local clone
openseforim-kit beside this one; install: py -3.13 -m pip install -e ../openseforim-kit).

This file keeps the old command working: py -3.13 openseforim-site/tools/postbuild.py <slug> <site_dir>.
New: py -3.13 -m oskit.postbuild <slug> <site_dir>, or oskit.postbuild.run(slug, site_dir)."""
import sys
from pathlib import Path

try:
    import oskit  # noqa: F401
except ImportError:  # the kit is not installed: use the clone beside this one
    sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "openseforim-kit" / "src"))
from oskit import postbuild as _m  # noqa: E402

if __name__ == "__main__":
    _m.main()
else:
    sys.modules[__name__] = _m
