"""Export game portraits from the six transparent training sheets. Requires Pillow, NumPy and SciPy."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

SOURCE = Path(__file__).resolve().parent
DESTINATION = SOURCE.parents[3] / "public/game/training/v214"
BUILDS = {
    "classic": ("lean", "balanced", "powerful"),
    "elder": ("lean", "balanced", "powerful"),
    "feral": ("lean", "balanced", "powerful"),
    "huntress": ("lean", "balanced", "powerful"),
    "super": ("balanced", "powerful", "colossal"),
    "young": ("lean", "balanced"),
}


def body_boxes(alpha, expected_rows):
    labels, _ = ndimage.label(alpha > 75)
    sizes = np.bincount(labels.ravel())[1:]
    boxes = [
        (xs.start, ys.start, xs.stop, ys.stop)
        for (ys, xs), size in zip(ndimage.find_objects(labels), sizes)
        if size > alpha.size / 130
    ]
    if len(boxes) != expected_rows * 2:
        raise ValueError(f"Expected {expected_rows * 2} characters, found {len(boxes)}")
    boxes.sort(key=lambda box: box[1] + box[3])
    return [
        sorted(boxes[i:i + 2], key=lambda box: box[0] + box[2])
        for i in range(0, len(boxes), 2)
    ]


def portrait(sheet, box):
    x0, y0, x1, y1 = box
    yy, xx = np.nonzero(sheet[y0:y1, x0:x1, 3] >= 20)
    x0, y0, x1, y1 = x0 + xx.min(), y0 + yy.min(), x0 + xx.max() + 1, y0 + yy.max() + 1
    width, height = x1 - x0, y1 - y0
    scale = min(287 / width, 383 / height)
    target_w, target_h = int(width * scale + .5), int(height * scale + .5)
    # Sample pixel centres in premultiplied alpha to avoid dark fringes.
    xs = x0 + (np.arange(target_w) + .5) * width / target_w - .5
    ys = y0 + (np.arange(target_h) + .5) * height / target_h - .5
    xs0, ys0 = np.floor(xs).astype(int), np.floor(ys).astype(int)
    fx, fy = xs - xs0, ys - ys0
    accum = np.zeros((target_h, target_w, 4), dtype=float)
    for j, y_weights in enumerate((1 - fy, fy)):
        for i, x_weights in enumerate((1 - fx, fx)):
            pixels = sheet[np.clip(ys0 + j, 0, sheet.shape[0] - 1)[:, None],
                           np.clip(xs0 + i, 0, sheet.shape[1] - 1)]
            weights = x_weights[None, :] * y_weights[:, None] * pixels[:, :, 3]
            accum[:, :, 3] += weights
            accum[:, :, :3] += weights[:, :, None] * pixels[:, :, :3]
    alpha = accum[:, :, 3]
    rgb = np.zeros_like(accum[:, :, :3])
    np.divide(accum[:, :, :3], alpha[:, :, None], out=rgb, where=alpha[:, :, None] >= .5)
    pic = np.empty(accum.shape, dtype=np.uint8)
    pic[:, :, :3] = np.floor(rgb + .5)
    pic[:, :, 3] = np.floor(alpha + .5)
    out = Image.new("RGBA", (300, 400))
    out.paste(Image.fromarray(pic), ((300 - target_w) // 2, 392 - target_h))
    return out


def export(family, builds):
    image = Image.open(SOURCE / f"{family}.png").convert("RGBA")
    pixels = np.asarray(image)
    rows = body_boxes(pixels[:, :, 3], len(builds))
    # Neighbour midlines protect toes and dreadlocks when one row extends beyond an even cell.
    cuts = [0]
    for previous, following in zip(rows, rows[1:]):
        cuts.append((max(b[3] for b in previous) + min(b[1] for b in following)) // 2)
    cuts.append(image.height)
    for index, (build, row) in enumerate(zip(builds, rows)):
        seam = (row[0][2] + row[1][0]) // 2
        folder = DESTINATION / f"{family}-{build}"
        folder.mkdir(parents=True, exist_ok=True)
        directions = ("right", "left") if family == "super" else ("left", "right")
        for column, (side, (x0, y0, x1, y1)) in enumerate(zip(directions, row)):
            box = (max(x0 - 6, seam if column else 0), max(y0 - 6, cuts[index]),
                   min(x1 + 6, image.width if column else seam), min(y1 + 6, cuts[index + 1]))
            portrait(pixels, box).save(folder / f"portrait-{side}.png", optimize=True)


if __name__ == "__main__":
    for family, builds in BUILDS.items():
        export(family, builds)
