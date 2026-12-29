"""Outils du décor de The Isles : volumes chanfreinés, coques galbées, roues, tubes et rochers, en mètres.

Repère du jeu : x à droite, y en haut, z vers l'avant, origine au sol au milieu de l'objet."""
import math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector, noise
import people as P
import gear as G
from levels import levels

PI = math.pi
AXES = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # jeu (x, y, z) -> Blender (x, -z, y)
def m(rgb, rough=.6, metal=0., grain=40, bump=.05, tint=False, **k): return dict(plain=rgb, rough=rough, metal=metal, grain=grain, bump=bump, region='coat' if tint else 'gear', **k)
def rust(rgb, wear=.35, **k): return m(rgb, worn=(.11, .04, .015), wear=wear, **k)
HALF = (.5, .5, .5)
PAINT, MATTE = m(HALF, .3, .1, 30, .0, True, contrast=.2), m(HALF, .6, 0, 60, .08, True, contrast=.6)
RUBBER, PLASTIC, GLASS, CHROME = m((.012, .012, .013), .82, 0, 140, .12), m((.02, .021, .023), .55, 0, 200, .1), m((.012, .017, .021), .06, .3, 5, 0), m((.55, .56, .57), .22, .6, 40, .01)
STEEL, ALU, LAMP, RED, AMBER = m((.07, .075, .08), .42, .4, 50, .05), m((.42, .43, .44), .35, .5, 60, .03), m((.8, .82, .85), .1, .1, 5, 0), m((.35, .008, .006), .15, 0, 5, 0), m((.6, .16, .01), .18, 0, 5, 0)
WOOD, WOOD_DARK, STONE, CONCRETE = m((.2, .105, .048), .7, 0, 60, .25, streak=1), m((.075, .036, .016), .62, 0, 60, .25, streak=1), m((.29, .275, .245), .85, 0, 22, .5), m((.34, .325, .3), .88, 0, 45, .25)
WHITE, BLACK, FABRIC = m((.72, .71, .68), .5, 0, 50, .04), m((.012, .012, .014), .5, 0, 60, .05), m(HALF, .92, 0, 320, .35, True)


def curve(points):
    """Courbe monotone (Fritsch-Carlson) par des points (z, valeur)."""
    p = sorted(points); x, y = np.array([a for a, _ in p], float), np.array([b for _, b in p], float); h, d = np.diff(x), np.diff(y) / np.diff(x); t = np.zeros(len(x))
    for i in range(1, len(x) - 1): t[i] = 0 if d[i - 1] * d[i] <= 0 else 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])
    t[0], t[-1] = d[0], d[-1]
    def at(q):
        if q <= x[0]: return float(y[0])
        if q >= x[-1]: return float(y[-1])
        i = int(np.searchsorted(x, q) - 1); s = (q - x[i]) / h[i]
        return float((1 + 2 * s) * (1 - s) ** 2 * y[i] + s * (1 - s) ** 2 * h[i] * t[i] + s * s * (3 - 2 * s) * y[i + 1] + s * s * (s - 1) * h[i] * t[i + 1])
    return at


