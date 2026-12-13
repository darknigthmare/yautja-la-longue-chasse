# Pre-existing ice-hint assertion

Reproduce only the original case:

```sh
node scripts/check-ice-hint-known-failure-20261210.mjs
```

The command creates a new timestamped directory under `outputs/`; an optional
`--output-dir DIRECTORY` must name a new directory. Exit zero means that the
known failure and historical byte proof reproduced, **not** that the old test
passed. Unexpected behavior or a changed runtime input gives a nonzero exit code.

`TEST-SOURCE.txt` preserves the old test byte for byte. `HELPERS.txt` and
`CASE-SOURCE.txt` are exact slices of its helpers and the case beginning at line
175. They execute unchanged, with the original `/volcan requise/i` assertion.
Only registration and observation of the native world/hint calls are captured.

`ENTRY.txt` identifies the API needed by this case. Esbuild's recorded runtime
graph contains twelve files. `BASE-GIT-BLOBS.txt` comes from `git ls-tree` on
`47e43fe35612d761af98f25980b3b424db43290c`; `provenance.json` also records their
current byte counts and SHA256 values. Every file in that complete API graph and
the original test matches its historical Git blob SHA1 exactly. Unused rendering
and React bundles from other cases are not claimed as part of this logic proof.

The historical execution compiles the frozen input bytes **after** verifying
their historical Git blob identity. The current execution compiles the checked
worktree bytes. Both actual compiled bundles have the same SHA256; their original
case executions retain matching world and hint observations.

## Actual result

`run-01/run.log` records **one historical and one current original assertion
failure**, with this same actual hint:

> Passage cryothermique scellé. Pour poursuivre la chasse, redescends par le bord
> ouest du gradin et passe sous la grille.

The expected words `volcan requise` are absent in the historical source too.
`run-01/summary.json` retains the exact errors and observations; the two actual
esbuild metafiles are alongside it. The physical gate-present/route-absent
assertions before the hint succeed. Route-unlock checks after the failing hint
were **not executed** and are not represented as passing.

This establishes an unchanged hint/test expectation mismatch, not an FPS-caused
regression. No runtime, message or old test assertion was modified. No global
typecheck, application build, browser or artistic qualification was run for this
isolated proof.

Check all frozen inputs and artifacts from the repository root:

```sh
sha256sum -c production/fps-20261210/known-ice-hint-failure/CHECKSUMS.sha256
```
