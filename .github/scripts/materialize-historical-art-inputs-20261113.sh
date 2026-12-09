#!/usr/bin/env bash
set -euo pipefail

# Published 2026-11-13 packs record exact paths and digests for historical
# sources. Replay those bytes in the disposable CI checkout while the dated
# verifiers run. The campaign Bible and the CI definitions can evolve on main.
archived_commit=fc4252e3e50535ec1b7e3b7470c42d29dea51568
archived_paths=(
  # Closed set of all six campaign documents consumed by the frozen snapshots.
  docs/campagne/AVENANT_REPRISE_CHASSE_BIBLE_20261109.md
  docs/campagne/AVENANT_SKINNING_CANOPEE_20261109.md
  docs/campagne/BIBLE_DE_CAMPAGNE.md
  docs/campagne/QUETES_RETOURS_ET_ACCORDS_20261109.md
  docs/campagne/QUETES_VIVANTES_20261109.md
  docs/campagne/mobilite/GAMEPLAY_GARAGE_V1.md
  .github/workflows/biomask-candidates.yml
  .github/workflows/biomask-lots40-candidates.yml
  .github/workflows/dual-biomask-candidates.yml
  .github/workflows/mask-expansion-candidates.yml
  .github/workflows/neutral-mask-candidates.yml
  .github/workflows/p0-sprite-candidates.yml
  .github/workflows/primary-biomask-candidates.yml
)

case "${1:-}" in
  archived)
    source="$archived_commit"
    ;;
  current)
    source=HEAD
    ;;
  *)
    printf 'Usage: %s archived|current\n' "$0" >&2
    exit 2
    ;;
esac

selected=()
for file in "${archived_paths[@]}"; do
  if [[ -e "$file" || -L "$file" ]]; then
    selected+=("$file")
  fi
done

if (( ${#selected[@]} == 0 )); then
  exit 0
fi

if [[ "$source" == "$archived_commit" ]]; then
  git fetch --no-tags --depth=1 --filter=blob:none origin "$archived_commit"
fi

git restore --worktree --source="$source" -- "${selected[@]}"

if [[ "$source" == HEAD ]]; then
  # Prove exact HEAD restoration and unchanged protection snapshots in this
  # disposable checkout; never update their pins or certify the art here.
  protected_paths=(
    production/p0-sprites-20261113/suivi/source-protection.json
    production/p0-fidelity-20261113/suivi/source-protection.json
    production/biomasks-20261113/suivi/source-protection.json
    production/biomasks-primary-20261113/suivi/source-protection.json
    production/biomasks-dual-20261113/suivi/source-protection.json
    production/biomasks-expansion-20261113/suivi/source-protection.json
    production/biomasks-neutral-20261113/suivi/source-protection.json
    production/biomasks-lots40-20261113/suivi/source-protection.json
  )
  git diff --exit-code HEAD -- "${selected[@]}" "${protected_paths[@]}"
fi
