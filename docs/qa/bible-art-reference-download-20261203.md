# Temporary native generated Ahab atlas ingestion — revision 2

This isolated increment restores the exact original native ingestion logic from c6a432d15a36711b064b34855a1166767d86bdc3. Only immutable source bindings, source byte/chunk counts and descriptive edit provenance change. No alpha threshold, border, overlap, empty-cell, dimension, decoding or failure criterion is relaxed.

Revision 2 input is payload commit 9ef99af8b65a25408cea90e618d96de6d4fc4600, manifest outputs/art-candidate-transport-20261203/ahab/manifest.json (blob beeee180cce2e2b71bde83b15b7a93cc473a9214). The fixed PNG is Git blob 095d9d544c483a4eaaf851df08a14fb02947d459, 1,863,733 bytes, 1536 by 1024 RGBA, carried in 52 chunks with 2,484,980 base64 characters and a 36,980-character last chunk. Both native destinations still share this one exact blob.

The first image remains preserved in HOLD evidence commit db2d3326edb59451803703e3cc0a5eb267095a78. The new imagegen edit may improve its background and margins; no PASS is presumed before rerunning the same read-only metrology. The job emits no edited, cropped, resized or repaired PNG. HOLD/FAIL preserves the native bytes and report, with an explicit failing job.

Root advances the existing PR251 trigger from 1301ec85f8f2a694a6cfefebea25fdd41dc551e0 to this child commit after the three-photo download is finished. No main or game candidate update is made here; close the temporary PR without merging after ingestion.
