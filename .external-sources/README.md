# Optional external upstream sources

Pinned Git submodules; not installed or activated by default. Review compatibility and preserve upstream licenses/notices before reuse. Repository-level license metadata:

- [recastnavigation](https://github.com/recastnavigation/recastnavigation/commit/9f4ce64458dfae86e1239c525ddc219c4e9e06f1) — Zlib
- [joltphysics](https://github.com/jrouwe/JoltPhysics/commit/33df8bcb0d86d9d502d972ff232372a3060e9639) — MIT
- [awesome-llm-apps](https://github.com/Shubhamsaboo/awesome-llm-apps/commit/416f8569c805fcde6125a2531760637be690f678) — Apache-2.0
- [Terrain3D](https://github.com/TokisanGames/Terrain3D/commit/69699ff0e3b629230dd1a0d7e6e7dda84cca2d26) — MIT

From the repository root, initialize on demand:

```sh
git submodule update --init --recursive --checkout -- .external-sources/recastnavigation .external-sources/joltphysics .external-sources/awesome-llm-apps .external-sources/Terrain3D
```

Recast: navmesh/pathfinding; Jolt: native physics; Terrain3D: Godot 4 terrain extension; Awesome LLM Apps: examples, not a single dependency. Check version, platform, dependency and individual asset licensing before use. Do not execute examples or install dependencies automatically.

## Default checkout and deployment scope

Each entry in .gitmodules sets update = none. These four upstream repositories
are optional local references; they are not runtime dependencies of this game.
A normal submodule update, including the default recursive clone procedure,
therefore leaves them inactive. The explicit --checkout command above activates
the selected pinned commits when a developer needs them; it takes precedence
over that default for that invocation. No upstream commit ID or license changes.

Git documents the [update default](https://git-scm.com/docs/gitmodules),
the [explicit checkout override](https://git-scm.com/docs/git-submodule),
and the [recursive clone procedure](https://git-scm.com/docs/git-clone).

Vercel documents support for public HTTP submodules, but its published
[build features](https://vercel.com/docs/builds/build-features#git-submodules)
do not guarantee that its checkout honors this default. This source change
does not establish the cause of the production refusal or a successful
deployment. The production guards remain active; no existing clone metadata
is removed or normalized by this setting.
