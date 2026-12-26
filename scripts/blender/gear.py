"""Équipement modelé pour les corps de people.py : chaque pièce est moulée sur le corps habillé par lancer de rayons."""
import math
import bmesh, bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

PI = math.pi


class Fit:
    """Le corps habillé, tel que l'équipement le touche."""
    def __init__(self, heads, objects):
        self.heads = heads; trunk = {'pelvis', 'spine', 'upper', 'neck'}; self.surfaces = {}
        for name, keep in (('trunk', trunk), ('head', {'head', 'neck'}), ('all', None)):
            verts, faces = [], []
            for o in objects:
                names = {g.index: g.name for g in o.vertex_groups}; base = len(verts)
                main = [names[max(v.groups, key=lambda g: g.weight).group] if v.groups else '' for v in o.data.vertices]; verts += [o.matrix_world @ v.co for v in o.data.vertices]
                faces += [[base + i for i in f.vertices] for f in o.data.polygons if keep is None or all(main[i] in keep for i in f.vertices)]
            self.surfaces[name] = BVHTree.FromPolygons(verts, faces)
        self.points = [(o.matrix_world @ v.co, {o.vertex_groups[g.group].name: g.weight for g in v.groups}) for o in objects for v in o.data.vertices if v.groups]
        self.tree = KDTree(len(self.points))
        for i, (p, _) in enumerate(self.points): self.tree.insert(p, i)
        self.tree.balance()

    def radius(self, a, z, where='trunk', centre=(0, .0)):
        """Distance de l'axe à la surface, dans la direction a (0 = devant, π/2 = gauche du personnage)."""
        d = Vector((math.sin(a), -math.cos(a), 0)); start = Vector((centre[0], centre[1], z)) + d * .6
        hit = self.surfaces[where].ray_cast(start, -d, .6)
        return .6 - hit[3] if hit[0] else None


def finish(bm, name, bevel=0, solid=0, sub=0, steps=1):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    def mod(kind, **k):
        m = o.modifiers.new(kind, kind)
        for a, b in k.items(): setattr(m, a, b)
        bpy.ops.object.modifier_apply(modifier=kind)
    if solid: mod('SOLIDIFY', thickness=solid, offset=1)
    if bevel: mod('BEVEL', width=bevel, segments=steps, limit_method='ANGLE', angle_limit=.7)
    if sub: mod('SUBSURF', levels=sub, render_levels=sub)
    bpy.ops.object.shade_smooth_by_angle(angle=.7) if hasattr(bpy.ops.object, 'shade_smooth_by_angle') else bpy.ops.object.shade_smooth(); return o


def wrap(fit, z, a, off, thick, rows=9, cols=18, dome=0, corner=0, where='trunk', centre=(0, .0), smooth=3, bevel=.003):
    """Panneau moulé : z = (haut, bas), a = (début, fin) ; `corner` arrondit les coins, `dome` bombe le milieu."""
    grid = [[None] * (cols + 1) for _ in range(rows + 1)]
    for i in range(rows + 1):
        for j in range(cols + 1): grid[i][j] = fit.radius(a[0] + (a[1] - a[0]) * j / cols, z[0] + (z[1] - z[0]) * i / rows, where, centre)
    known = [r for row in grid for r in row if r]; mean = sum(known) / len(known); grid = [[r or mean for r in row] for row in grid]
    for _ in range(smooth):  # un tissu tendu passe au-dessus des creux
        grid = [[max(grid[i][j], sum(grid[max(0, min(rows, i + di))][max(0, min(cols, j + dj))] for di in (-1, 0, 1) for dj in (-1, 0, 1)) / 9) for j in range(cols + 1)] for i in range(rows + 1)]
    bm = bmesh.new(); points = []
    for i in range(rows + 1):
        row = []
        for j in range(cols + 1):
            u, v = j / cols * 2 - 1, i / rows * 2 - 1; cu = u * (1 - corner * max(0, abs(v) - .55) ** 2 * 2.2); cv = v * (1 - corner * max(0, abs(u) - .55) ** 2 * 2.2)
            ang = (a[0] + a[1]) / 2 + (a[1] - a[0]) / 2 * cu; h = (z[0] + z[1]) / 2 + (z[1] - z[0]) / 2 * cv; r = grid[i][j] + off + dome * (1 - u * u) * (1 - v * v)
            row.append(bm.verts.new((centre[0] + math.sin(ang) * r, centre[1] - math.cos(ang) * r, h)))
        points.append(row)
    for i in range(rows):
        for j in range(cols): bm.faces.new((points[i][j], points[i + 1][j], points[i + 1][j + 1], points[i][j + 1]))
    return finish(bm, 'panneau', bevel, thick)


