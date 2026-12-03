# Temporary native generated atlas ingestion

This isolated workflow replaces the completed photograph download on temporary PR251. It reads the immutable payload commit `e33f35c1fec92bd3dc80405e057843b625a371a0` through the GitHub API, with no checkout or npm. It verifies all 53 ordered chunk blobs and strict base64 decoding, then requires exactly 1,883,375 source bytes and Git blob `d740e45f3fafa920458a90342d0a4fbfe5fbc7dc`.

The PNG remains byte-for-byte unchanged. The two requested public/art-source paths share its original blob. Pillow only decodes and reads alpha; the job emits measurements and JSON bounds/components, with no image crop, edit, background removal, resized output or repaired frame. The grid has three columns and two rows, five requested part studies and a reserved empty sixth cell. Edge contact, visible pixels in the reserved cell or cross-cell foreground components produce HOLD; source/format/alpha failures produce FAIL. HOLD/FAIL still preserves the exact native PNG and diagnostics, and makes the job fail explicitly.

Evidence is published on `codex/clan-war-art-ingestion-evidence-<run>-<attempt>` using the existing Vercel-disabled prefix. Reports and source mapping appear under `outputs/qa-bible-art-ingestion-20261203/ahab/`. Technical PASS never means human artistic approval, canonical certification, animation or equippable rig sockets. No game candidate or main update occurs in this workflow.

Root advances the existing trigger branch from `a982a30337808480638d49b7a1aabf9b6d18f855` to this child commit and reopens PR251 for one ingestion run. Close it without merging afterward.
