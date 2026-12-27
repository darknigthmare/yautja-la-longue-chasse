"""Bateaux : chalutier, voilier, vedette de promenade, patrouilleur, vedette rapide, hydroglisseur de marais. La flottaison est à y = 0."""
from ships import *

SAIL, TEAK, ORANGE_BAND = m((.72, .7, .64), .85, 0, 60, .1, contrast=.4), m((.3, .17, .08), .7, 0, 80, .2, streak=1), m((.75, .16, .02), .45, 0, 30, .02)
def glazed(k, x0, x1, y0, y1, z, lean=0.): k.box((x1 - x0, y1 - y0, .03), ((x0 + x1) / 2, y0, z), GLASS, .03, (lean, 0, 0), steps=2)
def lights(k, x, y, z): [k.lathe([(0, 0), (.05, .02), (.05, .1), (0, .13)], (s * x, y, z), mat, 10, bevel=0) for s, mat in ((1, RED), (-1, m((.01, .4, .12), .15, 0, 5, 0)))]


def sailboat():
    """Sloop de croisière de 11 m sous voiles."""
    k = Kit(.7); s = Ship(11, 3.6, .7, [(-5.5, .95), (0, .98), (5.5, 1.3)], .36, .09, .22, .5); s.skin(k, -.7, .08, ANTIFOUL, 40, 4).skin(k, .08, None, WHITE_, 50, 8).closing(k, WHITE_); s.skin(k, .78, .88, PAINT, 40, 1, .008); s.floor(k, lambda z: s.deck(z) - .02, -5.45, 5.2, TEAK, .05, 40); s.edge(k, .04, TEAK, -5.45, 5.3)
    b = Body([(-1.6, .92, .9, 1.38, 3.5), (-1.2, 1.02, .9, 1.48, 4.), (1., .95, .9, 1.46, 4.), (2.4, .6, 1., 1.3, 3.), (2.8, .2, 1.05, 1.2, 2.5)]); b.build(k, WHITE_, 30, 40); [b.side(k, z, z + .85, 1.14, 1.32, GLASS, .008, 0, 5, 3, TWO, round=.07) for z in (-1.1, 0.)]; k.box((1.9, .3, 2.6), (0, .72, -3.3), WHITE_, .06, steps=2).box((1.2, .06, 2.3), (0, 1.0, -3.3), INSIDE, 0).box((.42, .1, 2.2), (.72, 1.02, -3.3), TEAK, .02, twins=TWO)
    k.rod((0, 1.4, .9), (0, 13.6, .75), .075, ALU, 12, .05).rod((0, 2.2, .8), (0, 2.1, -3.7), .06, ALU, 12); [k.rod((0, y, .85), (1.25 - .3 * i, y + .05, .75), .02, ALU, 6, twins=TWO) for i, y in enumerate((5.6, 9.4))]; [k.tube([(1.6, .98, .6), (1.25, 5.65, .75), (.95, 9.45, .75), (0, 13.5, .76)], .008, STEEL, 4, TWO), k.rod((0, 13.5, .76), (0, 1.3, 5.3), .008, STEEL, 4), k.rod((0, 13.5, .76), (0, 1., -5.4), .008, STEEL, 4)]
    belly = lambda u, v: math.sin(PI * min(1, u * 1.25) ** .8) * (1 - v) ** .5 * .55
    k.grid(lambda u, v: (belly(u, v) * (1 - .3 * v), 2.35 + 10.8 * v, .72 - .05 * v - u * (4.3 * (1 - v) ** .85 + .12)), 16, 26, SAIL, .015); k.grid(lambda u, v: (.1 + belly(u, v) * .95, 1.5 + 10.4 * v + .2 * u, 5.15 * (1 - v) + .9 * v - u * (4.6 * (1 - v) + .02)), 16, 26, SAIL, .015); [k.tube([(belly(u, v) * (1 - .3 * v) + .03, 2.35 + 10.8 * v, .72 - .05 * v - u * (4.3 * (1 - v) ** .85 + .12)) for u in np.linspace(0, 1, 12)], .008, BLACK, 4) for v in (.2, .4, .6, .78)]
    rail(k, [(0, 1.3, 5.2), (.72, 1.18, 4.2), (1.45, 1.04, 2.), (1.7, 1., -1.), (1.55, .97, -4.2), (1.2, .96, -5.2)], .62, 2, 1.7, .012, STEEL, TWO, 1.); k.tube([(.36 * math.cos(a), 1.75 + .36 * math.sin(a), -4.) for a in np.linspace(0, 2 * PI, 25)], .014, STEEL, 6).rod((0, 1., -4.05), (0, 1.75, -4.), .05, WHITE_, 8); k.lathe([(.07, -.09), (.09, -.08), (.06, 0), (.09, .08), (.07, .09)], (.85, 1.52, -1.9), STEEL, 14, bevel=0, twins=TWO); k.box((.9, .5, .3), (0, 1., -1.75), WHITE_, .04); return k


