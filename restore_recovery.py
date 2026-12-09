#!/usr/bin/env python3
"""Verify all recovery files or restore large files, from a checkout or Git objects."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile


def safe_relative(value):
    relative=Path(value)
    if relative.is_absolute() or '..' in relative.parts or not relative.parts:
        raise ValueError('Unsafe archive path')
    return relative


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parent)
    parser.add_argument('--git-dir',type=Path,help='Read committed Git blobs without cloning or checkout')
    parser.add_argument('--ref',default='refs/heads/archive/local-files-20261209')
    parser.add_argument('--output',type=Path,default=Path('restored-large-files'))
    parser.add_argument('--verify-only',action='store_true',help='Verify every manifest file without writing files')
    args=parser.parse_args()
    root=args.root.resolve()

    def read_source(value,mode='100644'):
        relative=safe_relative(value)
        if args.git_dir:
            result=subprocess.run(['git','--git-dir='+str(args.git_dir),'cat-file','blob',args.ref+':'+relative.as_posix()],
                                  capture_output=True,env={**os.environ,'GIT_NO_LAZY_FETCH':'1',
                                                          'GIT_OPTIONAL_LOCKS':'0','GIT_TERMINAL_PROMPT':'0'})
            if result.returncode:raise ValueError('Unavailable archive Git blob: '+relative.as_posix())
            return result.stdout
        path=root/relative
        checked=path.parent.resolve() if mode=='120000' else path.resolve()
        if checked!=root and root not in checked.parents:raise ValueError('Archive path escapes root')
        return os.readlink(path).encode() if mode=='120000' else path.read_bytes()

    records=json.loads(read_source('manifest/files.json'))
    restored=0;verified=0
    output_root=args.output.resolve()
    for record in records:
        parts=record.get('parts')
        if not parts:
            if not args.verify_only:continue
            data=read_source(record['archive_path'],record.get('mode','100644'))
            if len(data)!=record['size'] or hashlib.sha256(data).hexdigest()!=record['sha256']:
                raise ValueError('File checksum mismatch: '+record['archive_path'])
            verified+=1;continue
        digest=hashlib.sha256();size=0;temporary=None;output=None
        try:
            if not args.verify_only:
                relative=safe_relative(record['archive_path']);target=output_root/relative
                parent=target.parent.resolve()
                if parent!=output_root and output_root not in parent.parents:raise ValueError('Output path escapes root')
                target.parent.mkdir(parents=True,exist_ok=True)
                if target.exists() or target.is_symlink():raise FileExistsError(target)
                output=tempfile.NamedTemporaryFile(mode='wb',prefix='.restore-',dir=target.parent,delete=False)
                temporary=Path(output.name)
            for part in parts:
                data=read_source(part['path'])
                if len(data)!=part['size'] or hashlib.sha256(data).hexdigest()!=part['sha256']:
                    raise ValueError('Chunk checksum mismatch: '+part['path'])
                if output:output.write(data)
                digest.update(data);size+=len(data)
            if size!=record['size'] or digest.hexdigest()!=record['sha256']:
                raise ValueError('Restored checksum mismatch: '+record['archive_path'])
            verified+=1
            if output:
                output.flush();os.fsync(output.fileno());output.close();output=None
                os.chmod(temporary,0o755 if record.get('mode')=='100755' else 0o644)
                # Atomic, exclusive installation: a failed verification leaves no target,
                # and a concurrently created target is never overwritten.
                os.link(temporary,target)
                temporary.unlink();temporary=None
                print(target);restored+=1
        finally:
            if output:output.close()
            if temporary:temporary.unlink(missing_ok=True)
    print(json.dumps({'verified_files':verified,'restored_large_files':restored,'verify_only':args.verify_only}))


if __name__=='__main__':
    main()
