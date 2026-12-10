#!/usr/bin/env python3
"""Copy only the pinned V236 selection from Git; never execute producer code.

Usage: python3 production/homeworld-v236-source-recovery-20261204/import-published-sources.py
  --source-git /path/to/source.git --materialize

Pillow is used only to read dimensions and alpha. PNG/WebP bytes are never edited.
Existing destination files must already match their pinned source exactly.
"""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source-git', required=True)
parser.add_argument('--materialize', action='store_true', required=True)
args = parser.parse_args()
directory = Path(__file__).resolve().parent
root = directory.parent.parent
selection = json.loads((directory / 'source-selection.json').read_text())
git = ['git', '--git-dir=' + args.source_git]
assert subprocess.check_output(git + ['rev-parse', selection['sourceCommit'] + '^{tree}'], text=True).strip() == selection['sourceTree']

def sha256(data):
    return hashlib.sha256(data).hexdigest()

def git_blob(data):
    return hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()

def safe_path(relative):
    destination = root / relative
    assert not Path(relative).is_absolute() and '..' not in Path(relative).parts
    assert destination.resolve().is_relative_to(root)
    assert not destination.is_symlink()
    return destination

def image_metadata(data):
    with Image.open(io.BytesIO(data)) as original:
        rgba = original.convert('RGBA')
        alpha = rgba.getchannel('A')
        histogram = alpha.histogram()
        w, h = rgba.size
        edges = [alpha.crop(box).getextrema()[1] for box in [(0, 0, w, 1), (0, h - 1, w, h), (0, 0, 1, h), (w - 1, 0, w, h)]]
        return {'format': original.format, 'width': w, 'height': h, 'sourceMode': original.mode,
                'alpha': {'range': list(alpha.getextrema()), 'transparentPixels': histogram[0],
                          'visiblePixels': sum(histogram[1:]), 'opaquePixels': histogram[255],
                          'visibleBoundingBox': alpha.getbbox(), 'edgeMaximum': max(edges)}}

rows = []
installed_by_blob = {}
for entry in selection['files']:
    actual = subprocess.check_output(git + ['rev-parse', selection['sourceCommit'] + ':' + entry['sourcePath']], text=True).strip()
    assert actual == entry['sha'], entry['sourcePath']
    data = subprocess.check_output(git + ['cat-file', 'blob', actual])
    assert git_blob(data) == entry['sha']
    digest = sha256(data)
    if 'sha256' in entry:
        assert digest == entry['sha256'], entry['sourcePath']
    if 'bytes' in entry:
        assert len(data) == entry['bytes'], entry['sourcePath']
    destination = safe_path(entry['path'])
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.exists():
        assert destination.read_bytes() == data, 'Refusing to overwrite: ' + entry['path']
    elif actual in installed_by_blob:
        # A hard link only saves local disk; the Git plan retains ordinary blobs.
        os.link(installed_by_blob[actual], destination)
    else:
        destination.write_bytes(data)
    installed_by_blob[actual] = destination
    assert destination.read_bytes() == data
    row = {**entry, 'bytes': len(data), 'sha256': digest}
    if destination.suffix.lower() in {'.png', '.webp'}:
        metadata = image_metadata(data)
        for field in ('width', 'height'):
            if field in entry:
                assert entry[field] == metadata[field], entry['sourcePath']
        row.update(metadata)
    rows.append(row)

receipt = {'schema': 'yautja.homeworld-v236.native-source-files.20261204.v1',
           'sourceCommit': selection['sourceCommit'], 'sourceTree': selection['sourceTree'],
           'files': rows, 'filesInstalled': len(rows), 'uniqueGitBlobs': len(installed_by_blob),
           'pixelEdits': 0, 'producerScriptsExecuted': 0,
           'verification': 'Every copy compared to the exact Git blob and producer SHA256 where declared.'}
(directory / 'source-files.json').write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + '\n')
(directory / 'known-tree.json').write_text(json.dumps([{k: row[k] for k in ('path', 'type', 'mode', 'sha')} for row in rows], indent=2) + '\n')
print(json.dumps({'files': len(rows), 'uniqueBlobs': len(installed_by_blob), 'bytesAcrossPaths': sum(row['bytes'] for row in rows), 'pixelEdits': 0}))
