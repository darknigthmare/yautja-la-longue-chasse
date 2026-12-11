"""Measure original Young plates and the actual DOM/Canvas clip contracts.

No image is edited. Assets are read from the worktree or the immutable base commit.
Run with Python/Pillow and Node 24 from the repository root.
"""
from collections import deque
from datetime import datetime, timezone
from hashlib import sha1, sha256
from io import BytesIO
import json
from pathlib import Path
import subprocess

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "production/freeroam-continuation-v266/young-artifact"
MODULE = "app/game/hunterHeadArtV62.ts"
BASE_COMMIT = "d64af65411c8f13e2387e2b73c522072e3abfc6f"
BODY_ROOT = "public/game/assets/v3/actors/yautja/hunter/body/young"
PARTS = ("lower-arm-front", "lower-arm-back", "hand-back")
EXPECTED = {
    "lower-arm-front": (1471, 132, 237),
    "lower-arm-back": (2043, 97, 0),
    "hand-back": (733, 17, 0),
}


def command(args):
    return subprocess.check_output(args, cwd=ROOT)


def source(path):
    file = ROOT / path
    data = file.read_bytes() if file.exists() else command(["git", "show", BASE_COMMIT + ":" + path])
    git_blob = sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
    expected_blob = command(["git", "rev-parse", BASE_COMMIT + ":" + path]).decode().strip()
    assert git_blob == expected_blob, f"Original art changed: {path}"
    image = Image.open(BytesIO(data)).convert("RGBA")
    assert image.size == (256, 384), path
    alpha = image.getchannel("A")
    visible = {(x, y) for y in range(384) for x in range(256) if alpha.getpixel((x, y)) > 0}
    return visible, {"path": path, "bytes": len(data), "sha256": sha256(data).hexdigest(),
                     "gitBlob": git_blob, "unchangedFromBaseCommit": True, "size": [256, 384]}


def components(points):
    remaining = set(points)
    result = []
    while remaining:
        queue = deque([remaining.pop()])
        component = set(queue)
        while queue:
            x, y = queue.popleft()
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    neighbor = (x + dx, y + dy)
                    if neighbor in remaining:
                        remaining.remove(neighbor)
                        component.add(neighbor)
                        queue.append(neighbor)
        result.append(component)
    return sorted(result, key=len, reverse=True)


def bbox(points):
    return [min(x for x, _ in points), min(y for _, y in points),
            max(x for x, _ in points) + 1, max(y for _, y in points) + 1]


def in_rectangles(point, rectangles):
    px, py = point
    return any(x <= px < x + width and y <= py < y + height for x, y, width, height in rectangles)


def in_polygon(point, polygon):
    px, py = point
    inside = False
    for (x1, y1), (x2, y2) in zip(polygon, polygon[1:] + polygon[:1]):
        if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside


node = r"""
import { execFileSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
import * as current from './app/game/hunterHeadArtV62.ts';
const before = execFileSync('git', ['show', 'd64af65411c8f13e2387e2b73c522072e3abfc6f:app/game/hunterHeadArtV62.ts'], {encoding:'utf8'});
const old = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(before)).toString('base64'));
const morphs = ['classic','elder','super','feral','huntress','young'];
const parts = ['head','torso','pelvis','upper-arm-front','lower-arm-front','hand-front','upper-arm-back','lower-arm-back','hand-back','thigh-front','shin-front','foot-front','thigh-back','shin-back','foot-back'];
const all = morphs.flatMap(morph=>parts.map(part=>({morph,part,
  before:{rectangles:old.hunterBodyPartClipV62(morph,part)??null,css:old.hunterBodyPartClipCssV62(morph,part)??null},
  after:{rectangles:current.hunterBodyPartClipV62(morph,part)??null,css:current.hunterBodyPartClipCssV62(morph,part)??null}})));
console.log(JSON.stringify(all));
"""
contracts = json.loads(command(["node", "--experimental-strip-types", "--input-type=module", "-e", node]))
changed = [row for row in contracts if row["before"] != row["after"]]
assert {(row["morph"], row["part"]) for row in changed} == {("young", part) for part in PARTS}
assets = {}
sources = {}
for part in (*PARTS, "torso", "pelvis", "thigh-front", "thigh-back", "shin-back"):
    sources[part], assets[part] = source(f"{BODY_ROOT}/parts/{part}.webp")