def block(fit, z, a, size, off=0, bevel=.006, where='trunk', centre=(0, .0), tilt=0, taper=0):
    """Boîte arrondie posée sur la surface : poche, chargeur, radio, boucle."""
    r = fit.radius(a, z, where, centre) or .15; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0] * (1 - taper * (v.co.z < 0)), v.co.y * size[2], v.co.z * size[1]))
    bm.transform(Matrix.Translation((centre[0] + math.sin(a) * (r + off + size[2] / 2), centre[1] - math.cos(a) * (r + off + size[2] / 2), z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X'))
    return finish(bm, 'bloc', bevel)


def ribbon(path, width, thick, up=None, bevel=.0015):
    """Sangle le long de points, à plat sur les normales données."""
    bm = bmesh.new(); prev = None
    for i, (p, n) in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)][0] - path[max(i - 1, 0)][0]).normalized(); s = t.cross(n).normalized() * width / 2; row = [bm.verts.new(p - s), bm.verts.new(p + s)]
        if prev: bm.faces.new((prev[0], prev[1], row[1], row[0]))
        prev = row
    return finish(bm, 'sangle', bevel, thick)


def lathe(profile, at, squash=(1, 1.18), segments=36, warp=None, solid=0, bevel=0):
    """Tour : profil (rayon, hauteur) autour d'un axe vertical, écrasé en largeur et profondeur, déformé par `warp`."""
    bm = bmesh.new(); rings = []
    for r, h in profile:
        ring = []
        for k in range(segments):
            a = 2 * PI * k / segments; q = Vector((math.sin(a) * r * squash[0], -math.cos(a) * r * squash[1], h)); q = warp(q, a, r, h) if warp else q; ring.append(bm.verts.new(q + Vector(at)))
        rings.append(ring)
    for A, B in zip(rings, rings[1:]):
        for k in range(segments): bm.faces.new((A[k], A[(k + 1) % segments], B[(k + 1) % segments], B[k]))
    if profile[-1][0] < .012: bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return finish(bm, 'tour', bevel, solid)


def over_shoulder(fit, x, z0, z1, off, steps=18):
    """Trajet d'une bretelle : de la poitrine au dos par l'épaule, au contact."""
    out = []; top = fit.heads['armL'].z + .09
    for i in range(steps + 1):
        a = PI * i / steps; low = z0 if i < steps / 2 else z1; h = low + (top - low) * max(0, math.sin(a)) ** .7; d = Vector((0, -math.cos(a), math.sin(a) * .55)).normalized()
        start = Vector((x, 0, min(h, top - .03))) + d * .5; hit = fit.surfaces['trunk'].ray_cast(start, -d, .5)
        if hit[0]: out.append((hit[0] + hit[1] * off, hit[1]))
    for _ in range(3): out = [out[0]] + [((out[i - 1][0] + out[i][0] * 2 + out[i + 1][0]) / 4, (out[i - 1][1] + out[i][1] + out[i + 1][1]).normalized()) for i in range(1, len(out) - 1)] + [out[-1]]
    return out


