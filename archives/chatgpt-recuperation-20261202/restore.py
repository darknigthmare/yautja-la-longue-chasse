"""Rebuild an original ZIP from its published recipe and byte ranges.

Usage: python3 restore.py archives/NAME/recipe.json empty-output-directory
"""
import argparse
import hashlib
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
import os
import zlib

def restore(recipe_path, destination):
    recipe_path = Path(recipe_path).resolve()
    root = Path(__file__).resolve().parent
    recipe = json.loads(recipe_path.read_text(encoding="utf-8"))
    name = recipe["name"]
    if Path(name).name != name:
        raise ValueError("Invalid archive name")
    destination = Path(destination).resolve()
    destination.mkdir(parents=True, exist_ok=True)
    output = destination / name
    if output.exists():
        raise FileExistsError(output)
    digest = hashlib.sha256()
    total = 0
    def source(path):
        value = (root / path).resolve()
        if root not in value.parents:
            raise ValueError("Invalid source path")
        return value.open("rb")
    def feed(stream, data):
        nonlocal total
        stream.write(data)
        digest.update(data)
        total += len(data)
    with NamedTemporaryFile(dir=destination, delete=False) as stream:
        temporary = Path(stream.name)
        try:
            for op in recipe["sequence"]:
                with source(op["path"]) as constituent:
                    constituent.seek(op.get("offset", 0))
                    remaining = op["size"]
                    encoder = zlib.compressobj(op["deflate_level"], zlib.DEFLATED, -15) if "deflate_level" in op else None
                    while remaining:
                        data = constituent.read(min(remaining, 1024 * 1024))
                        if not data:
                            raise ValueError("Incomplete source " + op["path"])
                        remaining -= len(data)
                        feed(stream, encoder.compress(data) if encoder else data)
                    if encoder:
                        feed(stream, encoder.flush())
            if total != recipe["size"] or digest.hexdigest() != recipe["sha256"]:
                raise ValueError("The reconstructed archive does not match its SHA-256")
            stream.flush()
            os.link(temporary, output)
        finally:
            temporary.unlink(missing_ok=True)
    return output

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("recipe")
    parser.add_argument("destination")
    args = parser.parse_args()
    print(restore(args.recipe, args.destination))
