"""Niveaux de détail d'un objet du décor, pièce par pièce : les grandes surfaces gardent leur galbe, les roues restent rondes, les
petites pièces tombent de loin, et le feuillage se raréfie en grandissant au lieu de se percer.

    <python avec bpy> scripts/blender/levels.py <entrée.glb> <sortie.glb> [treillis]      (refait les niveaux d'une feuille déjà cuite)"""
import math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector
STEPS = (1, .72, .52, .37, .26, .18, .13, .09, .06)


def pieces(bm):
    """Morceaux d'un seul tenant."""
    seen, out = set(), []
    for start in bm.faces:
        if start in seen: continue
        stack, group = [start], []; seen.add(start)
        while stack:
            f = stack.pop(); group.append(f)
            for v in f.verts:
                for g in v.link_faces:
                    if g not in seen: seen.add(g); stack.append(g)
        out.append(group)
    return out


def panes(source):
    """Faces vitrées de `source`, lues dans la texture de matière cuite : la vitre est la seule matière aussi lisse."""
    nodes = source.data.materials[0].node_tree.nodes if source.data.materials and source.data.materials[0] else []; images = [n.image for n in nodes if n.type == 'TEX_IMAGE' and n.image]; image = next((i for i in images if 'matiere' in i.name), None)
    if not image: return set()
    w, h = image.size; pixels = np.empty(w * h * 4, np.float32); image.pixels.foreach_get(pixels); rough = pixels.reshape(h, w, 4)[:, :, 1]; uv = source.data.uv_layers.active.data; out = set()
    for f in source.data.polygons:
        x, y = (sum(uv[i].uv[k] for i in f.loop_indices) / len(f.loop_indices) for k in (0, 1))
        if rough[min(h - 1, max(0, int(y * h))), min(w - 1, max(0, int(x * w)))] < .12: out.add(f.index)
    return out


def mended(before, after, whole):
    """Une pièce qui change de gabarit ou de surface en se réduisant (vitre, porte, girouette) reprend sa forme, ses seuls plats fusionnés."""
    a, b = bmesh.new(), bmesh.new(); a.from_mesh(before); b.from_mesh(after); boxes = []
    for bm in (a, b):
        lay = bm.faces.layers.int['piece']; box = {}
        for f in bm.faces:
            one = box.setdefault(f[lay], {'low': [9e9] * 3, 'high': [-9e9] * 3, 'area': 0.}); one['area'] += f.calc_area()
            for v in f.verts:
                for k in range(3): one['low'][k] = min(one['low'][k], v.co[k]); one['high'][k] = max(one['high'][k], v.co[k])
        boxes.append(box)
    def far(p):
        was, now = boxes[0][p], boxes[1].get(p)
        if not now or not .8 < now['area'] / max(1e-9, was['area']) < 1.2: return True
        return any(abs(was[side][k] - now[side][k]) > max(.006 * whole, .08 * (was['high'][k] - was['low'][k])) for k in range(3) for side in ('low', 'high'))
    # Une vitre ne se déforme jamais : elle garde son contour.
    lay, glass = a.faces.layers.int['piece'], a.faces.layers.int['glass']; bad = {f[lay] for f in a.faces if f[glass]} | {p for p in boxes[0] if far(p)}
    if bad:
        lay = a.faces.layers.int['piece']; bmesh.ops.delete(a, geom=[f for f in a.faces if f[lay] not in bad], context='FACES')
        bmesh.ops.dissolve_limit(a, angle_limit=.12, use_dissolve_boundaries=False, verts=a.verts, edges=a.edges, delimit={'UV'}); bmesh.ops.triangulate(a, faces=a.faces)
        # Une pièce trop découpée pour se fondre en plats (rayons, crampons) garde sa version réduite.
        lay, glass = a.faces.layers.int['piece'], a.faces.layers.int['glass']; other = b.faces.layers.int['piece']; count = [{}, {}]
        for tally, bm, layer in ((count[0], a, lay), (count[1], b, other)):
            for f in bm.faces: tally[f[layer]] = tally.get(f[layer], 0) + 1
        bad -= {f[lay] for f in a.faces if not f[glass] and count[0][f[lay]] > 2 * max(12, count[1].get(f[lay], 0))}; bmesh.ops.delete(a, geom=[f for f in a.faces if f[lay] not in bad], context='FACES')
        lay = other; bmesh.ops.delete(b, geom=[f for f in b.faces if f[lay] in bad], context='FACES'); a.to_mesh(before); b.from_mesh(before)
    b.to_mesh(after); a.free(); b.free(); bpy.data.meshes.remove(before); return after