def launch():
    """Vedette de promenade de 18 m : salon vitré, pont supérieur à bancs, tente."""
    k = Kit(.34); s = Ship(18, 5, .7, [(-9, 1.5), (2, 1.55), (9, 2.35)], .3, .07, .1, .7); s.skin(k, -.7, .12, ANTIFOUL, 40, 3).skin(k, .12, None, HULL, 56, 8).closing(k, HULL); s.skin(k, .95, 1.1, WHITE_, 46, 1, .01); s.floor(k, lambda z: s.deck(z) - .05, -8.9, 8.3, TEAK, .06, 40); s.edge(k, .08, WHITE_, -8.95, 8.6)
    k.box((4.1, 1.95, 11.2), (0, 1.45, -1.9), WHITE_, .12, taper=(.95, .96), steps=2, dense=1.4).box((4.6, .12, 12.4), (0, 3.4, -2.), WHITE_, .05, steps=2); [k.box((.03, .95, 1.15), (2.022, 2.1, -6.7 + 1.36 * i), GLASS, .03, (0, 0, .055), twins=TWO, steps=2) for i in range(8)]; [glazed(k, x - .56, x + .56, 2.1, 3.05, 3.62, -.03) for x in (-1.25, 0, 1.25)]; k.box((.03, .16, 11.), (2.075, 1.7, -1.9), PAINT, .004, (0, 0, .055), twins=TWO)
    k.box((1.6, 1.15, 1.7), (0, 3.5, 2.6), WHITE_, .1, taper=(.95, .8), steps=2); glazed(k, -.68, .68, 4.05, 4.55, 3.36, -.2); rail(k, [(0, 3.46, 3.8), (2.15, 3.46, 3.8), (2.2, 3.46, -8.), (0, 3.46, -8.)], 1.0, 3, 1.5, .022, WHITE_, TWO, 1.); [k.box((1.5, .05, .4), (1.05, 3.88, z), TEAK, .012, twins=TWO).box((1.5, .36, .04), (1.05, 3.98, z - .22), TEAK, .012, twins=TWO).box((.05, .42, .34), (.5, 3.46, z), STEEL, 0, twins=TWO).box((.05, .42, .34), (1.6, 3.46, z), STEEL, 0, twins=TWO) for z in np.linspace(-7., .6, 7)]
    k.grid(lambda u, v: ((2 * u - 1) * 2.1, 5.62 - .2 * (2 * u - 1) ** 2 - .05 * math.sin(v * PI * 4) ** 2, -7.8 + 7.4 * v), 10, 24, SAIL, .03); [k.rod((2.05, 3.46, z), (2.05, 5.44, z), .03, WHITE_, 8, twins=TWO) for z in (-7.7, -5.3, -2.9, -.5)]; k.rod((0, 4.7, 2.2), (0, 7.2, 2.1), .04, WHITE_, 8).box((1.1, .1, .12), (0, 5.6, 2.25), WHITE_, .03); lights(k, .8, 4.62, 3.1)
    [k.lathe([(.24, -.05), (.34, -.05), (.34, .05), (.24, .05), (.24, -.05)], (2.24, 3.95, z), ORANGE, 18, (0, 0, -PI / 2), 0, TWO, cap=False) for z in (-6., -1.)]; rail(k, [(s.width(q, s.deck(q)) - .1, s.deck(q), q) for q in np.linspace(3.9, 8.6, 5)], .8, 2, 1.3, .02, STEEL, TWO, 1.); [k.lathe([(0, -.3), (.1, -.27), (.12, 0), (.1, .27), (0, .3)], (s.width(z, .9) + .1, .85, z), WHITE_, 12, bevel=0, twins=TWO) for z in (-6., -2., 2.)]; k.box((1.6, .06, 1.), (0, 1.5, -8.4), TEAK, .02); return k


