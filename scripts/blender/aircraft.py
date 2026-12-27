"""Aéronefs du décor : hydravion de brousse, hélicoptères, avion de ligne, aux cotes d'appareils courants, sans marque. Les pièces
qui tournent (rotors, hélice) et le train de l'avion sont des objets à part, que le jeu fait tourner ou rentre en vol."""
from forms import *

CREAM, WARM, OLIVE = m((.68, .62, .48), .34, .05, 30, .01, contrast=.3), m((.45, .03, .02), .34, .05, 30, .01), m((.05, .058, .03), .7, .05, 60, .06)
FLOAT, SKIN = m((.4, .41, .41), .38, .45, 40, .03, contrast=.5), m((.62, .62, .6), .32, .05, 20, .01, contrast=.3)


def float_hull(k, x, z0, z1):
    """Flotteur : pont bombé, bouchain vif, redan, étrave relevée."""
    L = z1 - z0; bm = bmesh.new(); rings = []; n = 34
    for i in range(n + 1):
        t = i / n; z = z0 + L * t; w = .40 * (1 - max(0, (t - .72) / .28) ** 2.3) ** .5 * (.55 + .45 * smooth(0, .42, t)); w = max(.02, w); deck = .8 + .06 * math.sin(PI * t); keel = (.42 * (1 - t / .46) if t < .46 else 0) + .55 * max(0, (t - .74) / .26) ** 2.2 + (.07 if t < .46 else 0); chine = keel + .22 * (1 - .4 * t) if t < .95 else keel + .12
        chine = min(chine, deck - .06); rings.append([bm.verts.new((x + a * w, b, z)) for a, b in ((0, keel), (.5, keel + (chine - keel) * .42), (1, chine), (1.02, chine + .03), (.97, deck - .12), (.8, deck - .02), (.4, deck + .02), (0, deck + .03), (-.4, deck + .02), (-.8, deck - .02), (-.97, deck - .12), (-1.02, chine + .03), (-1, chine), (-.5, keel + (chine - keel) * .42))])
    m_ = len(rings[0])
    for A, B in zip(rings, rings[1:]):
        for j in range(m_): bm.faces.new((A[j], A[(j + 1) % m_], B[(j + 1) % m_], B[j]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1]); k.add(bm, FLOAT, 0, TWO)
    for i in range(5): k.lathe([(.075, 0), (.075, .012), (.05, .02), (0, .02)], (x, .84, z0 + 1. + i * 1.15), STEEL, 12, bevel=0, twins=TWO)
    k.box((.03, .5, .3), (x, .1, z0 - .16), ALU, .006, twins=TWO).rod((x, .72, z0 + .02), (x, .4, z0 - .16), .014, STEEL, 6, twins=TWO); k.lathe([(0, 0), (.07, .01), (.1, .06), (.08, .12), (0, .15)], (x, .66, z1 - .04), RUBBER, 12, (PI / 2, 0, 0), 0, TWO)
    for z in (z0 + 2.4, z1 - 1.6): k.box((.2, .035, .05), (x, .88, z), STEEL, .01, twins=TWO)
    return k
