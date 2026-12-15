"""Moved to the Open Seforim build kit on 15-Dec-2026: module oskit.verses (repo openseforim/kit, local clone
openseforim-kit beside this one; install: py -3.13 -m pip install -e ../openseforim-kit).

This file keeps the old way working: sys.path to openseforim-site/tools, then `import verses`, or
py -3.13 openseforim-site/tools/verses.py ... New code: `from oskit import verses`."""
import sys
from pathlib import Path

try:
    import oskit  # noqa: F401
except ImportError:  # the kit is not installed: use the clone beside this one
    sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "openseforim-kit" / "src"))
from oskit import verses as _m  # noqa: E402

if __name__ == "__main__":
    if hasattr(_m, "main"):
        _m.main()
    else:
        import runpy
        runpy.run_module("oskit.verses", run_name="__main__")
else:
    sys.modules[__name__] = _m
