#!/usr/bin/env sh
python3 -m http.server 8765 --directory "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
