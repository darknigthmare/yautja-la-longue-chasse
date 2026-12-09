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
    css = (v2 / "styles/badlands.css").read_text() + "\n" + (RUNTIME / "sprites.css").read_text() + "\n" + (RUNTIME / "codex.css").read_text()
    html = html.replace('<link rel="stylesheet" href="styles/badlands.css">', "<style>" + css + "</style>")
    for script in ["../v0.1.0/src/badlands-data.js", "src/data.js", "src/core.js"]:
        marker = f'<script src="{script}"></script>'
        if html.count(marker) != 1:
            raise ValueError(f"Missing or duplicated input {script}")
        source = (v2 / script).read_text()
        if script == "src/data.js":
            source += "\n" + (RUNTIME / "expedition-data.js").read_text()
        html = html.replace(marker, inline_script(source))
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
    for extra_name in ["new-sprites.json", "screen-sprites-20261209.json", "expansion-sprites-20261209.json", "continuation-sprites-20261209.json"]:
        extra_index = RUNTIME / extra_name
        extra = json.loads(extra_index.read_text())
        for item in (extra if isinstance(extra, list) else extra["sprites"]):
            if item["id"] in keys:
                raise ValueError(f"Duplicate sprite key {item['id']}")
            keys.add(item["id"])
            export = item.get("runtime")
            path = RUNTIME / export["path"] if export else DLC.parents[1] / "public" / item["path"].lstrip("/")
            image = base64.b64encode(path.read_bytes()).decode("ascii")
            dimensions = export or item
            sheets.append({"frames": {item["id"]: {"rect": dimensions.get("frameRect", [0, 0, dimensions["width"], dimensions["height"]]),
                "label": item["label"], "notes": item.get("provenance", "generated-review-pending")}},
                "image": ("data:image/webp;base64," if export else "data:image/png;base64,") + image})
    code = "globalThis.BADLANDS_PICTURES = " + json.dumps(sheets, ensure_ascii=False) + ";\n"
    backdrops = {}
    for name in ["genna", "lab", "clan", "prime-coast", "amber-cave", "kwei-trophy-room", "kwei-cockpit"]:
        image = RUNTIME / "backdrops" / f"{name}.webp"
        if image.exists():
            data = base64.b64encode(image.read_bytes()).decode("ascii")
            backdrops[name] = "data:image/webp;base64," + data
    for backdrop_index in ["screen-backdrops-20261209.json", "expansion-backdrops-20261209.json"]:
        extra_backdrops = json.loads((RUNTIME / backdrop_index).read_text())
        for item in extra_backdrops["backdrops"]:
            if item["id"] in backdrops:
                raise ValueError(f"Duplicate backdrop key {item['id']}")
            data = base64.b64encode((RUNTIME / item["runtime"]["path"]).read_bytes()).decode("ascii")
            backdrops[item["id"]] = "data:image/webp;base64," + data
    code += "globalThis.BADLANDS_BACKDROPS = " + json.dumps(backdrops) + ";\n"
    for name in ["hunt-kit.js", "expedition.js", "codex-data.js", "field-renderer.js"]:
        code += (RUNTIME / name).read_text() + "\n"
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
