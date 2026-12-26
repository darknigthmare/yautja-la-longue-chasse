"""Corps humains du jeu, fabriqués dans Blender à partir de l'anatomie et des vêtements CC0 de MakeHuman.

Hors du jeu : rien d'ici n'est une dépendance. Entrées, licences et sommes : art-source/modeles-blender/README.md.
    <python avec bpy> scripts/blender/people.py <données CC0> <sortie> [personnage…]

Chaque corps devient un seul maillage opaque (un atlas : couleur, relief, occlusion/rugosité/métal) et un maillage de poils
découpés. La couleur de sommet porte la région teintable : le jeu y met la peau, le haut, le bas et les cheveux de chacun.
Les os sont droits (rotation nulle au repos) et portent les noms que les poses du jeu attendent."""
import bpy, glob, json, math, os, sys
import numpy as np
from mathutils import Matrix, Quaternion, Vector

DATA, OUT = os.path.abspath(sys.argv[1]) + '/', os.path.abspath(sys.argv[2])
SPECS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'people.json')))
REGION = {'skin': 1, 'coat': 2, 'legs': 3, 'hair': 4, 'hat': 5, 'gear': 6, 'eye': 7, 'coat2': 2}
TINTED = {'skin', 'coat', 'coat2', 'legs', 'hat'}
# nom du jeu : (os d'origine de la tête, parent, os d'origine fondus dedans)
BONES = {
    'pelvis': ('pelvis', None, ['Root', 'pelvis']),
    'spine': ('spine_01', 'pelvis', ['spine_01', 'spine_02']),
    'upper': ('spine_03', 'spine', ['spine_03', 'clavicle_l', 'clavicle_r']),
    'neck': ('neck_01', 'upper', ['neck_01']),
    'head': ('head', 'neck', ['head']),
}
for ours, theirs in (('L', 'r'), ('R', 'l')):  # le jeu nomme L le côté des x négatifs
    fingers = [f'{f}_0{i}_{theirs}' for f in ('thumb', 'index', 'middle', 'ring', 'pinky') for i in (1, 2, 3)]
    BONES.update({
        'arm' + ours: ('upperarm_' + theirs, 'upper', ['upperarm_' + theirs]), 'fore' + ours: ('lowerarm_' + theirs, 'arm' + ours, ['lowerarm_' + theirs]),
        'hand' + ours: ('hand_' + theirs, 'fore' + ours, ['hand_' + theirs] + fingers),
        'leg' + ours: ('thigh_' + theirs, 'pelvis', ['thigh_' + theirs]), 'shin' + ours: ('calf_' + theirs, 'leg' + ours, ['calf_' + theirs]),
        'foot' + ours: ('foot_' + theirs, 'shin' + ours, ['foot_' + theirs, 'ball_' + theirs]),
    })


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')


def asset(kind, name, ext):
    return sorted(glob.glob(f'{DATA}{kind}/{name}/*.{ext}'))[0]


def picture(path, data=False):
    i = bpy.data.images.load(path, check_existing=True)
    if data: i.colorspace_settings.name = 'Non-Color'
    return i


def maps(kind, name):
    """Les images d'un vêtement, d'après sa fiche."""
    said = {}
    for f in sorted(glob.glob(f'{DATA}{kind}/{name}/*.mhmat'))[:1]:
        for line in open(f, encoding='utf8', errors='replace'):
            w = line.split(None, 1)
            if len(w) == 2 and w[0].endswith('Texture'): said[w[0]] = os.path.join(os.path.dirname(f), w[1].strip())
    have = lambda k: said.get(k) if os.path.isfile(said.get(k) or '') else None
    return {'color': have('diffuseTexture') or next(f for f in sorted(glob.glob(f'{DATA}{kind}/{name}/*.png')) if 'thumb' not in f), 'normal': have('normalmapTexture'), 'ao': have('aomapTexture')}


