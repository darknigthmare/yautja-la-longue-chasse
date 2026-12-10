# Four pre-existing utility assertions

Reproduce the exact original assertions from the repository root:

```sh
node scripts/check-isles-known-legacy-parity-20261210.mjs
```

The command creates a new timestamped output directory. `--output-dir DIRECTORY`
selects another new directory; an existing report is never overwritten. Exit zero
means that the historical failures reproduced identically, **not** that the four
original tests passed. An unexpected assertion result or behavioral difference
produces `unexpected-result` and a nonzero exit code.

`TEST-SOURCE.txt` preserves `tests/isles-parity-v268.test.mjs` byte for byte.
`CASE-SOURCE.txt` is its unchanged lines 28–57: original helpers, original test body
and original assertions. The reproducer executes this source through Node's VM,
capturing only the test registrations and native adapter calls. It selects the
four real utility definitions from the native `WEAPONS` catalogue; no statistics,
costs or attack results are substituted.

The historical adapter is the exact Git blob in
`../legacy-parity/SOURCE.txt`, from commit
`47e43fe35612d761af98f25980b3b424db43290c`. Its Git SHA1 and source SHA256 are
verified. Historical and current adapters compile from their actual source with
esbuild `stdin`, resolving imports from `app/game/isles`. Both use the same current
shared dependencies, whose actual loaded bytes and compiled bundles are hashed.
No `modelSelections` option is passed.

## Observed result

`run-01/run.log` records **four historical failures and four current failures**.
`run-01/summary.json` retains the exact assertion errors, actual hit events,
resources and per-frame state/event/input fingerprints.

Each original case requests `melee: true` for a utility with no projectile speed.
The shared native melee selector falls back to **wristblades**, producing one
22-damage hit under the original fixture. Thus the first assertion requiring a
hit succeeds, but line 53 subsequently requires that hit's weapon identity to be
the utility (`wrist-gauntlet`, `wrist-shield`, `articulated-arm`, or `recon-drone`).
That identity assertion fails on both adapters. Energy remains 100 → 100 because
the action performed was fallback melee, not utility activation. Assertions after
the first failure are not represented as executed or passing.

The 91 native simulation frames per case (364 total), including exact initial
state, input, event and state JSON, match between historical and current code.
This reproduces a pre-existing test assumption; it does not qualify every utility
mechanism, change those assertions or turn the four failures into successful tests.
No runtime or old test file was edited for this evidence.

Verify the frozen report, original sources and runtime inputs with:

```sh
sha256sum -c production/fps-20261210/known-legacy-parity/CHECKSUMS.sha256
```
