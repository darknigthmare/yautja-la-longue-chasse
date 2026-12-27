"""Sculpts an animal from smooth volumes, paints its coat along the hair and writes a skinned GLB with three levels of detail.

A body is half an animal (x >= 0, facing +z, feet at y = 0), mirrored at the end: one texture serves both flanks. Every volume is
a loft: a line of rings, each with a half width and two half heights (above and below the line). Volumes melt into one another by
their own blend radius. Thin parts (ears, horns, fins, feathers) are drawn as sheets and tubes and added to the surface.
"""
import bpy, json, math, os, struct, tempfile
import numpy as np

V = lambda *a: np.array(a, dtype=np.float32)


def smooth_nodes(nodes, steps):
    """Catmull-Rom through the rings: few authored rings, a round line."""
    nodes = np.array(nodes, dtype=np.float32)
    if len(nodes) < 3 or steps < 2: return nodes
    padded = np.vstack([2 * nodes[0] - nodes[1], nodes, 2 * nodes[-1] - nodes[-2]])
    out = []
    for i in range(len(nodes) - 1):
        p0, p1, p2, p3 = padded[i:i + 4]
        for s in range(steps):
            t = s / steps
            out.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out.append(nodes[-1]); out = np.array(out); out[:, 3:] = np.maximum(out[:, 3:], 1e-4)
    return out


class Loft:
    """rings: (x, y, z, half width, half height above, half height below)."""
    def __init__(self, rings, tag, bone, k, steps=3, power=2.0):
        rings = [tuple(r) + (r[-1],) * (6 - len(r)) for r in rings]
        self.r, self.tag, self.bone, self.k, self.power = smooth_nodes(rings, steps), tag, bone, k, power
        reach = self.r[:, 3:].max(1)[:, None]
        self.lo, self.hi = (self.r[:, :3] - reach).min(0), (self.r[:, :3] + reach).max(0)

    def sdf(self, p):
        best = np.full(len(p), 1e3, np.float32)
        for a, b in zip(self.r[:-1], self.r[1:]):
            d = b[:3] - a[:3]; l2 = float(d @ d) + 1e-12; q = p - a[:3]
            t = np.clip(q @ d / l2, 0, 1); f = d / math.sqrt(l2)
            side = np.cross(V(0, 1, 0) if abs(f[1]) < .9 else V(0, 0, 1) * (-1 if f[1] > 0 else 1), f); side /= np.linalg.norm(side) + 1e-9
            top = np.cross(f, side); o = q - t[:, None] * d
            w = a[3] + (b[3] - a[3]) * t; u = o @ top
            h = np.where(u > 0, a[4] + (b[4] - a[4]) * t, a[5] + (b[5] - a[5]) * t)
            s, along = o @ side, o @ f; small = np.minimum(w, h)
            if self.power == 2: e = np.sqrt((s / w) ** 2 + (u / h) ** 2 + (along / small) ** 2)
            else: e = (np.abs(s / w) ** self.power + np.abs(u / h) ** self.power + np.abs(along / small) ** self.power) ** (1 / self.power)
            np.minimum(best, (e - 1) * small, out=best)
        return best


def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25