def select(*objects):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def body(spec):
    from bl_ext.user_default.mpfb.services import HumanService, TargetService
    macro = TargetService.get_default_macro_info_dict(); macro.update(spec['body']); macro['race'] = {**{'asian': 0, 'caucasian': 0, 'african': 0}, **spec['race']}
    base = HumanService.create_human(macro_detail_dict=macro)
    for target, value in spec.get('face', {}).items():
        TargetService.load_target(base, TargetService.target_full_path(target), weight=value, name=target)
    rig = HumanService.add_builtin_rig(base, 'game_engine')
    kinds = {'clothes': 'Clothes', 'hair': 'Hair', 'eyes': 'Eyes', 'eyebrows': 'Eyebrows', 'eyelashes': 'Eyelashes'}
    parts = [(base, {'kind': 'skins', 'name': spec['skin'], 'region': 'skin', 'rough': .6})]
    for p in spec['wear']:
        o = HumanService.add_mhclo_asset(asset(p['kind'], p['name'], 'mhclo'), base, asset_type=kinds[p['kind']], subdiv_levels=0, material_type='GAMEENGINE')
        parts.append((o, p))
    return base, rig, parts


def stand(rig, meshes, curl):
    """Bras le long du corps, doigts à demi fermés ; puis cette pose devient le repos d'un squelette droit."""
    select(rig); bpy.ops.object.mode_set(mode='POSE')
    def turn(bone, axis, angle):
        """Tourne un os autour d'un axe du monde passant par sa tête."""
        bpy.context.view_layer.update(); m = rig.matrix_world @ bone.matrix; at = m.to_translation()
        bone.matrix = rig.matrix_world.inverted() @ (Matrix.Translation(at) @ Matrix.Rotation(angle, 4, Vector(axis)) @ Matrix.Translation(-at) @ m)
    pose = rig.pose.bones
    def aim(bone, tail, to):
        bpy.context.view_layer.update(); a = (pose[tail].head - pose[bone].head).normalized(); q = a.rotation_difference(Vector(to).normalized())
        turn(pose[bone], q.axis, q.angle)
    for side, s in (('l', 1), ('r', -1)):
        aim('upperarm_' + side, 'lowerarm_' + side, (s * .16, .03, -1)); aim('lowerarm_' + side, 'hand_' + side, (s * .1, -.14, -1))
        for f in ('index', 'middle', 'ring', 'pinky'):
            for i, k in ((1, .55), (2, 1), (3, .7)):
                turn(pose[f'{f}_0{i}_{side}'], (0, 1, 0), s * curl * k)
        aim('thigh_' + side, 'calf_' + side, (s * .035, -.005, -1)); aim('calf_' + side, 'foot_' + side, (s * .02, .03, -1))
    bpy.context.view_layer.update()
    # Les pieds restent à plat : la même rotation que la jambe, défaite.
    heads = {n: rig.matrix_world @ pose[b[0]].head for n, b in BONES.items()}
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in meshes:
        select(o)
        if o.data.shape_keys: bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
        for m in list(o.modifiers):
            if m.type in ('MASK', 'ARMATURE'): bpy.ops.object.modifier_apply(modifier=m.name)
            else: o.modifiers.remove(m)
        o.parent = None
    bpy.data.objects.remove(rig)
    data = bpy.data.armatures.new('squelette'); new = bpy.data.objects.new('squelette', data); bpy.context.scene.collection.objects.link(new); select(new); bpy.ops.object.mode_set(mode='EDIT')
    for n, (_, parent, _) in BONES.items():
        b = data.edit_bones.new(n); b.head = heads[n]; b.tail = heads[n] + Vector((0, 0, .08)); b.roll = 0
        if parent: b.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    return new, heads


def merge_weights(o):
    of = {theirs: ours for ours, (_, _, group) in BONES.items() for theirs in group}
    index = {g.index: of.get(g.name) for g in o.vertex_groups}; rows = []
    for v in o.data.vertices:
        w = {}
        for g in v.groups:
            n = index.get(g.group)
            if n and g.weight > .004: w[n] = w.get(n, 0) + g.weight
        top = sorted(w.items(), key=lambda t: -t[1])[:4]; total = sum(t[1] for t in top) or 1
        rows.append([(n, x / total) for n, x in top])
    o.vertex_groups.clear(); groups = {n: o.vertex_groups.new(name=n) for n in BONES}
    for i, row in enumerate(rows):
        for n, x in row: groups[n].add([i], x, 'REPLACE')
    return sum(1 for r in rows if not r)


