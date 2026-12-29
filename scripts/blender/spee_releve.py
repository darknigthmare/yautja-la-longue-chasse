"""Export local, sans modifier le .blend. Blender 4.3 ou ultérieur.

Placer l'origine du relevé au point WGS84 fourni, +X est, +Y nord et +Z haut.
Les mètres sont déduits des unités de la scène. Sélectionner les maillages,
avec couleur de base ou image PNG/JPEG sur la première carte UV.

blender --background terrain.blend --python-exit-code 1 --python scripts/blender/spee_releve.py -- \
    --lat 43.73 --lon 7.42 --altitude 2.2 --out /tmp/terrain
"""

import argparse
import json
import math
from pathlib import Path
import struct
import sys
import tempfile

import bpy
from mathutils import Matrix


def options():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True, help="répertoire de destination")
    parser.add_argument("--lat", required=True, type=float, help="latitude WGS84")
    parser.add_argument("--lon", required=True, type=float, help="longitude WGS84")
    parser.add_argument("--altitude", required=True, type=float, help="altitude de l'origine en mètres MSL")
    parser.add_argument("--ratios", nargs=3, type=float, default=(.08, .35, 1.), help="proportion de triangles, du lointain au proche")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if not (-90 <= args.lat <= 90 and -180 <= args.lon <= 180 and -500 <= args.altitude <= 9000):
        parser.error("Origine hors des limites du relevé")
    if not 0 < args.ratios[0] <= args.ratios[1] <= args.ratios[2] <= 1:
        parser.error("Trois taux croissants entre zéro exclu et un")
    return args


def check(path):
    if path.stat().st_size > 8 * 1024**2:
        raise ValueError(f"{path.name} dépasse 8 Mio. Réduire les textures ou la taille de la tuile.")
    with path.open("rb") as stream:
        magic, version, _, size, _ = struct.unpack("<4sIIII", stream.read(20))
        if magic != b"glTF" or version != 2 or size > 262144:
            raise ValueError("En-tête GLB invalide ou trop de métadonnées")
        doc = json.loads(stream.read(size))
    parts = [p for mesh in doc["meshes"] for p in mesh["primitives"]]
    access = doc["accessors"]
    points = sum(access[p["attributes"]["POSITION"]]["count"] for p in parts)
    triangles = sum(access[p["indices"]]["count"] for p in parts) // 3
    if len(parts) > 64 or not 0 < points <= 65535 or not 0 < triangles <= 131072:
        raise ValueError(f"{path.name} contient {points} sommets, {triangles} triangles et {len(parts)} groupes. Réduire la tuile.")
    if any(m.get("alphaMode", "OPAQUE") != "OPAQUE" for m in doc.get("materials", [])):
        raise ValueError("Utiliser des matériaux opaques")
    maps = {m["pbrMetallicRoughness"]["baseColorTexture"]["index"] for m in doc.get("materials", [])
            if "baseColorTexture" in m.get("pbrMetallicRoughness", {})}
    if len(maps) > 8 or any(img.get("mimeType") not in {"image/png", "image/jpeg"} for img in doc.get("images", [])):
        raise ValueError("Huit cartes de couleur au maximum, en PNG ou JPEG")
    print(f"{path.name} · {points} sommets, {triangles} triangles, {len(maps)} textures · {path.stat().st_size} octets")


def decimal(number):
    # No exponent in the interchange filename.
    value = f"{number:.10f}".rstrip("0").rstrip(".")
    return "0" if value == "-0" else value


def export(args):
    chosen = list(bpy.context.selected_objects)
    meshes = [src for src in chosen if src.type == "MESH"]
    if not meshes or bpy.context.mode != "OBJECT":
        raise ValueError("Sélectionner les maillages visibles en mode Objet avant d’enregistrer la scène.")
    root = args.out.resolve()
    root.mkdir(exist_ok=True, parents=True)
    name = "_".join(decimal(v) for v in (args.lat, args.lon, args.altitude))
    paths = [root / f"{name}_{level}.glb" for level in range(3)]
    if any(path.exists() for path in paths):
        raise FileExistsError("Un relevé existe déjà à cet endroit. Choisir un autre dossier.")
    scale = bpy.context.scene.unit_settings.scale_length
    active = bpy.context.view_layer.objects.active
    copies = []
    try:
        # Evaluate modifiers once. The glTF exporter will only see these
        # detached objects, in the same local coordinates at every LOD.
        graph = bpy.context.evaluated_depsgraph_get()
        for src in meshes:
            original = src.evaluated_get(graph)
            obj = bpy.data.objects.new("Surface", bpy.data.meshes.new_from_object(original, depsgraph=graph))
            copies.append(obj)
            obj.data.transform(Matrix.Scale(scale, 4) @ original.matrix_world)
            if any(not math.isfinite(v.co.length) or v.co.length > 512 for v in obj.data.vertices):
                raise ValueError(f"{src.name} sort du rayon de 512 mètres")
            obj.data.update()
        for src in chosen:
            src.select_set(False)
        for obj in copies:
            bpy.context.scene.collection.objects.link(obj)
            obj.select_set(True)
            obj.modifiers.new("Distance", 'DECIMATE')
        bpy.context.view_layer.objects.active = copies[0]
        with tempfile.TemporaryDirectory(dir=root) as temp:
            for path, ratio in zip(paths, args.ratios):
                draft = Path(temp, path.name)
                for obj in copies:
                    obj.modifiers[0].ratio = ratio
                    obj.modifiers[0].show_viewport = ratio < 1 and len(obj.data.polygons) > 128
                bpy.context.view_layer.update()
                bpy.ops.export_scene.gltf(
                    filepath=str(draft), export_format="GLB", use_selection=True,
                    export_animations=False, export_skins=False, export_morph=False,
                    export_yup=True, export_apply=True, export_image_format='AUTO',
                    export_normals=False, export_tangents=False, export_extras=False,
                    export_cameras=False, export_lights=False, export_all_vertex_colors=False)
                check(draft)
            for path in paths:
                Path(temp, path.name).rename(path)
    finally:
        for obj in copies:
            mesh = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if not mesh.users:
                bpy.data.meshes.remove(mesh)
        for src in chosen:
            src.select_set(True)
        bpy.context.view_layer.objects.active = active


if __name__ == "__main__":
    export(options())
