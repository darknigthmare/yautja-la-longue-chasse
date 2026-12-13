# Isles equipment: historical adapter parity

Run the durable comparator from the repository root:

```sh
node scripts/check-isles-fps-legacy-parity-20261210.mjs
```

The default creates a fresh timestamped directory under `outputs/`; it does not
overwrite this attestation. `--output-dir DIRECTORY` selects a new, non-existing
directory. A failed assertion sets a nonzero exit code and writes a failed summary.

`SOURCE.txt` is the exact 18,072-byte `islesEquipmentV268.ts` Git blob from commit
`47e43fe35612d761af98f25980b3b424db43290c`. Its Git blob SHA1 and source SHA256 are
recorded in `source-provenance.json` and checked before compilation. The `.txt`
extension keeps this historical TypeScript out of the application's typecheck.
`ORIGINAL-COMPARATOR.txt` preserves the earlier exploratory script verbatim for
provenance; the durable command above has no dependency on that script or `/tmp`.

Both adapters are compiled from their actual source through esbuild `stdin`, with
`resolveDir` set to `app/game/isles`. They import the **same current shared runtime
dependencies**. Actual loaded dependency bytes are hashed, compared between builds
and checked again after execution. This isolates adapter compatibility; it is not
a reconstruction of all historical game data or a second balance table.

The trace omits `modelSelections` completely. It runs the twenty native family IDs
listed in the provenance file for 240 frames each, using real initialization and
`stepIslesEquipmentV268` calls. Each frame compares event objects and mutable state,
including exact JSON serialization. Inputs exercise held/released fire, melee,
weapon changes, pause, parry, dodge, healing, movement and gadgets.

`run-01/summary.json` and `run-01/run.log` are the actual archived invocation:
20 initialization comparisons, 4,800 state comparisons and 4,800 event comparisons
passed. The summary records source, script and bundle SHA256 values and the twelve
runtime input fingerprints. This is a behavioral compatibility proof, without a
browser, visual or performance qualification.

To check the frozen files and runtime inputs used by this invocation:

```sh
sha256sum -c production/fps-20261210/legacy-parity/CHECKSUMS.sha256
```