def patrol():
    """Patrouilleur de 22 m : coque tendue à bande inclinée, passerelle panoramique, mât radar, semi-rigide arrière, lance à eau."""
    k = Kit(.3); s = Ship(22, 5.5, .9, [(-11, 1.55), (0, 1.7), (11, 3.0)], .36, .09, .06, 1.1); s.skin(k, -.9, .1, ANTIFOUL, 44, 3).skin(k, .1, None, WHITE_, 60, 10).closing(k, WHITE_); s.floor(k, lambda z: s.deck(z) - .05, -10.9, 10., m((.17, .18, .19), .9, 0, 60, .25), .06, 40); s.edge(k, .09, RUBBER, -10.95, 10.4)
    for u0, w, mat in ((.7, .06, ORANGE_BAND), (.785, .022, PAINT)):
        k.add(slanted(s, u0, w), mat, 0, TWO, turned=True)
    k.box((3.9, 2.1, 9.), (0, 1.6, -.4), WHITE_, .16, taper=(.92, .93), steps=2, dense=1.4).box((3.5, 1.75, 4.2), (0, 3.65, .9), WHITE_, .14, taper=(.9, .84), steps=2, dense=1.4).box((3.6, .1, 4.3), (0, 5.36, .8), WHITE_, .05, steps=2)
    [glazed(k, x - .47, x + .47, 4.2, 5.02, 2.9, -.17) for x in (-1.04, 0, 1.04)]; [k.box((.03, .78, .95), (1.68, 4.22, z), GLASS, .03, (0, 0, .1), twins=TWO, steps=2) for z in (-.4, .7, 1.8)]; [k.box((.03, .5, .7), (1.9, 2.5, z), GLASS, .04, (0, 0, .075), twins=TWO, steps=2) for z in (-3., -1.6, 1.2, 2.6)]; k.box((.03, 1.75, .75), (1.92, 1.7, -.2), PLASTIC, .03, (0, 0, .075), twins=TWO)
    k.tube([(1.1, 5.4, -.6), (.45, 7.6, -1.1), (-.45, 7.6, -1.1), (-1.1, 5.4, -.6)], .06, WHITE_, 10).box((1.7, .14, .16), (0, 7.75, -1.), WHITE_, .05).rod((0, 7.6, -1.1), (0, 10., -1.2), .03, WHITE_, 8).box((1.6, .06, .06), (0, 8.9, -1.15), WHITE_, .01).lathe([(0, 0), (.3, .03), (.38, .28), (.26, .55), (0, .62)], (0, 6.6, -1.05), WHITE_, 18, bevel=0); k.lathe([(0, 0), (.1, 0), (.1, .14), (0, .2)], (.6, 5.46, 1.6), m((.02, .08, .6), .15, 0, 5, 0), 14, bevel=0, twins=TWO).lathe([(0, -.2), (.16, -.18), (.18, .12), (.15, .14), (0, .1)], (0, 5.72, 2.4), LAMP, 16, (PI / 2, 0, 0)); lights(k, 1.5, 5.4, 2.2)
    k.lathe([(.26, 0), (.24, .5), (0, .55)], (0, 2.35, 6.2), STEEL, 16).rod((0, 2.95, 6.1), (0, 3.2, 7.3), .07, ORANGE_BAND, 12, .05); rail(k, [(0, s.deck(9.6), 9.7), *[(s.width(q, s.deck(q)) - .1, s.deck(q), q) for q in (8.4, 6., 3., -1., -5., -10.6)]], .95, 3, 1.4, .02, STEEL, TWO, 1.)
    # Semi-rigide sur son ber.
    k.tube([(.72, 2.2, -10.2), (.74, 2.2, -8.), (.55, 2.26, -7.), (0, 2.4, -6.3), (-.55, 2.26, -7.), (-.74, 2.2, -8.), (-.72, 2.2, -10.2)], .22, ORANGE, 14).grid(lambda u, v: ((2 * u - 1) * .72 * (1 - .8 * max(0, v - .6) / .4 * .9), 1.82 + .3 * abs(2 * u - 1) + .3 * max(0, v - .6), -10.1 + 3.6 * v), 8, 12, PLASTIC, .03); k.box((.5, .5, .5), (0, 2.1, -8.8), PLASTIC, .06, steps=2).box((.34, .8, .4), (0, 2.1, -10.4), BLACK, .08, steps=2); [k.box((1.5, .14, .12), (0, 1.62, z), STEEL, .02) for z in (-9.6, -7.6)]; k.tube([(1.9, 1.6, -5.4), (1.9, 4.2, -5.6), (1.5, 4.5, -7.6)], .09, WHITE_, 10); return k
def slanted(s, u0, w):
    bm = bmesh.new(); g = [[bm.verts.new((lambda p: (p[0] + .012, p[1], p[2]))(s.at(u0 + w * i + (.05 * j / 8), .36 + .64 * j / 8))) for j in range(9)] for i in (0, 1)]
    for j in range(8): bm.faces.new((g[0][j], g[0][j + 1], g[1][j + 1], g[1][j]))
    return bm