class Beast:
    def __init__(self, name, voxel, mirror=True):
        self.name, self.h, self.parts, self.extra, self.bones, self.mirror = name, voxel, [], [], {}, mirror
        self.floor, self.marks = True, {}
        self.bone("root", (0, 0, 0), None)
        self.paint = lambda s: np.tile(V(.5, .4, .3), (len(s.p), 1))
        self.hair = dict(length=.05, width=.006, depth=.35, flow=None)

    def bone(self, name, at, parent="root"): self.bones[name] = (V(*at), parent)
    def loft(self, rings, tag="body", bone="root", k=.03, steps=3, power=2.0):
        self.parts.append(Loft(rings, tag, bone, k, steps, power)); return self.parts[-1]

    def field(self, p):
        """Distance to the melted body. The mirror half is folded in so the middle closes."""
        p = p.copy()
        if self.mirror: p[:, 0] = np.abs(p[:, 0])
        d = np.full(len(p), 1e3, np.float32)
        for part in self.parts:
            pad = part.k + self.h * 3
            near = np.all((p > part.lo - pad) & (p < part.hi + pad), 1)
            if near.any(): d[near] = smin(d[near], part.sdf(p[near]), part.k)
        return np.maximum(d, -p[:, 1]) if self.floor else d

    def nearest(self, p):
        """Per part distance: whose colour, and which bones pull."""
        p = p.copy()
        if self.mirror: p[:, 0] = np.abs(p[:, 0])
        return np.stack([part.sdf(p) for part in self.parts], 1)

    def gradient(self, p, e=None):
        e = e or self.h * .5; g = np.zeros_like(p)
        for i in range(3):
            o = np.zeros(3, np.float32); o[i] = e
            g[:, i] = self.field(p + o) - self.field(p - o)
        return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)

    # -- surface ---------------------------------------------------------------------------------------------------------
    def surface(self):
        """Surface nets: one vertex per crossed cell, one quad per crossed edge."""
        lo = np.min([p.lo for p in self.parts], 0) - self.h * 3; hi = np.max([p.hi for p in self.parts], 0) + self.h * 3
        if self.mirror: lo[0] = -self.h * .5
        n = np.ceil((hi - lo) / self.h).astype(int) + 1
        axes = [lo[i] + np.arange(n[i]) * self.h for i in range(3)]
        f = np.empty(tuple(n), np.float32)
        yz = np.stack(np.meshgrid(axes[1], axes[2], indexing="ij"), -1).reshape(-1, 2).astype(np.float32)
        for i, x in enumerate(axes[0]):
            f[i] = self.field(np.column_stack([np.full(len(yz), x, np.float32), yz])).reshape(n[1], n[2])
        inside = f < 0; c = [slice(None, -1), slice(1, None)]
        total = np.zeros(tuple(n - 1), np.int8); acc = np.zeros(tuple(n - 1) + (3,), np.float32); count = np.zeros(tuple(n - 1), np.float32)
        for a in (0, 1):
            for b in (0, 1):
                for d in (0, 1): total += inside[c[a], c[b], c[d]]
        crossed = (total > 0) & (total < 8)
        for axis in range(3):
            o = [i for i in range(3) if i != axis]
            for a in (0, 1):
                for b in (0, 1):
                    s0 = [None] * 3; s1 = [None] * 3; s0[axis], s1[axis] = c[0], c[1]
                    s0[o[0]] = s1[o[0]] = c[a]; s0[o[1]] = s1[o[1]] = c[b]
                    f0, f1 = f[tuple(s0)], f[tuple(s1)]; cut = (f0 < 0) != (f1 < 0)
                    t = np.where(cut, f0 / np.where(cut, f0 - f1, 1), 0); off = np.zeros(cut.shape + (3,), np.float32)
                    off[..., axis] = t; off[..., o[0]] = a; off[..., o[1]] = b
                    acc += off * cut[..., None]; count += cut
        index = np.full(tuple(n - 1), -1, np.int32); cells = np.argwhere(crossed); index[crossed] = np.arange(len(cells))
        verts = lo + (cells + acc[crossed] / count[crossed][:, None]) * self.h
        quads = []
        for axis in range(3):
            o = [i for i in range(3) if i != axis]
            s0 = [slice(1, -1)] * 3; s1 = [slice(1, -1)] * 3; s0[axis], s1[axis] = slice(0, -1), slice(1, None)
            a, b = inside[tuple(s0)], inside[tuple(s1)]
            for cut, flip in ((a & ~b, axis == 1), (~a & b, axis != 1)):
                e = np.argwhere(cut); e[:, o] += 1; ring = []
                for u, w in ((-1, -1), (0, -1), (0, 0), (-1, 0)):
                    q = e.copy(); q[:, o[0]] += u; q[:, o[1]] += w; ring.append(index[q[:, 0], q[:, 1], q[:, 2]])
                ring = np.stack(ring, 1); quads.append(ring[:, ::-1] if flip else ring)
        quads = np.vstack(quads); quads = quads[(quads >= 0).all(1)]
        # A thin strip across the middle belongs to the other half.
        verts = verts.astype(np.float32)
        if self.mirror: verts[cells[:, 0] == 0, 0] = 0
        for _ in range(2): verts = self.settle(verts)
        return verts, quads

    def settle(self, v):
        """Back on the surface."""
        keep = np.abs(v[:, 0]) < 1e-7; v = v - self.gradient(v) * np.clip(self.field(v), -self.h, self.h)[:, None]
        if self.mirror: v[keep, 0] = 0
        return v

    # -- thin parts ------------------------------------------------------------------------------------------------------
    def tube(self, rings, tag, bone, sides=8, steps=3, both=True, cap=True):
        """A drawn tube (horn, antler, whisker pad, tail): rings as in a loft."""
        r = smooth_nodes([tuple(x) + (x[-1],) * (6 - len(x)) for x in rings], steps); verts, faces = [], []; before = None
        for i, ring in enumerate(r):
            d = r[min(i + 1, len(r) - 1), :3] - r[max(i - 1, 0), :3]; d /= np.linalg.norm(d) + 1e-9
            # The frame is carried along the line: no twist where it turns upwards.
            side = np.cross(V(0, 1, 0) if abs(d[1]) < .9 else V(0, 0, 1), d) if before is None else before - d * (before @ d); side /= np.linalg.norm(side) + 1e-9; before = side; top = np.cross(d, side)
            for s in range(sides):
                a = s / sides * 2 * math.pi; u = math.sin(a)
                verts.append(ring[:3] + side * math.cos(a) * ring[3] + top * u * (ring[4] if u > 0 else ring[5]))
        for i in range(len(r) - 1):
            for s in range(sides): faces.append((i * sides + s, i * sides + (s + 1) % sides, (i + 1) * sides + (s + 1) % sides, (i + 1) * sides + s))
        if cap: faces += [tuple(range(sides))[::-1], tuple((len(r) - 1) * sides + s for s in range(sides))]
        self.extra.append(dict(v=np.array(verts, np.float32), f=faces, tag=tag, bone=bone, both=both)); return self.extra[-1]

    def sheet(self, grid, tag, bone, thick=.004, both=True):
        """A thin curved sheet from a grid of points [rows][columns], closed with its own back."""
        g = np.array(grid, np.float32); m, n = g.shape[:2]
        du, dv = np.gradient(g, axis=0), np.gradient(g, axis=1); nrm = np.cross(dv, du); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True) + 1e-9
        edge = np.ones((m, n, 1), np.float32); edge[-1] = .15; edge[:, 0] = edge[:, -1] = .15
        front, back = (g + nrm * thick * .5 * edge).reshape(-1, 3), (g - nrm * thick * .5 * edge).reshape(-1, 3); k = m * n; faces = []
        at = lambda i, j: i * n + j
        for i in range(m - 1):
            for j in range(n - 1):
                faces += [(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)), (k + at(i, j + 1), k + at(i + 1, j + 1), k + at(i + 1, j), k + at(i, j))]
        rim = [at(0, j) for j in range(n)] + [at(i, n - 1) for i in range(1, m)] + [at(m - 1, j) for j in range(n - 2, -1, -1)] + [at(i, 0) for i in range(m - 2, 0, -1)]
        for a, b in zip(rim, rim[1:] + rim[:1]): faces.append((b, a, k + a, k + b)[::-1])
        self.extra.append(dict(v=np.vstack([front, back]), f=faces, tag=tag, bone=bone, both=both, uvgrid=(m, n))); return self.extra[-1]

    def ball(self, at, radius, tag, bone, both=True, sides=10):
        at = V(*at); rad = V(*(radius if hasattr(radius, "__len__") else (radius,) * 3)); rows = sides // 2; verts = [at + V(0, rad[1], 0)]; faces = []
        for i in range(1, rows):
            for s in range(sides):
                a, b = math.pi * i / rows, 2 * math.pi * s / sides; verts.append(at + rad * V(math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)))
        verts.append(at - V(0, rad[1], 0)); last = len(verts) - 1
        for s in range(sides):
            t = (s + 1) % sides; faces += [(0, 1 + t, 1 + s), (last, last - sides + s, last - sides + t)]
            for i in range(rows - 2): faces.append((1 + i * sides + s, 1 + i * sides + t, 1 + (i + 1) * sides + t, 1 + (i + 1) * sides + s))
        self.extra.append(dict(v=np.array(verts, np.float32), f=faces, tag=tag, bone=bone, both=both)); return self.extra[-1]