def seaplane():
    """Hydravion de brousse à aile haute : moteur en étoile, cabine carrée, deux flotteurs."""
    k = Kit(.75); b = Body([(-5.0, .05, 2.42, 2.86, 2.2), (-4.4, .15, 2.32, 2.92, 2.4), (-3., .34, 2.02, 2.98, 2.8), (-1.6, .56, 1.68, 3.1, 3.6), (-.6, .66, 1.55, 3.2, 4.6), (1.2, .66, 1.52, 3.2, 4.6), (1.62, .65, 1.53, 3.14, 4.2), (2.02, .63, 1.58, 2.9, 3.2), (2.3, .61, 1.62, 2.8, 2.4), (2.62, .6, 1.63, 2.79, 2.1)]); b.build(k, CREAM, 64, 40)
    # Verrière, vitres de porte et de cabine.
    b.pane(k, 1.5, 2.06, 34, 88, GLASS, .007, 6, 10, TWO).side(k, .62, 1.42, 2.42, 3., GLASS, .008, .1, round=.07).side(k, -.32, .46, 2.42, 3., GLASS, .008, 0, round=.07).side(k, -1.2, -.52, 2.44, 2.94, GLASS, .008, 0, round=.12)
    for q in ([(.55, 1.72), (.55, 3.06), (1.5, 3.06), (1.62, 2.4), (1.5, 1.72), (.55, 1.72)], [(-.4, 1.72), (-.4, 3.06), (.5, 3.06), (.5, 1.72), (-.4, 1.72)]): b.seam(k, q)
    b.side(k, -4.5, 2.5, 2.14, 2.24, WARM, .004, 0, 40, 1); b.side(k, -4.4, 2.5, 2.27, 2.3, WARM, .004, 0, 40, 1); [k.box((.02, .025, .12), (b.x(z, 2.36) + .01, 2.34, z), CHROME, .006, twins=TWO) for z in (.66, -.28)]
    # Capot annulaire, neuf cylindres, échappement.
    k.lathe([(.6, 0), (.63, .12), (.635, .8), (.6, 1.), (.55, 1.06), (.5, 1.03), (.5, .84), (.54, .3)], (0, 2.21, 2.55), WARM, 40, (PI / 2, 0, 0), 0, cap=False).lathe([(0, 0), (.54, 0)], (0, 2.21, 3.2), BLACK, 32, (PI / 2, 0, 0), 0, cap=False).lathe([(.2, 0), (.2, .1), (.12, .2), (.05, .22), (0, .22)], (0, 2.21, 3.28), STEEL, 20, (PI / 2, 0, 0))
    for i in range(9): a = 2 * PI * i / 9; d = Vector((math.sin(a), math.cos(a), 0)); c = Vector((0, 2.21, 3.38)); k.rod(c + d * .17, c + d * .46, .072, STEEL, 12).rod(c + d * .22 + Vector((.03, 0, .07)), c + d * .45 + Vector((.03, 0, .07)), .012, CHROME, 6)
    k.tube([(math.cos(2 * PI * j / 40) * .637, 2.21 + math.sin(2 * PI * j / 40) * .637, 2.72) for j in range(40)], .004, BLACK, 4, closed=True)
    k.tube([(.34, 1.72, 2.7), (.4, 1.58, 2.55), (.42, 1.5, 2.2)], .055, m((.09, .05, .03), .7, .3, 60, .2), 10)
    # Aile haute, volets, saumons, phares, haubans profilés.
    wing(k, [(0, 3.2, 1.62, 1.62, .13), (2., 3.24, 1.62, 1.62, .13), (6.7, 3.34, 1.6, 1.58, .12), (7.1, 3.36, 1.5, 1.36, .11), (7.3, 3.37, 1.28, .95, .08)], CREAM); wing(k, [(5.6, 3.317, 1.63, 1.62, .124), (6.7, 3.342, 1.61, 1.6, .124), (7.1, 3.362, 1.51, 1.38, .114), (7.31, 3.372, 1.29, .97, .084)], WARM)
    k.box((2.7, .012, .012), (2.4, 3.3, .42), BLACK, 0, (0, 0, .02), twins=TWO).box((2.9, .012, .012), (5.3, 3.36, .42), BLACK, 0, (0, 0, .02), twins=TWO); [k.box((.05, .07, .3), (x, 3.12 + x * .02, .5), CREAM, .012, twins=TWO) for x in (1.2, 2.5, 3.6, 4.7, 5.8)]
    k.tube([(.64, 1.72, .95), (3.3, 3.2, 1.0)], .05, CREAM, 12, TWO, squash=2.2); k.tube([(1.98, 2.46, .98), (2.1, 3.17, .75)], .018, CREAM, 6, TWO, squash=1.6)
    k.lathe([(0, 0), (.035, .02), (.05, .07), (.03, .11)], (7.3, 3.4, 1.1), RED, 10, (PI / 2, 0, 0), 0)
    # Empennages arrondis et leurs gouvernes.
    wing(k, [(0, 2.72, -3.72, 1.24, .09), (1.7, 2.74, -3.86, 1.06, .08), (2.25, 2.75, -4.04, .74, .07), (2.42, 2.755, -4.24, .4, .06)], CREAM); k.box((2.1, .008, .012), (1.06, 2.795, -4.42), BLACK, 0, twins=TWO)
    wing(k, [(2.6, 0, -3.35, 1.7, .05), (3.1, 0, -3.85, 1.35, .07), (3.9, 0, -4.12, 1.12, .07), (4.35, 0, -4.32, .8, .07), (4.52, 0, -4.55, .4, .06)], WARM, (), upright=True); k.box((.1, 1.5, .012), (0, 2.85, -4.66), BLACK, 0)
    float_hull(k, 1.32, -3.3, 4.0)
    for z in (1.75, -.75): k.tube([(-1.32, .84, z), (1.32, .84, z)], .042, ALU, 10); k.tube([(.5, 1.62, z * .8 + .1), (1.32, .84, z)], .04, CREAM, 10, TWO, squash=1.8)
    k.tube([(.52, 1.62, -.4), (1.32, .84, 1.5)], .024, CREAM, 8, TWO); k.rod((0, 3.26, -.4), (0, 3.62, -.5), .012, BLACK, 6).rod((0, 3.6, -.5), (0, 4.4, -4.5), .003, BLACK, 3); return k