GREY = .5  # moyenne linéaire des zones teintées dans l'atlas : le jeu divise sa teinte par elle


def pieces(mesh):
    """Morceaux connexes d'un maillage : numéro de morceau par sommet."""
    up = list(range(len(mesh.vertices)))
    def root(i):
        while up[i] != i: up[i] = up[up[i]]; i = up[i]
        return i
    for e in mesh.edges:
        a, b = root(e.vertices[0]), root(e.vertices[1])
        if a != b: up[a] = b
    return np.array([root(i) for i in range(len(up))])


def used(image, mesh, faces):
    """Couleur linéaire moyenne de l'image sous les faces données, et sa luminance."""
    w, h = image.size; px = np.empty(w * h * 4, np.float32); image.pixels.foreach_get(px); px = px.reshape(h, w, 4)
    uv = np.empty(len(mesh.loops) * 2, np.float32); mesh.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    at = np.array([uv[list(mesh.polygons[f].loop_indices)].mean(0) for f in faces]); area = np.array([mesh.polygons[f].area for f in faces])
    c = px[(at[:, 1] % 1 * (h - 1)).astype(int), (at[:, 0] % 1 * (w - 1)).astype(int), :3]
    c = np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    return (c * area[:, None]).sum(0) / area.sum()


def paint(o, p, waist, density):
    """Matière de cuisson d'une pièce : couleur ramenée au gris là où le jeu teinte, relief, rugosité ; région en couleur de sommet."""
    mesh, m = o.data, {} if 'plain' in p else maps(p['kind'], p['name']) if 'color' not in p else {**p, 'color': DATA + p['color']}; part = pieces(mesh); names = {}
    z = np.array([(o.matrix_world @ v.co).z for v in mesh.vertices])
    for r in set(part):  # un ensemble d'une seule pièce se coupe à la ceinture
        q = z[part == r]; names[r] = p['region'] if p['region'] != 'outfit' else 'legs' if p.get('bib') and q.min() < waist - .3 else 'cut' if q.min() < waist - .3 and q.max() > waist + .2 else 'legs' if np.median(q) < waist else 'coat'
    cut = waist + p.get('waist', 0.); kin = {g.index: g.name[:3] for g in o.vertex_groups}; arm = [not v.groups or kin[max(v.groups, key=lambda g: g.weight).group] not in ('arm', 'for', 'han') for v in mesh.vertices]
    face_region = [names[part[f.vertices[0]]] for f in mesh.polygons]; face_region = [r if r != 'cut' else 'legs' if z[list(f.vertices)].mean() < cut and arm[f.vertices[0]] else 'coat' for r, f in zip(face_region, mesh.polygons)]
    colour = mesh.color_attributes.new('region', 'BYTE_COLOR', 'CORNER')
    for f, r in zip(mesh.polygons, face_region):
        for l in f.loop_indices: v = REGION[r] / 8; colour.data[l].color = (v, v, v, 1)
    mesh.materials.clear(); image = picture(m['color']) if m else None
    for i, r in enumerate(sorted(set(face_region))):
        mat = bpy.data.materials.new(o.name + r); mat.use_nodes = True; n, link = mat.node_tree.nodes, mat.node_tree.links; n.clear(); mesh.materials.append(mat)
        out, bsdf, tex, uv = n.new('ShaderNodeOutputMaterial'), n.new('ShaderNodeBsdfPrincipled'), n.new('ShaderNodeTexImage'), n.new('ShaderNodeUVMap')
        uv.uv_map = mesh.uv_layers[0].name; link.new(bsdf.outputs[0], out.inputs[0]); faces = [k for k, q in enumerate(face_region) if q == r]
        if image: tex.image = image; link.new(uv.outputs[0], tex.inputs[0]); last = tex.outputs[0]; mean = used(image, mesh, faces)
        else:  # matière unie : grain, usure et relief calculés
            at, big, fine, mix, bump = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeVectorMath'), n.new('ShaderNodeBump'); g = p.get('grain', 60); big.inputs['Scale'].default_value = 9; big.inputs['Detail'].default_value = 5; fine.inputs['Scale'].default_value = g; fine.inputs['Detail'].default_value = 3
            source = at.outputs['Object']
            if p.get('streak'): run = n.new('ShaderNodeMapping'); run.inputs['Scale'].default_value = (1, .06, 1); link.new(source, run.inputs['Vector']); source = run.outputs[0]  # fil du bois
            for t in (big, fine): link.new(source, t.inputs['Vector'])
            if p.get('weave'): w = n.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = g; w.bands_direction = 'Z'; link.new(at.outputs['Object'], w.inputs['Vector']); fine = w
            add = n.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'; link.new(big.outputs[0], add.inputs[0]); add.inputs[1].default_value = .75; link.new(fine.outputs[1 if p.get('weave') else 0], add.inputs[2]); shade = n.new('ShaderNodeMapRange'); link.new(add.outputs[0], shade.inputs[0]); shade.inputs[1].default_value = .4; shade.inputs[2].default_value = 1.35; shade.inputs[3].default_value = .72; shade.inputs[4].default_value = 1.28
            mix.operation = 'SCALE'; mix.inputs[0].default_value = p['plain']
            if 'worn' in p:  # peinture écaillée : la seconde couleur perce par plaques nettes
                chips, edge, two = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeMapRange'), n.new('ShaderNodeMix'); chips.inputs['Scale'].default_value = 16; chips.inputs['Detail'].default_value = 7; chips.inputs['Roughness'].default_value = .62; at_ = .68 - .36 * p['wear']; edge.inputs[1].default_value = at_; edge.inputs[2].default_value = at_ + .012
                two.data_type = 'RGBA'; link.new(at.outputs['Object'], chips.inputs['Vector']); link.new(chips.outputs[0], edge.inputs[0]); link.new(edge.outputs[0], two.inputs[0]); two.inputs[6].default_value = (*p['plain'], 1); two.inputs[7].default_value = (*p['worn'], 1); link.new(two.outputs[2], mix.inputs[0])
            link.new(shade.outputs[0], mix.inputs['Scale']); last = mix.outputs[0]; mean = np.array(p['plain'], np.float32); bump.inputs['Strength'].default_value = p.get('bump', .2); bump.inputs['Distance'].default_value = .002; link.new(fine.outputs[0], bump.inputs['Height']); link.new(bump.outputs[0], bsdf.inputs['Normal'])
        for k in faces: mesh.polygons[k].material_index = i
        if r in TINTED:
            if r != 'skin':
                bw = n.new('ShaderNodeRGBToBW'); link.new(last, bw.inputs[0]); last = bw.outputs[0]; mean = np.full(3, float(mean @ (.2126, .7152, .0722)))
            gain = n.new('ShaderNodeVectorMath'); gain.operation = 'MULTIPLY'; link.new(last, gain.inputs[0]); gain.inputs[1].default_value = tuple(GREY / np.maximum(mean, .004)); last = gain.outputs[0]
            soft = p.get('contrast', 1)
            if soft != 1:
                g = n.new('ShaderNodeVectorMath'); g.operation = 'MULTIPLY_ADD'; link.new(last, g.inputs[0]); g.inputs[1].default_value = (soft,) * 3; g.inputs[2].default_value = (GREY * (1 - soft),) * 3; last = g.outputs[0]
        mat['colour'] = last.node.name; mat['socket'] = list(last.node.outputs).index(last); mat['eye'] = int(r == 'eye'); mat['rough'] = p.get('rough', .85); mat['metal'] = p.get('metal', 0.)
        if m.get('normal'):
            t, nm = n.new('ShaderNodeTexImage'), n.new('ShaderNodeNormalMap'); t.image = picture(m['normal'], True); nm.uv_map = uv.uv_map; nm.inputs[0].default_value = p.get('relief', 1.); link.new(uv.outputs[0], t.inputs[0]); link.new(t.outputs[0], nm.inputs[1]); link.new(nm.outputs[0], bsdf.inputs['Normal'])
        if m.get('ao'):
            t = n.new('ShaderNodeTexImage'); t.image = picture(m['ao'], True); link.new(uv.outputs[0], t.inputs[0]); mat['ao'] = t.name
    # Une densité de texture égale partout, plus forte sur le visage et les mains.
    uv = np.empty(len(mesh.loops) * 2, np.float32); mesh.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2).copy(); solid, flat = {}, {}
    for f in mesh.polygons:
        r = part[f.vertices[0]]; q = uv[list(f.loop_indices)]; x, y = q[:, 0], q[:, 1]
        solid[r] = solid.get(r, 0) + f.area; flat[r] = flat.get(r, 0) + abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1))) / 2
    for f in mesh.polygons:
        r = part[f.vertices[0]]; k = density(o, p, z[part == r]) * math.sqrt(solid[r] / max(flat[r], 1e-9)); uv[list(f.loop_indices)] *= k
    new = mesh.uv_layers.new(name='atlas', do_init=False); new.data.foreach_set('uv', uv.ravel()); mesh.uv_layers.active = new; new.active_render = True


