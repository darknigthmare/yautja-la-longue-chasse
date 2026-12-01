"""Aligne le calque porté de l'édition jeu sur le contour de l'édition OldSchool.

Utilisation : python aligner-calques.py oldschool.png jeu.png jeu-aligne.png
Dépendances de production graphique : Pillow, NumPy et SciPy.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage


def opaque_runs(row):
    """Repère les portions opaques de la ligne, sans confondre le bruit avec un trou."""
    padded = np.r_[False, row, False].astype(np.int8)
    edges = np.flatnonzero(np.diff(padded))
    return [(int(a), int(b - 1)) for a, b in zip(edges[::2], edges[1::2]) if b - a >= 2]


def align_layers(oldschool, game):
    reference = np.asarray(oldschool.convert("RGBA"))
    painted = np.asarray(game.convert("RGBA"))
    target = reference[:, :, 3]
    source_alpha = painted[:, :, 3]
    if min(target.max(), source_alpha.max()) < 64:
        raise ValueError("Calque vide")
    if np.array_equal(target, source_alpha):
        return game.convert("RGBA")

    # Étendre les couleurs du métal avant l'interpolation évite un liseré noir.
    source_pixels = source_alpha >= 32
    nearest = ndimage.distance_transform_edt(~source_pixels, return_distances=False,
                                             return_indices=True)
    colors = painted[nearest[0], nearest[1], :3]
    source_runs = [opaque_runs(row >= 64) for row in source_alpha]
    source_rows = np.array([y for y, runs in enumerate(source_runs) if runs])
    target_rows = np.flatnonzero((target >= 64).any(axis=1))
    if not len(source_rows) or not len(target_rows):
        raise ValueError("Surface opaque insuffisante")
    if len(source_rows) == 1 or len(target_rows) == 1:
        raise ValueError("Calque dégénéré")

    height, width = target.shape
    xs = np.arange(width)
    source_y = np.interp(np.arange(height), target_rows[[0, -1]], source_rows[[0, -1]])
    map_x = np.zeros((height, width), dtype=np.float64)
    for y in np.flatnonzero(target.any(axis=1)):
        target_runs = opaque_runs(target[y] >= 64)
        if not target_runs:
            near_y = target_rows[np.argmin(abs(target_rows - y))]
            target_runs = opaque_runs(target[near_y] >= 64)
        if not target_runs:
            continue
        row = source_rows[np.argmin(abs(source_rows - source_y[y]))]
        painted_runs = source_runs[row]
        # Si les ouvertures coïncident, caler aussi leurs deux bords.
        # Sinon les bords extérieurs fixent l'échelle de cette seule ligne.
        if len(target_runs) == len(painted_runs):
            ax = np.asarray(target_runs).flatten()
            bx = np.asarray(painted_runs).flatten()
        else:
            ax = [target_runs[0][0], target_runs[-1][1]]
            bx = [painted_runs[0][0], painted_runs[-1][1]]
        map_x[y] = np.interp(xs, ax, bx)

    map_y = np.broadcast_to(source_y[:, None], target.shape)
    out = np.zeros_like(reference)
    for c in range(3):
        out[:, :, c] = ndimage.map_coordinates(colors[:, :, c], [map_y, map_x],
                                               order=1, mode="nearest")
    out[:, :, 3] = target
    out[target == 0] = 0
    return Image.fromarray(out)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("oldschool", type=Path)
    parser.add_argument("jeu", type=Path)
    parser.add_argument("sortie", type=Path)
    args = parser.parse_args()
    with Image.open(args.oldschool) as hommage, Image.open(args.jeu) as version_jeu:
        align_layers(hommage, version_jeu).save(args.sortie, optimize=True)
