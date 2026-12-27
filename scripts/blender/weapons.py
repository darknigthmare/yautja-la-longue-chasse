"""Armes des humains du jeu, modelées dans Blender : arêtes chanfreinées, relief et usure cuits dans un atlas commun.

    <python avec bpy> scripts/blender/weapons.py <sortie> [proies]
Canon vers -y (devant), poignée de la main droite à l'origine. Un repère vide `avant` par arme dit où va la main gauche, `bouche` la sortie du canon.
Silhouettes d'armes réelles des années 1980-2020 : carabine, pistolet-mitrailleur, fusil à pompe, fusil de chasse à verrou, pistolet, fusil d'assaut à chargeur courbe."""
import math, os, sys
sys.argv = [sys.argv[0], '/', *sys.argv[1:]]
import bpy, bmesh
from mathutils import Matrix, Vector
import people as P
import gear as G

STEEL, POLY, WOOD, BRIGHT, RUBBER = dict(plain=(.05, .053, .058), rough=.4, metal=.35, grain=40, bump=.05), dict(plain=(.022, .023, .024), rough=.62, grain=260, bump=.18), dict(plain=(.085, .034, .013), rough=.42, grain=70, bump=.05, streak=1), dict(plain=(.42, .42, .4), rough=.3, metal=.5, grain=50, bump=.03), dict(plain=(.012, .012, .012), rough=.9, grain=120, bump=.2)