def propeller():
    """Hélice tripale, axe z, tournée vers l'avant."""
    k = Kit(1.); turn = spin('Z', 3, Matrix.Rotation(PI / 2, 4, 'X') @ Matrix.Rotation(PI, 4, 'Y')); blade(k, .1, 1.28, .2, m((.03, .03, .032), .45, .3, 60, .04), turn, twist=(.75, .3)); k.lathe([(.11, -.1), (.13, 0), (.11, .13), (.06, .24), (0, .27)], (0, 0, 0), ALU, 24, (PI / 2, 0, 0)); blade(k, 1.16, 1.285, .203, m((.7, .45, .02), .5, 0, 40, .03), turn, twist=(.34, .3)); return k


def skids(k, x, y, z0, z1, legs, belly, r=.045, mat=BLACK):
    """Patins : tubes relevés à l'avant, deux arceaux."""
    k.tube([(x, y + r, z0), (x, y + r, z1 - .35), (x, y + r + .05, z1 - .12), (x, y + r + .2, z1 + .06)], r, mat, 10, TWO); [k.box((.06, .012, .5), (x, y, z), STEEL, .004, twins=TWO) for z in (z0 + .6, z1 - .9)]
    for z in legs: k.tube([(-x, y + r, z), (-x * .9, y + .2, z), (-x * .55, belly, z), (0, belly + .06, z), (x * .55, belly, z), (x * .9, y + .2, z), (x, y + r, z)], r * .85, mat, 10)
