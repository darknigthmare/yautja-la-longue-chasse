#!/usr/bin/env python3
"""Verify every recovered payload against its immutable historical hashes."""
import hashlib
import json
import pathlib
import sys

base = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent
manifest = json.loads((base / 'MANIFEST.json').read_text(encoding='utf-8'))
prefix = manifest['target_directory'].rstrip('/') + '/'
count = 0
total = 0
for entry in manifest['files']:
    if not entry['path'].startswith(prefix):
        raise SystemExit('Unexpected path prefix: ' + entry['path'])
    path = (base / entry['path'][len(prefix):]).resolve()
    if not path.is_relative_to(base):
        raise SystemExit('Path outside archive: ' + entry['path'])
    data = path.read_bytes()
    sha256 = hashlib.sha256(data).hexdigest()
    gitsha = hashlib.sha1(b'blob ' + str(len(data)).encode('ascii') + b'\0' + data).hexdigest()
    if len(data) != entry['bytes'] or sha256 != entry['sha256'] or gitsha != entry['git_blob_sha1']:
        raise SystemExit('Integrity mismatch: ' + entry['path'])
    count += 1
    total += len(data)
if count != manifest['recovered_versions'] or total != manifest['recovered_source_bytes']:
    raise SystemExit('Manifest total mismatch')
print(json.dumps({'status': 'ALL_RECOVERED_PAYLOADS_VERIFIED', 'files': count, 'bytes': total}, indent=2))