def reduce(source, name, budget, sparse, drop, whole_bars=False):
    """Copie de `source` réduite à `budget` triangles pour les volumes et une feuille sur `sparse`."""
    full = bmesh.new(); full.from_mesh(source.data); normals = full.loops.layers.float_vector.new('n')
    for f in full.faces:
        for l in f.loops: l[normals] = source.data.corner_normals[l.index].vector
    glass = full.faces.layers.int.new('glass'); clear = panes(source); full.faces.ensure_lookup_table()
    for i in clear: full.faces[i][glass] = 1
    solid = full.copy(); level = solid.faces.layers.int.new('level'); mark = solid.faces.layers.int.new('piece'); bmesh.ops.remove_doubles(solid, verts=solid.verts, dist=2e-5); glass = solid.faces.layers.int['glass']; bmesh.ops.split_edges(solid, edges=[e for e in solid.edges if len(e.link_faces) == 2 and e.link_faces[0][glass] != e.link_faces[1][glass]]); whole = max(source.dimensions) or 1; parts, leaves = [], []
    for group in pieces(solid):
        verts = {v for f in group for v in f.verts}; tris = sum(len(f.verts) - 2 for f in group); pts = [v.co for v in verts]; size = math.dist([min(p[k] for p in pts) for k in range(3)], [max(p[k] for p in pts) for k in range(3)])
        (leaves if tris <= 3 and len(verts) <= 5 and size < .2 * whole and not group[0][glass] else parts).append((group, verts, tris, size))
    # Quelques petits plats sont des pièces ; par dizaines, c'est un feuillage.
    if len(leaves) < 60: parts += leaves; leaves = []
    gone = []
    for i, (group, verts, _, _) in enumerate(leaves):
        if i % sparse: gone += verts; continue
        c = sum((v.co for v in verts), Vector()) / len(verts)
        for v in verts: v.co = c + (v.co - c) * math.sqrt(sparse) * .98
    kept = [p for p in parts if p[3] > whole * drop or p[2] <= 0] or parts; gone += [v for p in parts if p not in kept for v in p[1]]
    total = sum(p[2] for p in kept) or 1; share = [math.sqrt(p[2]) * p[3] for p in kept]; room = min(budget, total); scale = 1.
    for _ in range(12):
        want = [min(p[2], max(min(p[2], 12), room * scale * s / sum(share))) for p, s in zip(kept, share)]; scale *= room / max(1, sum(want))
    for number, (p, w) in enumerate(zip(kept, want)):
        ratio = w / p[2]; step = min(range(len(STEPS)), key=lambda i: abs(math.log(STEPS[i] / max(.01, ratio))))
        if whole_bars and p[2] <= 60: step = 0
        for f in p[0]: f[level] = step; f[mark] = number
    for group, _, _, _ in leaves:
        for f in group: f[level] = 99
    bmesh.ops.delete(solid, geom=list(set(gone)), context='VERTS'); out = bmesh.new(); used = {f[level] for f in solid.faces}
    for step in sorted(used):
        part = solid.copy(); lay = part.faces.layers.int['level']; bmesh.ops.delete(part, geom=[f for f in part.faces if f[lay] != step], context='FACES'); me = bpy.data.meshes.new('morceau'); part.to_mesh(me); part.free()
        if 0 < step < 99:
            o = bpy.data.objects.new('morceau', me); bpy.context.scene.collection.objects.link(o); mod = o.modifiers.new('d', 'DECIMATE'); mod.ratio = STEPS[step]; mod.use_collapse_triangulate = True; mod.use_symmetry = False
            done = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me = mended(me, done, whole)
        out.from_mesh(me); bpy.data.meshes.remove(me)
    full.free(); solid.free(); lay = out.faces.layers.int['level']; n3 = out.loops.layers.float_vector['n']
    for f in out.faces: f.smooth = True
    for e in out.edges: e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < .62
    bmesh.ops.triangulate(out, faces=out.faces); out.faces.ensure_lookup_table(); own = [(tuple(l[n3]) if f[lay] == 99 else None) for f in out.faces for l in f.loops]
    me = bpy.data.meshes.new(name); out.to_mesh(me); out.free(); me.materials.append(source.data.materials[0]); me.normals_split_custom_set([o or tuple(c.vector) for o, c in zip(own, me.corner_normals)])
    for a in ('n', 'level', 'piece', 'glass'):
        if a in me.attributes: me.attributes.remove(me.attributes[a])
    if me.color_attributes: me.color_attributes.active_color_index = me.color_attributes.render_color_index = 0
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def levels(base, lattice=False):
    """Les deux niveaux lointains de `base` ; `lattice` : charpente dont on garde chaque barre."""
    n = sum(len(f.vertices) - 2 for f in base.data.polygons)
    if lattice: return [reduce(base, base.name + '_1', n * .7, 2, .004, True), reduce(base, base.name + '_2', n * .4, 5, .035, True)]
    return [reduce(base, base.name + '_1', min(n, max(500, min(5200, n * .45))), 2, .012), reduce(base, base.name + '_2', min(n, max(160, min(2200, n * .2))), 5, .05)]


if __name__ == '__main__':
    source, target = sys.argv[1:3]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=source)
    for o in list(bpy.data.objects):
        if o.name[-2:] in ('_1', '_2') or o.type != 'MESH': bpy.data.objects.remove(o)
    for o in list(bpy.data.objects):
        o.data.transform(o.matrix_world); o.matrix_world.identity(); made = levels(o, 'treillis' in sys.argv); print('NIVEAUX', o.name, *(len(x.data.polygons) for x in (o, *made)), flush=True)
    bpy.ops.export_scene.gltf(filepath=target, export_format='GLB', export_image_format='AUTO', export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False); print('FEUILLE', target, os.path.getsize(target) // 1024, 'Ko')