# -- noise ---------------------------------------------------------------------------------------------------------------
def _hash(i, seed):
    i = i.astype(np.int64); n = (i[:, 0] * 73856093 ^ i[:, 1] * 19349663 ^ i[:, 2] * 83492791 ^ seed * 2654435761) & 0xffffffff
    n = ((n ^ (n >> 15)) * 2246822519) & 0xffffffff; n = ((n ^ (n >> 13)) * 3266489917) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffffff).astype(np.float32) / 0xffffff


def noise(p, size, seed=0):
    """Smooth value noise, 0 to 1."""
    q = p / size; i = np.floor(q); f = q - i; f = f * f * (3 - 2 * f); out = np.zeros(len(p), np.float32)
    for c in range(8):
        o = np.array([c & 1, c >> 1 & 1, c >> 2], np.float32); out += _hash(i + o, seed) * np.prod(np.where(o, f, 1 - f), 1)
    return out


def fbm(p, size, seed=0, octaves=4):
    return sum(noise(p, size / 2 ** o, seed + o) * .5 ** o for o in range(octaves)) / sum(.5 ** o for o in range(octaves))


def cells(p, size, seed=0):
    """Distance to the nearest and to the second seed of a scattered grid, and the number of the nearest."""
    q = p / size; i = np.floor(q); near = np.full(len(p), 9., np.float32); second = near.copy(); who = np.zeros(len(p), np.float32)
    for x in (-1, 0, 1):
        for y in (-1, 0, 1):
            for z in (-1, 0, 1):
                c = i + np.array([x, y, z], np.float32); at = c + np.stack([_hash(c, seed + s) for s in (1, 2, 3)], 1)
                d = np.linalg.norm(q - at, axis=1); closer = d < near
                second = np.where(closer, near, np.minimum(second, d)); who = np.where(closer, _hash(c, seed + 9), who); near = np.minimum(near, d)
    return near, second, who


