#!/usr/bin/env python3
"""Compile the standalone Badlands gallery edition using its preserved v0.2 engine."""
import argparse
import base64
import json
from pathlib import Path

RUNTIME = Path(__file__).resolve().parent
DLC = RUNTIME.parent
PUBLIC = DLC.parents[1] / "public/game/dlc/predator-badlands/index.html"


def inline_script(source):
    return "<script>\n" + source.replace("</script", "<\\/script") + "\n</script>"


def build():
    html = (RUNTIME / "index.template.html").read_text()
    v2 = DLC / "v0.2.0"
    css = (v2 / "styles/badlands.css").read_text() + "\n" + (RUNTIME / "sprites.css").read_text()
    html = html.replace('<link rel="stylesheet" href="styles/badlands.css">', "<style>" + css + "</style>")
    for script in ["../v0.1.0/src/badlands-data.js", "src/data.js", "src/core.js"]:
        marker = f'<script src="{script}"></script>'
        if html.count(marker) != 1:
            raise ValueError(f"Missing or duplicated input {script}")
        html = html.replace(marker, inline_script((v2 / script).read_text()))
    sheets = []
    keys = set()
    for name in ["sprites", "supplement"]:
        index = RUNTIME / f"{name}.json"
        image = RUNTIME / f"{name}.webp"
        if name == "supplement" and not index.exists() and not image.exists():
            continue
        frames = json.loads(index.read_text())
        if keys.intersection(frames):
            raise ValueError(f"Duplicate sprite keys in {name}")
        keys.update(frames)
        data = base64.b64encode(image.read_bytes()).decode("ascii")
        sheets.append({"frames": {k: {field: f[field] for field in ("rect", "label", "notes") if field in f} for k, f in frames.items()},
                       "image": "data:image/webp;base64," + data})
    code = "globalThis.BADLANDS_PICTURES = " + json.dumps(sheets, ensure_ascii=False) + ";\n"
    backdrops = {}
    for name in ["genna", "lab", "clan"]:
        image = RUNTIME / "backdrops" / f"{name}.webp"
        if image.exists():
            data = base64.b64encode(image.read_bytes()).decode("ascii")
            backdrops[name] = "data:image/webp;base64," + data
    code += "globalThis.BADLANDS_BACKDROPS = " + json.dumps(backdrops) + ";\n"
    code += (RUNTIME / "roles.js").read_text() + "\n"
    code += (RUNTIME / "browser.js").read_text()
    marker = '<script src="src/browser.js"></script>'
    if html.count(marker) != 1:
        raise ValueError("Browser entry missing")
    return html.replace(marker, inline_script(code)).encode("utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    options = parser.parse_args()
    content = build()
    if options.check:
        if not PUBLIC.is_file() or PUBLIC.read_bytes() != content:
            raise SystemExit("Rebuild the Badlands player with runtime/build.py")
    else:
        PUBLIC.parent.mkdir(parents=True, exist_ok=True)
        PUBLIC.write_bytes(content)
    print(f"{len(content)} bytes — {PUBLIC.name}")