def light_helicopter(argos=False):
    """Hélicoptère léger bimoteur : bulle vitrée, dos de turbines, rotor de queue caréné."""
    k = Kit(.8); body = PAINT; b = Body([(-6.0, .13, 1.98, 2.36, 2.2), (-5., .17, 1.86, 2.34, 2.2), (-3.4, .3, 1.62, 2.36, 2.3), (-2.5, .55, 1.3, 2.4, 2.4), (-1.7, .85, .92, 2.44, 2.7), (-.6, 1.0, .66, 2.46, 3.), (.7, 1.0, .58, 2.46, 2.9), (1.6, .92, .58, 2.34, 2.6), (2.3, .76, .63, 1.98, 2.3), (2.75, .58, .7, 1.64, 2.1), (2.98, .42, .79, 1.44, 2.), (3.12, .24, .9, 1.27, 2.), (3.17, .08, 1.0, 1.16, 2.)]); b.build(k, body, 70, 44)
    # Bulle : deux pare-brise, vitres basses, portes vitrées, hublot arrière.
    b.pane(k, 1.42, 2.86, 24, 86.5, GLASS, .008, 14, 12, TWO).pane(k, 2.1, 2.92, -52, -8, GLASS, .008, 8, 6, TWO).side(k, .5, 1.32, 1.36, 2.2, GLASS, .009, -.1, round=.1).side(k, -.72, .3, 1.36, 2.18, GLASS, .009, 0, round=.1).side(k, -1.75, -.95, 1.5, 2.12, GLASS, .009, 0, round=.16)
    for q in ([(.42, .78), (.42, 2.28), (1.36, 2.22), (1.62, 1.4), (1.5, .78), (.42, .78)], [(-.82, .78), (-.82, 2.28), (.38, 2.28), (.38, .78), (-.82, .78)]): b.seam(k, q)
    k.rod((b.x(-2.3, 2.0) + .02, 2.05, -2.3), (b.x(.3, 2.3) - .07, 2.27, .3), .012, STEEL, 6, twins=TWO); [k.box((.02, .03, .14), (b.x(z, 1.22) + .01, 1.2, z), BLACK, .006, twins=TWO) for z in (.54, .24)]
    if not argos: b.skin(k, lambda u, v: (lambda z, y: (b.x(z, y) + .004, y, z))(-5.4 + 7.4 * u, (1.98 - .9 * smooth(0, .55, u)) + (.05 + .1 * u) * v), 46, 1, WHITE, TWO, 1.)
    # Dos : entrées d'air, tuyères, carénage du mât.
    d = Body([(-2.6, .3, 2.2, 2.44, 2.4), (-2., .62, 2.2, 2.78, 2.6), (-.9, .72, 2.2, 2.98, 2.8), (.1, .62, 2.2, 2.92, 2.6), (.8, .4, 2.2, 2.62, 2.3), (1.1, .12, 2.24, 2.42, 2.)]); d.build(k, body, 30, 28); d.side(k, -.35, .3, 2.5, 2.8, BLACK, .008, .1, round=.05); [k.box((.02, .012, .56), (d.x(-.02, y) + .012, y, -.02), STEEL, 0, twins=TWO) for y in (2.55, 2.61, 2.67, 2.73)]
    k.lathe([(.13, 0), (.15, .3), (.14, .32), (.12, .3), (.1, .1), (0, .1)], (.34, 2.62, -2.05), m((.12, .09, .07), .5, .5, 60, .1), 18, (-PI / 2 + .1, .35, 0), 0, TWO, cap=False); d.hoop(k, -.55)
    k.lathe([(.24, 0), (.18, .18), (.1, .3), (.07, .55), (0, .55)], (0, 2.94, -.35), STEEL, 20)
    # Empennage : carénage du rotor, dix pales, dérive et stabilisateur à volets.
    c, t = (0, 2.12, -5.95), (0, 0, PI / 2); k.lathe([(.52, -.13), (.62, -.12), (.68, 0), (.62, .12), (.52, .13), (.5, 0), (.52, -.13)], c, body, 36, t, 0, cap=False).lathe([(0, -.1), (.13, -.09), (.14, .06), (.1, .1), (0, .11)], c, STEEL, 18, t, 0)
    for i in range(10): a = 2 * PI * i / 10 + (.07 if i % 2 else 0); k.box((.03, .38, .09), (0, 2.12 + math.cos(a) * .12, -5.95 + math.sin(a) * .12), BLACK, .006, (a, 0, 0))
    k.box((.05, .04, 1.02), (.04, 2.1, -5.95), STEEL, .01, (.6, 0, 0)); wing(k, [(2.62, 0, -5.72, .95, .12), (3.2, 0, -6.02, .8, .11), (3.62, 0, -6.28, .62, .1), (3.7, 0, -6.4, .4, .08)], body, (), upright=True); wing(k, [(1.18, 0, -6.02, .42, .1), (1.6, 0, -5.78, .72, .12)], body, (), upright=True)
    wing(k, [(0, 2.12, -4.55, .55, .11), (1.25, 2.12, -4.6, .5, .1)], body, camber=0); k.plate([(-4.4, 1.86), (-5.2, 1.8), (-5.36, 2.46), (-4.9, 2.5)], .035, body, (1.27, 0, 0), bevel=.012, twins=TWO)
    skids(k, 1.02, 0, -1.7, 1.55, (.95, -1.05), .56); k.lathe([(0, 0), (.09, .01), (.1, .05), (0, .09)], (0, .56, 1.2), LAMP, 16, (PI, 0, 0), 0); k.lathe([(.05, 0), (.05, .05), (0, .08)], (0, 3.68, -6.62), RED, 10)
    k.plate([(1.75, .62), (1.95, .42), (2.05, .4), (2.1, .66)], .03, BLACK, bevel=.006); k.tube([(0, 2.42, 1.35), (0, 2.6, 1.62), (0, 2.58, 1.7)], .014, BLACK, 5)
    if argos:
        # Boule optronique, projecteur, bras latéraux : lance-grenades et nacelle fermée, mitrailleuse rotative.
        k.lathe([(0, -.21), (.12, -.18), (.2, -.08), (.21, .02), (.17, .12), (.1, .17), (.1, .26), (0, .26)], (0, .5, 2.42), BLACK, 24); k.lathe([(0, .01), (.075, 0), (.08, -.02)], (0, .45, 2.622), GLASS, 18, (PI / 2, 0, 0), 0)
        k.box((1.5, .07, .34), (1.2, .92, -.25), PLASTIC, .02, twins=TWO, steps=2); p = Body([(-1.05, .06, .72, .94, 2.), (-.8, .19, .62, 1.02, 2.4), (.4, .2, .6, 1.02, 2.6), (.75, .14, .68, .96, 2.3), (.82, .05, .78, .88, 2.)])
        bm = bmesh.new(); rings = [[bm.verts.new(Vector(p.at(-1.05 + 1.87 * i / 24, 2 * PI * j / 20)) + Vector((1.72, 0, 0))) for j in range(20)] for i in range(25)]
        for A, B in zip(rings, rings[1:]): [bm.faces.new((A[j], A[(j + 1) % 20], B[(j + 1) % 20], B[j])) for j in range(20)]
        bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1]); k.add(bm, PLASTIC, 0, TWO); [k.rod((1.72 + math.cos(a) * .035, .82 + math.sin(a) * .035, .7), (1.72 + math.cos(a) * .035, .82 + math.sin(a) * .035, 1.4), .013, STEEL, 8, twins=TWO) for a in [2 * PI * i / 6 for i in range(6)]]; [k.lathe([(.05, 0), (.062, 0), (.062, .02), (.05, .02)], (1.72, .82, z), STEEL, 14, (PI / 2, 0, 0), 0, TWO, cap=False) for z in (1.05, 1.32)]
    return k
