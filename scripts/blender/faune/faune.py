"""Builds the animals: `python faune.py <folder> [size=512] [names…]`. One process per animal, four at a time."""
import subprocess, sys, os, time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__)); BOOKS = ("quadrupeds", "paws", "birds", "waters", "small")


def books():
    import importlib
    table = {}
    for book in BOOKS:
        if os.path.exists(os.path.join(HERE, book + ".py")): table.update(importlib.import_module(book).SPECIES)
    return table


if __name__ == "__main__":
    sys.path.insert(0, HERE); out, names = sys.argv[1], sys.argv[2:]; size = 512
    if names and names[0].startswith("size="): size = int(names.pop(0)[5:])
    if len(names) == 1 and names[0].startswith("="):
        from sculpt import build
        name = names[0][1:]; start = time.time(); make, options = books()[name]; beast = make(); beast.name = name
        print(name, build(beast, os.path.join(out, name + ".glb"), min(options.pop("size", 512), size * 2), **options), round(time.time() - start, 1), "s"); sys.exit()
    names = names or list(books())
    def one(name):
        r = subprocess.run([sys.executable, __file__, out, f"size={size}", "=" + name], capture_output=True, text=True)
        print(r.stdout.strip().splitlines()[-1] if r.returncode == 0 else name + "\n" + r.stderr[-900:], flush=True); return r.returncode
    with ThreadPoolExecutor(4) as pool: sys.exit(max(pool.map(one, names)))
