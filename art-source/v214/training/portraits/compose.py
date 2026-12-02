"""Assemble the game's unmasked V62 faces with the two independently drawn uniform poses."""
import numpy as np
from PIL import Image

from export import SOURCE, body_boxes, portrait


def prepare_image(array, coordinates):
    xs, ys = np.broadcast_arrays(*coordinates)
    x0, y0 = np.floor(xs).astype(int), np.floor(ys).astype(int)
    fx, fy = xs - x0, ys - y0
    h, w = array.shape[:2]
    out = np.zeros(xs.shape + (4,), dtype=float)
    for j, yw in enumerate((1 - fy, fy)):
        for i, xw in enumerate((1 - fx, fx)):
            x, y = x0 + i, y0 + j
            valid = (x >= 0) & (x < w) & (y >= 0) & (y < h)
            pixels = array[np.clip(y, 0, h - 1), np.clip(x, 0, w - 1)]
            weight = (xw * yw * valid) * pixels[:, :, 3]
            out[:, :, 3] += weight
            out[:, :, :3] += weight[:, :, None] * pixels[:, :, :3]
    a = out[:, :, 3:4]
    out[:, :, :3] = np.divide(out[:, :, :3], a, out=np.zeros_like(out[:, :, :3]), where=a > 0)
    return out


def source_portraits(source):
    master = np.asarray(Image.open(source).convert("RGBA"))
    rows = body_boxes(master[:, :, 3], 3)
    cuts = [0]
    for before, after in zip(rows, rows[1:]):
        cuts.append((max(b[3] for b in before) + min(b[1] for b in after)) // 2)
    cuts.append(master.shape[0])
    pairs = []
    for index, pair in enumerate(rows):
        seam = (pair[0][2] + pair[1][0]) // 2
        for col, (x0, y0, x1, y1) in enumerate(pair):
            box = (max(x0 - 6, seam if col else 0), max(y0 - 6, cuts[index]),
                   min(x1 + 6, master.shape[1] if col else seam), min(y1 + 6, cuts[index + 1]))
            pairs.append(np.asarray(portrait(master, box)))
    return pairs


def compose_face(body, face, family, row, col):
    super_body = family == "super"
    oriented = body if col else body[:, ::-1, :]
    face_edges = np.nonzero(oriented[49:97, 166:280, 3] > 100)
    front = 166 + np.max(face_edges[1])
    ys, xs = np.nonzero(face[:, :, 3] > 25)
    hx0, hx1, hy0, hy1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    head_height = (108 if super_body else 120) + (4 if row == 2 else 0)
    head_width = head_height * (hx1 - hx0) / (hy1 - hy0)
    head_x = front - head_width + (4 if super_body else 1)
    head_y = 9 if super_body else 6
    head_end = head_y + head_height

    y, out_x = np.indices((400, 374))
    expansion = (0.025, 0.07, 0.145)[row] if super_body else 0
    width_scale = 1 + expansion * np.maximum(0, 1 - np.abs(y - 184) / 172)
    oriented_x = out_x - 37 if col else 299 - (out_x - 37)
    x = 148 + (oriented_x - 148) / width_scale
    base = prepare_image(body, (x if col else 299 - x, y))
    dz = y - head_y
    cut = head_x + np.where(dz < 34, 10, np.where(dz < 82, 13 + (dz - 34) * .43, 34 + (dz - 82) * .26))
    in_front = x >= cut
    base[:, :, 3] *= np.where(in_front, np.clip((y - (head_end - 18)) / 18, 0, 1), 1)

    if super_body:
        r, g, b = [base[:, :, i].copy() for i in range(3)]
        skin = np.clip((g / np.maximum(r, 1) - .46) * 8, 0, 1) * np.clip((r - 70) / 65, 0, 1)
        for channel, original, target in ((0, r, .58*r), (1, g, .49*g), (2, b, .52*b+.015*r)):
            base[:, :, channel] = original + (target - original) * skin

    u, v = (x - head_x + .5) / head_width, (y - head_y + .5) / head_height
    overlay = prepare_image(face, (hx0 + u * (hx1 - hx0) - .5, hy0 + v * (hy1 - hy0) - .5))
    inside = (x >= head_x) & (x < head_x + head_width) & (y >= head_y) & (y < head_end)
    overlay[:, :, 3] *= inside * np.clip((1 - v) / .07, 0, 1)
    a, b = overlay[:, :, 3:4] / 255, base[:, :, 3:4] / 255
    combined = a + b * (1 - a)
    rgb = np.divide(overlay[:, :, :3] * a + base[:, :, :3] * b * (1 - a), combined,
                    out=np.zeros_like(base[:, :, :3]), where=combined > 0)
    return Image.fromarray(np.floor(np.concatenate((rgb, combined * 255), axis=2) + .5).astype(np.uint8))


def compose(family):
    choices = ([("inputs/feral-bodies.png", 0), ("inputs/feral-bodies.png", 2), ("inputs/feral-bodies.png", 4)]
               if family == "feral" else [("elder.png", 2), ("classic.png", 4), ("elder.png", 4)])
    bodies = {path: source_portraits(SOURCE / path) for path in dict(choices)}
    face_path = SOURCE.parents[3] / f"public/game/sprites/v62/heads/{family}-head.png"
    face = np.asarray(Image.open(face_path).convert("RGBA"))
    master = Image.new("RGBA", (748, 1260))
    for row, (path, index) in enumerate(choices):
        for col in range(2):
            part = compose_face(bodies[path][index + col], face, family, row, col)
            master.paste(part, (374 * col, 420 * row + 8))
    master.save(SOURCE / f"{family}.png", optimize=True)


if __name__ == "__main__":
    for name in ("feral", "super"):
        compose(name)
