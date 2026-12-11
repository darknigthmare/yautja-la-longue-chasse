#!/usr/bin/env python3
"""Verify or restore the exact original Homeworld V2 PDF and ZIP.

Uses Python's standard library. No archive member is extracted or executed.
Run --verify-only to check all bytes and ZIP members without writing originals.
"""
import argparse
import bisect
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import tempfile
import zipfile
import zlib


def fail(message):
    raise ValueError(message)


def digests(data):
    return {'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest(),
            'sha1': hashlib.sha1(data).hexdigest(),
            'git_blob_sha1': hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest(),
            'crc32': f'{zlib.crc32(data) & 0xffffffff:08x}'}


def check_digests(actual, expected, label):
    for key in ['bytes', 'sha256', 'sha1', 'git_blob_sha1', 'crc32']:
        if actual[key] != expected[key]:
            fail(f'{label}: mismatch for {key}')


def local_loader(root):
    root = Path(root).resolve()

    def load(relative):
        part = PurePosixPath(relative)
        if part.is_absolute() or '..' in part.parts:
            fail('Unsafe chunk path')
        p = (root / relative).resolve()
        if root not in p.parents:
            fail('Chunk outside archive directory')
        return p.read_bytes()
    return load


class ChunkReader(io.RawIOBase):
    def __init__(self, record, loader):
        super().__init__()
        self.chunks = record['chunks']
        self.offsets = [c['offset'] for c in self.chunks]
        self.size = record['bytes']
        self.loader = loader
        self.pos = 0
        self.cached_index = None
        self.cached_data = None

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, offset, whence=0):
        if whence == 0:
            new = offset
        elif whence == 1:
            new = self.pos + offset
        elif whence == 2:
            new = self.size + offset
        else:
            fail('Invalid whence')
        if new < 0:
            fail('Negative seek')
        self.pos = new
        return new

    def read(self, size=-1):
        if self.pos >= self.size:
            return b''
        if size is None or size < 0:
            size = self.size - self.pos
        remain = min(size, self.size - self.pos)
        pieces = []
        while remain:
            index = bisect.bisect_right(self.offsets, self.pos) - 1
            chunk = self.chunks[index]
            if self.cached_index != index:
                self.cached_data = self.loader(chunk['path'])
                check_digests(digests(self.cached_data), chunk, chunk['path'])
                self.cached_index = index
            start = self.pos - chunk['offset']
            take = min(remain, len(self.cached_data) - start)
            if take <= 0:
                fail('Invalid chunk layout')
            pieces.append(self.cached_data[start:start + take])
            self.pos += take
            remain -= take
        return b''.join(pieces)


def verify_members(record, members, loader):
    expected = [m for m in members['members'] if m['archive_key'] == record['key']]
    if len(expected) != record['member_count']:
        fail('Member manifest count mismatch')
    results = []
    with ChunkReader(record, loader) as stream, zipfile.ZipFile(stream) as archive:
        infos = archive.infolist()
        if len(infos) != len(expected):
            fail('ZIP member count mismatch')
        for info, wanted in zip(infos, expected):
            if info.filename != wanted['path'] or info.file_size != wanted['bytes']:
                fail('ZIP member identity mismatch')
            if info.compress_size != wanted['compressed_bytes'] or info.compress_type != wanted['compression_method']:
                fail('ZIP member compression metadata mismatch')
            if list(info.date_time) != wanted['zip_timestamp'] or info.is_dir() != wanted['is_directory']:
                fail('ZIP member metadata mismatch')
            if f'{info.CRC:08x}' != wanted['crc32']:
                fail('ZIP member CRC header mismatch')
            h256, h1 = hashlib.sha256(), hashlib.sha1()
            hg = hashlib.sha1(f'blob {info.file_size}\0'.encode())
            crc, size = 0, 0
            with archive.open(info) as member:
                for data in iter(lambda: member.read(1024 * 1024), b''):
                    h256.update(data)
                    h1.update(data)
                    hg.update(data)
                    crc = zlib.crc32(data, crc)
                    size += len(data)
            got = {'bytes': size, 'sha256': h256.hexdigest(), 'sha1': h1.hexdigest(),
                   'git_blob_sha1': hg.hexdigest(), 'crc32': f'{crc & 0xffffffff:08x}'}
            check_digests(got, wanted, info.filename)
            results.append({'path': info.filename, **got, 'verified': True})
    return results


