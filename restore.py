#!/usr/bin/env python3
"""Restore the original ZIP or verify every archived byte without restoring it."""
import argparse
import bisect
import hashlib
import io
import json
from pathlib import Path
import zipfile


class ChunkReader(io.RawIOBase):
    def __init__(self, chunks, loader):
        self.chunks = chunks
        self.loader = loader
        self.ends = [c['offset'] + c['bytes'] for c in chunks]
        self.length = self.ends[-1] if self.ends else 0
        self.position = 0
        self.cached_index = None
        self.cached_data = b''

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.position

    def seek(self, offset, whence=0):
        position = offset if whence == 0 else self.position + offset if whence == 1 else self.length + offset
        if whence not in (0, 1, 2) or position < 0:
            raise ValueError('Invalid seek')
        self.position = position
        return position

    def read(self, size=-1):
        if size is None or size < 0:
            size = max(0, self.length - self.position)
        remaining = min(size, max(0, self.length - self.position))
        pieces = []
        while remaining:
            index = bisect.bisect_right(self.ends, self.position)
            chunk = self.chunks[index]
            if self.cached_index != index:
                self.cached_data = self.loader(chunk)
                if len(self.cached_data) != chunk['bytes']:
                    raise ValueError('Unexpected chunk length: ' + chunk['path'])
                self.cached_index = index
            offset = self.position - chunk['offset']
            take = min(remaining, chunk['bytes'] - offset)
            pieces.append(self.cached_data[offset:offset + take])
            self.position += take
            remaining -= take
        return b''.join(pieces)


def verify_members(manifest, members, loader):
    reader = ChunkReader(manifest['chunks'], loader)
    with zipfile.ZipFile(reader) as archive:
        infos = archive.infolist()
        if len(infos) != len(members):
            raise ValueError('ZIP member count mismatch')
        for info, expected in zip(infos, members):
            if info.filename != expected['path'] or info.file_size != expected['bytes'] or f'{info.CRC:08x}' != expected['crc32']:
                raise ValueError('ZIP metadata mismatch: ' + info.filename)
            sha256 = hashlib.sha256()
            sha1 = hashlib.sha1()
            git_sha1 = hashlib.sha1(f'blob {info.file_size}\0'.encode())
            count = 0
            with archive.open(info) as source:
                while True:
                    block = source.read(1024 * 1024)
                    if not block:
                        break
                    count += len(block)
                    sha256.update(block)
                    sha1.update(block)
                    git_sha1.update(block)
            if count != expected['bytes'] or sha256.hexdigest() != expected['sha256'] or sha1.hexdigest() != expected['sha1'] or git_sha1.hexdigest() != expected['git_blob_sha1']:
                raise ValueError('ZIP member digest mismatch: ' + info.filename)
    return len(members)


def verify_archive(manifest, loader, output=None):
    expected = manifest['archive']
    sha256 = hashlib.sha256()
    sha1 = hashlib.sha1()
    git_sha1 = hashlib.sha1(f"blob {expected['bytes']}\0".encode())
    offset = 0
    for chunk in manifest['chunks']:
        if chunk['offset'] != offset or chunk['bytes'] > manifest['chunk_limit_bytes']:
            raise ValueError('Invalid chunk layout')
        block = loader(chunk)
        if len(block) != chunk['bytes'] or hashlib.sha256(block).hexdigest() != chunk['sha256'] or hashlib.sha1(block).hexdigest() != chunk['sha1']:
            raise ValueError('Chunk checksum mismatch: ' + chunk['path'])
        if hashlib.sha1(f'blob {len(block)}\0'.encode() + block).hexdigest() != chunk['git_blob_sha1']:
            raise ValueError('Chunk Git identity mismatch: ' + chunk['path'])
        if output is not None:
            output.write(block)
        sha256.update(block)
        sha1.update(block)
        git_sha1.update(block)
        offset += len(block)
    if offset != expected['bytes'] or sha256.hexdigest() != expected['sha256'] or sha1.hexdigest() != expected['sha1'] or git_sha1.hexdigest() != expected['git_blob_sha1']:
        raise ValueError('Complete archive digest mismatch')
    return offset


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify-only', action='store_true', help='Verify every chunk, ZIP byte and member without writing a ZIP')
    parser.add_argument('--output', type=Path, help='New ZIP output path; an existing file is never overwritten')
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    manifest = json.loads((root / 'MANIFEST.json').read_text(encoding='utf-8'))
    member_bytes = (root / manifest['members_manifest']['path']).read_bytes()
    if hashlib.sha256(member_bytes).hexdigest() != manifest['members_manifest']['sha256']:
        raise ValueError('Members manifest checksum mismatch')
    members = json.loads(member_bytes)
    loader = lambda chunk: (root / chunk['path']).read_bytes()
    if args.verify_only:
        count = verify_archive(manifest, loader)
    else:
        target = args.output or root / manifest['archive']['name']
        with target.open('xb') as output:
            count = verify_archive(manifest, loader, output)
        print('Restored:', target)
    member_count = verify_members(manifest, members, loader)
    print(f'Verified {count} ZIP bytes and all {member_count} members.')
    print('SHA-256:', manifest['archive']['sha256'])


if __name__ == '__main__':
    main()