def crown(fit, extra=0.):
    """Le crâne (cheveux compris) : centre, demi-largeur, demi-profondeur, sommet."""
    c = fit.heads['head']; tree = fit.surfaces['head']; top = tree.ray_cast(Vector((0, c.y, 3)), Vector((0, 0, -1)))[0].z; z = top - .118
    front = tree.ray_cast(Vector((0, -1, z + .035)), Vector((0, 1, 0)))[0].y; back = tree.ray_cast(Vector((0, 1, z + .035)), Vector((0, -1, 0)))[0].y; side = abs(tree.ray_cast(Vector((1, (front + back) / 2, z + .035)), Vector((-1, 0, 0)))[0].x)
    return Vector((0, (front + back) / 2, z)), side + extra, (back - front) / 2 + extra, top + extra


CLOTH, WEB, HARD, METAL = dict(rough=.92, grain=90, bump=.25), dict(rough=.86, grain=160, bump=.3), dict(rough=.42, grain=14, bump=.02), dict(rough=.36, metal=.9, grain=30, bump=.03)
BLACK, DARK, OLIVE, YELLOW, SILVER, WHITE = (.016, .016, .018), (.035, .034, .032), (.075, .08, .042), (.62, .68, .02), (.62, .64, .66), (.7, .7, .68)


def vest(fit, h):
    """Porte-plaques : deux plaques, ceinture latérale, bretelles, porte-chargeurs, radio, trousse de soin."""
    sh = h['armL'].z; top, low = sh + .0, sh - .36; web = dict(plain=(.5, .5, .5), region='coat2', **WEB); out = []
    out.append((wrap(fit, (top, low), (-.95, .95), .006, .022, dome=.01, corner=.5), web)); out.append((wrap(fit, (top + .03, low), (PI - .95, PI + .95), .006, .022, dome=.006, corner=.5), web))
    for s in (-1, 1):
        out.append((wrap(fit, (low + .16, low + .015), (s * .85, s * (PI - .85)), .005, .01, cols=16, rows=8), web)); out.append((ribbon(over_shoulder(fit, s * .1, top - .05, top - .05, .012), .055, .012), web))
        out.append((block(fit, sh - .1, s * .66, (.055, .11, .03), .03, .008), dict(plain=DARK, **WEB)))
    for i in range(3):
        a = (i - 1) * .4; out.append((block(fit, low + .085, a, (.072, .125, .03), .026, .008), web)); out.append((block(fit, low + .165, a, (.05, .05, .018), .032, .004), dict(plain=BLACK, **HARD))); out.append((block(fit, low + .12, a, (.03, .05, .004), .055, .001), dict(plain=BLACK, **WEB)))
    for k in range(3): out.append((wrap(fit, (top - .035 - k * .036, top - .057 - k * .036), (-.62, .62), .036, .002, rows=2, cols=18, bevel=0), dict(plain=DARK, **WEB)))
    out.append((block(fit, sh - .13, 1.05, (.05, .13, .034), .02, .008), dict(plain=BLACK, **HARD))); out.append((block(fit, low + .09, -1.45, (.1, .11, .045), .012, .014), dict(plain=OLIVE, **CLOTH)))
    return out


def highvis(fit, h):
    """Gilet haute visibilité ouvert devant, bandes réfléchissantes."""
    sh = h['armL'].z; top, low = sh - .06, h['pelvis'].z - .02; y = dict(plain=YELLOW, **CLOTH); r = dict(plain=SILVER, rough=.3, grain=200, bump=.05); out = [(wrap(fit, (top, low), (.09, 2 * PI - .09), .034, .003, rows=12, cols=36, smooth=8, bevel=0), y)]
    for z in (sh - .24, sh - .38): out.append((wrap(fit, (z + .025, z - .025), (.1, 2 * PI - .1), .041, .003, rows=3, cols=36, smooth=8, bevel=0), r))
    for s in (-1, 1): out.append((ribbon(over_shoulder(fit, s * .1, sh - .1, sh - .1, .03), .1, .004), y)); out.append((ribbon(over_shoulder(fit, s * .1, sh - .2, sh - .2, .037), .048, .002), r))
    return out


