"""Mobilier de rue, de port, de chantier et de plage."""
from kit import *

TWO, FOUR = (Kit.mirror(),), (Kit.mirror(), Kit.mirror((1, 1, -1)), Kit.mirror((-1, 1, -1)))
GREEN, GREY, YELLOW, ORANGE = m((.03, .09, .045), .5, .1, 40, .04), m((.16, .165, .17), .55, .1, 50, .05), m((.62, .42, .04), .45, 0, 40, .05), m((.75, .16, .02), .55, 0, 60, .06)
LEAVES, BARK, SOIL = m((.055, .14, .035), .7, 0, 30, .1, two=1), m((.085, .06, .04), .95, 0, 18, .9), m((.05, .033, .02), 1, 0, 40, .9)
TLEAF = m(HALF, .7, 0, 30, .1, True, contrast=.7)
def bolts(k, r, y, n=4, mat=STEEL): [k.rod((math.cos(a) * r, y, math.sin(a) * r), (math.cos(a) * r, y + .02, math.sin(a) * r), .012, mat, 6) for a in [2 * PI * i / n + PI / 4 for i in range(n)]]


def barrel():
    k = Kit(1.2); k.lathe([(.27, .015), (.285, 0), (.29, .02), (.282, .04), (.282, .28), (.296, .295), (.282, .31), (.282, .58), (.296, .595), (.282, .61), (.282, .85), (.29, .87), (.285, .89), (.272, .885), (.268, .862), (0, .862)], mat=m(HALF, .55, .1, 25, .15, True, contrast=1.3), n=32)
    return k.lathe([(.035, 0), (.035, .014), (.025, .02), (0, .02)], (.18, .862, 0), STEEL, 10).lathe([(.02, 0), (.02, .014), (0, .014)], (-.17, .862, .06), STEEL, 10)
def lamp():
    """Lampadaire : fût cannelé sur socle, lanterne vitrée au sommet, à la hauteur où le jeu pose sa lumière."""
    k = Kit(1.); k.lathe([(.2, 0), (.2, .05), (.15, .09), (.14, .62), (.16, .66), (.12, .72), (.09, .8)], mat=STEEL, n=20, cap=False).lathe([(.085, .8), (.075, 2.2), (.09, 2.24), (.09, 2.3), (.07, 2.34), (.05, 5.45)], mat=STEEL, n=24, warp=lambda a, y: 1 + .05 * math.cos(a * 8), cap=False).lathe([(.05, 5.45), (.1, 5.5), (.06, 5.56), (.05, 5.66), (.13, 5.72), (.17, 5.76), (.17, 5.79), (0, 5.8)], mat=STEEL, n=20)
    k.lathe([(.15, 5.79), (.21, 5.9), (.24, 6.3)], mat=LAMP, n=6, cap=False, bevel=0); [k.rod((math.cos(a) * .155, 5.78, math.sin(a) * .155), (math.cos(a) * .247, 6.32, math.sin(a) * .247), .012, STEEL, 6) for a in np.linspace(0, 2 * PI, 7)[:-1]]; k.lathe([(.27, 6.3), (.3, 6.33), (.24, 6.38), (.1, 6.52), (.05, 6.55), (.05, 6.6), (.03, 6.64), (0, 6.7)], mat=STEEL, n=18)
    k.rod((-.42, 5.3, 0), (.42, 5.3, 0), .014, STEEL, 8); [k.lathe([(0, 0), (.026, .02), (0, .045)], (x, 5.28, 0), STEEL, 10) for x in (-.42, .42)]; k.box((.11, .3, .01), (0, .25, .143), GREY, .006); bolts(k, .175, .04); return k
def post():
    """Poteau électrique en bois : traverses, isolateurs, transformateur, échelons."""
    k = Kit(.9); k.lathe([(.125, 0), (.12, 1.5), (.09, 8), (0, 8.05)], mat=m((.1, .07, .045), .9, 0, 14, .7, streak=1), n=14)
    for y, w in ((7.2, 1.7), (6.6, 1.1)):
        k.box((w, .11, .1), (0, y, .1), WOOD_DARK, .008); [k.rod((x, y - .0, .12), (0, y - .42, .1), .012, STEEL, 6) for x in (-w * .35, w * .35)]
        for x in (-w * .45, -w * .22, w * .22, w * .45): k.lathe([(.012, 0), (.012, .06), (.045, .07), (.05, .09), (.03, .11), (.042, .13), (.03, .16), (0, .165)], (x, y + .11, .1), m((.12, .2, .16), .15, 0, 10, 0), 12)
    k.lathe([(.17, 0), (.18, .02), (.18, .62), (.17, .66), (0, .68)], (.33, 5.4, 0), GREY, 20); k.box((.2, .08, .1), (.14, 5.7, 0), STEEL, .01); [k.lathe([(.03, 0), (.045, .03), (.03, .06), (.045, .09), (.02, .12)], (.33 + x, 6.07, 0), WHITE, 10) for x in (-.08, .08)]; [k.rod((s * .08, 2.4 + i * .4, 0), (s * .24, 2.4 + i * .4, 0), .01, STEEL, 6) for i, s in enumerate((1, -1) * 5)]; return k
def light():
    """Feu tricolore : caisson, visières, fond noir ; optiques aux hauteurs attendues par le jeu."""
    k = Kit(1.2); k.lathe([(.14, 0), (.14, .03), (.085, .06), (.08, .5), (.065, .55), (.055, 4.3), (0, 4.33)], mat=GREY, n=16); k.box((.3, .96, .2), (0, 3.33, .08), BLACK, .03, steps=2).box((.5, 1.16, .015), (0, 3.23, .06), BLACK, .02).box((.12, .05, .16), (0, 3.45, .02), STEEL, .01).box((.12, .05, .16), (0, 4.1, .02), STEEL, .01)
    for y, mat in ((4.09, RED), (3.8, AMBER), (3.51, m((.01, .4, .12), .15, 0, 5, 0))):
        k.lathe([(0, .03), (.06, .022), (.098, 0)], (0, y, .182), mat, 22, (PI / 2, 0, 0), 0, cap=False).lathe([(.1, 0), (.112, 0), (.112, .02), (.1, .02)], (0, y, .18), BLACK, 22, (PI / 2, 0, 0), 0, cap=False)
        k.grid(lambda u, v: (math.cos(PI * (-.1 + 1.2 * u)) * .11, y + math.sin(PI * (-.1 + 1.2 * u)) * .11, .19 + v * (.17 * (.35 + .65 * math.sin(PI * max(0, min(1, u)))))), 16, 1, BLACK, .004)
    k.box((.13, .28, .11), (.0, 2.3, .11), BLACK, .02, steps=2); [k.box((.09, .09, .01), (0, y, .17), mat, .01) for y, mat in ((2.45, RED), (2.33, m((.01, .4, .12), .15, 0, 5, 0)))]; k.box((.1, .16, .07), (0, 1.05, .09), YELLOW, .02, steps=2).lathe([(.025, 0), (.022, .012), (0, .014)], (0, 1.12, .125), CHROME, 12, (PI / 2, 0, 0)); return k
