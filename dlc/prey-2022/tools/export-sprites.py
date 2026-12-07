"""Export PREY's transparent WebP runtime images from the archived artwork."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image


DLC = Path(__file__).resolve().parents[1]
REPO = DLC.parents[1]
MASTER = DLC / "art-source"
PIT = REPO / "public/game/sprites/v34/pit/feral-hunter"
ATLAS = REPO / "art-source/v34/pit/feral-hunter/feral-hunter-runtime-atlas-v34.json"


def save_cutout(image, target):
    bounds = image.getchannel("A").getbbox()
    if not bounds:
        raise ValueError(f"Empty sprite: {target.name}")
    cutout = image.crop(bounds)
    cutout.thumbnail((320, 320), Image.Resampling.LANCZOS)
    padded = Image.new("RGBA", (cutout.width + 4, cutout.height + 4))
    padded.paste(cutout, (2, 2))
    padded.save(target, quality=88, method=6)


def export_sheet(source, cells, output, haze=False):
    with Image.open(MASTER / source) as page:
        for name, rectangle in cells:
            pixels = np.array(page.convert("RGBA").crop(rectangle))
            alpha = pixels[:, :, 3].astype("float32")
            if haze:
                # The wildlife sheet's transparent background retains a faint diffuse glow.
                pixels[:, :, 3] = np.clip((alpha - 100) * (255 / 140), 0, 255).astype("uint8")
            else:
                pixels[:, :, 3] = np.where(alpha > 8, alpha, 0).astype("uint8")
            save_cutout(Image.fromarray(pixels), output / f"{name}.webp")


def export_pit(clip, indices, output):
    strip = Image.new("RGBA", (384 * len(indices), 336))
    for i, index in enumerate(indices):
        frame = clip["frames"][index]
        x, y, width, height = frame["rect"]
        with Image.open(PIT / (frame["pageId"] + "-v34.png")) as page:
            crop = np.array(page.crop((x, y, x + width, y + height)).convert("RGB"))
        rgb = crop.astype("float32")
        excess = np.minimum(rgb[:, :, 0], rgb[:, :, 2]) - rgb[:, :, 1]
        alpha = (np.clip((70 - excess) / 50, 0, 1) * 255).astype("uint8")
        actor = Image.fromarray(np.dstack([crop, alpha]))
        factor = 320 / 424
        actor = actor.resize((round(width * factor), round(height * factor)), Image.Resampling.LANCZOS)
        pivot_x, pivot_y = frame["pivot"]
        # Preserve the same foot pivot across frames, including the wide attack pose.
        cell = Image.new("RGBA", (384, 336))
        cell.paste(actor, (192 - round(pivot_x * factor), 330 - round(pivot_y * factor)))
        strip.paste(cell, (384 * i, 0))
    strip.save(output, quality=87, method=6)


def export_locomotion(output):
    with Image.open(MASTER / "naru-marche.png") as master:
        source = master.convert("RGBA")
    strip = Image.new("RGBA", (1024, 336))
    # Center the hip in each pose, anchoring the lowest sole to the same floor.
    for i, hip in enumerate((312, 283, 313, 283)):
        x, y = i % 2 * 618, i // 2 * 636
        cell = source.crop((x, y, x + 618, y + 636))
        alpha = cell.getchannel("A").point(lambda a: a if a > 8 else 0)
        cell.putalpha(alpha)
        box = alpha.point(lambda a: 255 if a > 128 else 0).getbbox()
        scale = 320 / (box[3] - box[1])
        cell = cell.resize((round(618 * scale), round(636 * scale)), Image.Resampling.LANCZOS)
        strip.alpha_composite(cell, (i * 256 + 128 - round(hip * scale), 330 - round(box[3] * scale)))
    strip.save(output / "naru-walk.webp", quality=95, method=6)

    with Image.open(MASTER / "sarii-course.png") as master:
        source = master.convert("RGBA")
    strip = Image.new("RGBA", (1536, 256))
    for i in range(4):
        x, y = i % 2 * 768, i // 2 * 512
        cell = source.crop((x, y, x + 768, y + 512))
        cell.putalpha(cell.getchannel("A").point(lambda a: max(0, min(255, round((a - 4) * 255 / 250)))))
        strip.paste(cell.resize((384, 256), Image.Resampling.LANCZOS), (i * 384, 0))
    strip.save(output / "sarii-run.webp", quality=94, method=6)


def export(output):
    output.mkdir(parents=True, exist_ok=True)
    # The masters use irregular gutters in a few rows. Keep each subject's tail or spear.
    names = ["naru", "taabe", "comanche-scouts", "trappers", "big-beard", "raphael"]
    people = []
    for i, name in enumerate(names):
        left, top = i % 3 * 512, i // 3 * 512
        people.append((name, (left, top, left + 512, top + 512)))
    export_sheet("personnages.png", people, output)
    export_sheet("faune-et-trace.png", [
        ("sarii", (0, 0, 435, 450)), ("horse", (437, 0, 890, 450)),
        ("deer", (908, 0, 1293, 450)), ("cougar", (1293, 0, 1774, 450)),
        ("bear", (0, 471, 454, 880)), ("wolf", (454, 471, 901, 880)),
        ("snake", (903, 471, 1350, 880)), ("cougar-track", (1380, 471, 1773, 880)),
    ], output, haze=True)
    export_sheet("cavalier-naru-et-feral.png", [
        ("taabe-mounted", (0, 0, 760, 768)), ("naru-crouch", (760, 0, 1400, 768)),
        ("feral-injured", (1400, 0, 2048, 768)),
    ], output)
    with Image.open(MASTER / "postures-basses.png") as im:
        width, height = im.size
    export_sheet("postures-basses.png", [
        ("feral-unmasked-crouch", (width // 3, 0, 2 * width // 3, height)),
        ("taabe-crouch", (2 * width // 3, 0, width, height)),
    ], output)
    for source, name in [
        ("feral-demasque", "feral-unmasked"), ("naru-arc", "naru-bow"),
        ("naru-tomahawk", "naru-strike"), ("naru-pistolet", "naru-flintlock"),
        ("taabe-monte-lance", "taabe-mounted-spear"), ("trace-serpent", "snake-remains"),
    ]:
        with Image.open(MASTER / f"{source}.png") as im:
            save_cutout(im.convert("RGBA"), output / f"{name}.webp")

    export_locomotion(output)

    clips = json.loads(ATLAS.read_text())["atlas"]["clips"]
    right = {clip["id"]: clip for clip in clips if clip["facing"] == "right"}
    for motion, name, poses in [
        ("idle", "feral", [0, 1, 2, 3]), ("walk", "feral-walk", [0, 1, 2, 3]),
        ("crouch", "feral-crouch", [2]), ("high-guard", "feral-guard", [3]),
        ("pit.stand.hitstun", "feral-hit", [0, 1, 2, 3]),
    ]:
        export_pit(right[motion], poses, output / f"{name}.webp")

    attack = {"frames": [frame for phase in ("startup", "active", "recovery")
                         for frame in right["pit.stand.light." + phase]["frames"]]}
    export_pit(attack, [0, 1, 2, 3], output / "feral-attack.webp")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Empty output directory")
    args = parser.parse_args()
    if args.output.exists() and any(args.output.iterdir()):
        parser.error("Use an empty directory for the reproduction")
    export(args.output)
    expected = json.loads((DLC / "qa/SPRITES_PREY.json").read_text())["assets"]
    for name, record in expected.items():
        result = args.output / f"{name}.webp"
        if hashlib.sha256(result.read_bytes()).hexdigest() != record["sha256"]:
            raise SystemExit(f"Encoded bytes differ for {name} (check Pillow and libwebp versions)")
    print(f"{len(expected)} WebP hashes verified")