def belt(fit, h):
    """Ceinturon : étui, menottes, chargeurs, radio."""
    z = h['pelvis'].z + .035; w = dict(plain=BLACK, rough=.5, grain=60, bump=.08); out = [(wrap(fit, (z + .024, z - .024), (-PI, PI), .008, .006, rows=2, cols=32, smooth=2), w), (block(fit, z, 0, (.05, .05, .01), .013, .004), dict(plain=(.5, .5, .5), **METAL))]
    out += [(block(fit, z - .055, -1.62, (.045, .16, .05), .012, .012, taper=.25), w), (block(fit, z + .04, -1.62, (.028, .07, .034), .02, .008), dict(plain=BLACK, **HARD))]
    for a in (.62, .92): out.append((block(fit, z, a, (.04, .085, .028), .012, .006), w))
    for a, s in ((1.5, (.05, .14, .035)), (2.4, (.07, .07, .035)), (-2.4, (.09, .08, .04))): out.append((block(fit, z, a, s, .012, .009), w))
    return out


def hardhat(fit, h):
    c, w, d, top = crown(fit, .012); high = top - c.z + .018; brow = .045
    def shape(q, a, r, k):
        front = max(0, math.cos(a)); ridge = .009 * math.exp(-((q.x / .02) ** 2)) * (k > brow + .02)
        return Vector((q.x, q.y - (.035 * front ** 3 if r > 1.02 else 0), q.z + ridge - (.008 * front if r > 1.02 else 0)))
    profile = [(1.16, brow - .002), (1.15, brow + .006), (1.03, brow + .012)] + [(max(0, math.cos(t)) ** .82, brow + .012 + (high - brow - .012) * math.sin(t)) for t in [i / 14 * PI / 2 for i in range(1, 15)]]
    shell = dict(plain=(.5, .5, .5), region='hat', **HARD); out = [(lathe([(r, z) for r, z in profile], c, (w, d), 40, shape, solid=.003), shell)]
    out.append((lathe([(1.01, brow - .012), (1.03, brow), (1.01, brow + .014)], c, (w, d), 40), dict(plain=BLACK, **WEB))); return out


def helmet(fit, h):
    """Casque balistique : coque haute sur l'oreille, rail, support de lunettes, sangle, casque audio."""
    c, w, d, top = crown(fit, .016); high = top - c.z + .012
    def low(a): f = math.cos(a); s = abs(math.sin(a)) ** 6; return .055 * max(0, f) ** .6 - .045 * max(0, -f) ** .8 - .012 * s
    def shape(q, a, r, k): t = max(0, 1 - k / high); return Vector((q.x, q.y, k + low(a) * t))
    prof = [(1.0, 0.), (1.015, .012)] + [(max(0, math.cos(t)) ** .72 * 1.01, .012 + (high - .012) * math.sin(t)) for t in [i / 16 * PI / 2 for i in range(1, 17)]]; skin = dict(plain=(.5, .5, .5), region='hat', rough=.8, grain=50, bump=.12); black = dict(plain=BLACK, **HARD)
    out = [(lathe(prof, c, (w, d), 40, shape, solid=.007), skin)]
    for s in (-1, 1):
        for i in range(5): pass
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * .01, v.co.y * .13, v.co.z * .022))) for v in bm.verts]; bm.transform(Matrix.Translation((s * (w + .009), c.y + .01, c.z + .045)) @ Matrix.Rotation(-.16, 4, 'X')); out.append((finish(bm, 'rail', .003), black))
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * .035, v.co.y * .062, v.co.z * .078))) for v in bm.verts]; bm.transform(Matrix.Translation((s * (w - .001), c.y + .012, c.z - .03))); out.append((finish(bm, 'ecouteur', .014), dict(plain=DARK, **HARD)))
        pts = [Vector((s * w * .97, c.y - .02, c.z + .01)), Vector((s * w * .82, c.y - .05, c.z - .06)), Vector((s * w * .4, c.y - .062, c.z - .112)), Vector((0, c.y - .068, c.z - .122))]; out.append((ribbon([(p, Vector((s * .8, -.3, -.4))) for p in pts], .014, .003), dict(plain=BLACK, **WEB)))
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * .04, v.co.y * .014, v.co.z * .05))) for v in bm.verts]; bm.transform(Matrix.Translation((0, c.y - d * .93 - .008, c.z + .105)) @ Matrix.Rotation(.42, 4, 'X')); out.append((finish(bm, 'support', .004), black))
    return out