class Gun:
    def __init__(self): self.parts = []
    def put(self, bm, m, bevel=.0015): self.parts.append((G.finish(bm, 'piece', bevel, steps=3 if m is WOOD else 1), m)); return self
    def box(self, at, size, m, turn=(0, 0, 0), bevel=.002, taper=(1, 1)):
        """`taper` resserre le bout avant (x, z)."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: f = v.co.y < 0; v.co = Vector((v.co.x * size[0] * (taper[0] if f else 1), v.co.y * size[1], v.co.z * size[2] * (taper[1] if f else 1)))
        r = Matrix.Rotation(turn[0], 4, 'X') @ Matrix.Rotation(turn[1], 4, 'Y') @ Matrix.Rotation(turn[2], 4, 'Z'); bm.transform(Matrix.Translation(at) @ r); return self.put(bm, m, bevel)
    def plate(self, outline, thick, m, x=0, bevel=.0025):
        """Profil (y, z) épaissi en x : crosses, chargeurs courbes, carcasses."""
        bm = bmesh.new(); low = [bm.verts.new((x - thick / 2, y, z)) for y, z in outline]; high = [bm.verts.new((x + thick / 2, y, z)) for y, z in outline]; n = len(low); bm.faces.new(low); bm.faces.new(high[::-1])
        for i in range(n): bm.faces.new((low[i], high[i], high[(i + 1) % n], low[(i + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return self.put(bm, m, bevel)
    def tube(self, r, y0, y1, z, m, x=0, n=16, r1=None, hollow=0):
        bm = bmesh.new(); ring = lambda q, y: [bm.verts.new((x + math.cos(2 * math.pi * k / n) * q, y, z + math.sin(2 * math.pi * k / n) * q)) for k in range(n)]; e = r1 or r; rows = [ring(r, y0), ring(e, y1)] + ([ring(hollow, y1), ring(hollow, y1 + .02)] if hollow else [])
        for A, B in zip(rows, rows[1:]):
            for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
        bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return self.put(bm, m, .0008)
    def guard(self, y, z, r=.024):
        bm = bmesh.new(); pts = [(y + r, z + r * .9), (y + r * .9, z - r * .5), (y + r * .3, z - r), (y - r * .6, z - r), (y - r * 1.25, z - r * .5), (y - r * 1.35, z + r * .9)]
        for (a, b), (c, d) in zip(pts, pts[1:]):
            q = bmesh.ops.create_cube(bm, size=1)['verts']; t = Vector((0, c - a, d - b)); m = Matrix.Translation((0, (a + c) / 2, (b + d) / 2)) @ t.to_track_quat('Y', 'Z').to_matrix().to_4x4() @ Matrix.Diagonal((.009, t.length + .003, .003, 1))
            for v in q: v.co = m @ v.co
        return self.put(bm, STEEL, 0).box((0, y - .004, z + .004), (.006, .006, .022), STEEL, (.35, 0, 0), .001)
    def grip(self, m, tilt=.32, size=(.03, .046, .105), at=(0, .012, -.03)): return self.box(at, size, m, (tilt, 0, 0), .007).box((0, at[1] + .017, -.075), (size[0] + .002, size[1] + .003, .008), m, (tilt, 0, 0), .002)
    def rail(self, y0, y1, z, m=STEEL, w=.02):
        self.box((0, (y0 + y1) / 2, z), (w, abs(y1 - y0), .005), m, bevel=.001); n = int(abs(y1 - y0) / .0125)
        for i in range(n): self.box((0, max(y0, y1) - .006 - i * .0125, z + .0045), (w, .006, .005), m, bevel=0)
        return self
    def dot(self, y, z): return self.box((0, y, z), (.034, .044, .012), POLY).box((0, y - .012, z + .024), (.036, .006, .036), POLY, bevel=.003).box((0, y - .0155, z + .024), (.026, .002, .026), dict(plain=(.05, .02, .09), rough=.06, metal=.4))


def carbine():
    g = Gun().grip(POLY).guard(-.045, -.002)
    g.box((0, -.075, .052), (.036, .2, .046), STEEL, bevel=.004).box((0, -.07, .018), (.03, .17, .034), STEEL, bevel=.003).box((0, -.105, -.004), (.032, .068, .04), STEEL, bevel=.003).box((.019, -.085, .055), (.004, .05, .018), BRIGHT, bevel=.001).box((.021, -.045, .052), (.008, .012, .012), POLY).box((0, .034, .07), (.012, .03, .008), STEEL)
    g.plate([(-.075, -.015), (-.135, -.015), (-.142, -.08), (-.155, -.14), (-.158, -.168), (-.098, -.178), (-.094, -.14), (-.082, -.08)], .022, STEEL).box((0, -.128, -.172), (.026, .066, .01), POLY, (.16, 0, 0))
    g.box((0, -.275, .052), (.044, .2, .046), POLY, bevel=.008)
    for i in range(6):
        for s in (-1, 1): g.box((s * .0215, -.2 - i * .028, .052), (.003, .017, .014), RUBBER, bevel=.001)
    g.rail(-.02, -.37, .078).tube(.0085, -.37, -.5, .055, STEEL).tube(.0115, -.5, -.548, .055, STEEL, hollow=.005).box((0, -.4, .068), (.014, .03, .034), STEEL)
    g.tube(.0135, .02, .19, .055, STEEL).plate([(.09, .072), (.225, .074), (.23, -.035), (.205, -.04), (.17, .015), (.1, .034)], .032, POLY).box((0, .232, .018), (.034, .012, .112), RUBBER, bevel=.003).dot(-.06, .09).box((0, -.27, -.002), (.026, .032, .065), POLY, (-.12, 0, 0), .006).box((.031, -.34, .056), (.02, .06, .022), POLY, bevel=.005)
    return g, (0, -.27, .012), (0, -.55, .055)


def smg():
    g = Gun().grip(POLY).guard(-.045, -.002); g.box((0, -.09, .04), (.036, .26, .036), STEEL, bevel=.006).tube(.018, .04, -.22, .062, STEEL).box((0, -.03, .01), (.032, .15, .03), POLY, bevel=.004)
    g.plate([(-.092, -.005), (-.128, -.005), (-.134, -.07), (-.146, -.13), (-.153, -.175), (-.12, -.182), (-.108, -.12), (-.098, -.06)], .02, STEEL).box((0, -.215, .036), (.046, .11, .05), POLY, bevel=.01).tube(.008, -.27, -.33, .06, STEEL).tube(.0125, -.315, -.345, .06, STEEL, hollow=.005)
    g.tube(.006, -.2, -.265, .088, STEEL).box((.01, -.235, .1), (.01, .01, .012), POLY).tube(.0155, -.29, -.283, .083, STEEL).tube(.012, .02, -.006, .088, STEEL)
    for s in (-1, 1): g.tube(.0045, .04, .22, .052, STEEL, s * .013, 10)
    g.box((0, .225, .03), (.034, .012, .1), RUBBER, bevel=.004)
    return g, (0, -.21, .008), (0, -.35, .06)


def pump():
    g = Gun().plate([(.005, .06), (.075, .05), (.31, .03), (.315, -.09), (.29, -.095), (.1, -.03), (.055, -.055), (.03, -.05), (.012, .0), (.005, .03)], .038, WOOD, bevel=.012).box((0, .318, -.03), (.038, .014, .122), RUBBER, bevel=.005).guard(-.03, -.0)
    g.box((0, -.09, .047), (.036, .21, .052), STEEL, bevel=.009).box((.0185, -.08, .058), (.003, .065, .02), RUBBER, bevel=.001).tube(.0125, -.18, -.62, .06, STEEL, hollow=.0095).tube(.0125, -.18, -.55, .031, STEEL).tube(.0145, -.545, -.565, .031, STEEL).tube(.021, -.3, -.45, .031, WOOD, n=20)
    for i in range(7): g.tube(.0222, -.315 - i * .018, -.323 - i * .018, .031, WOOD, n=20)
    g.box((0, -.55, .046), (.012, .014, .034), STEEL); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=.004); bm.transform(Matrix.Translation((0, -.61, .0755))); g.put(bm, dict(plain=(.55, .36, .09), rough=.25, metal=1.), 0)
    return g, (0, -.375, .02), (0, -.625, .06)


def hunting():
    g = Gun().plate([(.03, .045), (.09, .038), (.33, .028), (.335, -.09), (.31, -.095), (.12, -.028), (.075, -.06), (.045, -.06), (.02, -.012), (-.16, .004), (-.42, .022), (-.425, .044), (-.1, .05)], .038, WOOD, bevel=.011).box((0, .338, -.031), (.038, .014, .12), RUBBER, bevel=.005).guard(-.03, -.002)
    g.box((0, -.08, .053), (.03, .19, .026), STEEL, bevel=.008).tube(.0125, .04, -.1, .058, BRIGHT).tube(.011, -.17, -.7, .058, STEEL, r1=.0078, hollow=.0045).box((.026, .008, .045), (.034, .008, .008), BRIGHT, (0, .5, 0)); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=.0095); bm.transform(Matrix.Translation((.043, .008, .034))); g.put(bm, STEEL, 0)
    g.tube(.0125, .06, -.2, .103, STEEL, n=20).tube(.0125, -.13, -.17, .103, STEEL, r1=.021, n=20).tube(.021, -.17, -.23, .103, STEEL, n=24, hollow=.018).tube(.017, .1, .045, .103, STEEL, n=24).tube(.009, -.03, -.05, .121, STEEL).box((0, -.225, .103), (.03, .001, .03), dict(plain=(.05, .03, .12), rough=.05, metal=.5), bevel=0)
    for y in (.02, -.11): g.box((0, y, .08), (.018, .016, .03), STEEL).tube(.0155, y + .008, y - .008, .103, STEEL, n=20)
    return g, (0, -.3, .018), (0, -.7, .058)


def assault():
    g = Gun().grip(WOOD, .38).guard(-.045, -.002).box((0, -.085, .034), (.034, .25, .05), STEEL, bevel=.004).box((0, -.075, .066), (.032, .22, .022), STEEL, bevel=.009)
    g.plate([(-.09, .01), (-.142, .01), (-.156, -.05), (-.182, -.11), (-.222, -.158), (-.182, -.186), (-.138, -.13), (-.106, -.06)], .024, STEEL).box((0, -.285, .034), (.046, .14, .036), WOOD, bevel=.012).box((0, -.28, .07), (.034, .13, .024), WOOD, bevel=.01).tube(.0085, -.35, -.56, .044, STEEL).tube(.0115, -.55, -.585, .044, STEEL, hollow=.005).tube(.007, -.34, -.47, .07, STEEL).box((0, -.47, .06), (.014, .022, .036), STEEL).box((0, -.53, .072), (.008, .012, .045), STEEL).box((0, -.2, .085), (.02, .045, .012), STEEL, (-.1, 0, 0))
    g.plate([(.04, .045), (.27, .02), (.275, -.09), (.255, -.094), (.05, .002)], .034, WOOD, bevel=.01).box((0, .275, -.035), (.035, .008, .112), STEEL, bevel=.002).box((.021, -.07, .062), (.02, .01, .008), STEEL).box((.0175, -.07, .045), (.003, .1, .009), STEEL)
    return g, (0, -.285, .008), (0, -.59, .044)


def pistol():
    g = Gun().box((0, .012, -.03), (.027, .042, .1), POLY, (.26, 0, 0), .006).box((0, -.045, .036), (.026, .18, .028), STEEL, bevel=.004).box((0, -.045, .017), (.025, .165, .016), POLY, bevel=.003).guard(-.035, -.004, .021).tube(.0072, -.13, -.142, .038, BRIGHT, hollow=.0045).box((.0135, -.05, .042), (.001, .032, .012), BRIGHT, bevel=0).box((0, .035, .053), (.012, .006, .006), RUBBER, bevel=0).box((0, -.128, .053), (.004, .006, .006), RUBBER, bevel=0)
    for i in range(6):
        for s in (-1, 1): g.box((s * .0132, .012 + i * .0045, .038), (.0012, .0022, .02), STEEL, bevel=0)
    return g, (-.012, .008, -.035), (0, -.142, .038)


def scrapper():
    """Fusil à pompe court des pillards : deux tubes, pompe de bronze, crosse enveloppée de cuir."""
    bronze, wrap = dict(plain=(.28, .15, .05), worn=(.08, .05, .02), wear=.3, rough=.4, metal=.35, grain=40, bump=.08), dict(plain=(.07, .035, .016), rough=.75, grain=120, bump=.4)
    g = Gun().grip(WOOD, .4, (.034, .05, .11)).guard(-.045, -.002).box((0, -.1, .045), (.046, .25, .062), STEEL, bevel=.007).box((0, -.1, .08), (.026, .24, .012), STEEL, bevel=.004).box((.024, -.09, .056), (.003, .07, .022), RUBBER, bevel=.001)
    g.plate([(.02, .07), (.24, .05), (.245, -.06), (.215, -.065), (.06, .016), (.02, .02)], .034, WOOD, bevel=.011).box((0, .248, -.005), (.037, .012, .116), RUBBER, bevel=.004)
    for i in range(6): g.box((0, .1 + i * .02, .036 - i * .003), (.04, .013, .062 + i * .006), wrap, (.12, 0, 0), .004)
    for x in (-.0135, .0135): g.tube(.0125, -.22, -.52, .064, STEEL, x, hollow=.0098)
    g.tube(.0135, -.22, -.49, .034, STEEL).tube(.0155, -.485, -.503, .034, STEEL).tube(.024, -.27, -.42, .034, bronze, n=20)
    for i in range(7): g.tube(.0258, -.28 - i * .02, -.29 - i * .02, .034, bronze, n=20)
    g.box((0, -.5, .05), (.05, .016, .044), STEEL, bevel=.003).box((0, -.505, .084), (.004, .012, .014), BRIGHT, bevel=.001)
    for i in range(5): g.tube(.0095, .0 - i * .024 - .02, .0 - i * .024 - .021, .05, RUBBER, -.03)
    for i in range(4): g.box((-.031, -.045 - i * .026, .05), (.018, .02, .052), dict(plain=(.25, .025, .015), rough=.45, grain=40, bump=.03), bevel=.007).box((-.031, -.045 - i * .026, .028), (.0185, .0205, .012), bronze, bevel=.005)
    return g, (0, -.345, .006), (0, -.54, .064)


def heavy():
    """Fusil lourd du milicien : poignée de transport à rail, garde-main ajouré, lance-grenades cannelé sous le canon."""
    g = Gun().grip(POLY, .3, (.034, .05, .112)).guard(-.048, -.002).box((0, -.09, .05), (.046, .3, .062), STEEL, bevel=.006).box((0, -.02, .02), (.038, .15, .034), POLY, bevel=.005).box((.0245, -.1, .058), (.003, .08, .022), BRIGHT, bevel=.001)
    for y in (.02, -.2): g.box((0, y, .097), (.024, .03, .044), STEEL, (.25 if y > 0 else -.25, 0, 0), .004)
    g.box((0, -.09, .122), (.026, .29, .014), POLY, bevel=.004).rail(.04, -.22, .131).box((0, -.09, .149), (.03, .09, .02), POLY, bevel=.005).tube(.012, -.045, -.135, .166, POLY, n=18).box((0, -.1355, .166), (.018, .001, .018), dict(plain=(.05, .03, .12), rough=.06, metal=.4), bevel=.006)
    g.box((0, -.13, -.03), (.03, .068, .12), STEEL, (-.1, 0, 0), .005).box((0, -.141, -.094), (.034, .074, .012), POLY, (-.1, 0, 0), .003)
    for i in range(3): g.box((.0155, -.105 - i * .02, -.03), (.002, .006, .09), RUBBER, (-.1, 0, 0), .0005)
    g.box((0, -.345, .06), (.056, .21, .058), POLY, bevel=.009)
    for i in range(5):
        for s in (-1, 1): g.box((s * .0285, -.265 - i * .038, .064), (.004, .022, .02), RUBBER, bevel=.003)
    g.tube(.011, -.45, -.56, .066, STEEL).tube(.0175, -.545, -.61, .066, STEEL, n=20, hollow=.0075)
    for i in range(3): g.tube(.0192, -.556 - i * .017, -.563 - i * .017, .066, RUBBER, n=20)
    g.tube(.026, -.24, -.47, .004, STEEL, n=24).tube(.031, -.47, -.5, .004, STEEL, n=24, hollow=.0205).box((0, -.215, .006), (.05, .06, .052), POLY, bevel=.01).box((0, -.225, -.038), (.012, .012, .04), POLY, (.2, 0, 0), .003)
    for i in range(8): g.tube(.029, -.27 - i * .024, -.283 - i * .024, .004, POLY, n=24)
    g.box((0, .11, .058), (.032, .12, .044), POLY, bevel=.008).plate([(.13, .082), (.27, .084), (.275, -.055), (.24, -.06), (.19, .0), (.13, .03)], .038, POLY, bevel=.006).box((0, .277, .014), (.041, .014, .138), RUBBER, bevel=.004).box((0, .2, .088), (.03, .09, .012), RUBBER, bevel=.004).box((-.0245, -.03, .062), (.003, .02, .02), dict(plain=(.4, .06, .02), rough=.5, grain=20, bump=0), bevel=.001)
    return g, (0, -.36, .0), (0, -.64, .066)


def marksman():
    """Fusil de précision de la tireuse : corps sable, canon long à frein, grande lunette, bipied replié vers l'avant."""
    sand = dict(plain=(.2, .155, .085), worn=(.07, .055, .03), wear=.18, rough=.65, grain=110, bump=.15); glass = dict(plain=(.1, .07, .3), rough=.05, metal=.5)
    g = Gun().grip(sand, .3, (.034, .048, .108)).guard(-.046, -.002).box((0, -.08, .028), (.044, .3, .034), sand, bevel=.008).box((0, -.08, .058), (.034, .27, .034), STEEL, bevel=.006).box((.018, -.07, .06), (.004, .08, .016), BRIGHT, bevel=.001).box((.034, .025, .052), (.04, .009, .009), BRIGHT, (0, .4, 0)).tube(.0085, .034, .018, .044, POLY, .055)
    g.box((0, -.125, -.018), (.028, .075, .07), STEEL, bevel=.004).box((0, -.36, .044), (.046, .29, .048), sand, bevel=.01)
    for i in range(6):
        for s in (-1, 1): g.box((s * .0232, -.255 - i * .04, .046), (.004, .026, .014), RUBBER, bevel=.003)
    g.rail(.06, -.24, .078).tube(.0125, -.5, -.86, .058, STEEL, r1=.0095).box((0, -.885, .058), (.026, .06, .022), STEEL, bevel=.004).tube(.0095, -.9, -.925, .058, STEEL, hollow=.005)
    for y in (-.873, -.893): g.box((0, y, .058), (.028, .008, .012), RUBBER, bevel=.001)
    g.tube(.0155, .06, -.2, .128, POLY, n=22).tube(.0155, -.12, -.17, .128, POLY, r1=.027, n=24).tube(.027, -.17, -.26, .128, POLY, n=28, hollow=.024).tube(.0215, .12, .05, .128, POLY, n=24).tube(.011, -.025, -.055, .15, STEEL, n=14).tube(.011, -.02, -.05, .128, STEEL, .021, 14)
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=24, radius=.0238); bm.transform(Matrix.Translation((0, -.268, .128)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); g.put(bm, glass, 0)
    for y in (.02, -.1): g.box((0, y, .101), (.024, .022, .034), STEEL, bevel=.003).tube(.0195, y + .01, y - .01, .128, STEEL, n=22)
    g.plate([(.05, .05), (.15, .05), (.33, .066), (.335, -.065), (.3, -.07), (.2, -.012), (.05, .012)], .038, sand, bevel=.01).box((0, .338, .0), (.041, .016, .132), RUBBER, bevel=.005).box((0, .23, .075), (.034, .12, .02), sand, bevel=.008).box((0, .23, -.045), (.012, .012, .05), STEEL, bevel=.003)
    g.box((0, -.49, .022), (.04, .03, .02), STEEL, bevel=.004)
    for s in (-1, 1): g.box((s * .03, -.52, -.075), (.0105, .0105, .2), STEEL, (-.28, s * -.16, 0), .003).box((s * .045, -.548, -.172), (.018, .018, .02), RUBBER, (-.28, s * -.16, 0), .005)
    return g, (0, -.33, .012), (0, -.93, .058)


PREY = {'court': scrapper, 'lourd': heavy, 'precision': marksman}
GUNS = {'carabine': carbine, 'mitraillette': smg, 'pompe': pump, 'chasse': hunting, 'assaut': assault, 'pistolet': pistol}

if __name__ == '__main__':
    sheet = 'armes-proies' if 'proies' in sys.argv else 'armes'; P.fresh(); whole, marks = [], []
    for k, (name, make) in enumerate((PREY if sheet != 'armes' else GUNS).items()):
        g, fore, tip = make(); objects = []
        for o, m in g.parts:
            P.select(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.1, island_margin=.002) if o.data.uv_layers.new(name='UVMap') else 0; bpy.ops.object.mode_set(mode='OBJECT')
            P.paint(o, {'kind': 'model', 'name': name, 'region': 'gear', **m}, 0, lambda *_: 1); objects.append(o)
        for o in objects: o.data.uv_layers[0].name = 'source'
        o = P.join(objects, name); o.location.x = k * .5; whole.append(o); marks.append((name, fore, tip)); print(name, sum(len(f.vertices) - 2 for f in o.data.polygons), 'triangles')
    # Un seul atlas : on cuit les armes côte à côte, puis on les sépare.
    for o in whole: g = o.vertex_groups.new(name=o.name); g.add(list(range(len(o.data.vertices))), 1, 'REPLACE')
    one = P.join(whole, 'armes'); one.data.uv_layers.active = one.data.uv_layers['atlas']
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
    b = P.bake(one, 1024, 32); orm = b['matiere'].copy(); orm[:, :, 0] = b['ao'][:, :, 0]; one.data.materials.clear(); one.data.materials.append(P.finish_material('armes', P.save_image('couleur', b['couleur']), P.save_image('relief', b['relief']), P.save_image('matiere-orm', orm)))
    for f in one.data.polygons: f.material_index = 0
    one.data.uv_layers.remove(one.data.uv_layers['source']); keep = []
    for k, (name, fore, tip) in enumerate(marks):
        c = one.copy(); c.data = one.data.copy(); c.name = name; bpy.context.scene.collection.objects.link(c); gi = c.vertex_groups[name].index; bm = bmesh.new(); bm.from_mesh(c.data); d = bm.verts.layers.deform.active
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if gi not in v[d]], context='VERTS'); bm.transform(Matrix.Translation((-k * .5 + one.location.x, 0, 0))); bm.to_mesh(c.data); bm.free(); c.location = (0, 0, 0); c.vertex_groups.clear(); keep.append(c)
        for a in list(c.data.color_attributes): c.data.color_attributes.remove(a)
        for label, at in (('avant', fore), ('bouche', tip)): e = bpy.data.objects.new(f'{name}-{label}', None); bpy.context.scene.collection.objects.link(e); e.parent = c; e.location = at; keep.append(e)
    for o in list(bpy.data.objects):
        if o not in keep: bpy.data.objects.remove(o)
    path = os.path.join(P.OUT, sheet + '.glb'); os.makedirs(P.OUT, exist_ok=True); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_image_format='WEBP', export_image_quality=84, export_animations=False); print('ARMES', os.path.getsize(path) // 1024, 'Ko')