def rotor_four():
    """Rotor principal à quatre pales de 5,1 m, axe y."""
    k = Kit(.6); turn = spin('Y', 4); blade(k, .34, 5.1, .3, m((.035, .036, .04), .5, .1, 60, .04), turn, twist=(.16, .03)); blade(k, 4.86, 5.105, .303, m((.6, .06, .02), .5, 0, 40, .03), turn, twist=(.036, .03)); [k.box((.42, .07, .13), (math.cos(a) * .22, -.035, -math.sin(a) * .22), STEEL, .02, (0, a, 0)) for a in [PI / 2 * i for i in range(4)]]; k.lathe([(.2, -.1), (.22, 0), (.16, .08), (.07, .12), (0, .13)], mat=STEEL, n=20); return k


def gunship():
    """Hélicoptère de transport militaire des années 1970 : nez rond, grandes portes coulissantes, poutre longue, mitrailleuses de sabord."""
    k = Kit(.6); b = Body([(-7.9, .12, 2.3, 2.62, 2.2), (-6.2, .2, 2.04, 2.66, 2.2), (-3.6, .42, 1.56, 2.72, 2.4), (-2.6, .82, .98, 2.76, 2.8), (-1.9, 1.16, .66, 2.72, 3.6), (-1.2, 1.24, .56, 2.62, 4.4), (1., 1.24, .54, 2.62, 4.4), (1.7, 1.2, .54, 2.56, 3.8), (2.5, 1.08, .56, 2.16, 2.8), (3.2, .84, .62, 1.66, 2.4), (3.8, .5, .76, 1.38, 2.1), (4.08, .2, .94, 1.18, 2.), (4.14, .04, 1.03, 1.1, 2.)]); b.build(k, MATTE, 78, 44)
    b.pane(k, 1.86, 2.92, 30, 87, GLASS, .009, 10, 10, TWO).pane(k, 3.0, 3.7, -50, -14, GLASS, .009, 7, 5, TWO).pane(k, 1.5, 1.84, 62, 86, m((.02, .06, .03), .08, .2, 5, 0), .008, 4, 5, TWO).side(k, 1.3, 1.98, 1.42, 2.22, GLASS, .009, -.16, round=.07)
    # Portes coulissantes à deux vitres, porte du pilote, rail et marches.
    for z in (-.62, .42): b.side(k, z - .34, z + .34, 1.46, 2.22, GLASS, .01, 0, round=.08)
    for q in ([(-1.2, .72), (-1.2, 2.4), (.92, 2.4), (.92, .72), (-1.2, .72)], [(1.1, .72), (1.1, 2.36), (1.74, 2.36), (2.16, 1.4), (2.1, .72), (1.1, .72)], [(-.1, .72), (-.1, 2.4)]): b.seam(k, q, .006)
    k.rod((b.x(-2.0, .66), .74, -2.4 + .4), (b.x(1, .66) + .02, .66, 1.), .018, STEEL, 6, twins=TWO).rod((b.x(-1.9, 2.42) + .02, 2.44, -1.95), (b.x(1, 2.44) + .02, 2.44, 1.), .018, STEEL, 6, twins=TWO); [k.box((.02, .04, .16), (b.x(z, 1.3) + .01, 1.28, z), BLACK, .006, twins=TWO) for z in (.8, 1.16)]
    # Capotage du moteur, entrée d'air, tuyère, mât.
    d = Body([(-3.3, .3, 2.5, 3.02, 2.2), (-2.4, .5, 2.4, 3.26, 2.5), (-1.2, .58, 2.4, 3.3, 2.8), (-.2, .58, 2.4, 3.28, 3.), (.5, .5, 2.4, 3.12, 3.), (.9, .36, 2.4, 2.86, 2.6), (1.2, .1, 2.42, 2.6, 2.)]); d.build(k, MATTE, 34, 28); d.side(k, -.05, .42, 2.66, 3.06, BLACK, .01, 0, round=.05); [k.box((.02, .012, .42), (d.x(.18, y) + .014, y, .18), STEEL, 0, twins=TWO) for y in (2.72, 2.8, 2.88, 2.96)]; d.hoop(k, -1.3).hoop(k, -2.4)
    k.lathe([(.26, 0), (.25, .42), (.235, .42), (.22, .05), (0, .05)], (0, 2.86, -3.2), m((.1, .075, .06), .55, .5, 60, .15), 24, (-PI / 2 + .12, 0, 0), 0, cap=False).lathe([(.2, 0), (.14, .2), (.09, .34), (.08, .86), (0, .86)], (0, 3.24, -.35), STEEL, 18)
    # Queue : dérive en flèche, stabilisateurs, béquille, boîtier du rotor.
    wing(k, [(2.36, 0, -7.0, 1.5, .1), (3.1, 0, -7.72, 1.16, .1), (4.1, 0, -8.36, .84, .1), (4.24, 0, -8.5, .6, .08)], MATTE, (), upright=True); wing(k, [(0, 2.32, -5.6, .78, .1), (1.36, 2.32, -5.66, .66, .09)], MATTE, camber=0); k.tube([(0, 2.34, -7.6), (0, 2.0, -8.3), (0, 1.94, -8.6)], .025, STEEL, 6); k.lathe([(.12, 0), (.12, .16), (.05, .22), (.05, .34), (0, .34)], (0, 3.9, -8.5), STEEL, 14, (0, 0, -PI / 2))
    skids(k, 1.36, 0, -2.2, 1.9, (1.05, -1.35), .5, .05, MATTE)
    # Mitrailleuses de sabord sur leur bras, caisse et bande.
    k.box((.5, .05, .08), (1.36, .8, -1.45), STEEL, .01, twins=TWO).rod((1.58, .82, -1.45), (1.58, 1.16, -1.45), .025, STEEL, 8, twins=TWO).box((.09, .13, .5), (1.6, 1.14, -1.4), BLACK, .015, twins=TWO).rod((1.6, 1.22, -1.15), (1.6, 1.22, -.42), .016, BLACK, 10, twins=TWO).rod((1.6, 1.17, -1.15), (1.6, 1.17, -.7), .012, BLACK, 8, twins=TWO).box((.16, .2, .26), (1.44, .98, -1.42), OLIVE, .012, twins=TWO).tube([(1.5, 1.16, -1.38), (1.55, 1.24, -1.38), (1.6, 1.22, -1.38)], .022, m((.35, .22, .06), .35, .5, 60, .3), 6, TWO); [k.box((.02, .1, .02), (1.6 + s * .05, 1.12, -1.66), BLACK, .004, twins=TWO) for s in (-1, 1)]
    # Paniers à roquettes.
    k.box((.9, .07, .3), (1.6, .74, .35), STEEL, .015, twins=TWO).lathe([(.2, -.75), (.205, -.7), (.205, .72), (.2, .75), (0, .75)], (2.0, .56, .35), OLIVE, 24, (PI / 2, 0, 0), 0, TWO)
    for i, j in [(0, 0)] + [(1, a) for a in range(6)] + [(2, a) for a in range(12)]: a = 2 * PI * j / max(1, 6 * i); k.lathe([(.034, 0), (.034, .004), (0, .004)], (2.0 + math.cos(a) * .075 * i, .56 + math.sin(a) * .075 * i, 1.1), BLACK, 10, (PI / 2, 0, 0), 0, TWO)
    k.plate([(2.2, .58), (2.5, .3), (2.62, .28), (2.7, .6)], .03, BLACK, bevel=.006).rod((0, 2.6, 1.7), (0, 3.2, 1.45), .01, BLACK, 5).lathe([(.06, 0), (.06, .06), (0, .1)], (0, 4.3, -8.75), RED, 10).lathe([(0, 0), (.1, .01), (.11, .06), (0, .1)], (.3, .56, 2.6), LAMP, 16, (PI, 0, 0), 0); return k