def badge(at):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * .034 * (1 if v.co.z > 0 else .6), v.co.y * .006, v.co.z * .04))) for v in bm.verts]; bm.transform(Matrix.Translation(at) @ Matrix.Rotation(-.5, 4, 'X')); return finish(bm, 'insigne', .003)


def straw(fit, h):
    """Chapeau de paille à large bord ondulé."""
    c, w, d, top = crown(fit, .008); high = top - c.z + .03
    def shape(q, a, r, k): lift = (r - 1) * (.03 * math.cos(2 * a) + .012 * math.sin(3 * a)) if r > 1 else 0; dent = -.016 * math.exp(-((q.x / .025) ** 2)) * (k > high - .02); return Vector((q.x, q.y, q.z + lift + dent))
    prof = [(1.95, .046), (1.92, .05), (1.6, .058), (1.3, .06), (1.05, .062), (1.0, .075), (.97, high * .72), (.9, high * .92), (.72, high), (.4, high - .002), (.01, high - .004)]
    return [(lathe(prof, c, (w, d), 40, shape, solid=.003), dict(plain=(.5, .5, .5), region='hat', rough=.9, grain=240, bump=.5, weave=1)), (lathe([(1.012, .064), (1.02, .07), (1.0, .094), (.99, .096)], c, (w, d), 32), dict(plain=(.05, .03, .02), **CLOTH))]


def cap(fit, h, flat=False):
    """Casquette à visière ; `flat` : casquette d'uniforme à plateau."""
    c, w, d, top = crown(fit, .007); high = top - c.z + (.014 if flat else .008); fab = dict(plain=(.5, .5, .5), region='hat', **CLOTH); out = []
    dome = [(1.0, .04), (1.0, .062)] + ([(1.02, .078), (1.2, high - .026), (1.24, high - .014), (1.2, high - .004), (.8, high), (.01, high)] if flat else [(max(0, math.cos(t)) ** .75, .062 + (high - .062) * math.sin(t)) for t in [i / 12 * PI / 2 for i in range(1, 13)]])
    out.append((lathe(dome, c, (w, d), 56, solid=.003), fab)); bm = bmesh.new(); rows = []
    for i in range(7):
        t = i / 6; row = []
        for j in range(25):
            a = (j / 24 * 2 - 1) * 1.05; reach = 1 + t * (.62 if not flat else .5) * max(0, math.cos(a * .95)) ** .8 / 1; q = Vector((math.sin(a) * w * (1 + (reach - 1) * .55), c.y - math.cos(a) * d * reach, c.z + .046 - t * (.022 if not flat else .04) - .035 * (abs(math.sin(a)) ** 2) * t)); row.append(bm.verts.new(q))
        rows.append(row)
    for A, B in zip(rows, rows[1:]):
        for j in range(24): bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
    out.append((finish(bm, 'visiere', .001, .004), dict(plain=BLACK, rough=.16, grain=5, bump=.01) if flat else fab))
    if flat: out.append((lathe([(1.012, .042), (1.018, .05), (1.012, .07)], c, (w, d), 32), dict(plain=BLACK, **CLOTH))); out.append((badge(Vector((0, c.y - d * 1.13, c.z + .092))), dict(plain=(.75, .7, .5), **METAL)))
    else:
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=.007); bm.transform(Matrix.Translation((0, c.y, c.z + high + .002))); out.append((finish(bm, 'bouton'), fab))
    return out


