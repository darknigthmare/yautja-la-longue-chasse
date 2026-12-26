"""Formes communes aux grands engins : fuselages, voilures, caisses de wagon, coques de navire."""
from kit import *

TWO = (Kit.mirror(),)
def move(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def row(n, step, axis='z', sides=True):
    """Copies d'une pièce, régulièrement espacées, sur un flanc ou sur les deux."""
    shift = [move(**{axis: step * i}) for i in range(n)]; return tuple([*shift[1:], *([Kit.mirror() @ t for t in shift] if sides else [])])
def smooth(a, b, t): t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t)


class Body:
    """Fuselage : sections en superellipse le long de z. Stations (z, demi-largeur, bas, haut, carrure)."""
    def __init__(self, stations): self.z0, self.z1 = min(s[0] for s in stations), max(s[0] for s in stations); self.w, self.lo, self.hi, self.p = (curve([(s[0], s[i]) for s in stations]) for i in (1, 2, 3, 4))
    def at(self, z, a, lift=0.):
        """Point de la peau à l'angle `a` (0 : flanc droit, 90° : dos)."""
        c, s, p = math.cos(a), math.sin(a), 2 / self.p(z); mid, h = (self.lo(z) + self.hi(z)) / 2, (self.hi(z) - self.lo(z)) / 2
        return (math.copysign(abs(c) ** p, c) * (self.w(z) + lift), mid + math.copysign(abs(s) ** p, s) * (h + lift), z)
    def x(self, z, y):
        mid, h = (self.lo(z) + self.hi(z)) / 2, (self.hi(z) - self.lo(z)) / 2; s = min(1, abs((y - mid) / h)); return self.w(z) * (1 - s ** self.p(z)) ** (1 / self.p(z))
    def build(self, k, mat=PAINT, nz=60, na=36, dense=1.):
        zs = [self.z0 + (self.z1 - self.z0) * (1 - math.cos(PI * i / nz)) / 2 if i in (0, 1, 2, nz - 2, nz - 1, nz) else self.z0 + (self.z1 - self.z0) * i / nz for i in range(nz + 1)]
        # Autant de points sur les flancs plats que dans les angles.
        mid = (self.z0 + self.z1) / 2; fine = [Vector(self.at(mid, 2 * PI * i / 720)) for i in range(721)]; run = np.concatenate([[0], np.cumsum([(b - a).length for a, b in zip(fine, fine[1:])])])
        angles = [float(q) for q in np.interp(np.linspace(0, run[-1], na // 2, endpoint=False), run, np.linspace(0, 2 * PI, 721))] + [2 * PI * (i + .5) / (na // 2) for i in range(na // 2)]; angles = sorted(angles); na = len(angles)
        bm = bmesh.new(); rings = [[bm.verts.new(self.at(z, a)) for a in angles] for z in zs]
        for A, B in zip(rings, rings[1:]):
            for j in range(na): bm.faces.new((A[j], A[(j + 1) % na], B[(j + 1) % na], B[j]))
        bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1]); k.add(bm, mat, 0, dense=dense); return self
    def skin(self, k, fn, nu, nv, mat, twins, dense):
        """Pièce posée sur la peau, faces tournées vers l'extérieur."""
        bm = bmesh.new(); g = [[bm.verts.new(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
        for i in range(nu):
            for j in range(nv): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
        bm.normal_update(); wrong = [f for f in bm.faces if f.normal.dot(f.calc_center_median() - Vector((0, (self.lo(f.calc_center_median().z) + self.hi(f.calc_center_median().z)) / 2, f.calc_center_median().z))) < 0]
        if wrong: bmesh.ops.reverse_faces(bm, faces=wrong)
        k.add(bm, mat, 0, twins, dense=dense, turned=True); return self
    def pane(self, k, z0, z1, a0, a1, mat=GLASS, lift=.006, nu=10, nv=8, twins=(), dense=1.):
        """Panneau posé sur la peau entre deux angles (degrés)."""
        return self.skin(k, lambda u, v: self.at(z0 + (z1 - z0) * u, math.radians(a0 + (a1 - a0) * v), lift), nu, nv, mat, twins, dense)
    def side(self, k, z0, z1, y0, y1, mat=GLASS, lift=.006, slant=0., nu=8, nv=5, twins=TWO, dense=1., round=0.):
        """Panneau de flanc entre deux hauteurs ; `slant` penche ses bords, `round` arrondit ses angles."""
        def fn(u, v):
            if round: v = (1 - math.cos(PI * v)) / 2
            y = y0 + (y1 - y0) * v; z = z0 + (z1 - z0) * u + slant * (v - .5)
            if round: e = min(v, 1 - v) * (y1 - y0); cut = round - math.sqrt(max(0, round * round - max(0, round - e) ** 2)); z += cut * (1 - 2 * u)
            return (self.x(z, y) + lift, y, z)
        return self.skin(k, fn, nu, max(nv, 12) if round else nv, mat, twins, dense)
    def seam(self, k, points, r=.004, mat=BLACK, twins=TWO):
        """Joint de tôle sur le flanc : points (z, y)."""
        path = []
        for (z0, y0), (z1, y1) in zip(points, points[1:]): path += [(z0 + (z1 - z0) * i / 6, y0 + (y1 - y0) * i / 6) for i in range(6)]
        k.tube([(self.x(z, y) + .001, y, z) for z, y in [*path, points[-1]]], r, mat, 4, twins); return self
    def hoop(self, k, z, r=.004, mat=BLACK, n=36): k.tube([self.at(z, 2 * PI * i / n, .001) for i in range(n)], r, mat, 4, closed=True); return self


def foil(t, camber=.02, n=11):
    """Profil d'aile fermé, (corde 0…1, hauteur), épaisseur relative `t`."""
    def half(x): return 5 * t * (.2969 * math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4)
    xs = [(1 - math.cos(PI * i / n)) / 2 for i in range(n + 1)]; line = lambda x: camber * 4 * x * (1 - x)
    return [(x, line(x) + half(x)) for x in xs[::-1]] + [(x, line(x) - half(x)) for x in xs[1:-1]]
def wing(k, sections, mat=PAINT, twins=TWO, camber=.02, upright=False, dense=1.):
    """Voilure par sections (écart, hauteur, bord d'attaque z, corde, épaisseur relative) ; `upright` : dérive, l'écart monte."""
    bm = bmesh.new(); rings = []
    for out, y, lead, chord, t in sections: rings.append([bm.verts.new((h * chord, out, lead - x * chord) if upright else (out, y + h * chord, lead - x * chord)) for x, h in foil(t, 0 if upright else camber)])
    n = len(rings[0])
    for A, B in zip(rings, rings[1:]):
        for j in range(n): bm.faces.new((A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1]); return k.add(bm, mat, 0, twins, dense=dense)
def blade(k, r0, r1, chord, mat, turn, at=(0, 0, 0), twist=(.2, .04), tip=None):
    """Pale : profil vrillé couché dans le plan xz, puis placé par `turn` (matrice) autour de `at`."""
    bm = bmesh.new(); rings = []; n = 9
    for i in range(n):
        u = i / (n - 1); r = r0 + (r1 - r0) * u; c = chord * (.55 + .45 * smooth(0, .16, u)) * (1 - .35 * smooth(.95, 1, u)); a = twist[0] + (twist[1] - twist[0]) * u
        rings.append([bm.verts.new((r, (h * math.cos(a) - (x - .3) * math.sin(a)) * c, -((x - .3) * math.cos(a) + h * math.sin(a)) * c)) for x, h in foil(.11, .01, 6)])
    m_ = len(rings[0])
    for A, B in zip(rings, rings[1:]):
        for j in range(m_): bm.faces.new((A[j], A[(j + 1) % m_], B[(j + 1) % m_], B[j]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1]); bm.transform(Matrix.Translation(at) @ turn[0]); return k.add(bm, mat, 0, tuple(Matrix.Translation(at) @ t @ turn[0].inverted() @ Matrix.Translation(at).inverted() for t in turn[1:]))
def spin(axis, n, tilt=None): return [Matrix.Rotation(2 * PI * i / n, 4, axis) @ (tilt or Matrix()) for i in range(n)]
def rail(k, path, h=1.05, bars=3, step=1.6, r=.022, mat=WHITE, twins=(), dense=.3):
    """Garde-corps de navire ou de passerelle le long d'un chemin au sol."""
    p = [Vector(q) for q in path]; up = Vector((0, 1, 0))
    for i in range(bars): k.tube([q + up * h * (i + 1) / bars for q in p], r if i == bars - 1 else r * .65, mat, 5, twins)
    for a, b in zip(p, p[1:]):
        n = max(1, round((b - a).length / step))
        for i in range(n): q = a.lerp(b, i / n); k.rod(q, q + up * h, r, mat, 5, None, 0, twins, False)
    k.rod(p[-1], p[-1] + up * h, r, mat, 5, None, 0, twins, False); return k


def letters(text, height, mat, at, k, thick=.004, turn=(0, 0, 0), wide=1.):
    """Texte en relief, centré, tourné vers +z."""
    c = bpy.data.curves.new('texte', 'FONT'); c.body = text; c.size = 1; c.align_x = 'CENTER'; c.resolution_u = 4; o = bpy.data.objects.new('texte', c); bpy.context.scene.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    ys = [v.co.y for v in bm.verts]; s = height / (max(ys) - min(ys)); mid = (max(ys) + min(ys)) / 2
    for v in bm.verts: v.co = Vector((v.co.x * s * wide, (v.co.y - mid) * s, 0))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thick); bm.transform(Kit.place(at, turn)); k.add(bm, mat, 0); return k
