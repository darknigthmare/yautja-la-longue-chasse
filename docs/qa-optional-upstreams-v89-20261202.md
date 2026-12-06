# Optional upstream defaults — source proposal, 2 December 2026

## Observed facts and source history

Base: d6769303a07b81a4012b6baf1f7ef8f1432f94c7, after PR247.

The corresponding production deployment
dpl_3bN84w1pb8pUSW9iT6jXCKuGKU6Z cloned successfully, then stopped at
native-git at 17:51:34 UTC with the message
"Self-contained Git refused: shared, replaced, grafted or locked Git metadata".
The message did not identify the marker. The presence of .git/modules in that
runner is a hypothesis, not an observation. Neither the original V89 guard nor
static compaction ran in that deployment.

The current .gitmodules file is blob
1eb8a21d8f70765fca33951b7e4200642497aa0e, 573 bytes. It contains four public
upstreams introduced by
[4713405b](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/4713405b780e419bc8ab8f5dd83b8379f2f701fe)
on 30 November 2026. Their gitlinks remain unchanged by this proposal:

| Path under .external-sources | Pinned commit | Stated license |
| --- | --- | --- |
| recastnavigation | 9f4ce64458dfae86e1239c525ddc219c4e9e06f1 | Zlib |
| joltphysics | 33df8bcb0d86d9d502d972ff232372a3060e9639 | MIT |
| awesome-llm-apps | 416f8569c805fcde6125a2531760637be690f678 | Apache-2.0 |
| Terrain3D | 69699ff0e3b629230dd1a0d7e6e7dda84cca2d26 | MIT |

The existing README explicitly calls all four optional and inactive by default,
then gives an on-demand initialization command. They are absent from the
game's package.json dependencies and build commands. The proposal implements
that existing default and retains each URL, gitlink, commit and license notice.

These are distinct from the two former AI skill submodules. Those were removed
from .gitmodules in
[3bfc4dc0](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/3bfc4dc0acaf21018602ab85779d34da2c0388bd)
on 27 November, with pinned local checkouts documented in
.ai-tools/skill-unification/README.md. Their removal did not establish that
the repository would remain free of later submodules.

## Documented behavior and limits

The [Git .gitmodules manual](https://git-scm.com/docs/gitmodules), section
submodule.<name>.update, documents none as a default copied by submodule init
into the local configuration. The
[Git submodule manual](https://git-scm.com/docs/git-submodule), update section,
documents both skipping with none and the precedence of an explicit --checkout
over the configured default.
The [Git clone manual](https://git-scm.com/docs/git-clone), --recurse-submodules
section, describes the standard recursive clone as submodule update --init
--recursive using submodule defaults.

Accordingly, each of the four entries now sets update = none. Developers can
still activate all four with the README command using --init --recursive
--checkout and explicit paths. This does not change the pinned commits or
rewrite the superproject's HEAD.

[Vercel build features](https://vercel.com/docs/builds/build-features#git-submodules)
documents support for public HTTP submodules. Neither that page nor the
reviewed [Git configuration](https://vercel.com/docs/project-configuration/git-configuration)
and [Git settings](https://vercel.com/docs/project-configuration/git-settings)
pages documents a switch controlling automatic submodule checkout. Their
published documentation does not guarantee that the private clone service
uses defaults rather than an explicit checkout override or cached
configuration.

The proposal therefore does not claim to repair production. The new fixtures
exercise standard Git, not Vercel's private clone service. The production
normalizer still refuses every previous forbidden metadata marker; its sole
change is to append that fixed relative marker name to its existing error.
There are ten names in that preflight list. No cache path or configuration
contents are logged.

Neither .vercelignore nor ignore = all is presented as a clone control.
The former was processed after cloning in the observed deployment, while the
latter concerns status/diff reporting. fetchRecurseSubmodules affects fetching;
shallow only reduces history. None guarantees that an initial module store is
absent.

## Prepared verification

Run on the actual candidate checkout:

    node --experimental-strip-types --test --test-concurrency=1 tests/optional-upstream-submodules-v89.test.mjs tests/ensure-self-contained-git-v89.test.mjs tests/vercel-native-origin-v89.test.mjs tests/vercel-static-compaction-v87.test.mjs tests/production-pipeline-v94.test.mjs

The three new tests verify the four exact source URLs and gitlink SHAs, create
genuine Git submodules and a recursive clone that should skip all four, then
exercise explicit recursive checkout while checking each actual submodule
commit and preserving the genuine superproject HEAD.

The existing 23 normalizer tests keep all behavior assertions; marker tests
now also require the exact relative diagnostic for worktrees, modules and
info/grafts. The previous normalizer revision passed those 23 fixtures and
50 existing production tests in run46934197255. That result is historical;
it is not a result for this new candidate.

At handoff, only V8 module-body syntax was checked for this proposal. Node
fixtures and lint still require the responsible agent's CI. A green candidate
run will validate source behavior on that runner; only a later real deployment
can establish which metadata marker, if any, remains on Vercel.

No Vercel setting, deployment, guard condition, Git reference, existing clone
metadata, application file or runtime asset is changed by this proposal.