def pack(fit, h, big=False):
    """Sac à dos : corps, rabat, poche, bretelles, matelas."""
    z = h['armL'].z - .17; tall, deep = (.46, .2) if big else (.36, .15); cloth = dict(plain=(.12, .1, .06) if big else (.06, .07, .08), **CLOTH); out = [(block(fit, z, PI, (.3, tall, deep), .012, .045, taper=-.06), cloth), (block(fit, z + tall / 2 - .02, PI, (.31, .09, deep + .02), .014, .03), cloth), (block(fit, z - .06, PI, (.22, .19, .05), .012 + deep, .02), cloth)]
    for s in (-1, 1): out.append((ribbon(over_shoulder(fit, s * .11, h['armL'].z - .3, z + .05, .01), .05, .012), cloth)); out.append((block(fit, z + .04, PI + s * .3, (.022, .3, .006), .016 + deep, .002), dict(plain=BLACK, **WEB)))
    if big: bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=.07, radius2=.07, depth=.42); r = fit.radius(PI, z) or .13; bm.transform(Matrix.Translation((0, r + .1, z + tall / 2 + .07)) @ Matrix.Rotation(PI / 2, 4, 'Y')); out.append((finish(bm, 'couverture', .012), dict(plain=OLIVE, **CLOTH)))
    return out


def balaclava(fit, h):
    """Cagoule : le crâne et le cou, ouverts aux yeux."""
    c, w, d, top = crown(fit, .003); out = []; z0, z1 = c.z + .055, c.z - .15
    out.append((wrap(fit, (c.z - .022, z1), (-PI, PI), .004, .002, rows=10, cols=32, where='head', centre=(0, c.y), smooth=1, bevel=0), dict(plain=BLACK, **CLOTH))); prof = [(1.0, .03), (1.0, .05)] + [(max(0, math.cos(t)) ** .75, .05 + (top - c.z - .05) * math.sin(t)) for t in [i / 12 * PI / 2 for i in range(1, 13)]]
    out.append((lathe(prof, c, (w, d), 56, solid=.002), dict(plain=BLACK, **CLOTH))); out.append((wrap(fit, (z0, c.z - .03), (.85, 2 * PI - .85), .004, .002, rows=8, cols=26, where='head', centre=(0, c.y), smooth=1, bevel=0), dict(plain=BLACK, **CLOTH))); return out


def apron(fit, h):
    """Tablier : bavette et jupe, cordons."""
    z = h['spine'].z; c = dict(plain=(.5, .5, .5), region='hat', **CLOTH); return [(wrap(fit, (h['armL'].z - .1, z), (-.62, .62), .008, .003, corner=.2, smooth=5, bevel=0), c), (wrap(fit, (z + .01, h['pelvis'].z - .13), (-1.25, 1.25), .012, .003, smooth=6, cols=36, bevel=0), c)]


KIT = {'gilet-plaques': vest, 'haute-visibilite': highvis, 'ceinturon': belt, 'casque-chantier': hardhat, 'casque-balistique': helmet, 'paille': straw, 'casquette': cap, 'casquette-plate': lambda f, h: cap(f, h, True), 'sac': pack, 'grand-sac': lambda f, h: pack(f, h, True), 'cagoule': balaclava, 'tablier': apron}
ON_HEAD = {'casque-chantier', 'casque-balistique', 'paille', 'casquette', 'casquette-plate'}


def make(name, heads, dressed):
    """Les pièces d'un équipement : [(objet, matière)], prêtes pour people.paint, poids compris."""
    fit = Fit(heads, dressed); out = []
    for o, p in KIT[name](fit, heads):
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply()
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.1, island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
        for v in o.data.vertices:
            near = {'head': 1.} if name in ON_HEAD else {}
            if not near:
                for _, i, dist in fit.tree.find_n(o.matrix_world @ v.co, 6):
                    for g, w in fit.points[i][1].items():
                        if name != 'cagoule' and g[:3] in ('arm', 'for', 'han', 'leg', 'shi', 'foo') and name != 'tablier': g = 'upper' if g[:3] in ('arm', 'for', 'han') else 'pelvis'
                        near[g] = near.get(g, 0) + w / (dist + .004)
            top = sorted(near.items(), key=lambda t: -t[1])[:4]; total = sum(t[1] for t in top)
            for g, w in top: (o.vertex_groups.get(g) or o.vertex_groups.new(name=g)).add([v.index], w / total, 'REPLACE')
        out.append((o, {'kind': 'model', 'name': name, 'region': 'gear', **p}))
    return out