def bake(o, size, samples):
    scene = bpy.context.scene; scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.render.bake.margin = max(4, size // 128); done = {}
    def run(name, kind, prepare, data):
        image = bpy.data.images.new(name, size, size, alpha=False, float_buffer=False); image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; undo = []
        for mat in o.data.materials:
            n, link = mat.node_tree.nodes, mat.node_tree.links; t = n.new('ShaderNodeTexImage'); t.image = image; n.active = t; out = next(x for x in n if x.type == 'OUTPUT_MATERIAL')
            if prepare:
                e = n.new('ShaderNodeEmission'); s = prepare(mat, n)
                if isinstance(s, tuple): e.inputs[0].default_value = (*s, 1)
                else: link.new(s, e.inputs[0])
                link.new(e.outputs[0], out.inputs[0]); undo.append((mat, e))
        scene.cycles.samples = samples if kind == 'AO' else 1; select(o); bpy.ops.object.bake(type=kind, use_clear=True)
        for mat, e in undo:
            n = mat.node_tree.nodes; mat.node_tree.links.new(next(x for x in n if x.type == 'BSDF_PRINCIPLED').outputs[0], next(x for x in n if x.type == 'OUTPUT_MATERIAL').inputs[0]); n.remove(e)
        px = np.empty(size * size * 4, np.float32); image.pixels.foreach_get(px); done[name] = px.reshape(size, size, 4)[:, :, :3]; done[name + '#'] = image
    run('couleur', 'EMIT', lambda m, n: n[m['colour']].outputs[m['socket']], False)
    run('relief', 'NORMAL', None, True)
    run('ao', 'AO', None, True)
    run('creux', 'EMIT', lambda m, n: n[m['ao']].outputs[0] if 'ao' in m else (1., 1., 1.), True)
    run('oeil', 'EMIT', lambda m, n: (float(m['eye']),) * 3, True)
    run('matiere', 'EMIT', lambda m, n: (0., m['rough'], m['metal']), True)
    return done


def save_image(name, px):
    h, w, c = px.shape; i = bpy.data.images.new(name, w, h, alpha=c == 4); i.colorspace_settings.name = 'sRGB' if name.startswith('couleur') else 'Non-Color'
    full = np.ones((h, w, 4), np.float32); full[:, :, :c] = px; i.pixels.foreach_set(full.ravel()); i.pack(); return i


def finish_material(name, colour, relief=None, orm=None):
    """La matière que glTF comprend."""
    m = bpy.data.materials.new(name); m.use_nodes = True; n, link = m.node_tree.nodes, m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    def tex(i): t = n.new('ShaderNodeTexImage'); t.image = i; return t
    c = tex(colour); link.new(c.outputs[0], b.inputs['Base Color'])
    if orm is None:
        clip = n.new('ShaderNodeMath'); clip.operation = 'GREATER_THAN'; clip.inputs[1].default_value = .42; link.new(c.outputs[1], clip.inputs[0]); link.new(clip.outputs[0], b.inputs['Alpha']); b.inputs['Roughness'].default_value = .62; m.use_backface_culling = False; return m
    m.use_backface_culling = True
    r, nm = tex(relief), n.new('ShaderNodeNormalMap'); link.new(r.outputs[0], nm.inputs[1]); link.new(nm.outputs[0], b.inputs['Normal'])
    o, split = tex(orm), n.new('ShaderNodeSeparateColor'); link.new(o.outputs[0], split.inputs[0]); link.new(split.outputs[1], b.inputs['Roughness']); link.new(split.outputs[2], b.inputs['Metallic'])
    group = bpy.data.node_groups.get('glTF Material Output')
    if not group: group = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree'); group.interface.new_socket('Occlusion', socket_type='NodeSocketFloat')
    g = n.new('ShaderNodeGroup'); g.node_tree = group; link.new(split.outputs[0], g.inputs['Occlusion']); return m


CELLS = {'hair': (0, 0, .75, 1), 'eyebrows': (.75, .5, .25, .25), 'eyelashes': (.75, .75, .25, .25), 'beard': (.75, 0, .25, .5)}
def strands(items, size):
    """Cheveux, sourcils, cils et barbe : une seule image découpée, en gris teintable."""
    sheet = np.zeros((size, size, 4), np.float32); sheet[:, :, :3] = .735
    for o, p in items:
        x, y, w, h = CELLS[p.get('cell', p['kind'])]; i = picture(maps(p['kind'], p['name'])['color']); i = i.copy(); cw, ch = int(w * size), int(h * size); i.scale(cw, ch)
        px = np.empty(cw * ch * 4, np.float32); i.pixels.foreach_get(px); px = px.reshape(ch, cw, 4); a = px[:, :, 3]; lum = px[:, :, :3] @ np.float32((.3, .59, .11)); mean = (lum * a).sum() / max(a.sum(), 1)
        lum = np.clip(.735 + (lum - mean) * p.get('contrast', 1.1), .12, 1); lum = np.where(a > .04, lum, .7); sheet[int(y * size):int(y * size) + ch, int(x * size):int(x * size) + cw] = np.dstack([lum, lum, lum, np.clip(a * p.get('thick', 1.15), 0, 1)])
        uv = o.data.uv_layers[0].data
        for l in uv: l.uv = (x + (l.uv[0] % 1.00001) * w, y + (l.uv[1] % 1.00001) * h)
        o.data.uv_layers[0].name = 'atlas'
        while len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers[-1])
        c = o.data.color_attributes.new('region', 'BYTE_COLOR', 'CORNER')
        for d in c.data: d.color = (REGION['hair'] / 8,) * 3 + (1,)
    return save_image('couleur-poils', sheet)


