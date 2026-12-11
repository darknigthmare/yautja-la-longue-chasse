#!/usr/bin/env python3
"""Build portable pigments from existing Yautja artwork; never alter the source images.

Registered material tiles and modular pieces are sampled independently. The three
colors are representative clusters, not an official albedo or a semantic zone map.
Optional original PHG ZIPs are admitted only against all 156 existing SHA-256s.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import subprocess
import zipfile
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "app/game/data/yautjaColorLibrary.json"
RECEIPT = ROOT / "production/yautja-colors-20261207/sampling-receipt.json"
USER_CATALOGUE_SOURCES = ("app/game/data/userHunterVariants.json", "app/game/data/spidermanSkinnerVariantsV1.json")
SKINNER_SOURCE_MANIFEST = "public/assets/comics/spiderman-skinner/manifest.json"
CHANNEL_LABELS = {"skin": "Peau", "dreads": "Dreads", "outfit": "Étoffes et filets", "armor": "Armure", "biomask": "Biomask"}
SLOT_CANDIDATES = {
    "skin": ("upper-arm-front", "forearm-front", "torso", "head"),
    "dreads": ("dreads",), "biomask": ("mask",),
    "armor": ("chest", "shoulder-front", "gauntlet-front", "greave-front", "head-crown", "shield"),
    "outfit": ("loincloth", "cape", "hip-clothing", "neck-wrap", "thigh-clothing-front"),
}
EXTRA_SAMPLES = {"head-crown", "facial-tendrils", "chest-accent", "cables", "backpack", "tail", "shield", "trophies", "held-trophy", "belt", "cape"}
EXTRA_CHANNELS = {"facial-tendrils": "skin", "tail": "skin", "cape": "outfit"}


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def compose_catalogues(root: Path, paths, fields: tuple[str, ...]) -> tuple[dict, dict[str, bytes]]:
    """Keep ordered authorities separate in provenance, and reject shadowed IDs."""
    inputs, documents = {}, []
    for relative in paths:
        path = root / relative
        data = path.read_bytes()
        document = json.loads(data)
        if not isinstance(document, dict) or document.get("schemaVersion") != 1:
            raise ValueError("Invalid catalogue schema: " + str(relative))
        inputs[str(path.relative_to(root))] = data
        documents.append(document)
    if not documents:
        raise ValueError("No catalogue authority was supplied")
    merged = dict(documents[0])
    for field in fields:
        rows, seen = [], set()
        for document in documents:
            values = document.get(field, [] if field == "accessoryCollections" else None)
            if not isinstance(values, list):
                raise ValueError("Missing catalogue array: " + field)
            for value in values:
                ident = value.get("id") if isinstance(value, dict) else None
                if not isinstance(ident, str) or not ident or ident in seen:
                    raise ValueError("Duplicate or invalid " + field + " identity: " + str(ident))
                seen.add(ident)
                rows.append(value)
        merged[field] = rows
    return merged, inputs


def validated_source_rect(value: dict, width: int, height: int) -> tuple[int, int, int, int]:
    keys = ("x", "y", "width", "height", "imageWidth", "imageHeight")
    if not isinstance(value, dict) or any(type(value.get(k)) is not int for k in keys):
        raise ValueError("sourceRect requires six integer coordinates and dimensions")
    x, y, w, h, iw, ih = (value[k] for k in keys)
    if not (0 <= x and 0 <= y and w > 0 and h > 0 and 0 < iw <= 16384 and 0 < ih <= 16384
            and iw == width and ih == height and x + w <= iw and y + h <= ih):
        raise ValueError("sourceRect is outside its exact source image")
    return x, y, x + w, y + h


def source_rgba(original: Image.Image, atlas: dict | None = None, source_rect: dict | None = None) -> Image.Image:
    if atlas is not None and source_rect is not None:
        raise ValueError("Ambiguous atlas and sourceRect cannot both select a window")
    rgba = original.convert("RGBA")
    if source_rect is not None:
        return rgba.crop(validated_source_rect(source_rect, rgba.width, rgba.height))
    if atlas is not None:
        keys = ("columns", "rows", "column", "row")
        if not isinstance(atlas, dict) or any(type(atlas.get(k)) is not int for k in keys):
            raise ValueError("Invalid atlas coordinates")
        cols, rows, col, row = (atlas[k] for k in keys)
        if cols <= 0 or rows <= 0 or not 0 <= col < cols or not 0 <= row < rows:
            raise ValueError("Atlas window is outside the source image")
        tw, th = rgba.width / cols, rgba.height / rows
        return rgba.crop((round(col * tw), round(row * th), round((col + 1) * tw), round((row + 1) * th)))
    return rgba


def window_key(path: str, atlas: dict | None = None, source_rect: dict | None = None) -> tuple:
    if source_rect is not None:
        if not isinstance(source_rect, dict):
            raise ValueError("Invalid sourceRect")
        validated_source_rect(source_rect, source_rect.get("imageWidth"), source_rect.get("imageHeight"))
    if atlas is not None and source_rect is not None:
        raise ValueError("Ambiguous atlas and sourceRect")
    return path, json.dumps(atlas, sort_keys=True), json.dumps(source_rect, sort_keys=True)


def read_user_catalogue(root: Path) -> tuple[dict, dict[str, bytes], dict]:
    catalogue, inputs = compose_catalogues(root, USER_CATALOGUE_SOURCES, ("variants", "parts", "accessoryCollections"))
    owners = catalogue["variants"] + catalogue["accessoryCollections"]
    owner_ids = {owner["id"] for owner in owners}
    if len(owner_ids) != len(owners):
        raise ValueError("A collection cannot shadow a character variant")
    parts = {part["id"]: part for part in catalogue["parts"]}
    if any(part.get("variantId") not in owner_ids for part in parts.values()):
        raise ValueError("A modular part has no declared owner")
    for owner in owners:
        defaults = owner.get("defaultPartIds", [])
        if not isinstance(defaults, list) or len(set(defaults)) != len(defaults):
            raise ValueError("Invalid default parts: " + owner["id"])
        # Native ensembles may use an explicitly registered accessory collection.
        # Keep that source identity; runtime deliberately permits these defaults.
        if any(ident not in parts for ident in defaults):
            raise ValueError("Missing default part: " + owner["id"])
    inputs[SKINNER_SOURCE_MANIFEST] = (root / SKINNER_SOURCE_MANIFEST).read_bytes()
    manifest = json.loads(inputs[SKINNER_SOURCE_MANIFEST])
    records = {}
    for record in manifest["assets"]:
        path = record["src"]
        if path in records:
            raise ValueError("Duplicate source path: " + path)
        records[path] = {**record, "canonicalFidelity": record.get("canonicalFidelity", manifest.get("canonicalFidelity"))}
    sidecar = json.loads(inputs[USER_CATALOGUE_SOURCES[1]])
    for part in sidecar["parts"]:
        record = records.get(part.get("src"))
        if record is None:
            raise ValueError("Modular source is missing from its declared manifest: " + str(part.get("id")))
        if part.get("sourceRect") is not None:
            validated_source_rect(part["sourceRect"], record["width"], record["height"])
    return catalogue, inputs, records


def verify_source_record(path: str, data: bytes, records: dict) -> dict:
    record = records.get(path)
    if record is None:
        return {}
    if sha(data) != record.get("sha256") or len(data) != record.get("bytes"):
        raise ValueError("Source fingerprint mismatch: " + path)
    with Image.open(io.BytesIO(data)) as original:
        if original.size != (record["width"], record["height"]):
            raise ValueError("Source dimensions mismatch: " + path)
    return {key: record[key] for key in ("artStatus", "canonicalFidelity") if record.get(key) is not None}


def registered_inputs() -> dict:
    js = """
      import {build} from 'esbuild'; import {createRequire} from 'node:module';
      const source = `import {PHG_CHROMATIC_MATERIALS_V113,CHROMATIC_PALETTE_PRESETS_V115} from './app/game/hunterChromaticsV113.ts';
        import {HUNTER_PRESETS} from './app/game/hunterLore.ts';
        import {USER_HUNTER_CATALOGUE} from './app/game/userHunterVariants.ts';
        export const inputs={materials:PHG_CHROMATIC_MATERIALS_V113.filter(m=>m.status==='integrated'&&m.src),
          legacy:CHROMATIC_PALETTE_PRESETS_V115,presets:HUNTER_PRESETS,catalogue:USER_HUNTER_CATALOGUE};`;
      const built=await build({stdin:{contents:source,resolveDir:process.cwd(),loader:'ts'},
        bundle:true,platform:'node',format:'cjs',packages:'external',write:false,logLevel:'silent'});
      const loaded={exports:{}};
      new Function('require','module','exports',built.outputFiles[0].text)(createRequire(import.meta.url),loaded,loaded.exports);
      console.log(JSON.stringify(loaded.exports.inputs));
    """
    return json.loads(subprocess.check_output(["node", "--experimental-strip-types", "--input-type=module", "-e", js], cwd=ROOT, text=True))


def sample(data: bytes, atlas: dict | None = None, source_rect: dict | None = None) -> dict:
    with Image.open(io.BytesIO(data)) as original:
        rgba = source_rgba(original, atlas, source_rect)
        pixels = np.asarray(rgba).reshape(-1, 4)
        visible = pixels[pixels[:, 3] >= 224, :3]
        if not len(visible):
            raise ValueError("Source contains no substantially opaque pixels")
        visible = visible[::max(1, len(visible) // 32768)]
        # Collapse nearby colors before deterministic weighted clustering. Alpha
        # borders are excluded, so transparent black never becomes a pigment.
        buckets, inverse, counts = np.unique(visible // 24, axis=0, return_inverse=True, return_counts=True)
        means = np.column_stack([np.bincount(inverse, weights=visible[:, c]) / counts for c in range(3)])
        centers = [means[int(np.argmax(counts))]]
        for _ in range(min(5, len(buckets) - 1)):
            distance = np.min(((means[:, None] - np.array(centers)[None]) ** 2).sum(axis=2), axis=1)
            centers.append(means[int(np.argmax(distance * np.sqrt(counts)))])
        centers = np.array(centers)
        weights = np.zeros(len(centers))
        for _ in range(10):
            assigned = ((means[:, None] - centers[None]) ** 2).sum(axis=2).argmin(axis=1)
            for idx in range(len(centers)):
                take = assigned == idx
                weights[idx] = counts[take].sum()
                if weights[idx]: centers[idx] = np.average(means[take], weights=counts[take], axis=0)
        luminance = centers @ np.array([.2126, .7152, .0722])
        # Inked comic pieces contain large near-black outlines. Those belong in
        # the shadow swatch, not in place of their visibly blue/ochre midtone.
        midtones = [i for i in range(len(centers)) if 27 <= luminance[i] <= 230 and weights[i] / weights.sum() >= .055]
        primary = max(midtones, key=lambda i: weights[i]) if midtones else int(weights.argmax())
        others = [i for i in np.argsort(-weights) if i != primary and weights[i] / weights.sum() >= .025]
        if not others: others = [primary]
        # Dark and light clusters preserve useful contrast without inventing
        # independent anatomical boundaries in the original illustration.
        secondary = min(others, key=lambda i: luminance[i])
        accent = max(others, key=lambda i: luminance[i])
        hexc = lambda i: "#" + "".join(f"{min(255,max(0,int(round(x)))):02x}" for x in centers[i])
        return {"primary": hexc(primary), "secondary": hexc(secondary), "accent": hexc(accent)}


def source_bytes(path: str) -> bytes:
    local = ROOT / "public" / path.lstrip("/")
    if local.is_file(): return local.read_bytes()
    return subprocess.check_output(["git", "show", "HEAD:public" + path], cwd=ROOT)


def build(archives: Path | None, check: bool) -> None:
    inputs = registered_inputs()
    catalogue, catalogue_inputs, source_records = read_user_catalogue(ROOT)
    if any(inputs["catalogue"][field] != catalogue[field] for field in ("variants", "parts", "accessoryCollections")):
        raise ValueError("Runtime and composed modular catalogues differ; no rejected row may be sampled")
    parts = {p["id"]: p for p in catalogue["parts"]}
    palettes, proofs = [], []
    byte_cache: dict[str, bytes] = {}

    def measured(path: str, atlas: dict | None = None, source_rect: dict | None = None, part_id: str | None = None) -> tuple[dict, dict]:
        data = byte_cache.setdefault(path, source_bytes(path)) if path not in byte_cache else byte_cache[path]
        evidence = {"path": path, "sha256": sha(data), **({"atlas": atlas} if atlas is not None else {}),
                    **({"sourceRect": source_rect, "partId": part_id} if source_rect is not None else {}),
                    **verify_source_record(path, data, source_records)}
        return sample(data, atlas, source_rect), evidence

    for owner in catalogue["variants"] + catalogue.get("accessoryCollections", []):
        own = {p["slot"]: p for p in (parts[x] for x in owner.get("defaultPartIds", []))}
        if not own: own = {p["slot"]: p for p in parts.values() if p["variantId"] == owner["id"]}
        channels, samples = {}, []
        used = set()
        for channel, slots in SLOT_CANDIDATES.items():
            selected = next((own[s] for s in slots if s in own), None)
            if not selected: continue
            colors, evidence = measured(selected["src"], source_rect=selected.get("sourceRect"), part_id=selected["id"])
            channels[channel] = colors
            samples.append({"id": selected["slot"], "label": CHANNEL_LABELS[channel], "channel": channel, "colors": colors})
            used.add(selected["slot"])
            proofs.append({"paletteId": "user-" + owner["id"], "sampleId": selected["slot"], **evidence})
        for slot in sorted(set(own) & EXTRA_SAMPLES - used):
            colors, evidence = measured(own[slot]["src"], source_rect=own[slot].get("sourceRect"), part_id=own[slot]["id"])
            samples.append({"id": slot, "label": own[slot]["name"], "channel": EXTRA_CHANNELS.get(slot, "armor"), "colors": colors})
            proofs.append({"paletteId": "user-" + owner["id"], "sampleId": slot, **evidence})
        if not samples: continue
        palettes.append({"id": "user-" + owner["id"], "label": owner["name"], "origin": "user-reference",
            "family": "Personnages et pièces créés", "evidence": "sampled-game-art", "referenceId": owner["referenceId"],
            "variantId": owner["id"], "note": "Couleurs prélevées sur les sprites du jeu. Les parties reconstruites gardent leurs réserves de fidélité.",
            "channels": channels, "samples": samples})

    for material in inputs["materials"]:
        colors, evidence = measured(material["src"], material.get("atlas"))
        palettes.append({"id": "material-" + material["id"], "label": material["label"], "origin": "phg",
            "family": "Matières PHG intégrées", "evidence": "sampled-reconstruction", "materialId": material["id"],
            "note": "Pigments prélevés sur la matière reconstituée du jeu ; valeurs PHG officielles non certifiées.",
            "channels": {material["channel"]: colors}, "samples": [{"id": material["channel"], "label": CHANNEL_LABELS[material["channel"]],
                "channel": material["channel"], "colors": colors}]})
        proofs.append({"paletteId": "material-" + material["id"], **evidence})

    archive_proofs = []
    if archives:
        original = json.loads((ROOT / "app/game/data/phgDriveV120Catalog.json").read_text())
        opened: dict[str, zipfile.ZipFile] = {}
        try:
            for name in sorted({a["sourceArchive"] for a in original["assets"]}):
                file = archives / name
                archive_proofs.append({"name": name, "sha256": sha(file.read_bytes()), "bytes": file.stat().st_size})
                opened[name] = zipfile.ZipFile(file)
            for asset in original["assets"]:
                z = opened[asset["sourceArchive"]]
                members = [n for n in z.namelist() if n == asset["sourcePath"] or n.endswith("/" + asset["sourcePath"])]
                if len(members) != 1: raise ValueError("Missing or ambiguous source " + asset["id"])
                data = z.read(members[0])
                if sha(data) != asset["sourceSha256"]: raise ValueError("Source SHA mismatch " + asset["id"])
                channel = asset["candidateChannel"]
                if channel not in CHANNEL_LABELS:
                    channel = "biomask" if "masque" in asset["id"] else "armor"
                colors = sample(data)
                palettes.append({"id": "archive-" + asset["id"], "label": asset["label"], "origin": "phg",
                    "family": "Pigments PHG retrouvés", "evidence": "sampled-reconstruction", "archiveAssetId": asset["id"],
                    "note": "Couleurs prélevées sur le PNG original vérifié. Le choix du pigment n’installe pas sa texture.",
                    "channels": {channel: colors}, "samples": [{"id": channel, "label": CHANNEL_LABELS[channel], "channel": channel, "colors": colors}]})
                proofs.append({"paletteId": "archive-" + asset["id"], "archive": asset["sourceArchive"], "member": members[0], "sha256": sha(data)})
        finally:
            for z in opened.values(): z.close()
    elif OUTPUT.is_file():
        # Rechecking local artwork never requires another download of private
        # archives. Recovered pigments are retained with their prior evidence.
        prior = json.loads(OUTPUT.read_text())
        palettes.extend(p for p in prior["palettes"] if p["id"].startswith("archive-"))
        if RECEIPT.is_file():
            receipt = json.loads(RECEIPT.read_text())
            proofs.extend(p for p in receipt["samples"] if p["paletteId"].startswith("archive-"))
            archive_proofs = receipt["archives"]

    payload = {"schemaVersion": 1, "method": "opaque-pixel-weighted-clusters-v2", "officialColorCertification": False, "palettes": palettes}
    receipt = {"schemaVersion": 1, "method": payload["method"], "sourceCatalogueSha256": sha((ROOT / "app/game/data/userHunterVariants.json").read_bytes()),
        "inputSha256": {path: sha(data) for path, data in catalogue_inputs.items()},
        "palettes": len(palettes), "byOrigin": dict(Counter(p["origin"] for p in palettes)), "sampleCount": len(proofs), "archives": archive_proofs, "samples": proofs}
    encoded = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    receipt_encoded = json.dumps(receipt, ensure_ascii=False, indent=2) + "\n"
    if any((ROOT / path).read_bytes() != data for path, data in catalogue_inputs.items()):
        raise ValueError("Catalogue authority changed during sampling")
    if check:
        if not OUTPUT.is_file() or OUTPUT.read_text() != encoded: raise SystemExit("Palette library is stale; rebuild explicitly")
        if not RECEIPT.is_file() or RECEIPT.read_text() != receipt_encoded: raise SystemExit("Sampling receipt is stale")
    else:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        RECEIPT.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT.write_text(encoded)
        RECEIPT.write_text(receipt_encoded)
    print(json.dumps({"status": "PASS", "palettes": len(palettes), "sampleCount": len(proofs), "archives": len(archive_proofs), "byOrigin": receipt["byOrigin"]}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", type=Path, help="Directory with the seven original PHG ZIP archives")
    parser.add_argument("--check", action="store_true", help="Read-only determinism and source fingerprint check")
    args = parser.parse_args()
    build(args.archives, args.check)