for part in PARTS:
    sources["net-" + part], assets["net-" + part] = source(f"{BODY_ROOT}/net/parts/{part}.webp")
sources["full"], assets["full"] = source(f"{BODY_ROOT}/full.webp")

measurements = []
for row in changed:
    part = row["part"]
    rectangles = row["after"]["rectangles"]
    css = row["after"]["css"]
    polygon = [[float(x.rstrip("%")) * 256 / 100, float(y.rstrip("%")) * 384 / 100]
               for x, y in (pair.split() for pair in css[8:-1].split(", "))]
    assert all(in_rectangles((x + .5, y + .5), rectangles) == in_polygon((x + .5, y + .5), polygon)
               for y in range(384) for x in range(256)), f"DOM/Canvas envelope differs: {part}"
    skin = sources[part]
    kept = {point for point in skin if in_rectangles(point, rectangles)}
    removed = skin - kept
    limb_components = components(skin)
    expected_kept = limb_components[0] if part != "hand-back" else set().union(
        *(component for component in limb_components if min(y for _, y in component) < 268))
    assert kept == expected_kept, f"A legitimate limb pixel was excluded: {part}"
    net = sources["net-" + part]
    net_kept = {point for point in net if in_rectangles(point, rectangles)}
    assert (len(kept), len(removed)) == EXPECTED[part][:2]
    assert len(net - net_kept) == EXPECTED[part][2]
    assert not (net - net_kept) & kept
    islands = [{"pixels": len(component), "bbox": bbox(component),
                "overlappingOriginalPlates": {other: len(component & sources[other])
                    for other in ("torso", "pelvis", "thigh-front", "thigh-back", "shin-back")
                    if component & sources[other]}}
               for component in components(removed)]
    measurements.append({"part": part, "rectangles": rectangles, "css": css,
                         "skinPixels": len(skin), "skinPixelsRetained": len(kept),
                         "skinPixelsExcluded": len(removed), "legitimateSkinPixelsLost": 0,
                         "excludedIslands": islands, "netPixels": len(net),
                         "netPixelsRetained": len(net_kept), "netPixelsExcluded": len(net - net_kept),
                         "netPixelsOnRetainedSkin": len(net & kept), "domCanvasPixelCentersCompared": 256 * 384})

hand = sources["hand-back"]
thumb = {p for p in hand if 63 <= p[0] < 74 and 218 <= p[1] < 230}
assert len(thumb) == 54
hand_rects = next(row["after"]["rectangles"] for row in changed if row["part"] == "hand-back")
assert all(in_rectangles(point, hand_rects) for point in thumb)
report = {"schemaVersion": 1, "version": 266, "status": "PASS",
          "recordedAtUtc": datetime.now(timezone.utc).isoformat(),
          "baseCommit": BASE_COMMIT,
          "executionHead": command(["git", "rev-parse", "HEAD"]).decode().strip(),
          "sourceModuleSha256": sha256((ROOT / MODULE).read_bytes()).hexdigest(),
          "scriptSha256": sha256(Path(__file__).read_bytes()).hexdigest(),
          "alphaRule": "All pixels with alpha > 0, including antialias edges; 8-connected source components.",
          "assets": assets, "measurements": measurements,
          "contracts": {"checked": len(contracts), "changed": len(changed), "unchanged": len(contracts) - len(changed)},
          "skinPixelsRetained": sum(m["skinPixelsRetained"] for m in measurements),
          "skinPixelsExcluded": sum(m["skinPixelsExcluded"] for m in measurements),
          "legitimateRearThumbPixelsRetained": len(thumb), "artFilesChanged": 0,
          "scope": "Native Young clip envelopes only; existing source art and other morph/part contracts are retained. Pixel attribution is source-coordinate evidence, not human artistic certification."}
OUTPUT.mkdir(parents=True, exist_ok=True)
(OUTPUT / "source-audit.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
print(json.dumps({key: report[key] for key in ("status", "contracts", "skinPixelsRetained", "skinPixelsExcluded", "legitimateRearThumbPixelsRetained", "artFilesChanged")}))