def speedboat():
    """Vedette rapide de 10 m : coque en V, cockpit, trois hors-bord."""
    k = Kit(.7); s = Ship(10, 2.6, .5, [(-5, .95), (1, 1.02), (5, 1.25)], .4, .1, .02, .9); s.skin(k, -.5, .3, m((.05, .052, .056), .4, 0, 30, .02), 44, 5).skin(k, .3, None, HULL, 56, 8).closing(k, HULL); s.skin(k, .72, .8, WHITE_, 44, 1, .008); s.edge(k, .05, RUBBER, -4.95, 4.7)
    k.grid(lambda u, v: (lambda z: ((2 * u - 1) * max(.02, s.width(z, s.deck(z)) - .04), s.deck(z) + .14 * (1 - (2 * u - 1) ** 2), z))(.4 + 4.2 * v), 12, 20, WHITE_).box((2.1, .06, 5.2), (0, .5, -2.2), TEAK, .0).box((.2, .5, 5.3), (1.12, .5, -2.2), WHITE_, .06, twins=TWO, steps=2).box((2.3, .55, .3), (0, .5, -4.7), WHITE_, .06, steps=2)
    k.box((1.15, .75, .6), (0, .5, -.5), WHITE_, .1, taper=(.9, .7), steps=2); k.grid(lambda u, v: (math.sin((u - .5) * 2.4) * (.98 - .12 * v), 1.12 + .48 * v, .5 - (1 - math.cos((u - .5) * 2.4)) * 1.1 - .34 * v), 18, 4, GLASS, .015); k.tube([(.17 * math.cos(a), 1.2 + .17 * math.sin(a), -.86) for a in np.linspace(0, 2 * PI, 21)], .014, BLACK, 6)
    [k.box((.5, .2, .5), (x, .75, -1.35), BLACK, .06, steps=2).box((.5, .6, .14), (x, .9, -1.62), BLACK, .06, (-.12, 0, 0), steps=2).box((.12, .28, .12), (x, .5, -1.35), STEEL, .01) for x in (-.4, .4)]; k.box((1.7, .28, .6), (0, .55, -3.9), BLACK, .07, steps=2).tube([(1.05, 1., -2.5), (.95, 2.05, -2.8), (-.95, 2.05, -2.8), (-1.05, 1., -2.5)], .035, ALU, 10)
    k.box((.36, .55, .55), (0, .95, -5.3), BLACK, .1, (.1, 0, 0), (.85, .8), (move(x=.62), move(x=-.62)), steps=3).box((.3, .05, .5), (0, 1.32, -5.33), RED, .01, (.1, 0, 0), twins=(move(x=.62), move(x=-.62))).box((.16, 1.15, .28), (0, -.2, -5.25), BLACK, .04, twins=(move(x=.62), move(x=-.62)), steps=2).lathe([(0, -.16), (.06, -.1), (.07, .1), (0, .16)], (0, -.12, -5.3), BLACK, 12, (PI / 2, 0, 0), 0, (move(x=.62), move(x=-.62)))
    [k.box((.42, .32, .6), (x, .53, z), OLIVE_BALE, .05, steps=2) for x, z in ((-.62, -2.6), (-.15, -2.65), (.6, -3.2), (-.6, -3.25))]; rail(k, [(0, 1.4, 4.5), (.6, 1.28, 3.7), (1., 1.16, 2.2), (1.15, 1.1, .8)], .3, 1, 1.3, .014, CHROME, TWO, 1.); lights(k, .32, 1.36, 3.9); return k
OLIVE_BALE = m((.09, .1, .06), .85, 0, 60, .2)