def hydrant():
    k = Kit(1.4); body = m(HALF, .5, .05, 30, .2, True, contrast=.8); k.lathe([(.17, 0), (.17, .035), (.115, .05), (.11, .1), (.105, .46), (.14, .475), (.14, .5), (.12, .51), (.125, .56), (.1, .64), (.05, .69), (.035, .7), (.035, .74), (0, .745)], mat=body, n=24); k.lathe([(.04, 0), (.04, .035), (0, .035)], (0, .735, 0), body, 5)
    for a, r in ((0, .062), (PI / 2, .05), (-PI / 2, .05)): c, s = math.sin(a), math.cos(a); k.lathe([(r, 0), (r, .06), (r * 1.25, .065), (r * 1.25, .1), (r * .8, .115), (r * .35, .12), (r * .35, .15), (0, .15)], (c * .09, .37, s * .09), body, 16, (PI / 2, a, 0))
    bolts(k, .143, .035, 8); bolts(k, .125, .5, 8); k.tube([(.05, .35, .22), (.08, .28, .17), (.12, .27, .12), (.17, .33, .05)], .006, CHROME, 5); return k
def tree():
    """Arbre d'alignement dans sa fosse, grille de fonte au pied."""
    k = Kit(.7); k.tube([(0, 0, 0), (.03, .9, .02), (-.02, 1.9, .03), (.02, 2.9, 0)], .11, BARK, 12); k.lathe([(.24, 0), (.15, .12), (.115, .4)], mat=BARK, n=14, warp=lambda a, y: 1 + .18 * math.sin(a * 5), cap=False)
    for i, (dx, y, dz) in enumerate(((.9, 3.6, .3), (-.75, 3.8, .5), (.1, 4.4, -.85), (-.4, 4.6, -.2), (.5, 4.5, .55))): k.tube([(0, 2.5 + i * .08, 0), (dx * .4, 3. + i * .1, dz * .4), (dx, y, dz)], .045, BARK, 6)
    for i, (s, at) in enumerate((((2.3, 1.7, 2.3), (0, 2.75, 0)), ((1.6, 1.4, 1.6), (.7, 3.5, .35)), ((1.6, 1.4, 1.7), (-.6, 3.6, .3)), ((1.7, 1.4, 1.5), (0, 4.1, -.45)))): k.foliage(s, at, TLEAF, i, 300, .3)
    for s in (0, 1): [k.box((1.44, .025, .035) if not s else (.035, .025, 1.44), (0, .012, -.68 + i * .17) if not s else (-.68 + i * .17, .012, 0), STEEL, .004) for i in range(9) if abs(i - 4) > 0 or 1]
    k.box((1.5, .02, 1.5), (0, 0, 0), SOIL, 0); return k
def busstop():
    """Abribus : verre, banc à lattes, toit bombé, caisson d'affichage, poteau d'arrêt."""
    k = Kit(1.); g = m((.1, .16, .18), .06, .2, 5, 0); [k.box((.07, 2.36, .07), (x, 0, z), STEEL, .012) for x in (-1.55, 1.55) for z in (-.62, .5)]; k.grid(lambda u, v: ((u - .5) * 3.4, 2.36 + .12 * math.sin(PI * v), -.72 + v * 1.5), 2, 12, GREY, .05); [k.box((1.46, 1.75, .014), (x, .42, -.62), g, .004) for x in (-.76, .76)]; k.box((3.1, .05, .05), (0, .38, -.62), STEEL, .008).box((3.1, .05, .05), (0, 2.18, -.62), STEEL, .008).box((.05, 1.85, .05), (0, .38, -.62), STEEL, .008); k.box((.014, 1.75, .95), (1.55, .42, -.08), g, .004)
    k.box((.12, 1.75, 1.15), (-1.55, .38, -.06), GREY, .03, steps=2).box((.004, 1.5, .95), (-1.485, .5, -.06), m((.35, .12, .08), .3, 0, 8, .0), 0).box((.004, .5, .8), (-1.48, .62, -.06), WHITE, 0).box((.004, .1, .6), (-1.478, 1.6, -.06), WHITE, 0)
    [k.box((2.1, .035, .09), (.25, .45, -.42 + i * .11), WOOD, .008) for i in range(4)]; [k.tube([(x, 0, -.25), (x, .43, -.25), (x, .43, -.45)], .022, STEEL) for x in (-.55, 1.05)]; k.box((.62, .42, .012), (.55, 1.3, -.6), WHITE, .004).box((.55, .06, .004), (.55, 1.6, -.592), m((.02, .1, .35), .4, 0, 8, 0), 0); [k.box((.5, .012, .003), (.55, 1.36 + i * .035, -.592), BLACK, 0) for i in range(6)]
    k.rod((1.75, 0, .62), (1.75, 2.75, .62), .03, STEEL, 12); k.box((.44, .44, .02), (1.75, 2.3, .65), m((.02, .1, .35), .4, 0, 8, 0), .03, steps=2).box((.26, .15, .004), (1.75, 2.46, .662), WHITE, .02).box((.3, .2, .012), (1.75, 1.35, .65), WHITE, .006); return k
def mailbox():
    k = Kit(1.2); k.box((.5, .74, .46), (0, .22, 0), PAINT, .02, steps=2); k.grid(lambda u, v: ((v - .5) * .5, .96 + math.sin(PI * u) * .24, math.cos(PI * u) * .23), 18, 1, PAINT, .012); [k.plate([(math.cos(a) * .228, math.sin(a) * .236) for a in np.linspace(0, PI, 15)], .012, PAINT, (x, .96, 0), bevel=0) for x in (-.244, .244)]
    [k.box((.06, .24, .06), (x, 0, z), PAINT, .008) for x in (-.21, .21) for z in (-.19, .19)]; k.box((.4, .15, .02), (0, 1.0, .212), STEEL, .01, (-.45, 0, 0)).box((.3, .02, .03), (0, 1.02, .24), CHROME, .008); k.box((.3, .2, .006), (0, .62, .233), WHITE, .004); [k.box((.22, .014, .003), (0, .66 + i * .04, .237), BLACK, 0) for i in range(4)]; k.box((.36, .3, .012), (0, .26, .232), PAINT, .01); return k
def planter():
    k = Kit(1.); k.lathe([(.5, 0), (.56, .02), (.6, .46), (.66, .48), (.66, .55), (.58, .55), (.56, .47), (0, .47)], mat=CONCRETE, n=4, turn=(0, PI / 4, 0), bevel=.012); k.box((.78, .03, .78), (0, .47, 0), SOIL, 0)
    k.foliage((1.0, .7, 1.0), (0, .45, 0), TLEAF, 3, 200, .17); [k.foliage((.3, .3, .3), (x, .85, z), m(c, .6, 0, 20, .1), i, 20, .1, False) for i, (x, z, c) in enumerate(((.3, .2, (.6, .05, .12)), (-.3, .1, (.7, .4, .05)), (.05, -.32, (.6, .05, .12))))]; return k
def flowers():
    k = Kit(1.2); [k.rock((.24, .16, .2), (math.cos(a) * .86 * (1.12 if i % 2 else 1), -.03, math.sin(a) * .86), STONE, i, .2, 2, .1) for i, a in enumerate(np.linspace(0, 2 * PI, 25)[:-1])]; k.rock((1.65, .22, 1.65), (0, 0, 0), SOIL, 4, .2, 3, .2); rnd = np.random.default_rng(3); k.foliage((1.5, .36, 1.5), (0, .1, 0), LEAVES, 5, 220, .15, False)
    for i in range(34): a, r = i * 2.4, .72 * math.sqrt((i + .5) / 34); x, z, y = math.cos(a) * r, math.sin(a) * r, .38 + rnd.uniform(-.06, .1); k.rod((x, .1, z), (x, y, z), .005, LEAVES, 4, None, 0).lathe([(.014, .0), (.06, .02), (.05, .035), (.018, .024), (0, .032)], (x, y, z), TLEAF if i % 3 else YELLOW, 7, (rnd.uniform(-.4, .4), 0, rnd.uniform(-.4, .4)), 0, warp=lambda a, y: 1 + .22 * math.cos(a * 7))
    return k
