#!/bin/sh
# Depuis la racine du jeu au commit de référence, lancer sh /chemin/qa/rejouer.sh.
# Les deux journaux TAP sont écrits sur la sortie standard.
set -eu
d=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
node --version
sha256sum -c "$d/sources.sha256"
env -i PATH="$PATH" LANG=C.UTF-8 node --permission --allow-fs-read=. --experimental-strip-types --test --test-isolation=none --test-reporter=tap \
  tests/held-direction-v94.test.mjs \
  tests/native-image-preload-v94.test.mjs \
  tests/campaign-resume-priority-v94.test.mjs \
  tests/phase-clock-v94.test.mjs \
  tests/page-activity-v94.test.mjs \
  tests/audit-wiring-v94.test.mjs \
  tests/isles-archipelago-v1.test.mjs \
  tests/isles-living-world-v1.test.mjs \
  tests/isles-qa-flash-yield-v277.test.mjs
env -i PATH="$PATH" LANG=C.UTF-8 node --permission --allow-fs-read=. --experimental-strip-types --input-type=module --test-reporter=tap < "$d/controles.mjs"
sha256sum --quiet -c "$d/sources.sha256"