def rotor_two():
    """Rotor bipale de 7,3 m et sa barre stabilisatrice."""
    k = Kit(.45); turn = spin('Y', 2); blade(k, .5, 7.3, .53, m((.03, .032, .03), .6, .1, 60, .04), turn, twist=(.15, .03)); blade(k, 7.0, 7.306, .534, m((.6, .4, .03), .5, 0, 40, .03), turn, twist=(.035, .03)); k.box((1.5, .1, .22), (0, -.05, 0), STEEL, .03, steps=2).lathe([(.13, -.16), (.15, 0), (.1, .14), (0, .18)], mat=STEEL, n=18).rod((0, .16, -1.4), (0, .16, 1.4), .02, STEEL, 8); [k.lathe([(0, -.12), (.05, -.08), (.05, .08), (0, .12)], (0, .16, z), STEEL, 12, (PI / 2, 0, 0), 0) for z in (-1.4, 1.4)]; return k
def rotor_tail():
    """Rotor de queue bipale, axe x."""
    k = Kit(1.); turn = spin('X', 2, Matrix.Rotation(PI / 2, 4, 'Z')); blade(k, .12, 1.3, .22, m((.03, .032, .03), .6, .1, 60, .04), turn, twist=(.14, .06)); blade(k, 1.18, 1.305, .223, m((.6, .4, .03), .5, 0, 40, .03), turn, twist=(.065, .06)); k.lathe([(.07, -.05), (.08, 0), (.05, .08), (0, .09)], mat=STEEL, n=14, turn=(0, 0, -PI / 2)); return k