def hedge(): k = Kit(.7); k.box((.56, 1.02, 1.8), (0, .04, 0), m((.018, .045, .014), 1, 0, 20, .8), .08); [k.foliage((.86, .75, .86), (0, y, z), TLEAF, i, 170, .15, False) for i, (y, z) in enumerate([(a, b) for a in (.0, .5) for b in (-.66, 0, .66)])]; return k
def bollard(): return Kit(1.6).lathe([(.13, 0), (.13, .03), (.095, .05), (.08, .12), (.075, .7), (.09, .72), (.09, .75), (.075, .77), (.07, .82), (.085, .86), (.08, .93), (.045, .975), (0, .985)], mat=m((.02, .022, .024), .45, .1, 60, .08), n=20).lathe([(.079, .6), (.082, .6), (.082, .68), (.079, .68)], mat=WHITE, n=20, cap=False)
def dumpster():
    """Benne à ordures : cuve évasée, nervures, poches de levage, deux couvercles, roulettes."""
    k = Kit(1.); b = m(HALF, .6, .05, 22, .2, True, contrast=1.3); k.plate([(-.95, .2), (.85, .2), (1.0, .78), (1.0, 1.02), (-1.0, 1.26), (-1.0, .4)], 1.36, b, turn=(0, -PI / 2, 0) if 0 else (0, 0, 0)); 
    for z in (-.6, -.05, .5): k.box((.05, .72, .06), (.69, .3, z), b, .01, twins=TWO)
    k.box((.1, .16, 1.1), (.72, .7, -.05), b, .015, twins=TWO).box((.02, .1, 1.0), (.775, .73, -.05), BLACK, 0, twins=TWO); k.box((1.44, .07, .07), (0, 1.0, 1.0), b, .012).box((.06, .06, 2.02), (.69, 1.1, 0), b, .01, (.12, 0, 0), twins=TWO)
    for x in (.345,): k.box((.67, .035, 2.04), (x, 1.13, 0), PLASTIC, .014, (.12, 0, 0), twins=TWO, steps=2); [k.box((.58, .02, .05), (x, 1.17 - z * .12, z), PLASTIC, .008, (.12, 0, 0), twins=TWO) for z in (-.7, -.25, .2, .65)]
    k.rod((-.7, 1.27, -1.03), (.7, 1.27, -1.03), .018, STEEL, 8); [(k.lathe([(.05, -.025), (.075, -.02), (.075, .02), (.05, .025)], (x, .075, z), RUBBER, 16, (0, 0, -PI / 2)), k.box((.07, .1, .05), (x, .11, z), STEEL, .006)) for x in (-.55, .55) for z in (-.8, .7)]; k.box((.3, .2, .004), (0, .55, .936), WHITE, 0, (.255, 0, 0)); return k
def cone():
    k = Kit(1.6); k.box((.38, .03, .38), (0, 0, 0), BLACK, .012, steps=2); return k.lathe([(.145, .03), (.13, .05), (.03, .69), (.022, .7), (.016, .69)], mat=ORANGE, n=22).lathe([(.1015, .25), (.1025, .25), (.0785, .4), (.0775, .4)], mat=WHITE, n=22, cap=False).lathe([(.0695, .455), (.0705, .455), (.0535, .56), (.0525, .56)], mat=WHITE, n=22, cap=False)
def barrier():
    """Glissière de chantier en béton, bandes et feu."""
    k = Kit(1.); k.plate([(-.25, 0), (.25, 0), (.25, .08), (.16, .3), (.09, .8), (-.09, .8), (-.16, .3), (-.25, .08)], 2.38, CONCRETE, plane='xy', bevel=.012); [k.box((.02, .1, .2), (.135, .46, z), ORANGE if i % 2 else WHITE, .002, (0, 0, .14), twins=TWO) for i, z in enumerate(np.linspace(-1.0, 1.0, 10))]
    [k.tube([(0, .78, z - .12), (0, .88, z - .09), (0, .88, z + .09), (0, .78, z + .12)], .012, STEEL, 6) for z in (-.7, .7)]; k.box((.1, .06, .08), (0, .8, 0), YELLOW, .01).lathe([(.07, -.03), (.08, -.02), (.08, .02), (.07, .03), (0, .034)], (0, .93, 0), AMBER, 18, (0, 0, PI / 2)); return k