step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rgb = lambda h: V(*[(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)])


def mix(a, b, t): return a + (b - a) * np.asarray(t)[..., None]


class Skin:
    """What a painter reads: place, normal, distance to every part, and the tag of the nearest."""
    def __init__(self, p, n, tags, near): self.p, self.n, self.tags, self.near = p, n, tags, near
    def is_(self, *tags): return np.isin(self.tags, tags)
    def soft(self, width, *tags):
        """How much a place belongs to these parts, fading over `width` metres where they meet the others."""
        mine = np.array([t in tags for t in self.parts]); a = self.near[:, mine].min(1); b = self.near[:, ~mine].min(1) if (~mine).any() else a + 1; return np.where(self.skin, step(-width, width, b - a), self.is_(*tags))


# -- building ------------------------------------------------------------------------------------------------------------
def blender_mesh(v, f, name):
    mesh = bpy.data.meshes.new(name); mesh.from_pydata([tuple(map(float, x)) for x in v], [], [tuple(map(int, x)) for x in f]); mesh.update()
    ob = bpy.data.objects.new(name, mesh); bpy.context.scene.collection.objects.link(ob); return ob


def decimate(ob, triangles):
    bpy.context.view_layer.objects.active = ob; now = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    if now <= triangles: return
    m = ob.modifiers.new("d", "DECIMATE"); m.ratio = triangles / now; m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier="d")