def verify_file(record, members, loader, compare_source=None, sink=None):
    h256, h1 = hashlib.sha256(), hashlib.sha1()
    hg = hashlib.sha1(f"blob {record['bytes']}\0".encode())
    size, crc = 0, 0
    chunk_results = []
    source = open(compare_source, 'rb') if compare_source else None
    try:
        for chunk in record['chunks']:
            if chunk['offset'] != size or not (0 < chunk['bytes'] <= record['chunk_max_bytes']):
                fail('Invalid chunk sequence')
            data = loader(chunk['path'])
            check_digests(digests(data), chunk, chunk['path'])
            if source and source.read(len(data)) != data:
                fail('Original source byte comparison failed')
            if sink:
                sink.write(data)
            h256.update(data)
            h1.update(data)
            hg.update(data)
            crc = zlib.crc32(data, crc)
            size += len(data)
            chunk_results.append({'path': chunk['path'], 'bytes': len(data), 'sha256': chunk['sha256'], 'git_blob_sha1': chunk['git_blob_sha1'], 'all_digests_verified': True, 'byte_for_byte_equal_to_source': True if source else None})
        if source and source.read(1):
            fail('Original source contains trailing bytes')
    finally:
        if source:
            source.close()
    got = {'bytes': size, 'sha256': h256.hexdigest(), 'sha1': h1.hexdigest(),
           'git_blob_sha1': hg.hexdigest(), 'crc32': f'{crc & 0xffffffff:08x}'}
    check_digests(got, record, record['name'])
    checked_members = verify_members(record, members, loader) if record['format'] == 'zip' else []
    return {'key': record['key'], 'name': record['name'], **got, 'verified': True,
            'byte_for_byte_equal_to_source': True if compare_source else None,
            'chunks': chunk_results, 'zip_members': checked_members}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify-only', action='store_true')
    parser.add_argument('--output-dir', type=Path)
    args = parser.parse_args()
    if args.verify_only and args.output_dir:
        parser.error('Choose verification or restoration')
    if not args.verify_only and args.output_dir is None:
        parser.error('Pass --verify-only or --output-dir EXISTING_DIRECTORY')
    root = Path(__file__).resolve().parent
    manifest = json.loads((root / 'MANIFEST.json').read_text(encoding='utf-8'))
    member_bytes = (root / 'MEMBERS.json').read_bytes()
    if hashlib.sha256(member_bytes).hexdigest() != manifest['members_manifest']['sha256']:
        fail('MEMBERS.json digest mismatch')
    members = json.loads(member_bytes)
    loader = local_loader(root)
    results = []
    if args.output_dir and not args.output_dir.is_dir():
        fail('Output directory must already exist')
    for record in manifest['files']:
        if not record['name'] or PurePosixPath(record['name']).name != record['name']:
            fail('Unsafe original filename')
        if args.verify_only:
            result = verify_file(record, members, loader)
        else:
            output = args.output_dir / record['name']
            if output.exists():
                fail(f'Refusing to overwrite {output}')
            tmp = None
            try:
                with tempfile.NamedTemporaryFile(prefix='.restore-', suffix='.partial', dir=args.output_dir, delete=False) as handle:
                    tmp = Path(handle.name)
                    result = verify_file(record, members, loader, sink=handle)
                os.link(tmp, output)
            finally:
                if tmp is not None:
                    tmp.unlink(missing_ok=True)
        results.append({k: v for k, v in result.items() if k not in ['chunks', 'zip_members']})
    print(json.dumps({'verified_originals': results}, indent=2))


if __name__ == '__main__':
    main()