def airliner():
    """Biréacteur moyen-courrier de 37 m : hublots, portes, ailes en flèche à ailettes, réacteurs à grand taux de dilution."""
    k = Kit(.22); b = Body([(-19.2, .16, 4.7, 5.2, 2.), (-17.5, .5, 4.2, 5.5, 2.), (-14, 1.15, 3.1, 5.72, 2.), (-10.5, 1.7, 2.25, 5.84, 2.), (-7, 1.97, 1.92, 5.87, 2.), (12, 1.97, 1.92, 5.87, 2.), (14.4, 1.82, 1.98, 5.78, 2.), (16.4, 1.4, 2.16, 5.1, 2.), (17.7, .86, 2.5, 4.3, 2.), (18.3, .42, 2.85, 3.86, 2.), (18.5, .1, 3.2, 3.52, 2.)]); b.build(k, WHITE, 90, 48)
    b.pane(k, 15.35, 16.6, 34, 88.5, GLASS, .012, 8, 12, TWO, 3.).side(k, 14.75, 15.5, 4.45, 4.95, GLASS, .012, -.25, round=.1, dense=3.); [k.tube([b.at(z, math.radians(a), .016) for z in np.linspace(15.35, 16.6, 7)], .022, WHITE, 5, TWO) for a in (61, 34)]
    b.skin(k, lambda u, v: (lambda z, y: (b.x(z, y) + .008 + .035 * smooth(.3, 0, u), y, z))(-17.6 + 34.6 * u, 3.1 + 1.35 * smooth(.45, 0, u) + (.42 + .5 * smooth(.45, 0, u)) * v), 90, 3, PAINT, TWO, 1.)
    # Hublots : une pièce et ses copies sur la partie droite du fuselage, un par un sur l'arrière effilé.
    def window(base, copies): b.skin(k, lambda u, v: (lambda a, r: (lambda y, z: (b.x(z, y) + .009, y, z))(4.33 + r * math.sin(a) * .17, base + r * math.cos(a) * .115))(2 * PI * u, .02 + .98 * v), 12, 1, GLASS, tuple([move(z=z - base) for z in copies] + [Kit.mirror() @ move(z=z - base) for z in (base, *copies)]), 16.)
    zs = [float(z) for z in np.arange(-11.6, 13.2, .533) if abs(z - 1.4) > .2]; straight = [z for z in zs if -6.8 < z < 11.8]
    window(straight[0], straight[1:]); [window(z, ()) for z in zs if z not in straight]
    for z, h in ((13.4, 1.86), (-13.2, 1.7), (1.4, 1.1), (.55, 1.1)): w = .43 if h > 1.5 else .27; y = 3.35 if h > 1.5 else 3.7; b.seam(k, [(z - w, y), (z - w, y + h), (z + w, y + h), (z + w, y), (z - w, y)], .016)
    [b.hoop(k, z, .008, m((.5, .5, .49), .5, 0, 30, 0), 48) for z in (-14, -8.5, -3.2, 5.6, 10.4, 14.2)]
    # Voilure en flèche, dièdre, ailettes, carénages de volets.
    wing(k, [(0, 2.35, 5.0, 8.0, .13), (1.9, 2.42, 4.2, 7.0, .13), (6.0, 2.9, 1.5, 4.1, .115), (12, 3.55, -2.1, 2.5, .105), (16.4, 4.02, -4.75, 1.5, .1), (16.9, 4.3, -5.2, 1.25, .09), (17.1, 5.1, -5.95, .95, .08), (17.25, 6.1, -6.8, .5, .07)], SKIN); [k.tube([(x, y, z), (x, y - .22, z - 1.), (x, y - .1, z - 2.7)], .15, SKIN, 8, TWO, squash=1.3) for x, y, z in ((3.6, 2.45, -.6), (7.6, 2.95, -1.4), (11., 3.32, -3.))]
    f = Body([(-5.5, .3, 2., 2.7, 2.), (-3.5, 1.6, 1.62, 3., 2.6), (2., 2.05, 1.5, 3.1, 2.8), (5.2, 1.5, 1.66, 2.9, 2.5), (7., .3, 1.95, 2.4, 2.)]); f.build(k, SKIN, 24, 28)
    # Réacteurs : nacelle, lèvre polie, soufflante, tuyère, mât.
    c = (5.75, 1.62, 2.6); turn = (PI / 2, 0, 0); k.lathe([(1.0, -1.9), (1.14, -1.2), (1.2, 0), (1.17, 1.3), (1.08, 1.78)], c, PAINT, 40, turn, 0, TWO, cap=False).lathe([(1.08, 1.78), (1.03, 1.86), (.95, 1.82), (.9, 1.6)], c, CHROME, 40, turn, 0, TWO, cap=False).lathe([(.9, 1.6), (.88, .9), (0, .9)], c, BLACK, 32, turn, 0, TWO, cap=False).lathe([(.62, -2.6), (.72, -1.9), (.8, -1.2)], c, STEEL, 28, turn, 0, TWO, cap=False).lathe([(0, -3.3), (.22, -2.9), (.42, -2.2), (.5, -1.9)], c, STEEL, 24, turn, 0, TWO, cap=False).lathe([(1., -1.88), (.6, -1.86)], c, BLACK, 32, turn, 0, TWO, cap=False)
    for i in range(20): a = 2 * PI * i / 20; k.box((.2, .66, .015), (c[0] + math.sin(a) * .22, c[1] + math.cos(a) * .22, c[2] + 1.05), STEEL, .0, (0, .6, -a), twins=TWO)
    k.lathe([(.26, 0), (.2, .24), (.1, .4), (0, .46)], (c[0], c[1], c[2] + .96), BLACK, 20, turn, 0, TWO); k.plate([(3.7, 2.6), (2.2, 3.05), (-1.4, 3.), (-.9, 2.6)], .3, SKIN, (5.75, 0, 0), bevel=.06, twins=TWO)
    # Empennages.
    wing(k, [(5.1, 0, -11.6, 6.6, .08), (6.2, 0, -13.2, 5.2, .1), (11.6, 0, -17.6, 2.1, .1), (11.8, 0, -17.9, 1.6, .08)], PAINT, (), upright=True); wing(k, [(0, 5., -14.6, 4., .1), (6.1, 5.62, -18.2, 1.5, .09), (6.25, 5.64, -18.5, 1., .08)], SKIN)
    for x, y, z, mat in ((17., 4.12, -4.9, RED), (0, 5.88, 1., RED), (0, 1.5, 0., RED)): k.lathe([(.09, 0), (.08, .1), (0, .14)], (x, y, z), mat, 10, bevel=0)
    return k