def build(beast, out, size=512, levels=(4200, 1300, 380), extra=(1, .5, .22)):
    """Surface, three levels, unwrapping, painting, file."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    v, f = beast.surface(); body = blender_mesh(v, f, "body"); decimate(body, levels[0])
    me = body.data; co = np.array([x.co for x in me.vertices], np.float32)
    if beast.mirror: co[co[:, 0] < beast.h * .2, 0] = 0
    co = beast.settle(co)
    for x, c in zip(me.vertices, co): x.co = c
    tags = ["body"] * len(co); names = [None] * len(co); offset = len(co); allv, allf = [co], [tuple(p.vertices) for p in me.polygons]; both = [True] * len(allf)
    for e in beast.extra:
        allv.append(e["v"]); allf += [tuple(i + offset for i in q) for q in e["f"]]; both += [e["both"]] * len(e["f"])
        tags += [e["tag"]] * len(e["v"]); names += [e["bone"]] * len(e["v"]); offset += len(e["v"])
    bpy.data.objects.remove(body); ob = blender_mesh(np.vstack(allv), allf, "all"); me = ob.data
    own = me.attributes.new("own", "INT", "POINT"); kinds = ["body"] + sorted(set(tags) - {"body"}); bones = list(beast.bones)
    own.data.foreach_set("value", [kinds.index(t) for t in tags])
    pull = me.attributes.new("pull", "INT", "POINT"); pull.data.foreach_set("value", [bones.index(n) if n else -1 for n in names])
    sides = me.attributes.new("both", "INT", "FACE"); sides.data.foreach_set("value", [int(b) for b in both])
    for p in me.polygons: p.use_smooth = True
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.006, area_weight=.4); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.006, rotate=True); bpy.ops.object.mode_set(mode="OBJECT")
    meshes = []
    for level, triangles in enumerate(levels):
        copy = ob.copy(); copy.data = ob.data.copy(); bpy.context.scene.collection.objects.link(copy)
        if level:
            has = sum(1 for p in copy.data.polygons); thin = sum(len(e["f"]) for e in beast.extra) * 2; decimate(copy, int(triangles + thin * extra[level] * .5) if has > triangles else has)
        meshes.append(read_mesh(beast, copy.data, kinds, bones))
    color, normal = paint(beast, meshes[0], kinds, size)
    write_glb(beast, out, [mirrored(beast, m, bones) for m in meshes], bones, color, normal)
    return [len(m["tri"]) for m in meshes]


def read_mesh(beast, me, kinds, bones):
    me.calc_loop_triangles(); co = np.array([x.co for x in me.vertices], np.float32); own = np.array([d.value for d in me.attributes["own"].data]); pull = np.array([d.value for d in me.attributes["pull"].data])
    if beast.mirror: co[(own == 0) & (co[:, 0] < beast.h * .35), 0] = 0
    uv = np.array([d.uv for d in me.uv_layers.active.data], np.float32); both = np.array([d.value for d in me.attributes["both"].data])
    tri = np.array([t.loops for t in me.loop_triangles]); face = np.array([t.polygon_index for t in me.loop_triangles]); loop = np.array([l.vertex_index for l in me.loops])
    n = np.array([x.normal for x in me.vertices], np.float32); skin = own == 0
    if skin.any(): n[skin] = beast.gradient(co[skin])
    if beast.mirror: mid = skin & (co[:, 0] == 0); n[mid, 0] = 0
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    # Bones: the nearest volumes share a point; a drawn part follows its own.
    w = np.zeros((len(co), len(bones)), np.float32)
    if skin.any():
        d = beast.nearest(co[skin]); s = np.exp(-(d - d.min(1, keepdims=True)) / (beast.h * 1.6 + .02 * float(np.ptp(co[:, 2]))))
        for i, part in enumerate(beast.parts): w[skin, bones.index(part.bone)] += s[:, i]
    w[~skin, pull[~skin]] = 1; w /= w.sum(1, keepdims=True); w[w < .07] = 0; w /= w.sum(1, keepdims=True)
    # On the axis both flanks share their points: they follow the left and the right bones equally, or the body would split open.
    if beast.mirror: w[mid] = (w[mid] + w[mid][:, [bones.index(swap(b)) for b in bones]]) / 2
    # One vertex per place and per point of the picture.
    key = np.column_stack([loop, np.round(uv * 65535).astype(np.int64)]); uniq, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True); back = back.reshape(-1)
    vi = loop[first]
    return dict(co=co[vi], n=n[vi], uv=uv[first], w=w[vi], own=own[vi], tri=back[tri], both=both[face].astype(bool))


def paint(beast, m, kinds, size):
    """Colour and relief of every point of the picture, read on the true surface and not on its facets."""
    P = np.zeros((size * size, 3), np.float32); N = np.zeros_like(P); T = np.zeros_like(P); B = np.zeros_like(P); K = np.full(size * size, -1, np.int32); scale = np.zeros(size * size, np.float32)
    uv = m["uv"] * size
    for t in m["tri"]:
        a, b, c = uv[t]; lo = np.floor(np.minimum(np.minimum(a, b), c) - 2).astype(int).clip(0, size - 1); hi = np.ceil(np.maximum(np.maximum(a, b), c) + 2).astype(int).clip(0, size - 1)
        den = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(den) < 1e-6: continue
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); px, py = x.ravel() + .5, y.ravel() + .5
        v = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / den; w = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / den; u = 1 - v - w
        # A border of 1.5 points around each piece, so that no seam shows.
        slack = 1.6 / max(1e-6, math.sqrt(abs(den))); worst = np.minimum(np.minimum(u, v), w); index = y.ravel() * size + x.ravel(); full = worst >= -1e-4
        ok = full | ((worst > -slack) & (K[index] == -1)); index = index[ok]; bary = np.column_stack([u, v, w])[ok]; p3 = m["co"][t]
        P[index] = bary @ p3; N[index] = bary @ m["n"][t]; e1, e2 = p3[1] - p3[0], p3[2] - p3[0]
        T[index] = (e1 * (c[1] - a[1]) - e2 * (b[1] - a[1])) / den; B[index] = (e2 * (b[0] - a[0]) - e1 * (c[0] - a[0])) / den
        K[index] = np.where(full[ok], m["own"][t[0]], np.where(K[index] == -1, -2 - m["own"][t[0]], K[index])); scale[index] = math.sqrt(np.linalg.norm(np.cross(e1, e2)) / abs(den))
    at = np.nonzero(K != -1)[0]; kind = np.where(K[at] < 0, -2 - K[at], K[at]); p = P[at]; geo = N[at] / (np.linalg.norm(N[at], axis=1, keepdims=True) + 1e-9); true = geo.copy(); skin = kind == 0
    tags = np.array(kinds, dtype=object)[kind]; near = np.zeros((len(at), len(beast.parts)), np.float32); ao = np.ones(len(at), np.float32)
    if skin.any():
        q = beast.settle(p[skin]); p[skin] = q; true[skin] = beast.gradient(q); near[skin] = beast.nearest(q)
        tags[skin] = np.array([part.tag for part in beast.parts], dtype=object)[near[skin].argmin(1)]
        reach = beast.h * np.array([2, 5, 10, 18]); shade = np.zeros(len(q), np.float32)
        for i, r in enumerate(reach): shade += np.clip(1 - beast.field(q + true[skin] * r) / r, 0, 1) * .5 ** i
        ao[skin] = 1 - np.clip(shade / 1.9, 0, 1) * .55
    s = Skin(p, true, tags, near); s.parts, s.skin = [part.tag for part in beast.parts], skin; base = beast.paint(s); hair = beast.hair; height = np.zeros(len(at), np.float32)
    if hair.get("length"):
        # Hair lies along the body: grains stretched down its flow.
        flow = hair["flow"](s) if hair.get("flow") else np.tile(V(0, -.35, -1), (len(p), 1)); flow = flow + (np.stack([noise(p, hair["length"] * 3, 70 + i) for i in range(3)], 1) - .5) * hair.get("mess", .5)
        flow -= true * (flow * true).sum(1, keepdims=True); flow /= np.linalg.norm(flow, axis=1, keepdims=True) + 1e-9
        taps = 9
        for i in range(taps): height += noise(p + flow * hair["length"] * (i / (taps - 1) - .5), hair["width"], 31) + .6 * noise(p + flow * hair["length"] * .5 * (i / (taps - 1) - .5), hair["width"] * .55, 37)
        height = (height / taps - .8) * 3.2; amount = hair["mask"](s) if hair.get("mask") else np.ones(len(p), np.float32); amount = amount * np.where(skin, 1, hair.get("thin", .5))
        height *= amount; base = base * (1 + height[:, None] * hair["depth"] * .55)
    relief = beast.relief(s) if hasattr(beast, "relief") else np.zeros(len(at), np.float32)
    base = np.clip(base * ao[:, None], 0, 1)
    # Relief in the picture's own directions.
    H = np.zeros(size * size, np.float32); H[at] = height * hair.get("width", .004) * hair.get("bump", .5) + relief; H = H.reshape(size, size); on = (K != -1).reshape(size, size)
    dx = np.where(np.roll(on, -1, 1) & np.roll(on, 1, 1), (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * .5, 0).ravel()[at]; dy = np.where(np.roll(on, -1, 0) & np.roll(on, 1, 0), (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * .5, 0).ravel()[at]
    t = T[at]; b = B[at]; t = t - geo * (t * geo).sum(1, keepdims=True); b = b - geo * (b * geo).sum(1, keepdims=True); most = np.sqrt(np.maximum((t * t).sum(1), (b * b).sum(1)))[:, None] + 1e-12; t /= most; b /= most
    grain = np.maximum(scale[at], 1e-7)
    x = (true * t).sum(1) - dx / grain; y = (true * b).sum(1) - dy / grain; z = np.maximum((true * geo).sum(1), .15); nm = np.column_stack([x, y, z]); nm /= np.linalg.norm(nm, axis=1, keepdims=True)
    color = np.zeros((size * size, 3), np.float32); color[at] = base; relief_map = np.tile(V(.5, .5, 1), (size * size, 1)); relief_map[at] = nm * .5 + .5
    return spread(color.reshape(size, size, 3), on, base.mean(0)), relief_map.reshape(size, size, 3)


def spread(picture, on, rest, turns=10):
    """Carries the edge colours outwards, so that a reduced picture shows no seam."""
    picture, on = picture.copy(), on.copy()
    for _ in range(turns):
        total = np.zeros_like(picture); count = np.zeros(on.shape, np.float32)
        for axis, way in ((0, 1), (0, -1), (1, 1), (1, -1)): seen = np.roll(on, way, axis); total += np.roll(picture, way, axis) * seen[..., None]; count += seen
        new = ~on & (count > 0); picture[new] = total[new] / count[new][:, None]; on |= new
    picture[~on] = rest; return picture


def swap(name):
    """The bone of the other flank, both ways: L and R, legs 0 and 2, 1 and 3."""
    if name[-1] in "LR": return name[:-1] + {"L": "R", "R": "L"}[name[-1]]
    return name[:-1] + "2301"[int(name[-1])] if name[:-1] in ("leg", "shin", "foot") else name


def mirrored(beast, m, bones):
    """The other flank: the same picture, the other bones."""
    if not beast.mirror: return m
    keep = m["both"]; tri = m["tri"][keep]; used, back = np.unique(tri, return_inverse=True); back = back.reshape(tri.shape)
    order = [bones.index(swap(b)) for b in bones]; flip = V(-1, 1, 1); n = len(m["co"])
    return dict(co=np.vstack([m["co"], m["co"][used] * flip]), n=np.vstack([m["n"], m["n"][used] * flip]), uv=np.vstack([m["uv"], m["uv"][used]]),
                w=np.vstack([m["w"], m["w"][used][:, order]]), tri=np.vstack([m["tri"], back[:, ::-1] + n]))


def webp(img, quality):
    h, w = img.shape[:2]; image = bpy.data.images.new("t", w, h); image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(np.concatenate([np.clip(img, 0, 1), np.ones((h, w, 1), np.float32)], 2).astype(np.float32).ravel()); image.file_format = "WEBP"
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, "t.webp"); image.save(filepath=path, quality=quality)
        with open(path, "rb") as file: return file.read()


def write_glb(beast, out, meshes, bones, color, normal):
    blob, views, acc = bytearray(), [], []
    def view(data, target=None):
        while len(blob) % 4: blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data), **({"target": target} if target else {})}); blob.extend(data); return len(views) - 1
    def accessor(a, kind, comp, target=34962, normalized=False, bounds=False):
        acc.append({"bufferView": view(a.tobytes(), target), "componentType": comp, "count": len(a), "type": kind, **({"normalized": True} if normalized else {}),
                    **({"min": a.min(0).tolist(), "max": a.max(0).tolist()} if bounds else {})}); return len(acc) - 1
    place = {b: beast.bones[b] for b in bones}; nodes = []
    for b in bones:
        at, parent = place[b]; origin = place[parent][0] if parent else np.zeros(3); kids = [bones.index(c) for c in bones if place[c][1] == b]
        nodes.append({"name": b, "translation": [float(x) for x in at - origin], **({"children": kids} if kids else {})})
    inverse = np.tile(np.eye(4, dtype=np.float32), (len(bones), 1, 1)); inverse[:, 3, :3] = -np.array([place[b][0] for b in bones], np.float32)
    bind = accessor(inverse.reshape(-1, 16), "MAT4", 5126, None); gl = []
    for level, m in enumerate(meshes):
        pick = np.argsort(-m["w"], 1)[:, :4]; w = np.take_along_axis(m["w"], pick, 1); w /= w.sum(1, keepdims=True); q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1)
        if pick.shape[1] < 4: pad = 4 - pick.shape[1]; pick = np.pad(pick, ((0, 0), (0, pad))); q = np.pad(q, ((0, 0), (0, pad)))
        nor = np.column_stack([np.clip(np.round(m["n"] * 127), -127, 127), np.zeros(len(m["n"]))]).astype(np.int8); uv = np.column_stack([m["uv"][:, 0], 1 - m["uv"][:, 1]]).clip(0, 1)
        a = {"POSITION": accessor(m["co"].astype(np.float32), "VEC3", 5126, bounds=True), "TEXCOORD_0": accessor(np.round(uv * 65535).astype(np.uint16), "VEC2", 5123, normalized=True),
             "JOINTS_0": accessor(np.where(q > 0, pick, 0).astype(np.uint8), "VEC4", 5121), "WEIGHTS_0": accessor(q.astype(np.uint8), "VEC4", 5121, normalized=True)}
        while len(blob) % 4: blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(nor) * 4, "byteStride": 4, "target": 34962}); blob.extend(nor.tobytes())
        acc.append({"bufferView": len(views) - 1, "componentType": 5120, "count": len(nor), "type": "VEC3", "normalized": True}); a["NORMAL"] = len(acc) - 1
        gl.append({"name": f"{beast.name}_{level}", "primitives": [{"attributes": a, "indices": accessor(m["tri"].reshape(-1).astype(np.uint16), "SCALAR", 5123, 34963), "material": 0}]})
        nodes.append({"name": f"{beast.name}_{level}", "mesh": level, "skin": 0})
    images = [{"bufferView": view(webp(color, 86)), "mimeType": "image/webp"}, {"bufferView": view(webp(normal, 88)), "mimeType": "image/webp"}]
    doc = {"asset": {"version": "2.0", "generator": "yautja faune"}, "extensionsUsed": ["KHR_mesh_quantization", "EXT_texture_webp"], "extensionsRequired": ["KHR_mesh_quantization", "EXT_texture_webp"],
           "scene": 0, "scenes": [{"nodes": [0] + list(range(len(bones), len(nodes)))}], "nodes": nodes, "meshes": gl, "skins": [{"joints": list(range(len(bones))), "inverseBindMatrices": bind, "skeleton": 0}],
           "materials": [{"name": beast.name, "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": .85}, "normalTexture": {"index": 1}}],
           "textures": [{"extensions": {"EXT_texture_webp": {"source": i}}} for i in (0, 1)], "images": images, "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": 0}]}
    while len(blob) % 4: blob.append(0)
    doc["buffers"][0]["byteLength"] = len(blob); text = json.dumps(doc, separators=(",", ":")).encode(); text += b" " * (-len(text) % 4)
    with open(out, "wb") as file:
        file.write(struct.pack("<III", 0x46546c67, 2, 28 + len(text) + len(blob))); file.write(struct.pack("<II", len(text), 0x4e4f534a) + text); file.write(struct.pack("<II", len(blob), 0x004e4942) + bytes(blob))
