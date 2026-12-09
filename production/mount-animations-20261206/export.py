#!/usr/bin/env python3
"""Extract native mount poses, register them, and compile the runtime catalogue.

The source sheets are immutable imagegen outputs. This exporter only crops,
cleans alpha, partitions optional foreground pixels, and translates by whole
pixels. It never generates poses, paints RGB, rotates, warps, or rescales art.
The registration file records authored contacts; these are not 3-D measurements.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import math
import re
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFont


HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
LAYOUT = HERE / "registrations.json"
RUNTIME = ROOT / "app/game/data/userHunterMountAnimations.json"
MANIFEST = HERE / "manifest.json"
ART_STATUS = "generated-unvalidated"
ANCHOR_KEYS = ("ground", "saddle", "handBack", "handFront", "footBack", "footFront")
CLIP_IDS = {"idle", "walk", "run", "attack", "hurt", "jump", "land"}
SAFE_ID = re.compile(r"^[a-z0-9][a-z0-9-]*$")


def require(ok: bool, message: str) -> None:
    if not ok:
        raise ValueError(message)


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def json_bytes(data: Any) -> bytes:
    return (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def relative(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def repo_path(value: str) -> Path:
    require(isinstance(value, str) and bool(value), "empty source path")
    candidate = (ROOT / value).resolve()
    require(candidate.is_relative_to(ROOT), f"path outside repository: {value}")
    return candidate


def identifier(value: Any, label: str) -> str:
    require(isinstance(value, str) and SAFE_ID.fullmatch(value) is not None, label)
    return value


def positive_int(value: Any, label: str) -> int:
    require(isinstance(value, int) and not isinstance(value, bool) and value > 0, label)
    return value


def point(value: Any, label: str, *, integer: bool = False) -> dict[str, float]:
    require(isinstance(value, dict), label)
    result = {}
    for axis in ("x", "y"):
        coordinate = value.get(axis)
        require(isinstance(coordinate, (int, float)) and not isinstance(coordinate, bool)
                and math.isfinite(coordinate), f"{label}.{axis}")
        if integer:
            require(int(coordinate) == coordinate, f"{label}.{axis}: integer pixel required")
            coordinate = int(coordinate)
        result[axis] = coordinate
    return result


def checked_source(entry: dict, label: str) -> tuple[Path, bytes]:
    path = repo_path(entry["path"])
    require(path.is_file(), f"{label}: missing {relative(path)}")
    data = path.read_bytes()
    require(re.fullmatch(r"[0-9a-f]{64}", entry.get("sha256", "")) is not None,
            f"{label}: missing SHA-256")
    require(sha(data) == entry["sha256"], f"{label}: source digest changed: {relative(path)}")
    return path, data


def png_bytes(image: Image.Image) -> bytes:
    target = io.BytesIO()
    image.save(target, format="PNG", compress_level=9)
    return target.getvalue()


def rgba_bounds(image: Image.Image, threshold: int = 0) -> tuple[int, int, int, int]:
    alpha = np.asarray(image.getchannel("A"))
    ys, xs = np.where(alpha > threshold)
    require(len(xs) > 0, "image is empty after alpha processing")
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def polygon_mask(size: tuple[int, int], polygons: list, label: str) -> Image.Image:
    mask = Image.new("L", size, 0)
    drawer = ImageDraw.Draw(mask)
    require(isinstance(polygons, list), f"{label}: polygons must be a list")
    for index, polygon in enumerate(polygons):
        require(isinstance(polygon, list) and len(polygon) >= 3, f"{label}[{index}]: three points required")
        coordinates = []
        for xy in polygon:
            require(isinstance(xy, list) and len(xy) == 2 and all(
                isinstance(v, int) and not isinstance(v, bool) for v in xy),
                f"{label}[{index}]: integer source-local coordinates required")
            require(0 <= xy[0] <= size[0] and 0 <= xy[1] <= size[1],
                    f"{label}[{index}]: outside cell")
            coordinates.append(tuple(xy))
        drawer.polygon(coordinates, fill=255)
    return mask


def clean_alpha(image: Image.Image, options: dict, frame: dict, label: str) -> Image.Image:
    array = np.array(image.convert("RGBA"), dtype=np.uint8)
    cutoff = options.get("cutoffBelow", 16)
    opaque = options.get("opaqueAbove", 240)
    require(isinstance(cutoff, int) and isinstance(opaque, int)
            and 0 <= cutoff < opaque <= 255, f"{label}: alpha thresholds")
    alpha = array[:, :, 3]
    alpha[alpha < cutoff] = 0
    alpha[alpha > opaque] = 255
    if frame.get("includePolygons"):
        alpha[np.asarray(polygon_mask(image.size, frame["includePolygons"], label + ".include")) == 0] = 0
    if frame.get("excludePolygons"):
        alpha[np.asarray(polygon_mask(image.size, frame["excludePolygons"], label + ".exclude")) > 0] = 0
    return Image.fromarray(array)


def place_native(image: Image.Image, size: tuple[int, int], dx: int, dy: int, label: str) -> Image.Image:
    left, top, right, bottom = rgba_bounds(image)
    require(left + dx >= 0 and top + dy >= 0
            and right + dx <= size[0] and bottom + dy <= size[1],
            f"{label}: visible pixels would be cropped by the registration canvas")
    result = Image.new("RGBA", size, (0, 0, 0, 0))
    # Direct paste retains RGBA. Alpha compositing here would premultiply edges.
    result.paste(image.crop((left, top, right, bottom)), (left + dx, top + dy))
    return result


def split_foreground(image: Image.Image, polygons: list, label: str) -> tuple[Image.Image, Image.Image]:
    array = np.asarray(image)
    mask = np.asarray(polygon_mask(image.size, polygons, label)) > 0
    back = array.copy()
    front = array.copy()
    back[mask, 3] = 0
    front[~mask, 3] = 0
    require(np.any(front[:, :, 3] > 64), f"{label}: foreground contains no visible source pixels")
    require(np.any(back[:, :, 3] > 64), f"{label}: foreground consumes complete mount")
    return Image.fromarray(back), Image.fromarray(front)


def contact_review(frames: list[tuple[Image.Image, dict]], clip_id: str) -> Image.Image:
    frame_w, frame_h = frames[0][0].size
    columns = min(3, len(frames))
    rows = math.ceil(len(frames) / columns)
    gap, legend = 8, 34
    result = Image.new("RGB", (columns * (frame_w + gap) + gap,
                               rows * (frame_h + legend + gap) + gap), (24, 28, 33))
    draw = ImageDraw.Draw(result)
    font = ImageFont.load_default()
    colors = {
        "ground": (195, 195, 195), "saddle": (255, 218, 90),
        "handBack": (114, 204, 253), "handFront": (255, 141, 88),
        "footBack": (75, 184, 248), "footFront": (249, 98, 79),
    }
    for index, (frame, data) in enumerate(frames):
        x = gap + (index % columns) * (frame_w + gap)
        y = gap + (index // columns) * (frame_h + legend + gap)
        result.paste(frame, (x, y), frame.getchannel("A"))
        for key, p in data["anchors"].items():
            px, py = x + p["x"], y + p["y"]
            draw.line((px - 4, py, px + 4, py), fill=colors[key], width=1)
            draw.line((px, py - 4, px, py + 4), fill=colors[key], width=1)
        draw.text((x + 4, y + frame_h + 4), f"{clip_id} / {data['id']}", font=font, fill=(235, 235, 235))
        draw.text((x + 4, y + frame_h + 17), "Selle jaune | avant orange | arriere bleu", font=font, fill=(170, 180, 190))
    return result


def build(layout_path: Path, *, partial: bool = False) -> tuple[dict[Path, bytes], dict]:
    layout_data = layout_path.read_bytes()
    layout = json.loads(layout_data)
    require(layout.get("schemaVersion") == 1, "unsupported registration schema")
    require(layout.get("artStatus") == ART_STATUS, "art status must remain generated-unvalidated")
    require(isinstance(layout.get("mounts"), list) and len(layout["mounts"]) > 0, "no mount sources registered")
    outputs: dict[Path, bytes] = {}
    runtime = {"schemaVersion": 1, "artStatus": ART_STATUS, "mounts": []}
    manifest = {
        "schemaVersion": 1,
        "artStatus": ART_STATUS,
        "layout": relative(layout_path), "layoutSha256": sha(layout_data),
        "exporter": relative(Path(__file__)), "exporterSha256": sha(Path(__file__).read_bytes()),
        "pipeline": "native drawn frame extraction; alpha thresholds; integer translation; optional binary pixel partition; no rotation, scaling, warp, or painted pixels",
        "sourceRgbRetainedUnchanged": True,
        "contacts": "authored-interpreted; image-plane contacts, not measured skeleton or hidden anatomy",
        "artisticValidation": "pending-human-review",
        "partialExport": partial,
        "mounts": [],
    }
    seen_mounts: set[str] = set()
    source_cache: dict[Path, Image.Image] = {}
    total_frames = 0
    for mount in layout["mounts"]:
        mid = identifier(mount.get("id"), "invalid mount id")
        require(mid not in seen_mounts, f"duplicate mount: {mid}")
        seen_mounts.add(mid)
        require(mount.get("sourceFacing") in ("right", "left"), f"{mid}: sourceFacing")
        width = positive_int(mount.get("frameWidth"), f"{mid}: frameWidth")
        height = positive_int(mount.get("frameHeight"), f"{mid}: frameHeight")
        ground = point(mount.get("ground"), f"{mid}.ground", integer=True)
        require(0 <= ground["x"] < width and 0 <= ground["y"] < height, f"{mid}: ground outside canvas")
        rider_scale = mount.get("riderScale")
        require(isinstance(rider_scale, (int, float)) and math.isfinite(rider_scale)
                and 0 < rider_scale <= 10, f"{mid}: riderScale")
        for name in ("name", "fidelityNote"):
            require(isinstance(mount.get(name), str) and bool(mount[name].strip()), f"{mid}: missing {name}")
        references = []
        for reference in mount.get("references", []):
            path, data = checked_source(reference, f"{mid}.reference")
            references.append({**reference, "path": relative(path), "bytes": len(data)})
        require(len(references) > 0, f"{mid}: no identity references recorded")
        public_dir = ROOT / "public/assets/user-variants" / mid / "mount-animations"
        out_mount = {
            "id": mid, "name": mount["name"], "fidelityNote": mount["fidelityNote"],
            "sourceFacing": mount["sourceFacing"], "frameWidth": width, "frameHeight": height,
            "riderScale": rider_scale,
            "registration": {"ground": ground, "scaleMode": "shared-per-mount"},
            "clips": [],
        }
        evidence = {
            "id": mid, "references": references, "frameWidth": width, "frameHeight": height,
            "riderScale": rider_scale, "ground": ground,
            "scale": 1, "resampled": False, "clips": [],
        }
        if mount.get("calibrationNote"):
            evidence["calibrationNote"] = mount["calibrationNote"]
        seen_clips: set[str] = set()
        for clip in mount.get("clips", []):
            cid = identifier(clip.get("id"), f"{mid}: invalid clip id")
            require(cid in CLIP_IDS and cid not in seen_clips, f"{mid}: duplicate or unsupported clip {cid}")
            seen_clips.add(cid)
            require(isinstance(clip.get("loop"), bool), f"{mid}/{cid}: loop must be boolean")
            fps = clip.get("fps")
            require(isinstance(fps, (int, float)) and math.isfinite(fps) and 0 < fps <= 60,
                    f"{mid}/{cid}: fps")
            require(clip.get("poseSource") == "native-drawn-frames", f"{mid}/{cid}: pose source not recorded")
            source_path, source_data = checked_source(clip["source"], f"{mid}/{cid}.source")
            prompt_path, prompt_data = checked_source(clip["prompt"], f"{mid}/{cid}.prompt")
            if source_path not in source_cache:
                source_cache[source_path] = Image.open(io.BytesIO(source_data)).convert("RGBA")
            sheet = source_cache[source_path]
            require(np.any(np.asarray(sheet.getchannel("A")) == 0), f"{mid}/{cid}: source has no true transparency")
            frames = clip.get("frames")
            require(isinstance(frames, list) and len(frames) >= 2, f"{mid}/{cid}: at least two actual source frames required")
            out_clip = {"id": cid, "loop": clip["loop"], "fps": fps, "frames": []}
            clip_evidence = {
                "id": cid, "poseSource": clip["poseSource"],
                "source": {**clip["source"], "path": relative(source_path), "bytes": len(source_data), "width": sheet.width, "height": sheet.height},
                "prompt": {**clip["prompt"], "path": relative(prompt_path), "bytes": len(prompt_data)},
                "alphaProcessing": clip.get("alphaProcessing", {"cutoffBelow": 16, "opaqueAbove": 240}),
                "registrationNote": clip.get("registrationNote", ""),
                "frames": [],
            }
            seen_frames: set[str] = set()
            trim_digests: set[str] = set()
            full_frames: list[tuple[Image.Image, dict]] = []
            for frame in frames:
                fid = identifier(frame.get("id"), f"{mid}/{cid}: invalid frame id")
                label = f"{mid}/{cid}/{fid}"
                require(fid not in seen_frames, f"{label}: duplicate frame id")
                seen_frames.add(fid)
                rect = frame.get("rect")
                require(isinstance(rect, list) and len(rect) == 4 and all(
                    isinstance(n, int) and not isinstance(n, bool) for n in rect), f"{label}: rect needs four integers")
                x, y, cell_w, cell_h = rect
                require(x >= 0 and y >= 0 and cell_w > 0 and cell_h > 0
                        and x + cell_w <= sheet.width and y + cell_h <= sheet.height, f"{label}: crop outside source")
                raw = sheet.crop((x, y, x + cell_w, y + cell_h))
                cleaned = clean_alpha(raw, clip_evidence["alphaProcessing"], frame, label)
                visible = np.asarray(cleaned.getchannel("A")) > 64
                require(int(visible.sum()) > 400, f"{label}: insufficient visible pixels")
                edge_count = int(visible[0].sum() + visible[-1].sum() + visible[:, 0].sum() + visible[:, -1].sum())
                require(edge_count == 0, f"{label}: visible anatomy crosses the crop border ({edge_count} pixels)")
                retained = np.asarray(cleaned.getchannel("A")) > 0
                require(np.array_equal(np.asarray(cleaned)[:, :, :3][retained],
                                       np.asarray(raw)[:, :, :3][retained]), f"{label}: source RGB changed")
                local_anchors = {name: point(frame.get("anchors", {}).get(name), f"{label}.{name}", integer=name == "ground")
                                 for name in ANCHOR_KEYS}
                dx = ground["x"] - local_anchors["ground"]["x"]
                dy = ground["y"] - local_anchors["ground"]["y"]
                anchors = {name: {"x": p["x"] + dx, "y": p["y"] + dy} for name, p in local_anchors.items()}
                for name, p in anchors.items():
                    require(0 <= p["x"] < width and 0 <= p["y"] < height, f"{label}.{name}: registered anchor outside canvas")
                duration = frame.get("durationMs", 1000 / fps)
                require(isinstance(duration, (int, float)) and math.isfinite(duration) and duration > 0,
                        f"{label}: durationMs")
                require(isinstance(frame.get("poseNote"), str) and bool(frame["poseNote"].strip()),
                        f"{label}: physical pose note required")
                registered = place_native(cleaned, (width, height), dx, dy, label)
                base = registered
                foreground = None
                if frame.get("foregroundPolygons"):
                    raw_base, raw_front = split_foreground(cleaned, frame["foregroundPolygons"], label + ".foreground")
                    base = place_native(raw_base, (width, height), dx, dy, label)
                    foreground = place_native(raw_front, (width, height), dx, dy, label)
                    recomposed = Image.alpha_composite(base, foreground)
                    occupied = np.asarray(registered.getchannel("A")) > 0
                    require(np.array_equal(np.asarray(recomposed)[occupied], np.asarray(registered)[occupied]),
                            f"{label}: foreground partition does not reconstruct exact registered pixels")
                image_data = png_bytes(base)
                destination = public_dir / cid / f"{fid}.png"
                outputs[destination] = image_data
                exported = {
                    "id": fid, "src": "/" + relative(destination).removeprefix("public/"),
                    "width": width, "height": height, "durationMs": duration,
                    "anchors": anchors, "contactSource": "authored-interpreted",
                }
                proof = {
                    "id": fid, "rect": rect, "sourceVisibleBounds": list(rgba_bounds(cleaned, 64)),
                    "sourceAlphaBounds": list(rgba_bounds(cleaned)),
                    "integerTranslation": {"x": dx, "y": dy}, "anchorsSourceLocal": local_anchors,
                    "anchors": anchors, "visiblePixels": int(visible.sum()), "sourceEdgeVisiblePixels": edge_count,
                    "sourceRgbRetainedUnchanged": True, "poseNote": frame["poseNote"],
                    "registeredTransparentPixels": int((np.asarray(registered.getchannel("A")) == 0).sum()),
                    "registeredEdgeVisiblePixels": int((np.asarray(registered.getchannel("A"))[0] > 64).sum()
                                                       + (np.asarray(registered.getchannel("A"))[-1] > 64).sum()
                                                       + (np.asarray(registered.getchannel("A"))[:, 0] > 64).sum()
                                                       + (np.asarray(registered.getchannel("A"))[:, -1] > 64).sum()),
                    "output": {"path": relative(destination), "sha256": sha(image_data), "bytes": len(image_data)},
                }
                for optional in ("includePolygons", "excludePolygons", "foregroundPolygons"):
                    if frame.get(optional):
                        proof[optional] = frame[optional]
                if foreground is not None:
                    fg_destination = public_dir / cid / f"{fid}-foreground.png"
                    fg_data = png_bytes(foreground)
                    outputs[fg_destination] = fg_data
                    exported["foregroundSrc"] = "/" + relative(fg_destination).removeprefix("public/")
                    proof["foreground"] = {"path": relative(fg_destination), "sha256": sha(fg_data),
                                           "bytes": len(fg_data), "recomposesSourceExactly": True}
                trim = cleaned.crop(rgba_bounds(cleaned, 64))
                pixels = np.array(trim)
                pixels[pixels[:, :, 3] == 0, :3] = 0
                digest = sha(pixels.tobytes())
                require(digest not in trim_digests, f"{label}: duplicated still after removing registration translation")
                trim_digests.add(digest)
                proof["unregisteredVisiblePixelsSha256"] = digest
                out_clip["frames"].append(exported)
                clip_evidence["frames"].append(proof)
                full_frames.append((registered, exported))
                total_frames += 1
            atlas = Image.new("RGBA", (width * len(full_frames), height), (0, 0, 0, 0))
            for index, (registered, _) in enumerate(full_frames):
                atlas.paste(registered, (index * width, 0))
            atlas_path = public_dir / cid / "atlas.png"
            atlas_data = png_bytes(atlas)
            outputs[atlas_path] = atlas_data
            clip_evidence["reviewAtlas"] = {"path": relative(atlas_path), "sha256": sha(atlas_data),
                                           "columns": len(full_frames), "rows": 1, "frameWidth": width, "frameHeight": height,
                                           "containsCompleteMount": True, "runtimeUsesSeparateFrames": True}
            # A refinement may keep prior review artifacts immutable while
            # recording its corrected contacts in a new evidence directory.
            review_directory = repo_path(clip["contactReviewDirectory"]) if clip.get("contactReviewDirectory") else HERE / "review"
            review_path = review_directory / f"{mid}-{cid}-contacts.png"
            review_data = png_bytes(contact_review(full_frames, cid))
            outputs[review_path] = review_data
            clip_evidence["contactReview"] = {"path": relative(review_path), "sha256": sha(review_data)}
            preview_frames = []
            for registered, _ in full_frames:
                preview = Image.new("RGB", registered.size, (24, 28, 33))
                preview.paste(registered, (0, 0), registered.getchannel("A"))
                preview_frames.append(preview)
            palette_board = Image.new("RGB", (width * len(preview_frames), height), (24, 28, 33))
            for index, preview in enumerate(preview_frames):
                palette_board.paste(preview, (index * width, 0))
            palette = palette_board.quantize(colors=255)
            preview_frames = [preview.quantize(palette=palette) for preview in preview_frames]
            gif_buffer = io.BytesIO()
            preview_frames[0].save(gif_buffer, format="GIF", save_all=True,
                                   append_images=preview_frames[1:], optimize=False, disposal=2,
                                   duration=[round(data["durationMs"]) for _, data in full_frames],
                                   loop=0 if clip["loop"] else 1)
            preview_directory = repo_path(clip["previewDirectory"]) if clip.get("previewDirectory") else HERE / "review"
            gif_path = preview_directory / f"{mid}-{cid}.gif"
            gif_data = gif_buffer.getvalue()
            require(Image.open(io.BytesIO(gif_data)).n_frames == len(full_frames),
                    f"{mid}/{cid}: GIF preview lost a source pose")
            outputs[gif_path] = gif_data
            clip_evidence["animationPreview"] = {"path": relative(gif_path), "sha256": sha(gif_data),
                                                "frames": len(full_frames), "paletteQuantized": True,
                                                "runtimeUsesNativePngFrames": True}
            clip_evidence["distinctSourceFrames"] = len(trim_digests)
            clip_evidence["motionValidation"] = "technical uniqueness only; actual pose continuity and fidelity require visual review"
            out_mount["clips"].append(out_clip)
            evidence["clips"].append(clip_evidence)
        complete = {"idle", "walk", "run"}.issubset(seen_clips)
        require(complete or partial, f"{mid}: idle, walk and run are required")
        occupied_bounds = []
        for clip_proof in evidence["clips"]:
            for frame_proof in clip_proof["frames"]:
                b = frame_proof["sourceVisibleBounds"]
                t = frame_proof["integerTranslation"]
                occupied_bounds.append((b[0] + t["x"], b[1] + t["y"],
                                        b[2] + t["x"], b[3] + t["y"]))
        content_left = min(b[0] for b in occupied_bounds)
        content_top = min(b[1] for b in occupied_bounds)
        content_right = max(b[2] for b in occupied_bounds)
        content_bottom = max(b[3] for b in occupied_bounds)
        content_bounds = {"x": content_left, "y": content_top,
                          "width": content_right - content_left, "height": content_bottom - content_top}
        out_mount["contentBounds"] = content_bounds
        evidence["contentBounds"] = content_bounds
        evidence["contentBoundsThreshold"] = "alpha > 64, union of all complete mount frames before foreground partition"
        evidence["completeMotionSet"] = complete
        if complete:
            runtime["mounts"].append(out_mount)
        manifest["mounts"].append(evidence)
    manifest["counts"] = {"mounts": len(manifest["mounts"]), "runtimeMounts": len(runtime["mounts"]),
                           "clips": sum(len(m["clips"]) for m in manifest["mounts"]),
                           "nativeFrames": total_frames}
    runtime_data = json_bytes(runtime)
    outputs[RUNTIME] = runtime_data
    manifest["runtimeCatalogue"] = {"path": relative(RUNTIME), "sha256": sha(runtime_data)}
    outputs[MANIFEST] = json_bytes(manifest)
    return outputs, manifest


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare generated bytes without modifying any file")
    parser.add_argument("--layout", type=Path, default=LAYOUT, help="registration file inside this repository")
    parser.add_argument("--partial", action="store_true", help="export available poses; incomplete mounts remain absent from the runtime catalogue")
    args = parser.parse_args()
    layout = args.layout.resolve()
    require(layout.is_relative_to(ROOT), "layout must be inside the repository")
    outputs, manifest = build(layout, partial=args.partial)
    changed = []
    for path, data in outputs.items():
        if not path.is_file() or path.read_bytes() != data:
            changed.append(relative(path))
            if not args.check:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
    if args.check:
        require(not changed, "non-reproducible or missing outputs:\n" + "\n".join(changed))
    print(json.dumps({"ok": True, "check": args.check, "outputs": len(outputs),
                      "changed": len(changed), **manifest["counts"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