def kiosk():
    """Kiosque à journaux : soubassement à panneaux, comptoir, présentoirs, auvent rayé, corniche."""
    k = Kit(.85); k.box((1.96, 2.3, 1.7), (0, .06, -.12), PAINT, .03, steps=2).box((2.06, .08, 1.8), (0, 0, -.12), CONCRETE, .01); k.box((2.2, .12, 1.96), (0, 2.34, -.1), PAINT, .03, steps=2).lathe([(1.2, 0), (.95, .16), (.3, .42), (.06, .47), (.05, .6), (0, .66)], (0, 2.44, -.1), GREY, 4, (0, PI / 4, 0), .01)
    k.box((1.5, .95, .05), (0, 1.12, .715), BLACK, .01).box((1.6, .06, .4), (0, 1.06, .85), WOOD, .012); [k.box((.42, .66, .02), (x, .28, .74), PAINT, .012, steps=2) for x in (-.62, 0, .62)]; colours = [(.5, .04, .04), (.03, .15, .4), (.6, .45, .05), (.05, .25, .1), (.5, .5, .48), (.35, .1, .3)]
    [k.box((.19, .25, .012), (-.62 + (i % 6) * .245, 1.16 + (i // 6) * .3, .75), m(colours[(i * 5 + i // 6) % 6], .35, 0, 12, 0), .002) for i in range(18)]; [k.box((.22, .05 + .012 * i, .28), (-.6 + i * .3, 1.12, .86), WHITE, .004) for i in range(5)]
    [k.box((.012, .28, .2), (1.0, .5 + (i // 5) * .4, -.65 + (i % 5) * .27), m(colours[(i * 3 + 1) % 6], .35, 0, 12, 0), .002, twins=TWO) for i in range(15)]
    for i in range(12): x = -1.1 + (i + .5) * 2.2 / 12; k.grid(lambda u, v, x=x: (x + (v - .5) * .1835, 2.3 - u * .42 - .02 * math.sin(PI * v) * u, .76 + u * .72), 6, 2, TLEAF if i % 2 else WHITE, .008).grid(lambda u, v, x=x: (x + (v - .5) * .1835, 1.88 - u * (.08 + .05 * math.sin(PI * v)), 1.48), 1, 6, TLEAF if i % 2 else WHITE, .006)
    [k.rod((x, 1.9, 1.45), (x, 1.3, .74), .012, STEEL, 6) for x in (-1.0, 1.0)]; k.box((1.2, .2, .02), (0, 2.12, .74), WHITE, .01); return k
def fountain():
    """Fontaine à deux vasques : margelle moulurée, eau, balustre, jets."""
    k = Kit(.8); water = m((.05, .16, .19), .06, .1, 6, .3); k.lathe([(1.7, 0), (1.7, .1), (1.6, .14), (1.56, .44), (1.68, .5), (1.72, .58), (1.66, .62), (1.44, .62), (1.42, .55), (1.42, .2), (0, .18)], mat=STONE, n=40).lathe([(1.425, .5), (0, .5)], mat=water, n=40, cap=False)
    k.lathe([(.44, .18), (.44, .5), (.36, .6), (.22, .68), (.17, .8), (.25, .98), (.22, 1.12), (.14, 1.24), (.2, 1.36), (.32, 1.42), (.82, 1.56), (.9, 1.64), (.86, 1.67), (.78, 1.62), (.2, 1.56), (.14, 1.62), (.1, 1.8), (.17, 1.92), (.12, 2.02), (.2, 2.08), (.46, 2.18), (.48, 2.23), (.42, 2.22), (.1, 2.18), (.08, 2.3), (.13, 2.42), (.06, 2.54), (0, 2.58)], mat=STONE, n=36); k.lathe([(.8, 1.63), (.1, 1.63)], mat=water, n=36, cap=False)
    for i in range(10): a = 2 * PI * i / 10; c, s = math.cos(a), math.sin(a); k.tube([(c * .87, 1.64, s * .87), (c * .97, 1.5, s * .97), (c * 1.03, 1.1, s * 1.03), (c * 1.06, .5, s * 1.06)], .012, LAMP, 5); k.box((.16, .3, .04), (c * 1.585, .14, s * 1.585), STONE, .015, (0, -a + PI / 2, 0))
    return k
def statue():
    """Statue de bronze sur piédestal mouluré : fondateur en manteau, main sur la canne."""
    k = Kit(1.); br = m((.075, .12, .09), .5, .3, 14, .25, worn=(.16, .09, .03), wear=.35); k.box((1.24, .14, 1.24), (0, 0, 0), STONE, .02).box((1.06, .1, 1.06), (0, .14, 0), STONE, .02).box((.84, .74, .84), (0, .24, 0), STONE, .012).box((1.0, .08, 1.0), (0, .98, 0), STONE, .02).box((.9, .14, .9), (0, 1.06, 0), STONE, .02); k.box((.5, .3, .015), (0, .45, .425), br, .01)
    k.lathe([(.27, 0), (.25, .12), (.2, .5), (.17, .8), (.19, .95), (.235, 1.2), (.25, 1.38), (.2, 1.47), (.08, 1.52), (.065, 1.6)], (0, 1.2, 0), br, 28, warp=lambda a, y: (1 + (.12 * math.sin(a * 9) if y < .8 else 0) * (1 - y / .8)) * (1.12 - .28 * abs(math.sin(a)))); k.lathe([(0, 0), (.07, .015), (.098, .07), (.108, .14), (.1, .21), (.06, .265), (0, .28)], (0, 2.76, .015), br, 20, warp=lambda a, y: 1.08 - .16 * abs(math.cos(a)))
    k.box((.03, .05, .05), (0, 2.86, .11), br, .012).lathe([(.17, 0), (.18, .015), (.12, .03), (.11, .15), (0, .16)], (0, 2.99, 0), br, 22); k.tube([(-.22, 2.6, 0), (-.31, 2.4, .02), (-.33, 2.16, .1), (-.3, 2.02, .26)], .06, br, 10).tube([(.22, 2.6, 0), (.3, 2.38, -.02), (.26, 2.14, .04), (.08, 2.1, .2)], .06, br, 10); k.rod((-.3, 1.2, .3), (-.3, 2.06, .28), .015, br, 8).lathe([(0, 0), (.045, .03), (0, .06)], (-.3, 2.02, .28), br, 10)
    [k.box((.1, .08, .27), (x, 1.2, .1), br, .03, steps=2) for x in (-.09, .1)]; return k
def bench():
    """Banc public : fonte ouvragée, lattes, dossier incliné derrière (-z)."""
    k = Kit(1.2); slat = m(HALF, .6, 0, 60, .25, True, contrast=1.2, streak=1); [k.box((1.8, .032, .07), (0, .425 - .012 * abs(i - 2), -.2 + i * .092), slat, .008) for i in range(5)]; [k.box((1.8, .075, .028), (0, .53 + i * .1, -.255 - i * .022), slat, .008, (-.2, 0, 0)) for i in range(4)]
    for x in (-.72, .72): k.tube([(x, 0, .22), (x, .06, .17), (x, .3, .2), (x, .4, .22), (x, .41, -.2), (x, .55, -.28), (x, .92, -.37)], .02, BLACK, 8).tube([(x, .41, -.17), (x, .2, -.2), (x, 0, -.3)], .02, BLACK, 8).tube([(x, .4, .21), (x, .6, .23), (x, .66, .15), (x, .64, -.2), (x, .66, -.29)], .016, BLACK, 8).tube([(x, .12, -.2), (x, .2, -.02), (x, .13, .16)], .012, BLACK, 6)
    return k
def sign():
    k = Kit(1.4); k.rod((0, 0, 0), (0, 2.4, 0), .032, ALU, 14); k.lathe([(.1, 0), (.1, .015), (.04, .04)], mat=STEEL, n=16); k.box((1., .66, .022), (0, 1.7, .05), WHITE, .008).box((.95, .61, .004), (0, 1.725, .063), PAINT, 0); [k.box((w, .055, .003), (x, y, .067), WHITE, 0) for w, x, y in ((.66, -.08, 2.18), (.5, -.16, 2.04), (.58, -.12, 1.9))]; k.plate([(.3, 1.86), (.42, 1.98), (.3, 2.1), (.3, 2.02), (.2, 2.02), (.2, 1.94), (.3, 1.94)], .003, WHITE, (.0, -.06, .068), plane='xy', bevel=0); [k.box((.08, .04, .05), (0, y, .025), STEEL, .006) for y in (1.8, 2.24)]; return k
def bin():
    """Corbeille à lattes, cerclages, capot et sac."""
    k = Kit(1.4); k.lathe([(.24, .1), (.25, .92), (.23, .92), (.22, .12), (0, .12)], mat=BLACK, n=20); [k.box((.075, .8, .02), (math.sin(a) * .275, .12, math.cos(a) * .275), PAINT, .006, (0, a, 0)) for a in np.linspace(0, 2 * PI, 21)[:-1]]; [k.lathe([(.286, y), (.294, y), (.294, y + .035), (.286, y + .035)], mat=STEEL, n=24, cap=False) for y in (.18, .82)]; k.lathe([(.31, .94), (.32, .96), (.3, 1.0), (.17, 1.05), (.16, 1.03)], mat=STEEL, n=24, cap=False)
    k.lathe([(.23, .9), (.262, .945), (.27, .9)], mat=PLASTIC, n=24, warp=lambda a, y: 1 + .02 * math.sin(a * 11), cap=False); [k.rod((math.cos(a) * .2, 0, math.sin(a) * .2), (math.cos(a) * .2, .12, math.sin(a) * .2), .02, STEEL, 8) for a in (.5, 2.6, 4.7)]; return k
def manhole():
    k = Kit(2.); iron = m((.06, .057, .053), .7, .25, 40, .3); k.lathe([(.33, 0), (.33, .012), (.3, .016), (.295, .01), (.29, .016), (0, .016)], mat=iron, n=32); [k.box((.05, .008, .05), (x * .075, .014, z * .075), iron, .003) for x in range(-3, 4) for z in range(-3, 4) if x * x + z * z < 11 and (x + z) % 2 == 0]; return k
def rack():
    k = Kit(1.4); [k.tube([(0, 0, z - .3), (0, .55, z - .3), (0, .72, z - .24), (0, .8, z - .1), (0, .8, z + .1), (0, .72, z + .24), (0, .55, z + .3), (0, 0, z + .3)], .024, CHROME, 10) for z in (-.8, 0, .8)]; [k.lathe([(.06, 0), (.06, .01), (.03, .016)], (0, 0, z + s), STEEL, 14) for z in (-.8, 0, .8) for s in (-.3, .3)]; return k
def recycling():
    k = Kit(1.); k.lathe([(.62, 0), (.68, .03), (.7, .9), (.66, 1.2), (.5, 1.46), (.2, 1.58), (0, 1.6)], mat=PAINT, n=32, warp=lambda a, y: 1 + .05 * math.cos(4 * a)); [k.lathe([(.68, y), (.72, y + .02), (.68, y + .04)], mat=PAINT, n=32, warp=lambda a, y: 1 + .05 * math.cos(4 * a), cap=False) for y in (.25, .85)]
    for s in (1, -1): k.lathe([(.13, 0), (.15, .02), (.15, .06), (.11, .06), (.1, 0)], (0, 1.24, .6 * s), BLACK, 20, (s * (PI / 2 - .35), 0, 0)); k.box((.5, .34, .012), (0, .45, .735 * s), WHITE, .006)
    k.tube([(-.16, 1.56, 0), (-.13, 1.68, 0), (.13, 1.68, 0), (.16, 1.56, 0)], .02, STEEL); return k
def metro():
    """Bouche de métro : trémie à marches, garde-corps de fonte, candélabres et enseigne."""
    k = Kit(.8); iron = m((.03, .075, .05), .5, .1, 40, .08); [k.box((1.5, .02, .3), (0, .02 - i * .0025, 1.35 - i * .3), m(tuple(q * (1 - i * .09) for q in (.3, .29, .27)), .9, 0, 30, .3), .004) for i in range(10)]; [k.box((1.5, .006, .03), (0, .04 - i * .0025, 1.49 - i * .3), YELLOW, 0) for i in range(5)]
    for x in (-.85, .85): k.box((.2, .22, 3.04), (x, 0, 0), STONE, .02); [k.rod((x, .2, z), (x, 1.02, z), .011, iron, 6) for z in np.linspace(-1.35, 1.35, 23)]; k.box((.06, .04, 3.), (x, 1.0, 0), iron, .012).box((.035, .025, 3.), (x, .32, 0), iron, .006); [k.lathe([(.06, 0), (.06, .06), (.04, .08), (.035, .8), (.05, .84), (.06, .9), (0, .97)], (x, .2, z), iron, 12) for z in (-1.45, 1.45)]
    k.box((1.9, .22, .2), (0, 0, -1.52), STONE, .02); [k.rod((x, .2, -1.5), (x, 1.02, -1.5), .011, iron, 6) for x in np.linspace(-.72, .72, 13)]; k.box((1.76, .04, .06), (0, 1.0, -1.5), iron, .012)
    k.lathe([(.07, 0), (.05, .1), (.035, 2.3), (.05, 2.36), (0, 2.4)], (.85, 1.1, 1.45), iron, 14); k.box((.66, .66, .08), (.85, 2.5, 1.45), m((.02, .09, .32), .35, 0, 10, 0), .06, steps=2); [k.plate([(-.2, -.18), (-.13, -.18), (-.13, .06), (0, -.1), (.13, .06), (.13, -.18), (.2, -.18), (.2, .18), (.13, .18), (0, 0), (-.13, .18), (-.2, .18)], .006, WHITE, (.85, 2.83, 1.45 + s * .042), plane='xy', bevel=0) for s in (1, -1)]
    k.lathe([(.06, 0), (.13, .08), (.13, .2), (.06, .28), (0, .29)], (-.85, 1.15, 1.45), LAMP, 18); return k
def charger(): k = Kit(1.4); k.box((.5, .08, .42), (0, 0, 0), CONCRETE, .01).box((.44, 1.42, .24), (0, .08, 0), PAINT, .05, steps=3).box((.34, .3, .01), (0, 1.05, .122), BLACK, .02, steps=2).box((.24, .12, .004), (0, 1.16, .128), m((.02, .3, .4), .1, 0, 5, 0), 0).box((.4, .04, .01), (0, 1.42, .122), m((.02, .5, .2), .2, 0, 5, 0), .004); k.box((.12, .2, .06), (0, .74, .13), BLACK, .02, steps=2); k.tube([(0, .76, .18), (.1, .5, .24), (.2, .3, .2), (.28, .4, .1), (.24, .62, .02)], .018, RUBBER, 8); return k
def flag():
    k = Kit(1.); k.box((.6, .2, .6), (0, 0, 0), CONCRETE, .02).lathe([(.07, .2), (.06, .26), (.055, 1), (.03, 8), (.055, 8.03), (.055, 8.1), (0, 8.14)], mat=ALU, n=16); k.grid(lambda u, v: (.07 * math.sin(u * 8.5 + v * 1.1) * u ** .7 + .02, 6.95 + v * .92 - .1 * u * u, .04 + u * 1.45), 26, 10, TLEAF, .006); k.rod((.045, .9, .03), (.04, 7.95, .03), .004, WHITE, 4).tube([(.05, .95, .03), (.08, .98, .03), (.08, 1.08, .03), (.05, 1.1, .03)], .008, CHROME, 5); return k
def playground():
    """Aire de jeux : tour à toit pointu, toboggan courbe, portique à deux balançoires."""
    k = Kit(.8); [k.box((.09, 2.5, .09), (-.6 + x, 0, z), YELLOW, .015) for x in (-.55, .55) for z in (-.55, .55)]; k.box((1.16, .06, 1.16), (-.6, 1.05, 0), WOOD, .01); k.lathe([(1.0, 0), (.98, .04), (.06, .75), (0, .78)], (-.6, 2.42, 0), PAINT, 4, (0, PI / 4, 0), .01); k.box((.03, .5, 1.0), (-1.13, 1.2, 0), PAINT, .01).box((1.0, .5, .03), (-.6, 1.2, -.54), PAINT, .01); [k.rod((-.95, .25 + i * .25, .58), (-.25, .25 + i * .25, .58), .02, STEEL, 8) for i in range(4)]
    def slide(u, v): t = u; y = 1.08 - 1.0 * (t ** 1.15) + .08 * math.sin(PI * t) if t < .92 else .1 + .0; a = (v - .5) * 2; return (0. + t * 2.1, max(.14, y) + .2 * abs(a) ** 3, a * .28)
    k.grid(slide, 24, 10, m((.65, .42, .03), .3, 0, 40, .02), .015); k.rod((1.95, 0, 0), (1.95, .16, 0), .03, STEEL, 8).rod((1.0, 0, 0), (1.0, .58, 0), .03, STEEL, 8)
    for z in (-1.5, 1.5): k.rod((-2.4, 2.25, z), (-2.4 - .5, 0, z * 1.05), .04, PAINT, 10).rod((-2.4, 2.25, z), (-2.4 + .5, 0, z * 1.05), .04, PAINT, 10)
    k.rod((-2.4, 2.25, -1.6), (-2.4, 2.25, 1.6), .045, PAINT, 12)
    for z, a in ((-.6, .12), (.6, -.08)): s = math.sin(a) * 1.7; [k.rod((-2.4, 2.22, z + q), (-2.4 + s, .55, z + q), .007, STEEL, 5) for q in (-.2, .2)]; k.grid(lambda u, v, z=z, s=s: (-2.4 + s + (v - .5) * .18, .53 - .05 * math.sin(PI * u), z + (u - .5) * .42), 8, 2, RUBBER, .02)
    return k
def goal():
    k = Kit(1.); [k.rod((0, 0, z), (0, 2.42, z), .05, WHITE, 14) for z in (-1.8, 1.8)]; k.rod((0, 2.4, -1.85), (0, 2.4, 1.85), .05, WHITE, 14); [k.tube([(0, 2.4, z), (-.45, 2.36, z), (-1.05, .04, z)], .022, STEEL, 8).rod((0, .03, z), (-1.05, .03, z), .02, STEEL, 8) for z in (-1.8, 1.8)]; k.rod((-1.05, .03, -1.8), (-1.05, .03, 1.8), .02, STEEL, 8)
    for i in range(19): z = -1.8 + i * .2; k.tube([(-.02, 2.38, z), (-.46, 2.33, z), (-.78, 1.1, z), (-1.02, .06, z)], .0045, WHITE, 3)
    for i in range(12): t = i / 11; x, y = (-.02 - t * 1.32, 2.38 - t * .15) if t < .34 else (-.46 - (t - .34) / .66 * .56, 2.33 - (t - .34) / .66 * 2.27); k.rod((x, y, -1.8), (x, y, 1.8), .0045, WHITE, 3, None, 0); 
    for i in range(1, 11): y = i * .21; b = -.46 - (2.33 - y) / 2.27 * .56; [k.rod((-.02, y, z), (b, y, z), .0045, WHITE, 3, None, 0) for z in (-1.8, 1.8)]
    return k
def picnic(): k = Kit(1.1); [k.box((.135, .04, 1.8), (-.29 + i * .145, .73, 0), WOOD, .008) for i in range(5)]; [k.box((.13, .04, 1.8), (s * (.66 + i * .14), .44, 0), WOOD, .008) for s in (-1, 1) for i in (0, 1)]; [(k.box((.09, .92, .045), (.44, -.02, z), WOOD_DARK, .006, (0, 0, .55), twins=TWO), k.box((1.66, .1, .045), (0, .33, z + .046), WOOD_DARK, .006), k.box((.72, .1, .045), (0, .62, z + .046), WOOD_DARK, .006)) for z in (-.62, .62)]; k.rod((0, .4, -.6), (0, .62, -.1), .02, WOOD_DARK, 6).rod((0, .4, .6), (0, .62, .1), .02, WOOD_DARK, 6); return k
def goods(k, x, z, w, l, y, n, col, seed, r=.05):
    rnd = np.random.default_rng(seed); k.box((w, .1, l), (x, y - .04, z), WOOD, .008); c = max(1, int(w / (r * 1.9))); d = max(1, int(l / (r * 1.9)))
    for i in range(c):
        for j in range(d): q = r * rnd.uniform(.85, 1.1); k.lathe([(0, -q), (q * .7, -q * .7), (q, 0), (q * .72, q * .72), (q * .2, q * .9), (0, q * .8)], (x - w / 2 + (i + .5) * w / c, y + .08 + r * .5 * rnd.random(), z - l / 2 + (j + .5) * l / d), col, 8, (rnd.uniform(-.5, .5), 0, rnd.uniform(-.5, .5)), 0)
FRUIT = [m((.5, .02, .02), .3, 0, 20, .05), m((.75, .25, .02), .5, 0, 90, .1), m((.1, .28, .03), .5, 0, 30, .1), m((.7, .5, .04), .4, 0, 30, .05), m((.16, .02, .12), .3, 0, 20, .05), m((.32, .2, .09), .8, 0, 40, .3)]
def stall():
    """Étal de marché : tréteaux, cageots de fruits, bâche rayée à lambrequin."""
    k = Kit(.8); k.box((2.2, .05, 1.1), (0, .74, 0), WOOD, .008); [k.box((.06, .74, .06), (x, 0, z), WOOD_DARK, .008) for x in (-1.0, 1.0) for z in (-.48, .48)]; k.grid(lambda u, v: ((u - .5) * 2.24, .74 - v * .66, .56 + .015 * math.sin(u * 30) * v), 40, 2, TLEAF, .008); [goods(k, -.82 + i * .54, -.24 + (j * .5), .46, .44, .84 + (1 - j) * .08, 0, FRUIT[(i + j * 3) % 6], i + j * 4, .05) for i in range(4) for j in (0, 1)]
    [k.rod((x, 0, z), (x, 2.3 if z < 0 else 2.12, z), .025, WOOD_DARK, 8) for x in (-1.3, 1.3) for z in (-.8, .8)]
    for i in range(14): x = -1.42 + (i + .5) * 2.84 / 14; k.grid(lambda u, v, x=x: (x + (v - .5) * .203, 2.34 - .24 * u - .05 * math.sin(PI * u), -.88 + u * 1.86), 6, 2, TLEAF if i % 2 else WHITE, .008).grid(lambda u, v, x=x: (x + (v - .5) * .203, 2.1 - u * (.1 + .06 * math.sin(PI * v)), .98), 1, 6, TLEAF if i % 2 else WHITE, .006)
    k.box((.3, .2, .01), (.3, 1.05, .5), BLACK, .004, (-.2, 0, 0)); return k
def antenna():
    """Pylône treillis haubané : trois membrures, paraboles, antennes, armoire."""
    k = Kit(.6); r = .3; legs = [(math.cos(a) * r, math.sin(a) * r) for a in (PI / 2, PI / 2 + 2.094, PI / 2 + 4.189)]; paint = PAINT; [k.rod((x, .3, z), (x * .55, 12, z * .55), .028, paint, 8) for x, z in legs]
    for i in range(22):
        y = .4 + i * .52; f, g = 1 - .45 * (y - .3) / 11.7, 1 - .45 * (y + .52 - .3) / 11.7
        for j in range(3): a, b = legs[j], legs[(j + 1) % 3]; k.rod((a[0] * f, y, a[1] * f), (b[0] * g, y + .52, b[1] * g), .009, paint if i % 6 < 3 else WHITE, 4, None, 0).rod((a[0] * f, y, a[1] * f), (b[0] * f, y, b[1] * f), .009, paint if i % 6 < 3 else WHITE, 4, None, 0)
    k.box((1., .3, 1.), (0, 0, 0), CONCRETE, .02).box((.5, 1.0, .4), (.7, .0, .2), GREY, .02); [k.lathe([(0, .0), (.2, .03), (.36, .1), (.42, .17), (.4, .17), (.34, .11), (0, .02)], (c * .28, y, s * .28), WHITE, 24, (PI / 2, a, 0)) for y, a, c, s in ((7.2, PI / 2, 1, 0), (8.4, -.6, -.5, .8))]; [k.box((.12, 1.2, .07), (math.sin(a) * .32, 10.2, math.cos(a) * .32), WHITE, .02, (0, a, 0), steps=2) for a in (0, 2.09, 4.19)]; k.rod((0, 12, 0), (0, 13.4, 0), .015, WHITE, 6).lathe([(.05, 0), (.05, .1), (0, .14)], (0, 12.02, .1), RED, 12); return k
def generator():
    k = Kit(1.1); k.box((1.06, .12, 1.96), (0, .06, 0), BLACK, .015); [k.box((.12, .06, 1.9), (x, 0, 0), STEEL, .01) for x in (-.4, .4)]; k.box((.98, .82, 1.76), (0, .18, 0), PAINT, .05, steps=2).box((.9, .03, 1.6), (0, 1.0, 0), PAINT, .012); [k.box((.012, .02, .55), (.492, .34 + i * .045, -.5), BLACK, 0, twins=TWO) for i in range(11)]; k.box((.012, .56, .7), (.49, .32, .35), PAINT, .012, twins=TWO).box((.03, .08, .03), (.505, .58, .08), BLACK, .008, twins=TWO)
    k.box((.7, .42, .02), (0, .5, .885), GREY, .012).box((.2, .12, .01), (-.18, .74, .9), m((.02, .16, .12), .1, 0, 5, 0), .003); [k.lathe([(.03, 0), (.03, .015), (0, .018)], (.06 + i * .09, .8, .896), c, 12, (PI / 2, 0, 0)) for i, c in enumerate((RED, m((.01, .4, .12), .2, 0, 5, 0), YELLOW))]; [k.lathe([(.04, 0), (.04, .03), (.025, .03)], (-.22 + i * .15, .6, .893), BLACK, 14, (PI / 2, 0, 0)) for i in range(4)]
    k.tube([(.28, 1.0, .5), (.28, 1.25, .5), (.28, 1.36, .44), (.28, 1.38, .34)], .045, STEEL, 12).tube([(0, 1.02, -.12), (0, 1.12, -.1), (0, 1.12, .1), (0, 1.02, .12)], .018, STEEL).box((.5, .3, .003), (0, .55, -.882), WHITE, 0); return k
def solar():
    k = Kit(1.1); cell = m((.006, .012, .045), .12, .3, 12, .02); a = .42; k.rod((0, 0, 0), (0, .95, 0), .05, STEEL, 14).box((.3, .03, .3), (0, 0, 0), CONCRETE, .006); T = lambda x, y, z: (x, .98 + y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a)); k.box((1.8, .035, 1.2), T(0, 0, 0), ALU, .006, (a, 0, 0)); [k.box((.284, .006, .278), T(-.72 + i * .288, .036, -.435 + j * .29), cell, .001, (a, 0, 0)) for i in range(6) for j in range(4)]; [k.box((.05, .05, 1.1), T(x, -.05, 0), STEEL, .006, (a, 0, 0)) for x in (-.5, .5)]; k.box((1.1, .06, .06), (0, .9, 0), STEEL, .008).box((.24, .3, .12), (0, .4, -.1), GREY, .012); return k
def tyres():
    k = Kit(1.4)
    for i, (x, z) in enumerate(((0, 0), (.05, .01), (-.03, .05))):
        y = i * .235; k.lathe([(.22, .03), (.24, .0), (.35, .0), (.395, .035), (.4, .08), (.4, .155), (.395, .2), (.35, .235), (.24, .235), (.22, .205), (.26, .18), (.3, .118), (.26, .055)], (x, y, z), RUBBER, 32, cap=False); [k.box((.012, .13, .05), (x + math.sin(a) * .398, y + .052, z + math.cos(a) * .398), RUBBER, .004, (0, a + PI / 2, .3 if j % 2 else -.3)) for j, a in enumerate(np.linspace(0, 2 * PI, 31)[:-1])]
    return k
def palette(k, y=0, x=0, z=0): [k.box((1.2, .022, .1), (x, y + .122, z - .55 + i * .157), WOOD, .004) for i in range(8)]; [k.box((.1, .078, 1.2), (x + q, y + .022, z), WOOD, .004) for q in (-.55, 0, .55)]; [k.box((1.2, .022, .1), (x, y, z + q), WOOD, .004) for q in (-.55, 0, .55)]; return k
def pallet():
    k = palette(Kit(1.)); [k.rock((.36, .19, .52), (-.36 + (i % 3) * .36 + (.05 if i // 6 % 2 else 0), .145 + (i // 6) * .175, -.27 + (i // 3 % 2) * .53), m((.42, .36, .27), .95, 0, 200, .5), i, .12, 3, .0) for i in range(24)]; [k.box((1.14, .004, .03), (0, .83, z), BLACK, 0) for z in (-.3, .3)]; return k
def crate(k, w, h, l, x, y, z, turn=0):
    T = Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, 'Y'); at = lambda *p: tuple(T @ Vector(p)); k.box((w - .05, h - .04, l - .05), at(0, .02, 0), WOOD_DARK, .004, (0, turn, 0)); n = max(3, round(h / .19))
    for i in range(n): q = h / n; [k.box((w, q - .012, .024), at(0, i * q + .006, s * (l / 2 - .012)), WOOD, .004, (0, turn, 0)) for s in (-1, 1)]; [k.box((.024, q - .012, l - .05), at(s * (w / 2 - .012), i * q + .006, 0), WOOD, .004, (0, turn, 0)) for s in (-1, 1)]
    [k.box((.1, h, .026), at(a * (w / 2 - .055), 0, s * (l / 2 + .008)), WOOD, .005, (0, turn, 0)) for a in (-1, 1) for s in (-1, 1)]; [k.box((.026, h, .1), at(a * (w / 2 + .008), 0, s * (l / 2 - .055)), WOOD, .005, (0, turn, 0)) for a in (-1, 1) for s in (-1, 1)]; m_ = max(3, round(w / .2)); [k.box((w / m_ - .01, .022, l), at(-w / 2 + (i + .5) * w / m_, h - .012, 0), WOOD, .004, (0, turn, 0)) for i in range(m_)]; return k
def crates(): k = Kit(.9); crate(k, 1.2, 1., 1.2, 0, 0, 0); crate(k, 1., .85, 1., .08, 1.01, -.08, .18); crate(k, .85, .75, .85, 1.12, 0, .22, -.12); return k
def reel():
    k = Kit(1.); 
    for y in (0, 1.02): k.lathe([(.8, 0), (.8, .1), (0, .1)], (0, y, 0), WOOD, 36, bevel=.006); [k.rod((math.cos(a) * r, y - .012 if y == 0 else y + .09, math.sin(a) * r), (math.cos(a) * r, y + .112, math.sin(a) * r), .018, STEEL, 6) for r in (.62, .3) for a in np.linspace(0, 2 * PI, 9)[:-1]]; [k.box((1.5 if abs(i) < 2 else 1.1, .012, .012), (0, y + .096, i * .2), WOOD_DARK, 0) for i in range(-3, 4)]
    [k.lathe([(.5, 0), (.53, .025), (.53, .04), (.5, .065)], (0, .1 + i * .066, 0), m((.012, .012, .014), .6, 0, 90, .1) if i % 5 else TLEAF, 30, cap=False) for i in range(14)]; return k.lathe([(.5, .1), (.5, 1.02)], mat=BLACK, n=30, cap=False).lathe([(.1, 1.125), (.04, 1.125)], mat=BLACK, n=16, cap=False)
def pipes():
    k = Kit(.9); r = .24; spots = [(-.5, r), (0, r), (.5, r), (-.25, r + .43), (.25, r + .43), (0, r + .86)]; [k.lathe([(r * .86, -3), (r, -3), (r, 3), (r * .86, 3), (r * .84, 2.4)], (x, y, 0), PAINT, 24, (PI / 2, 0, 0), cap=False).lathe([(r * .84, -3), (r * .84, 3)], (x, y, 0), BLACK, 20, (PI / 2, 0, 0), cap=False) for x, y in spots]; [k.box((1.7, .07, .1), (0, -.05, z), WOOD, .008) for z in (-2, 2)]; [k.box((.1, .16, .14), (s * .82, .02, z), WOOD, .01) for s in (-1, 1) for z in (-2, 2)]; [k.tube([(-.77, .1, z), (-.72, .5, z), (-.27, 1.28, z), (0, 1.355, z), (.27, 1.28, z), (.72, .5, z), (.77, .1, z)], .008, BLACK, 4) for z in (-1.6, 1.6)]; return k
def sandbags():
    k = Kit(.9); sack = m((.33, .28, .18), .96, 0, 220, .7)
    for row in range(5):
        n = 5 - (row > 2); [k.rock((.44, .23, .56), (.02 * (-1) ** i, row * .19, -1.0 + (i + (.5 if row % 2 else 0)) * .49), sack, row * 7 + i, .12, 3, .05, (0, .08 * (-1) ** (i + row), 0)) for i in range(n)]
    return k
def tank():
    k = Kit(.8); k.lathe([(1.1, .3), (1.12, .33), (1.12, 2.6), (1.1, 2.66), (.6, 2.92), (.2, 3.0), (0, 3.02)], mat=PAINT, n=40); [k.lathe([(1.12, y), (1.145, y), (1.145, y + .05), (1.12, y + .05)], mat=PAINT, n=40, cap=False) for y in (.9, 1.5, 2.1)]; [k.box((.16, .3, .16), (math.cos(a) * .92, 0, math.sin(a) * .92), CONCRETE, .01, (0, -a, 0)) for a in np.linspace(0, 2 * PI, 7)[:-1]]
    [k.tube([(x, 0, 1.24), (x, 2.7, 1.24), (x, 2.95, 1.0)], .02, STEEL) for x in (-.2, .2)]; [k.rod((-.2, .3 + i * .28, 1.24), (.2, .3 + i * .28, 1.24), .013, STEEL, 6) for i in range(9)]; k.tube([(.9, .5, .8), (1.15, .5, 1.02), (1.15, .2, 1.02), (1.3, .14, 1.15)], .045, STEEL, 10).lathe([(.08, 0), (.08, .02), (.05, .02)], (1.15, .56, 1.02), RED, 14, cap=False).lathe([(.22, 0), (.22, .06), (0, .08)], (.35, 2.86, .2), STEEL, 18); return k
def column():
    """Colonne cannelée, base attique et chapiteau dorique."""
    k = Kit(.9); marble = m((.55, .52, .46), .6, 0, 9, .2); k.box((.96, .16, .96), (0, 0, 0), marble, .015).lathe([(.46, .16), (.48, .21), (.46, .27), (.4, .29), (.385, .32), (.41, .36), (.4, .4), (.35, .42)], mat=marble, n=48, cap=False); k.lathe([(.35, .42), (.345, 1.4), (.32, 2.6), (.3, 3.2)], mat=marble, n=80, warp=lambda a, y: 1 - .045 * abs(math.sin(a * 10)) ** .7, cap=False); k.lathe([(.3, 3.2), (.32, 3.22), (.3, 3.25), (.31, 3.3), (.44, 3.42), (.45, 3.45)], mat=marble, n=48).box((.95, .2, .95), (0, 3.45, 0), marble, .012); return k
def deckchair():
    k = Kit(1.2); [k.rod((x, .06, .72), (x, .98, -.72), .02, WOOD, 8).rod((x * .92, .04, -.62), (x * .92, .56, .3), .018, WOOD, 8).rod((x * .86, .5, -.12), (x * .86, .04, -.36), .014, WOOD, 6) for x in (-.29, .29)]; [k.rod((-.29, y, z), (.29, y, z), .016, WOOD, 8) for y, z in ((.98, -.72), (.06, .72), (.04, -.62), (.55, .28))]; k.grid(lambda u, v: ((v - .5) * .52, (.55 + (.98 - .55) * u ** 1.1 - .3 * math.sin(PI * u) ** .9), .3 - u * 1.02), 20, 4, FABRIC, .008); return k
def parasol():
    k = Kit(1.); k.rod((0, 0, 0), (0, 2.45, 0), .022, WOOD, 10).lathe([(.2, 0), (.2, .05), (.06, .07), (.04, .3)], mat=CONCRETE, n=20); n = 8
    for i in range(n): a, b = 2 * PI * i / n, 2 * PI * (i + 1) / n; k.grid(lambda u, v, a=a, b=b: ((math.cos(a) * (1 - v) + math.cos(b) * v) * u * 1.22, 2.42 - .42 * u ** 1.5 - .05 * math.sin(PI * v) * u, (math.sin(a) * (1 - v) + math.sin(b) * v) * u * 1.22), 8, 5, TLEAF if i % 2 else WHITE, .006).rod((0, 2.0, 0), (math.cos(a) * .7, 2.2, math.sin(a) * .7), .006, STEEL, 5).grid(lambda u, v, a=a, b=b: ((math.cos(a) * (1 - v) + math.cos(b) * v) * 1.22, 2.0 - .05 * math.sin(PI * v) - u * .12, (math.sin(a) * (1 - v) + math.sin(b) * v) * 1.22), 1, 6, TLEAF if i % 2 else WHITE, .004)
    return k.lathe([(.03, 2.42), (.03, 2.47), (0, 2.5)], mat=WOOD, n=10)
def lifeguard():
    """Poste de sauveteur : pilotis, cabine à clins, auvent, rampe, bouée."""
    k = Kit(.8); [k.box((.12, 2.02, .12), (x, 0, z), WOOD, .012) for x in (-.75, .75) for z in (-.75, .75)]; [k.rod((-.75, .2, z), (.75, 1.8, z), .035, WOOD, 6).rod((.75, .2, z), (-.75, 1.8, z), .035, WOOD, 6) for z in (-.75, .75)]; [k.box((1.9, .04, .17), (0, 2.02, -.85 + i * .19), WOOD, .006) for i in range(10)]; [k.box((1.44, .15, 1.2), (0, 2.06 + i * .14, -.22), PAINT, .012, taper=(.985, .985)) for i in range(10)]
    k.box((.9, .5, .02), (0, 2.75, .39), GLASS, .012).box((.02, .5, .7), (.72, 2.75, -.2), GLASS, .012, twins=TWO).box((1.0, .06, .06), (0, 2.7, .41), WHITE, .01); k.box((2.0, .05, 2.), (0, 3.52, -.08), PAINT, .012, (-.07, 0, 0)); [k.rod((x, 2.06, .86), (x, 2.95, .86), .03, WHITE, 8) for x in (-.86, 0, .86)]; k.rod((-.86, 2.95, .86), (.86, 2.95, .86), .03, WHITE, 8)
    [k.rod((x, .05, 1.75), (x, 2.05, .95), .035, WOOD, 8) for x in (-.28, .28)]; [k.box((.56, .035, .13), (0, .2 + i * .24, 1.69 - i * .096), WOOD, .006) for i in range(8)]; k.tube([(.45 + math.cos(a) * .22, 2.5 + math.sin(a) * .22, .92) for a in np.linspace(0, 2 * PI, 25)[:-1]], .05, m((.7, .12, .03), .5, 0, 40, .05), 10, closed=True); k.rod((-.8, 3.5, -.9), (-.8, 4.6, -.9), .018, WHITE, 8).grid(lambda u, v: (-.8 + .04 * math.sin(u * 7) * u, 4.15 + v * .4, -.88 + u * .6), 12, 4, RED, .005); return k


PROPS = {'barrel': barrel, 'lamp': lamp, 'post': post, 'traffic-light': light, 'hydrant': hydrant, 'street-tree': tree, 'bus-stop': busstop, 'mailbox': mailbox, 'planter': planter, 'flower-bed': flowers, 'hedge': hedge, 'bollard': bollard, 'dumpster': dumpster, 'cone': cone, 'barrier': barrier, 'kiosk': kiosk, 'fountain': fountain, 'statue': statue, 'bench': bench, 'sign': sign, 'bin': bin, 'manhole': manhole, 'bike-rack': rack, 'recycling-bin': recycling,
    'metro-entrance': metro, 'ev-charger': charger, 'flagpole': flag, 'playground': playground, 'goal': goal, 'picnic-table': picnic, 'market-stall': stall, 'antenna': antenna, 'generator': generator, 'solar-panel': solar, 'tire-stack': tyres, 'pallet': pallet, 'crate-stack': crates, 'cable-reel': reel, 'pipe-stack': pipes, 'sandbags': sandbags, 'tank': tank, 'column': column, 'deckchair': deckchair, 'umbrella': parasol, 'lifeguard-tower': lifeguard}
