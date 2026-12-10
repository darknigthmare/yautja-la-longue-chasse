"""Reconstituer les archives de la conversation et vérifier les cinq SHA-256.
Depuis un clone local, lancer python3 RECONSTRUIRE.py dans ce dossier.
"""
import hashlib
import json
from pathlib import Path
import tempfile


def verify(path, expected):
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    if path.stat().st_size != expected["bytes"] or digest != expected["sha256"]:
        raise ValueError(f"Archive invalide : {path.name}")


def main():
    root = Path(__file__).resolve().parent
    for entry in json.loads((root / "archives.json").read_text(encoding="utf-8")):
        target = root / entry["filename"]
        if not target.exists() and entry.get("parts"):
            with tempfile.NamedTemporaryFile(dir=root, delete=False) as output:
                candidate = Path(output.name)
                try:
                    for part in entry["parts"]:
                        output.write((root / part).read_bytes())
                    output.close()
                    verify(candidate, entry)
                    candidate.replace(target)
                finally:
                    candidate.unlink(missing_ok=True)
        verify(target, entry)
        print(f"{target.name} • SHA-256 conforme")


if __name__ == "__main__":
    main()