class Kit:
    """Un objet du décor. `add` pose une pièce ; `twins` en pose des copies qui partagent la même texture."""
    def __init__(self, dense=1.): self.parts, self.dense = [], dense
    def add(self, bm, mat, bevel=.004, twins=(), steps=1, dense=1., turned=False):
        if not turned: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.transform(AXES); self.parts.append((G.finish(bm, 'piece', bevel, steps=steps), mat, [AXES @ t @ AXES.inverted() for t in twins], dense)); return self
    @staticmethod
    def place(at, turn=(0, 0, 0)): return Matrix.Translation(at) @ Matrix.Rotation(turn[1], 4, 'Y') @ Matrix.Rotation(turn[0], 4, 'X') @ Matrix.Rotation(turn[2], 4, 'Z')
    @staticmethod
    def mirror(axis=(-1, 1, 1)): return Matrix.Diagonal((*axis, 1))
    def box(self, size, at=(0, 0, 0), mat=PAINT, bevel=.006, turn=(0, 0, 0), taper=(1, 1), twins=(), steps=1, dense=1.):
        """Boîte posée sur `at` ; `taper` resserre le haut (x, z)."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: up = v.co.y > 0; v.co = Vector((v.co.x * size[0] * (taper[0] if up else 1), (v.co.y + .5) * size[1], v.co.z * size[2] * (taper[1] if up else 1)))
        bm.transform(self.place(at, turn)); return self.add(bm, mat, min(bevel, min(size) * .32), twins, steps, dense)
    def rod(self, a, b, r, mat=STEEL, n=12, r1=None, bevel=.002, twins=(), cap=True):
        a, b = Vector(a), Vector(b); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=cap, segments=n, radius1=r, radius2=r if r1 is None else r1, depth=(b - a).length)
        bm.transform(Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()); return self.add(bm, mat, min(bevel, r * .3), twins)
    def tube(self, path, r, mat=STEEL, n=8, twins=(), closed=False, squash=1.):
        """Tube le long d'un chemin ; les coudes gardent leur section."""
        p = [Vector(q) for q in path]; bm = bmesh.new(); rings, side = [], None
        for i, q in enumerate(p):
            a, b = p[i - 1] if i or closed else q, p[(i + 1) % len(p)] if i < len(p) - 1 or closed else q; t = (b - a).normalized()
            side = (side - t * side.dot(t)).normalized() if side else t.orthogonal().normalized(); up = t.cross(side); rings.append([bm.verts.new(q + (side * math.cos(2 * PI * k / n) + up * math.sin(2 * PI * k / n) * squash) * r) for k in range(n)])
        for A, B in list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else []):
            for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
        if not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
        return self.add(bm, mat, 0, twins)
    def lathe(self, profile, at=(0, 0, 0), mat=PAINT, n=24, turn=(0, 0, 0), bevel=.003, twins=(), warp=None, dense=1., cap=True):
        """Tour : profil (rayon, hauteur)."""
        bm = bmesh.new(); rings = []
        for r, y in profile: rings.append([bm.verts.new((math.cos(2 * PI * k / n) * r * (warp(2 * PI * k / n, y) if warp else 1), y, math.sin(2 * PI * k / n) * r * (warp(2 * PI * k / n, y) if warp else 1))) for k in range(n)] if r > 1e-5 else [bm.verts.new((0, y, 0))])
        for A, B in zip(rings, rings[1:]):
            for k in range(n):
                q = [A[k % len(A)], A[(k + 1) % len(A)], B[(k + 1) % len(B)], B[k % len(B)]]; q = [v for i, v in enumerate(q) if v not in q[:i]]
                if len(q) > 2: bm.faces.new(q)
        for A in (rings[0], rings[-1]):
            if cap and len(A) > 2: bm.faces.new(A)
        bm.transform(self.place(at, turn)); return self.add(bm, mat, bevel, twins, dense=dense)
    def plate(self, outline, thick, mat=PAINT, at=(0, 0, 0), turn=(0, 0, 0), bevel=.004, twins=(), plane='zy'):
        """Profil épaissi : plan `zy` (de côté), `xy` (de face) ou `xz` (de dessus)."""
        bm = bmesh.new(); put = {'zy': lambda a, b, t: (t, b, a), 'xy': lambda a, b, t: (a, b, t), 'xz': lambda a, b, t: (a, t, b)}[plane]
        low, high = [bm.verts.new(put(a, b, -thick / 2)) for a, b in outline], [bm.verts.new(put(a, b, thick / 2)) for a, b in outline]; n = len(low); bm.faces.new(low); bm.faces.new(high[::-1])
        for i in range(n): bm.faces.new((low[i], high[i], high[(i + 1) % n], low[(i + 1) % n]))
        bm.transform(self.place(at, turn)); return self.add(bm, mat, bevel, twins)
    def grid(self, fn, nu, nv, mat=PAINT, thick=0., twins=(), wrap_u=False, dense=1.):
        """Surface `fn(u, v)` ; `thick` lui donne un dos."""
        bm = bmesh.new(); g = [[bm.verts.new(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu if wrap_u else nu + 1)]
        for i in range(nu):
            for j in range(nv): bm.faces.new((g[i][j], g[(i + 1) % len(g)][j], g[(i + 1) % len(g)][j + 1], g[i][j + 1]))
        if thick: bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thick)
        return self.add(bm, mat, 0, twins, dense=dense)
    def rock(self, size, at=(0, 0, 0), mat=STONE, seed=0, rough=.24, cuts=3, flat=.0, turn=(0, 0, 0), twins=()):
        """Rocher : boule taillée par du bruit et des plans francs, enfoncée de `flat`."""
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=cuts, radius=1); s = Vector((seed * 7.3 + 1.1, seed * 3.7, seed * 1.9)); planes = [(Vector((noise.noise(s * (i + 2)), noise.noise(s * (i + 3.3)) + .15, noise.noise(s * (i + 4.7)))).normalized(), .72 + .2 * abs(noise.noise(s * (i + 9)))) for i in range(9)]
        for v in bm.verts:
            c = v.co.copy(); c *= 1 + rough * (noise.noise(c * 1.3 + s) + .5 * noise.noise(c * 3.1 + s) + .22 * noise.noise(c * 7 + s))
            for n, d in planes:
                over = c.dot(n) - d
                if over > 0: c -= n * over * .85
            v.co = c
        lo, hi = [Vector([f(v.co[k] for v in bm.verts) for k in range(3)]) for f in (min, max)]
        for v in bm.verts: v.co = Vector([((v.co[k] - lo[k]) / (hi[k] - lo[k]) - (.5 if k != 1 else flat)) * size[k] for k in range(3)])
        bm.transform(self.place(at, turn)); return self.add(bm, mat, 0, twins)
    def tuft(self, at, mat, seed=0, count=40, h=.3, spread=.16):
        """Touffe d'herbe : lames courbées parties d'un même pied."""
        rnd = np.random.default_rng(seed + 3); bm = bmesh.new(); up = []
        for i in range(count):
            a, r, l, lean = rnd.uniform(0, 2 * PI), spread * math.sqrt(rnd.random()), h * rnd.uniform(.5, 1.15), rnd.uniform(.15, .75); d, s = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a))) * .011; p = Vector(at) + d * r
            v = [bm.verts.new(q) for q in (p - s, p + s, p + d * lean * l * .4 + Vector((0, l * .6, 0)) + s * .8, p + d * lean * l * .4 + Vector((0, l * .6, 0)) - s * .8, p + d * lean * l + Vector((0, l, 0)))]; bm.faces.new((v[0], v[1], v[2], v[3])); bm.faces.new((v[3], v[2], v[4])); up += [AXES.to_3x3() @ (d * .5 + Vector((0, 1, 0))).normalized()] * 5
        bm.transform(AXES); me = bpy.data.meshes.new('herbe'); bm.to_mesh(me); bm.free(); me.normals_split_custom_set_from_vertices(up); o = bpy.data.objects.new('herbe', me); bpy.context.scene.collection.objects.link(o); o['leaves'] = 1; self.parts.append((o, mat, [], .6)); return self
    def foliage(self, size, at, mat, seed=0, count=90, leaf=.16, core=True):
        """Buisson : un cœur sombre et des feuilles pliées tournées vers l'extérieur."""
        s = Vector((seed * 5.1 + .7, seed * 2.3, seed * 4.9)); rnd = np.random.default_rng(seed + 11); half = Vector((size[0] / 2, size[1] / 2, size[2] / 2)); c = Vector(at) + Vector((0, half.y, 0))
        if core: self.rock(tuple(q * .86 for q in size), (at[0], at[1] + size[1] * .07, at[2]), {**mat, 'plain': tuple(q * .45 for q in mat['plain'])}, seed, .35, 2)
        bm = bmesh.new(); outward = []; count *= 2; leaf *= .82
        for i in range(count):
            t, f = (i + .5) / count, i * 2.39996; y = 1 - 2 * t; r = math.sqrt(max(0, 1 - y * y)); d = Vector((r * math.cos(f), y, r * math.sin(f))); d += Vector(rnd.normal(0, .16, 3)); d.normalize(); k = .86 + .22 * noise.noise(d * 2 + s)
            p = c + Vector((d.x * half.x, d.y * half.y, d.z * half.z)) * k; q = (d + Vector(rnd.normal(0, .45, 3))).to_track_quat('Z', 'Y').to_matrix(); l = leaf * rnd.uniform(.7, 1.25); w = l * .5
            v = [bm.verts.new(p + q @ Vector(a)) for a in ((0, -l * .5, 0), (w * .5, 0, l * .14), (0, l * .55, -l * .05), (-w * .5, 0, l * .14))]; outward += [AXES.to_3x3() @ d] * 4
            bm.faces.new((v[0], v[1], v[2])); bm.faces.new((v[0], v[2], v[3]))
        # Normales de la couronne entière : la lumière glisse sur le volume, pas sur chaque feuille.
        for f in bm.faces: f.smooth = True
        bm.transform(AXES); me = bpy.data.meshes.new('feuilles'); bm.to_mesh(me); bm.free(); me.normals_split_custom_set_from_vertices(outward); o = bpy.data.objects.new('feuilles', me); bpy.context.scene.collection.objects.link(o); o['leaves'] = 1; self.parts.append((o, mat, [], .6)); return self


