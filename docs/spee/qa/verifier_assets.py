#!/usr/bin/env python3
"""Compare les objets Git aux relevés SPEE. Aucun fichier du dépôt n’est écrit."""
import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

REVISION = "7cf808603b674328b0146d313f4cbb0ee981ba26"
RELEVES = Path(__file__).resolve().parents[1]
ENV = {**os.environ, "GIT_NO_LAZY_FETCH": "1", "GIT_OPTIONAL_LOCKS": "0",
       "GIT_TERMINAL_PROMPT": "0", "GIT_ALLOW_PROTOCOL": ""}


def index_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        lines = list(csv.DictReader(stream))
    data = {item["chemin"]: item for item in lines}
    if not data or len(data) != len(lines):
        raise ValueError(f"Relevé vide ou chemin répété dans {path}")
    return data


def tree(git, commit):
    raw = subprocess.check_output(git + ["ls-tree", "-r", "-z", "-l", commit], env=ENV)
    for record in raw.split(b"\0"):
        if not record:
            continue
        metadata, name = record.split(b"\t", 1)
        mode, kind, oid, size = metadata.decode("ascii").split()
        yield name.decode("utf-8", "surrogateescape"), mode, kind, oid, size


def digest(proc, oid):
    proc.stdin.write((oid + "\n").encode("ascii"))
    proc.stdin.flush()
    info = proc.stdout.readline().decode("ascii").split()
    if len(info) != 3 or info[:2] != [oid, "blob"]:
        raise ValueError(f"Objet Git manquant ou illisible {oid}")
    remaining = int(info[2])
    sha = hashlib.sha256()
    start = b""
    while remaining:
        block = proc.stdout.read(min(remaining, 1024 * 1024))
        if not block:
            raise EOFError(f"Objet tronqué {oid}")
        if not start:
            start = block[:128]
        sha.update(block)
        remaining -= len(block)
    if proc.stdout.read(1) != b"\n":
        raise ValueError("Fin d’objet Git incorrecte")
    return sha.hexdigest(), start.startswith(b"version https://git-lfs.github.com/spec/v1")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("depot", type=Path, help="copie Git locale complète du jeu")
    parser.add_argument("--revision", default=REVISION, help="révision Git à comparer")
    parser.add_argument("--inventaire", action="store_true",
                        help="émettre aussi le relevé JSON Lines de tous les objets sur la sortie standard")
    args = parser.parse_args()
    git = ["git", "-C", str(args.depot.resolve())]
    commit = subprocess.check_output(git + ["rev-parse", "--verify", "--end-of-options",
                                             args.revision + "^{commit}"], env=ENV, text=True).strip()
    assets = index_csv(RELEVES / "assets.csv")
    evidence = index_csv(RELEVES / "preuves_assets.csv")
    if assets.keys() != evidence.keys():
        raise ValueError("Les deux relevés couvrent des chemins différents")
    checked = set()
    public = set()
    paths = size = problems = lfs_count = 0
    with subprocess.Popen(git + ["cat-file", "--batch"], stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE, env=ENV) as proc:
        try:
            for path, mode, kind, oid, length in tree(git, commit):
                if path.startswith("public/") and kind == "blob":
                    paths += 1
                    size += int(length)
                    public.add(oid)
                expected = assets.get(path)
                if not args.inventaire and expected is None:
                    continue
                sha, lfs = digest(proc, oid) if kind == "blob" else (None, False)
                lfs_count += int(lfs)
                if args.inventaire:
                    print(json.dumps(dict(revision=commit, chemin=path, mode=mode, type=kind, sha=oid,
                                          octets=int(length) if length.isdigit() else None,
                                          sha256=sha, pointeur_lfs=lfs)))
                if expected is not None:
                    checked.add(path)
                    actual = (oid, length, sha)
                    target = (expected["sha"], expected["octets"], evidence[path]["sha256"])
                    if actual != target or lfs or mode not in ("100644", "100755"):
                        problems += 1
                        print("DIFF", repr(path), "LFS" if lfs else oid, file=sys.stderr)
        finally:
            proc.stdin.close()
    if proc.returncode:
        raise RuntimeError("Échec du lecteur Git")
    for path in sorted(assets.keys() - checked):
        problems += 1
        print("ABSENT", repr(path), file=sys.stderr)
    print(json.dumps(dict(revision=commit, attendus=len(assets), trouves=len(checked), ecarts=problems,
                          chemins_public=paths, blobs_public=len(public), octets_public=size,
                          pointeurs_lfs_inspectes=lfs_count), ensure_ascii=False), file=sys.stderr)
    return int(bool(problems))


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, EOFError, KeyError, ValueError, RuntimeError, subprocess.SubprocessError) as error:
        print(f"Contrôle interrompu — {error}", file=sys.stderr)
        sys.exit(2)
