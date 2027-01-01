#!/bin/sh
# Builds the source into docs/, which GitHub Pages can serve as it is.
set -e
cd "$(dirname "$0")"
rm -rf docs
python3 tools/make_source.py source -o docs
cp source/hello.html docs/