def wheel(k, r, w, at, twins, style='car', rim=ALU):
    """Roue complète : pneu à flancs arrondis et sculptures, jante, moyeu. `at` : centre de la roue droite, axe x."""
    q = r * {'car': .66, 'truck': .56, 'spoke': .9, 'farm': .58}[style]; h = w / 2; turn = (0, 0, -PI / 2); n = 28
    k.lathe([(q, -h * .72), (q * 1.04, -h * .95), (r * .9, -h), (r * .975, -h * .82), (r, -h * .5), (r, h * .5), (r * .975, h * .82), (r * .9, h), (q * 1.04, h * .95), (q, h * .72)], at, RUBBER, n, turn, .0, twins, cap=False)
    if style == 'farm':
        for i in range(16):
            a = 2 * PI * i / 16
            for s in (-1, 1): b = a + (s > 0) * PI / 16; k.box((w * .5, r * .07, r * .11), (at[0] + s * w * .24, at[1] + math.cos(b) * r * .99, at[2] + math.sin(b) * r * .99), RUBBER, .004, (b, s * .5, 0), twins=twins)
    x = at[0] + h * .55
    if style == 'car':
        k.lathe([(q, -h * .6), (q * .93, h * .55), (q * .98, h * .78), (q, h * .7)], at, rim, n, turn, 0, twins, cap=False); k.lathe([(0, 0), (q * .92, 0)], (at[0] + h * .1, at[1], at[2]), BLACK, n, turn, 0, twins)
        for i in range(5):
            a = 2 * PI * i / 5 + .3; d = Vector((0, math.cos(a), math.sin(a)))
            for s in (-.13, .13): e = Vector((0, math.cos(a + s), math.sin(a + s))); k.rod((x - .01, at[1] + d.y * q * .16, at[2] + d.z * q * .16), (x + .004, at[1] + e.y * q * .95, at[2] + e.z * q * .95), q * .085, rim, 5, q * .06, 0, twins)
        k.lathe([(q * .22, -.02), (q * .22, .012), (q * .14, .02), (0, .02)], (x, at[1], at[2]), rim, 14, turn, 0, twins)
    elif style in ('truck', 'farm'):
        k.lathe([(q, h * .7), (q * .9, h * .62), (q * .82, h * .1), (q * .5, h * .02), (q * .42, h * .55), (0, h * .58)], at, rim, n, turn, 0, twins, cap=False)
        for i in range(8): a = 2 * PI * i / 8; k.rod((at[0] + h * .05, at[1] + math.cos(a) * q * .66, at[2] + math.sin(a) * q * .66), (at[0] + h * .05 + .03, at[1] + math.cos(a) * q * .66, at[2] + math.sin(a) * q * .66), q * .06, STEEL, 6, None, 0, twins)
    else:
        k.lathe([(q, -h * .7), (q * .96, 0), (q, h * .7)], at, rim, n, turn, 0, twins, cap=False); k.rod((at[0] - .035, at[1], at[2]), (at[0] + .035, at[1], at[2]), .02, STEEL, 8, None, 0, twins)
        for i in range(12): a = 2 * PI * i / 12; k.rod((at[0] + (.02 if i % 2 else -.02), at[1], at[2]), (at[0], at[1] + math.cos(a) * q, at[2] + math.sin(a) * q), .0022, CHROME, 3, None, 0, twins, False)


