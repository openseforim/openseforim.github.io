"""Export a work's reading edition as plain text, TEI and EPUB: the code is in the build kit (oskit.export) since
kit 0.10.0. This file loads it, for build.py and tools/search_index.py, which export the readers that are not built
on GitHub Actions.

py -3.13 tools/export.py <slug> <site_dir> <out_dir>
"""
from oskit.export import *  # noqa: F401,F403
from oskit.export import collect, main  # noqa: F401

if __name__ == "__main__":
    main()