def airliner_gear():
    """Train sorti de l'avion de ligne : deux jambes principales, une jambe avant, trappes."""
    k = Kit(.5); k.rod((3.8, .55, -.8), (3.5, 2.5, -.6), .11, CHROME, 14, twins=TWO).rod((3.75, 1.1, -.8), (2.2, 2.3, -.7), .06, STEEL, 8, twins=TWO).rod((3.3, .55, -.8), (4.3, .55, -.8), .07, STEEL, 10, twins=TWO).box((.05, 1.2, .9), (4.05, 1.4, -.7), WHITE, .02, twins=TWO)
    for x in (3.45, 4.12): wheel(k, .55, .36, (x, .55, -.8), TWO, 'truck', ALU)
    k.rod((0, .4, 13.0), (0, 2.3, 13.1), .08, CHROME, 12).rod((-.3, .4, 13.0), (.3, .4, 13.0), .05, STEEL, 8); wheel(k, .4, .22, (.24, .4, 13.0), TWO, 'truck', ALU); k.box((.04, .7, 1.3), (.36, 1.5, 13.5), WHITE, .015, twins=TWO).lathe([(0, 0), (.09, .01), (.1, .06)], (0, 1.4, 13.16), LAMP, 14, (PI / 2, 0, 0), 0); return k


PROPS = {'seaplane': seaplane, 'propeller': propeller, 'helicopter': light_helicopter, 'helicopter-argos': lambda: light_helicopter(True), 'rotor-four': rotor_four, 'helicopter-army': gunship, 'rotor-two': rotor_two, 'rotor-tail': rotor_tail, 'airliner': airliner, 'airliner-gear': airliner_gear}