class Shell:
    """Carrosserie : une coque lissée par des courbes le long du véhicule, vitres et passages de roue découpés."""
    def __init__(self, length, width, top, belt, plan=None, sill=None, lean=.32, crown=.03, cowl=None, roof=None, back=None, rear=None, pillars=(), side=None, corner=.055, windows=.055):
        L = length / 2; self.L = L; self.w = curve([(z, w * width / 2) for z, w in plan or [(-L, .84), (-L + .06, .92), (-L + .3, .985), (0, 1), (L - .6, .985), (L - .2, .92), (L - .05, .84), (L, .76)]]); self.top, self.belt = curve(top), curve(belt)
        self.sill = curve(sill or [(-L, .34), (-L + .25, .24), (-L + .6, .2), (L - .6, .2), (L - .2, .22), (L, .28)]); self.lean, self.crown, self.corner = lean, crown, corner
        self.cowl, self.roof, self.back, self.rear, self.pillars, self.side, self.windows = cowl, roof, back, rear, pillars, side or ((rear or -L, cowl) if cowl else (0, 0)), windows
    def bulge(self, z, y):
        a, b = self.sill(z), self.belt(z); s = min(1, max(0, (y - a) / max(.01, b - a))); return self.w(z) * (1 - .055 * abs(s - .5) ** 2 * 4 * (1 if s < .5 else .7) - .0)
    def ring(self, z):
        a, b, t = self.sill(z), self.belt(z), max(self.top(z), self.belt(z) + .012); w = self.bulge(z, b); h = t - b; soft = min(1, h / .25); xr, yr = max(.05, w - .012 - .03 * (1 - soft) - self.lean * h), b + h * (.5 + .42 * soft)
        p = [(0, a), (self.bulge(z, a) * .5, a), (self.bulge(z, a) - .05, a)] + [(self.bulge(z, a + (b - a) * s), a + (b - a) * s) for s in (.06, .15, .28, .42, .56, .7, .84, .95)] + [(w - .003, b)]
        self.j0 = len(p) - 1; p += [(w - .012 + (xr - w + .012) * s, b + (yr - b) * s) for s in (.06, .25, .5, .75, .94)]; self.j1 = len(p) - 1
        x0, x1 = p[-1][0], max(0, xr - self.corner * soft - .03); yt = t - self.crown * min(1, h / .12) * (x1 / max(w, .1)) ** 2
        for s in (.3, .6, .88): p.append(((1 - s) ** 2 * x0 + 2 * s * (1 - s) * xr + s * s * x1, (1 - s) ** 2 * p[self.j1][1] + 2 * s * (1 - s) * yt + s * s * yt))
        self.j2 = len(p) - 1; x2 = p[-1][0]; p += [(x2 * (1 - s), t - self.crown * min(1, h / .12) * (x2 * (1 - s) / max(w, .1)) ** 2) for s in (.15, .4, .7, 1)]; return p
    def build(self, k, paint=PAINT, glass=GLASS, arches=(), thick=.016):
        lim = [q for q in (self.cowl, self.roof, self.back, self.rear, *self.side) if q is not None] + [q + s for q in self.pillars for s in (-.045, .045)]
        zs = sorted({round(float(q), 4) for q in [*np.linspace(-self.L, self.L, 46), -self.L + .02, self.L - .02, *lim]}); keep = [zs[0]]
        for q in zs[1:]:
            if q - keep[-1] > .028 or q in [round(l, 4) for l in lim]: keep.append(q)
        zs = keep; rings = [self.ring(z) for z in zs]; n = len(rings[0]); body, panes = bmesh.new(), bmesh.new()
        def verts(bm, inset=0.): return [[[bm.verts.new((s * max(0, x - inset * (j > 2)), y - (inset if j >= self.j2 else 0), z)) for s in (1, -1)] for j, (x, y) in enumerate(r)] for r, z in zip(rings, zs)]
        A, B = verts(body), verts(panes, .012)
        def pane(z, j):
            if self.j0 + 1 <= j < self.j1 - 0 and self.side[0] < z < self.side[1] and not any(abs(z - q) < .044 for q in self.pillars):
                return self.top(z) - self.belt(z) > self.windows * 2.2
            if j >= self.j2: return (self.cowl is not None and self.roof < z < self.cowl) or (self.back is not None and self.rear < z < self.back)
            return False
        for i in range(len(zs) - 1):
            for j in range(n - 1):
                for s in (0, 1):
                    glassy = pane((zs[i] + zs[i + 1]) / 2, j); g, bm = (B, panes) if glassy else (A, body); q = [g[i][j][s], g[i + 1][j][s], g[i + 1][j + 1][s], g[i][j + 1][s]]; bm.faces.new(q if s else q[::-1])
        for e, flip in ((0, False), (-1, True)):
            f = [A[e][j][0] for j in range(n)] + [A[e][j][1] for j in range(n - 2, 0, -1)]
            f = [v for i, v in enumerate(f)]; body.faces.new(f if flip else f[::-1])
        for bm in (body, panes): bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if panes.faces: k.add(panes, glass, 0)
        else: panes.free()
        k.add(body, paint, 0); o = k.parts[-1][0]; G.P.select(o) if hasattr(G, 'P') else P.select(o); mod = o.modifiers.new('ep', 'SOLIDIFY'); mod.thickness = thick; mod.offset = -1; bpy.ops.object.modifier_apply(modifier='ep')
        for z, y, r in arches:
            bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=r, depth=6, location=(0, -z, y), rotation=(0, PI / 2, 0)); c = bpy.context.object; P.select(o); mod = o.modifiers.new('arche', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'; mod.object = c; bpy.ops.object.modifier_apply(modifier='arche'); bpy.data.objects.remove(c)
        P.select(o); bpy.ops.object.shade_smooth_by_angle(angle=.6); return self
    def liners(self, k, arches, width):
        """Fond sombre des passages de roue et liseré de l'arche."""
        for z, y, r in arches:
            half = self.bulge(z, y); k.grid(lambda u, v: ((half - .03) - v * width, y + math.sin(PI * (1.12 - 1.24 * u)) * (r + .004), z + math.cos(PI * (1.12 - 1.24 * u)) * (r + .004)), 18, 1, BLACK, 0, (Kit.mirror(),)); k.box((.02, r * 1.3, r * 2), (half - width - .02, y - r * .35, z), BLACK, 0, twins=(Kit.mirror(),))
            k.tube([(self.bulge(z + math.cos(a) * r, y + math.sin(a) * r) + .001, y + math.sin(a) * r, z + math.cos(a) * r) for a in np.linspace(-.12, PI + .12, 22) if y + math.sin(a) * r > self.sill(z) + .01], .011, PLASTIC, 5, (Kit.mirror(),))
    def line(self, k, points, r=.0035, mat=BLACK, lift=.0):
        """Trait posé sur le flanc : joint de porte, baguette."""
        p = [Vector(q) for q in points]; path = []
        for a, b in zip(p, p[1:]):
            c = max(2, int((b - a).length / .06))
            for i in range(c): path.append(a.lerp(b, i / c))
        k.tube([(self.at(q.x, q.y) + lift, q.y, q.x) for q in [*path, p[-1]]], r, mat, 4, (Kit.mirror(),))
    def optic(self, k, y0, y1, back, inward, mat, face=1, rim=.014):
        """Optique moulée sur l'angle de la coque : du flanc (`back` derrière l'extrémité) jusque sur la face (`inward`)."""
        e = face * self.L
        def patch(a, b, c, d, lift):
            total = c + d
            def fn(u, v):
                q = u * total; y = a + (b - a) * v
                if q <= c: z = e - face * (c - q); return (self.at(z, y) + lift, y, z + face * lift * (1 if q > c * .7 else .3))
                return (self.at(e, y) - (q - c) + lift * .5, y - .012 * (q - c), e + face * lift)
            return fn
        k.grid(patch(y0 - rim, y1 + rim, back + rim, inward + rim, .005), 18, 5, BLACK, 0, (Kit.mirror(),)).grid(patch(y0, y1, back, inward, .012), 18, 5, mat, 0, (Kit.mirror(),))
    def at(self, z, y):
        """Demi-largeur de la coque à cette hauteur."""
        r = self.ring(z)[2:self.j2 + 1]
        for (x0, y0), (x1, y1) in zip(r, r[1:]):
            if y0 <= y <= y1: return x0 + (x1 - x0) * (y - y0) / max(1e-6, y1 - y0)
        return r[0][0] if y < r[0][1] else r[-1][0]


def export(props, sheet, out, size=2048, samples=20, most=10000, lattice=False):
    """Déplie, cuit un atlas commun, puis sort chaque objet en trois niveaux de détail."""
    # Les décors statiques n'utilisent ni squelette ni extension pour les corps humains.
    bpy.ops.wm.read_factory_settings(use_empty=True)
    whole = []; span = 0.; marks = []; tile = 0
    for name, make in props.items():
        k = make(); objects = []
        for o, mat, twins, dense in k.parts:
            leaves = 'leaves' in o; P.select(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); o.data.uv_layers.new(name='UVMap')
            bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
            P.paint(o, {'kind': 'model', 'name': name, 'region': mat['region'], **mat}, 0, lambda *_: k.dense * dense); o.data.uv_layers[0].name = 'source'; objects.append(o)
            # Chaque pièce a sa place : seules les copies se superposent, et partagent leur texture.
            tile += 1; layer = o.data.uv_layers['atlas'].data; uv = np.empty(len(layer) * 2, np.float32); layer.foreach_get('uv', uv); uv[0::2] += (tile % 40) * 60; uv[1::2] += (tile // 40) * 60; layer.foreach_set('uv', uv)
            for t in twins:
                c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); c.data.transform(t)
                if t.determinant() < 0: c.data.flip_normals()
                objects.append(c)
        o = P.join(objects, name); xs = [v.co.x for v in o.data.vertices]; w = max(xs) - min(xs); at = span - min(xs); o.location.x = at; span += w + .6; marks.append((name, at)); g = o.vertex_groups.new(name=name); g.add(list(range(len(o.data.vertices))), 1, 'REPLACE'); whole.append(o)
        print('OBJET', name, sum(len(f.vertices) - 2 for f in o.data.polygons), 'triangles', flush=True)
    one = P.join(whole, sheet); one.data.uv_layers.active = one.data.uv_layers['atlas']
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=.0012, merge_overlap=True); bpy.ops.object.mode_set(mode='OBJECT')
    b = P.bake(one, size, samples); orm = b['matiere'].copy(); orm[:, :, 0] = np.clip(b['ao'][:, :, 0], 0, 1); one.data.materials.clear(); one.data.materials.append(P.finish_material(sheet, P.save_image('couleur', b['couleur']), P.save_image('relief', b['relief']), P.save_image('matiere-orm', orm)))
    for f in one.data.polygons: f.material_index = 0
    one.data.uv_layers.remove(one.data.uv_layers['source']); keep = []
    for name, at in marks:
        base = one.copy(); base.data = one.data.copy(); base.name = name; bpy.context.scene.collection.objects.link(base); gi = base.vertex_groups[name].index; bm = bmesh.new(); bm.from_mesh(base.data); d = bm.verts.layers.deform.active
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if gi not in v[d]], context='VERTS'); bm.transform(Matrix.Translation((one.location.x - at, 0, 0)) @ one.matrix_world.to_3x3().to_4x4()); bm.to_mesh(base.data); bm.free(); base.matrix_world = Matrix(); base.vertex_groups.clear(); keep.append(base)
        n = sum(len(f.vertices) - 2 for f in base.data.polygons)
        if n > most: P.select(base); mod = base.modifiers.new('d', 'DECIMATE'); mod.ratio = most / n; bpy.ops.object.modifier_apply(modifier='d')
        keep += levels(base, lattice)
    for o in list(bpy.data.objects):
        if o not in keep: bpy.data.objects.remove(o)
    path = os.path.join(out, sheet + '.glb'); os.makedirs(out, exist_ok=True); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_image_format='WEBP', export_image_quality=84, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False); print('FEUILLE', sheet, os.path.getsize(path) // 1024, 'Ko', flush=True)