def airboat():
    """Hydroglisseur de marais de 8 m : coque plate en aluminium, banc, siège surélevé, moteur et hélice sous cage, deux safrans."""
    k = Kit(.95); hull = m((.4, .41, .42), .42, .3, 30, .05); W = 1.42
    k.grid(lambda u, v: ((2 * u - 1) * W * (1 - .12 * max(0, v - .7) / .3), -.2 + 1.0 * max(0, (v - .68) / .32) ** 2, -4 + 8 * v), 8, 26, hull, .03); k.grid(lambda u, v: (W * (1 - .12 * max(0, v - .7) / .3) + .1 * u, -.2 + 1. * max(0, (v - .68) / .32) ** 2 + u * (.62 - .5 * max(0, (v - .68) / .32) ** 2), -4 + 8 * v), 4, 26, HULL, .03, TWO); k.box((2.9, .6, .05), (0, -.2, -4.), hull, .01).box((2.7, .04, 6.2), (0, -.02, -.9), m((.12, .13, .13), .85, 0, 60, .3), .0); k.tube([(1.52, .43, -4.), (1.52, .43, 1.5), (1.4, .8, 3.9), (-1.4, .8, 3.9), (-1.52, .43, 1.5), (-1.52, .43, -4.)], .035, ALU, 10)
    [k.box((2., .08, .5), (0, .42, z), BLACK, .04, steps=2).box((2., .42, .08), (0, .52, z - .26), BLACK, .04, (-.12, 0, 0), steps=2) for z in (.6, 1.7)]; [k.box((.05, .44, .4), (.85, 0, z), ALU, .005, twins=TWO) for z in (.6, 1.7)]
    [k.rod((.48, 0, z), (.38, 1.35, -.75 + (z + .7) * .4), .024, ALU, 8, twins=TWO) for z in (-1.2, -.2)]
    k.box((.62, .1, .5), (0, 1.38, -.72), BLACK, .04, steps=2).box((.62, .6, .1), (0, 1.46, -.98), BLACK, .04, (-.15, 0, 0), steps=2).rod((.42, 1.05, -.4), (.42, 1.95, -.42), .016, STEEL, 8).box((.8, .03, .3), (0, .8, -.25), ALU, .006)
    # Moteur en V, hélice à deux pales, cage.
    [k.rod((x, 0, z), (x * .4, 1.35, -2.3), .03, STEEL, 8, twins=TWO) for x, z in ((.8, -1.7), (.8, -3.))]; k.box((.42, .42, .8), (0, 1.25, -2.25), STEEL, .05, steps=2); [k.box((.2, .26, .74), (s * .24, 1.52, -2.25), STEEL, .03, (0, 0, -s * .7)) for s in (-1, 1)]; k.box((.3, .14, .5), (0, 1.76, -2.2), PAINT, .04, steps=2); [k.tube([(s * .36, 1.5, -2.5 + i * .17), (s * .5, 1.36, -2.5 + i * .17), (s * .52, 1.2, -2.9)], .022, RUST, 6) for s in (-1, 1) for i in range(4)]
    c = (0, 1.55, -3.05); k.lathe([(0, -.06), (.1, -.05), (.1, .1), (0, .18)], c, STEEL, 16, (-PI / 2, 0, 0))
    for turn in (0, PI): k.grid(lambda u, v, t=turn: (lambda r, w, tw: ((math.cos(t + .5) * r - math.sin(t + .5) * w * math.cos(tw)), 1.55 + math.sin(t + .5) * r + math.cos(t + .5) * w * math.cos(tw), -3.05 + w * math.sin(tw)))(.08 + .95 * v, (u - .5) * (.17 - .06 * v), .9 - .6 * v), 4, 12, WOOD_DARK, .02)
    for z, r in ((-2.78, 1.16), (-3.35, 1.16)): k.tube([(math.cos(a) * r, 1.55 + math.sin(a) * r, z) for a in np.linspace(0, 2 * PI, 41)], .022, STEEL, 6)
    [k.tube([(math.cos(a) * .12, 1.55 + math.sin(a) * .12, -3.42), (math.cos(a) * 1.16, 1.55 + math.sin(a) * 1.16, -3.35), (math.cos(a) * 1.16, 1.55 + math.sin(a) * 1.16, -2.78)], .009, STEEL, 4) for a in np.linspace(0, 2 * PI, 21)[:-1]]; [k.tube([(math.cos(a) * r, 1.55 + math.sin(a) * r, -3.4) for a in np.linspace(0, 2 * PI, 33)], .009, STEEL, 4) for r in (.45, .8)]
    k.box((.04, 1.9, .55), (.42, .62, -3.8), PAINT, .012, twins=TWO).box((1.2, .05, .06), (0, 2.5, -3.72), STEEL, .01).box((1.2, .05, .06), (0, .56, -3.72), STEEL, .01); k.box((.5, .3, .7), (.8, 0, -1.7), RED, .04, steps=2); k.lathe([(0, -.12), (.1, -.1), (.12, .08), (0, .05)], (.0, 1.0, 3.7), LAMP, 14, (PI / 2, 0, 0)).rod((0, .75, 3.7), (0, .98, 3.7), .02, ALU, 6); return k


PROPS = {'trawler': trawler, 'sailboat': sailboat, 'launch': launch, 'patrol-boat': patrol, 'speedboat': speedboat, 'airboat': airboat}
