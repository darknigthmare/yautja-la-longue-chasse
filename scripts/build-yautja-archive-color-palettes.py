#!/usr/bin/env python3
"""Sample global pigments from the existing V44 hunter appearance archive.

Each fighter keeps one palette, each masked/unmasked/edition image keeps its own
sample. No body regions or material channels are inferred from a full figure.
Source PNG bytes are checked against the existing catalogue and never changed.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import io
import json
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = ROOT / "app/game/data/pitUserHuntersV44.json"
REGISTRY = ROOT / "app/game/data/yautjaColorSources.json"
PRESENTATION = ROOT / "app/game/data/pitPresentationPlansV93.json"
OUTPUT = ROOT / "app/game/data/yautjaArchiveColorPalettes.json"
RECEIPT = ROOT / "production/yautja-colors-20261207/archive-sampling-receipt.json"
SAMPLER_PATH = ROOT / "scripts/build-yautja-color-library.py"

# These are explicit identity associations, not a string-similarity classifier.
# Stalker (Lost Tribe), Stalker (Kenner), AVP 2010 Stalker and Extinction Stalker
# remain distinct. PHG classes are not inferred from a similar costume.
FIGHTER_REFERENCE_IDS = {
    "berserker": ["character-berserker"],
    "celtic": ["character-celtic"],
    "city-hunter": ["character-city-hunter"],
    "enforcer": ["character-enforcer"],
    "feral-hunter": ["character-feral"],
    "jungle-hunter": ["character-jungle-hunter"],
    "scarface": ["character-scarface"],
    "stone-heart": ["character-stone-heart"],
    "tracker": ["character-tracker"],
    "valkyrie": ["phg-class-valkyrie"],
    "kok-warlord": ["character-warlord"],
    "witch": ["phg-class-witch"],
    "wolf": ["character-wolf"],
    "user-ahab": ["character-ahab"],
    "user-albino": ["character-albino-predator"],
    "user-alpha": ["phg-class-alpha"],
    "user-amazon-phg": ["phg-class-amazon"],
    "user-ancient-homeworld": ["comic-homeworld-elder"],
    "user-anubis-phg": ["phg-class-anubis"],
    "user-assassin": ["character-assassin"],
    "user-bad-blood": ["character-bad-blood"],
    "user-big-game": ["comic-big-game"],
    "user-big-mama": ["comic-big-mama"],
    "user-big-red": ["character-big-red"],
    "user-bionic-phg": ["phg-class-bionic"],
    "user-boar": ["character-boar"],
    "user-broken-tusk": ["character-broken-tusk"],
    "user-captive": ["comic-captive"],
    "user-chopper": ["character-chopper"],
    "user-clan-leader": ["character-clan-leader"],
    "user-classic-2010": ["character-classic-captive"],
    "user-cleopatra-phg": ["phg-class-cleopatra"],
    "user-cracked-tusk": ["character-cracked-tusk"],
    "user-dek": ["character-dek"],
    "user-emissary-1": ["character-emissary-1"],
    "user-emissary-2": ["character-emissary-2"],
    "user-exalted-phg": ["phg-class-exalted"],
    "user-exiled-phg": ["phg-class-exiled"],
    "user-four-armed": ["comic-four-armed"],
    "user-fugitive": ["character-fugitive"],
    "user-ghost": ["character-ghost"],
    "user-gladiator-phg": ["phg-class-gladiator"],
    "user-graveyard": ["comic-graveyard"],
    "user-hive-wars": ["character-hive-wars"],
    "user-hook": ["comic-hook"],
    "user-hornhead": ["character-hornhead"],
    "user-jotun-grendel": ["character-chasseur-viking"],
    "user-jla-aquaman-meta": ["comic-meta-predators"],
    "user-jla-atom-meta": ["comic-meta-predators"],
    "user-jla-flash-meta": ["comic-meta-predators"],
    "user-jla-green-lantern-meta": ["comic-meta-predators"],
    "user-jla-martian-meta": ["comic-meta-predators"],
    "user-jla-plastic-man-meta": ["comic-meta-predators"],
    "user-jla-superman-meta": ["comic-meta-predators"],
    "user-jla-wonderwoman-meta": ["comic-meta-predators"],
    "user-kwei": ["character-kwei"],
    "user-lasershot": ["character-lasershot"],
    "user-lava-planet": ["character-lava-planet"],
    "user-light-stepper": ["comic-light-stepper"],
    "user-lord": ["character-lord"],
    "user-mega-city-one": ["comic-mega-city-one"],
    "user-nightstorm": ["character-nightstorm"],
    "user-oni": ["character-chasseur-feodal"],
    "user-pirate-phg": ["phg-class-pirate"],
    "user-arcade-hunter": ["character-predator-hunter"],
    "user-prince-marvel": ["comic-predator-prince"],
    "user-arcade-warrior": ["character-predator-warrior"],
    "user-primal": ["comic-primal"],
    "user-renegade": ["character-renegade"],
    "user-samurai": ["character-samurai", "phg-class-samurai"],
    "user-scavage": ["character-scavage"],
    "user-scout": ["character-scout-lost-tribe"],
    "user-shaman": ["character-shaman"],
    "user-shorty": ["comic-shorty"],
    "user-sinestro-corps-predator": ["character-sinestro-corps-predator"],
    "user-sister-midnight": ["comic-sister-midnight"],
    "user-skinner": ["comic-skinner"],
    "user-smiley": ["comic-smiley"],
    "user-snake": ["character-snake"],
    "user-spartan": ["character-spartan"],
    "user-spiked-tail": ["character-spiked-tail"],
    "user-stalker-kenner": ["character-stalker-kenner"],
    "user-tichinde": ["comic-tichinde"],
    "user-topknot": ["comic-top-knot"],
    "user-two-stripes": ["comic-two-stripes"],
    "user-viking-phg": ["phg-class-viking"],
    "user-viper": ["character-viper"],
    "user-warrior": ["character-warrior-lost-tribe"],
    "user-wasp": ["character-wasp"],
}

# Only these specific editions add an edition-specific source association.
VARIANT_REFERENCE_IDS = {
    "greyback": [("golden_angel/", "character-golden-angel")],
    "feral-hunter": [("feral_camo_reveal/", "character-feral-camo-reveal")],
    "user-fugitive": [("fugitive_lab_escape/", "character-fugitive-lab-escape")],
    "user-dek": [("dek_bone_bison/", "character-dek-bone-bison")],
    "user-lost": [("armored_lost/", "character-armored-lost")],
}

EXCLUDED_FIGHTERS = {
    "user-lot2-16": "Créature osseuse blanche et rouge à quatre bras : pas d’identité Yautja établie. Exclue après inspection visuelle du 7 décembre 2026 ; distincte du Four-Armed Predator de comics.",
}
NON_YAUTJA_SPECIES = {"human", "xenomorph", "animal", "synthetic", "android", "engineer"}
ANIMATED_FIGHTERS = {"kok-warlord", "user-jotun-grendel", "user-oni"}


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def build(check: bool) -> None:
    spec = importlib.util.spec_from_file_location("yautja_color_sampler", SAMPLER_PATH)
    sampler = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(sampler)
    catalogue = json.loads(CATALOGUE.read_text())
    records = {r["id"]: r for r in json.loads(REGISTRY.read_text())["records"]}
    presentations = {p["fighterId"]: p for p in json.loads(PRESENTATION.read_text())["entries"]}
    all_mapped = [rid for ids in FIGHTER_REFERENCE_IDS.values() for rid in ids]
    all_mapped += [rid for values in VARIANT_REFERENCE_IDS.values() for _, rid in values]
    for rid in all_mapped:
        if rid not in records:
            raise ValueError("Unknown explicit reference ID: " + rid)

    palettes, proofs, excluded = [], [], []
    for fighter in catalogue["fighters"]:
        fid = fighter["id"]
        species = presentations.get(fid, {}).get("species")
        reason = EXCLUDED_FIGHTERS.get(fid)
        if species in NON_YAUTJA_SPECIES:
            reason = "Non-Yautja species explicitly classified in the existing presentation catalogue: " + species
        if reason:
            excluded.append({"fighterId": fid, "label": fighter["name"], "variantCount": len(fighter["variants"]), "reason": reason})
            continue

        references = set(FIGHTER_REFERENCE_IDS.get(fid, []))
        samples = []
        palette_id = "historical-" + fid
        original_urls = set()
        for variant in fighter["variants"]:
            path = variant["src"]
            if not path.startswith("/game/sprites/") or ".." in Path(path).parts or not path.endswith(".png"):
                raise ValueError("Unexpected sprite path: " + path)
            data = sampler.source_bytes(path)
            digest = sha(data)
            if digest != variant["sha256"]:
                raise ValueError("Original sprite SHA mismatch: " + variant["id"])
            with Image.open(io.BytesIO(data)) as image:
                pixels = np.asarray(image.convert("RGBA"))
                opaque = int(np.count_nonzero(pixels[:, :, 3] >= 224))
                width, height = image.size
            colors = sampler.sample(data)
            sample_refs = set(FIGHTER_REFERENCE_IDS.get(fid, []))
            for entry_fragment, rid in VARIANT_REFERENCE_IDS.get(fid, []):
                if entry_fragment in variant.get("sourceEntry", ""):
                    sample_refs.add(rid)
                    references.add(rid)
            # V44 preserved both plain links and annotated source records.
            # Only URLs enter the palette; retrieval notes are not new proof.
            for source in variant.get("sourceUrls", []):
                url = source.get("url") if isinstance(source, dict) else source
                if isinstance(url, str):
                    original_urls.add(url)
            samples.append({"id": variant["id"], "label": variant["label"], "channel": "reference", "colors": colors,
                "sourcePath": path, "sourceSha256": digest, "referenceIds": sorted(sample_refs),
                "interpretation": bool(variant.get("interpretation", False)),
                "officialColorCertification": False})
            proofs.append({"paletteId": palette_id, "sampleId": variant["id"], "path": path,
                "sha256": digest, "expectedSha256": variant["sha256"], "sha256MatchesCatalogue": True,
                "bytes": len(data), "width": width, "height": height, "alphaThreshold": 224,
                "opaquePixelsSampledFrom": opaque, "totalPixels": width * height,
                "sourceArchive": variant.get("sourceArchive"), "sourceEntry": variant.get("sourceEntry"),
                "identityStatus": variant.get("identityStatus", fighter.get("identityStatus")),
                "referenceIds": sorted(sample_refs)})
            if len(proofs) % 50 == 0:
                print(json.dumps({"progress": "sampling", "verifiedAppearances": len(proofs)}), flush=True)

        linked_records = [records[rid] for rid in sorted(references)]
        origins = {r["origin"] for r in linked_records}
        origin = next(iter(origins)) if len(origins) == 1 else "project-archive"
        if fid == "user-samurai":
            origin = "licensed-figure"  # NECA edition of PHG Samurai, same class identity.
        if fid in ANIMATED_FIGHTERS:
            origin = "animated-film"
        origin = {"licensed-game": "video-game", "film-deleted": "film", "crossover": "comic"}.get(origin, origin)
        official_urls = [r["sourceUrl"] for r in linked_records if r["sourceKind"].startswith("official-") and r["sourceUrl"].startswith("https://")]
        other_urls = [r["sourceUrl"] for r in linked_records if r["sourceUrl"].startswith("https://")]
        urls = list(dict.fromkeys(official_urls + other_urls + sorted(u for u in original_urls if u.startswith("https://"))))
        note = "Pigments globaux prélevés sur les apparences archivées du jeu : peau, équipement et accents peuvent contribuer au même échantillon. Les variantes et les interprétations gardent leur provenance ; couleurs de l’œuvre non certifiées."
        if not references:
            note += " Libellé fourni conservé ; identité et incarnation non validées par ce relevé."
        palettes.append({"id": palette_id, "label": fighter["name"], "origin": origin,
            "family": "Planches de référence · " + fighter["sourceLabel"], "evidence": "sampled-game-art",
            "note": note, "channels": {}, "samples": samples, "archiveFighterId": fid,
            "referenceIds": sorted(references), "sourceUrls": urls, "canonicalFidelityCertified": False})

    payload = {"schemaVersion": 1, "method": "opaque-pixel-weighted-clusters-v2", "sourceCatalogue": "app/game/data/pitUserHuntersV44.json",
        "officialColorCertification": False, "anatomicalChannelsInferred": False,
        "paletteCount": len(palettes), "sampleCount": len(proofs), "palettes": palettes, "exclusions": excluded}
    receipt = {"schemaVersion": 1, "method": payload["method"], "sourceCatalogueSha256": sha(CATALOGUE.read_bytes()),
        "sourceRegistrySha256": sha(REGISTRY.read_bytes()), "samplerSha256": sha(SAMPLER_PATH.read_bytes()),
        "archiveSamplerSha256": sha(Path(__file__).read_bytes()),
        "sourceFighterCount": len(catalogue["fighters"]), "sourceAppearanceCount": sum(len(f["variants"]) for f in catalogue["fighters"]),
        "paletteCount": len(palettes), "sampleCount": len(proofs), "verifiedSourceHashes": len(proofs),
        "byOrigin": dict(Counter(p["origin"] for p in palettes)), "linkedReferenceIds": sorted({rid for p in palettes for rid in p["referenceIds"]}),
        "exclusions": excluded, "samples": proofs}
    encoded = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    receipt_encoded = json.dumps(receipt, ensure_ascii=False, indent=2) + "\n"
    if check:
        if not OUTPUT.is_file() or OUTPUT.read_text() != encoded:
            raise SystemExit("Historical palette archive is stale; rebuild explicitly")
        if not RECEIPT.is_file() or RECEIPT.read_text() != receipt_encoded:
            raise SystemExit("Historical sampling receipt is stale")
    else:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        RECEIPT.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT.write_text(encoded)
        RECEIPT.write_text(receipt_encoded)
    print(json.dumps({"status": "PASS", "palettes": len(palettes), "samples": len(proofs),
        "excludedFighters": len(excluded), "linkedReferences": len(receipt["linkedReferenceIds"]), "byOrigin": receipt["byOrigin"]}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify hashes and deterministic output without writing")
    build(parser.parse_args().check)
