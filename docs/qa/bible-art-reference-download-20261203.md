# Temporary public-reference downloader

This branch contains only the isolated workflow used to retrieve ten exact, explicitly allowlisted NECA product reference photographs. Ahab/Hornhead are NECA photographs republished by Toyark, not film frames. Feral/Assassin point directly to the manufacturer store. References preserve their original downloaded bytes, with source URLs and technical evidence; none is declared a validated runtime sprite.

Create a temporary pull request whose **base** is `codex/bible-art-reference-download-20261203`, then close it without merging after evidence is available. The workflow has no checkout and no npm installation. It validates Content-Type, decoded dimensions, a 10 MiB/file bound and full image decoding, then publishes files and a manifest through Git Objects on `codex/clan-war-art-reference-evidence-<run>-<attempt>` (an existing Vercel-disabled prefix). Partial downloads are published with explicit failures and a failing job; they are never promoted to PASS.

The game candidate and main are untouched. Do not merge this operational workflow into main.