def join(objects, name):
    select(*objects)
    if len(objects) > 1: bpy.ops.object.join()
    o = objects[0]; o.name = name; o.data.name = name; return o


def build(name, spec, size=1024, hair=512):
    fresh(); base, rig, parts = body(spec); rigged, heads = stand(rig, [o for o, _ in parts], spec.get('curl', .5))
    solid, thin = [], []
    for o, p in parts:
        lost = merge_weights(o)
        if lost: print('  sans os', name, p['name'], lost)
        (thin if p['kind'] in ('hair', 'eyebrows', 'eyelashes') or p.get('cell') else solid).append((o, p))
    for extra in spec.get('model', []):
        import gear
        solid += gear.make(extra, heads, [q for q, _ in solid + ([] if extra in gear.ON_HEAD else thin)] if extra not in gear.ON_HEAD else [q for q, p in solid + thin if p['kind'] in ('skins', 'hair')])
    if 'legs' not in spec.get('bare', []):  # chaussettes et tiges restent sous le pantalon
        import bmesh
        for o, p in solid:
            if 'shoes' in p['name'] or 'boots' in p['name']: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > heads['footL'].z + (.07 if 'boots' in p['name'] else .02)], context='VERTS'); bm.to_mesh(o.data); bm.free()
    base = solid[0][0]; bare = spec.get('bare', []); lowest = heads['pelvis'].z - .02
    names = {g.index: g.name[:3] for g in base.vertex_groups}; hide = {'pel', 'spi'} | ({'leg', 'shi'} if 'legs' not in bare else set()) | ({'foo'} if 'feet' not in bare else set()) | ({'arm'} if 'arms' not in bare else set())
    # La peau cachée par les vêtements ne sort jamais au travers.
    main = [names[max(v.groups, key=lambda g: g.weight).group] if v.groups else '' for v in base.data.vertices]; import bmesh; bm = bmesh.new(); bm.from_mesh(base.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[v for v in bm.verts if main[v.index] in hide], context='VERTS'); bm.to_mesh(base.data); bm.free()
    waist, chin = heads['pelvis'].z + .04, heads['neck'].z
    dense = lambda o, p, z: 2.1 if p['region'] == 'skin' and np.median(z) > chin else 1.35 if p['region'] == 'skin' else 2.4 if p['region'] == 'eye' else p.get('density', 1)
    for o, p in solid: paint(o, p, waist, dense)
    for o, _ in solid:
        while len(o.data.uv_layers) > 2: o.data.uv_layers.remove(next(u for u in list(o.data.uv_layers)[1:] if u.name != 'atlas'))
        o.data.uv_layers[0].name = 'source'
        for m in o.data.materials:
            for n in m.node_tree.nodes:
                if n.type in ('UVMAP', 'NORMAL_MAP'): n.uv_map = 'source'
    whole = join([o for o, _ in solid], 'corps'); whole.data.uv_layers.active = whole.data.uv_layers['atlas']
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=.004, merge_overlap=False); bpy.ops.object.mode_set(mode='OBJECT')
    b = bake(whole, spec.get('size', size), 24); orm = b['matiere'].copy(); orm[:, :, 0] = np.clip(np.maximum(b['ao'][:, :, 0] ** .9 * b['creux'][:, :, 0], b['oeil'][:, :, 0] * .85), 0, 1)
    lum = b['couleur'].mean(2); orm[:, :, 1] = np.clip(orm[:, :, 1] + (.5 - lum) * .12, .2, 1)
    whole.data.materials.clear(); whole.data.materials.append(finish_material('corps', save_image('couleur', b['couleur']), save_image('relief', b['relief']), save_image('matiere-orm', orm)))
    for f in whole.data.polygons: f.material_index = 0
    whole.data.uv_layers.remove(whole.data.uv_layers['source']); made = [whole]
    if thin:
        sheet = strands(thin, hair); poils = join([o for o, _ in thin], 'poils'); poils.data.materials.clear(); poils.data.materials.append(finish_material('poils', sheet))
        for f in poils.data.polygons: f.material_index = 0
        made.append(poils)
    keep = {'atlas'}; count = {}
    for o in list(made):
        target = {'corps': spec.get('faces', 12500 if spec.get('model') else 9000), 'poils': 2600}[o.name]
        select(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT'); n = len(o.data.polygons); source = o
        for level, share in ((0, 1), (1, .3), (2, .09)):
            c = source if level == 0 else source.copy()
            if level: c.data = source.data.copy(); c.name = f'{source.name}_{level}'; bpy.context.scene.collection.objects.link(c); made.append(c)
        for c, share in zip([o] + [x for x in made if x.name.startswith(o.name + '_')], (1, .3, .09)):
            if o.name == 'poils' and share < .1: made.remove(c); bpy.data.objects.remove(c); continue
            ratio = min(1, target * share / n)
            if ratio < 1:
                g = c.vertex_groups.new(name='allege'); top = max(v.co.z for v in c.data.vertices) - .3  # le visage perd moins que les vêtements
                for v in c.data.vertices: g.add([v.index], .45 if v.co.z > top else 1, 'REPLACE')
                d = c.modifiers.new('moins', 'DECIMATE'); d.vertex_group = 'allege'; d.vertex_group_factor = 1; d.ratio = ratio; d.use_collapse_triangulate = True; select(c); bpy.ops.object.modifier_apply(modifier='moins'); c.vertex_groups.remove(c.vertex_groups['allege'])
            count[c.name] = len(c.data.polygons)
    for o in made:
        a = o.modifiers.new('os', 'ARMATURE'); a.object = rigged; o.parent = rigged
        for k in list(o.data.color_attributes):
            if k.name != 'region': o.data.color_attributes.remove(k)
        o.data.color_attributes.active_color_index = 0; o.data.color_attributes.render_color_index = 0
    for o in list(bpy.data.objects):
        if o not in made and o is not rigged: bpy.data.objects.remove(o)
    os.makedirs(OUT, exist_ok=True); path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_image_format='WEBP', export_image_quality=82, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_influence_nb=4, export_skins=True, export_tangents=False, export_yup=True, export_def_bones=False)
    print('CORPS', name, count, os.path.getsize(path) // 1024, 'Ko', flush=True)


if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    for name in sys.argv[3:] or SPECS: build(name, SPECS[name])
