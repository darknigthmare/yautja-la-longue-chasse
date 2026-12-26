"""Grandes structures où l'on grimpe : château d'eau, grue, mirador, panneau, relais, éolienne, pylône. Mêmes emprises et mêmes
hauteurs de marche que app/game/data/islesVerticaliteV1.json."""
import math
import bmesh
import numpy as np
from mathutils import Vector, Matrix
from kit import Kit, m, rust, HALF, PI, STEEL, ALU, LAMP, RED, GLASS, WOOD, WOOD_DARK, CONCRETE, WHITE, BLACK, PLASTIC, PAINT, MATTE
GALVA, GRATE = rust((.33, .35, .36), .18, rough=.5, metal=.35), rust((.12, .13, .14), .25, rough=.6, metal=.3)


def bars(k, segments, r, mat=GALVA, n=4, dense=1.):
    """Treillis : toutes les barres d'un même calibre en une seule pièce."""
    bm = bmesh.new()
    for a, b in segments:
        a, b = Vector(a), Vector(b); turn = (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(PI / 4, 4, 'Z')
        bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=(b - a).length, matrix=Matrix.Translation((a + b) / 2) @ turn)
    return k.add(bm, mat, 0, dense=dense)
def mast(k, levels, half, leg, brace, mat=GALVA, cross=False, at=(0, 0)):
    """Fût à quatre montants entre les hauteurs `levels` ; `half(y)` : demi-largeur."""
    p = lambda i, y: Vector((at[0] + (1, -1, -1, 1)[i % 4] * half(y), y, at[1] + (1, 1, -1, -1)[i % 4] * half(y))); legs, thin = [], []
    for j, (a, b) in enumerate(zip(levels, levels[1:])):
        for i in range(4):
            legs.append((p(i, a), p(i, b))); thin.append((p(i, b), p(i + 1, b))); up = (i + j) % 2
            if cross or up: thin.append((p(i, a), p(i + 1, b)))
            if cross or not up: thin.append((p(i + 1, a), p(i, b)))
    bars(k, legs, leg, mat); return bars(k, thin, brace, mat)
def ladder(k, x, z, y0, y1, out=(0, 1), cage=True, wide=.22):
    """Échelle et sa crinoline ; `out` : côté où l'on grimpe."""
    side = (out[1], out[0]); P = lambda s, y, d=0: (x + side[0] * s + out[0] * d, y, z + side[1] * s + out[1] * d)
    bars(k, [(P(-wide, y0), P(-wide, y1)), (P(wide, y0), P(wide, y1))], .03, GRATE); bars(k, [(P(-wide, y), P(wide, y)) for y in np.arange(y0 + .3, y1, .3)], .014, GALVA)
    if cage:
        ring = lambda y: [P(math.cos(a) * .36, y, math.sin(a) * .62) for a in np.linspace(0, PI, 6)]; seg = []
        for y in np.arange(y0 + 2.4, y1, 1.2): q = ring(y); seg += list(zip(q, q[1:]))
        lo, hi = ring(y0 + 2.4), ring(y1); bars(k, seg + [(lo[i], hi[i]) for i in (1, 2, 3, 4)], .014, GRATE)
def rail(k, points, y, h=1.05, closed=True, r=.022, mat=GRATE):
    """Garde-corps : lisse, sous-lisse, plinthe et montants."""
    pairs = list(zip(points, points[1:] + points[:1] if closed else points[1:])); seg = [((a[0], y + q, a[1]), (b[0], y + q, b[1])) for a, b in pairs for q in (h, h * .55, .08)]
    for a, b in pairs: n = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2)); seg += [((a[0] + (b[0] - a[0]) * i / n, y, a[1] + (b[1] - a[1]) * i / n), (a[0] + (b[0] - a[0]) * i / n, y + h, a[1] + (b[1] - a[1]) * i / n)) for i in range(n + (not closed))]
    return bars(k, seg, r, mat)
def deck(k, x0, x1, z0, z1, y, mat=GRATE, step=.12):
    """Caillebotis : cadre et lames."""
    k.box((x1 - x0, .12, .06), ((x0 + x1) / 2, y - .14, z0 + .03), mat, .004).box((x1 - x0, .12, .06), ((x0 + x1) / 2, y - .14, z1 - .03), mat, .004).box((.06, .12, z1 - z0), (x0 + .03, y - .14, (z0 + z1) / 2), mat, .004).box((.06, .12, z1 - z0), (x1 - .03, y - .14, (z0 + z1) / 2), mat, .004)
    bars(k, [((x, y - .035, z0), (x, y - .035, z1)) for x in np.arange(x0 + .06, x1, step)], .032, mat); return bars(k, [((x0, y - .07, z), (x1, y - .07, z)) for z in np.arange(z0 + .5, z1, .9)], .04, mat)


def water_tower():
    k = Kit(.45); tank = rust(HALF, .16, rough=.55, tint=True, grain=20, bump=.05, contrast=.7); half = lambda y: 2.35 - y * .025
    mast(k, [0, 5, 10, 14.6], half, .2, .05, cross=True); [k.box((.9, .35, .9), (x * 2.35, 0, z * 2.35), CONCRETE, .04) for x in (-1, 1) for z in (-1, 1)]
    k.lathe([(.5, 0), (.5, .3), (.32, .5), (.32, 13.6), (.6, 14.4), (.9, 15)], mat=GALVA, n=20).lathe([(.32, 15), (1.6, 14.75), (3.3, 14.86), (3.3, 15), (3, 15.02)], mat=GRATE, n=36, cap=False)
    k.lathe([(.6, 14.6), (1.9, 14.95), (2.75, 15.5), (3, 16.1), (3, 18.9), (3.06, 18.94), (3.06, 19.02), (2.98, 19.06), (1.6, 19.75), (.35, 20), (.35, 20.12), (0, 20.16)], mat=tank, n=48)
    [k.lathe([(3.005, y), (3.035, y + .02), (3.035, y + .07), (3.005, y + .09)], mat=tank, n=48, cap=False, bevel=0) for y in (16.1, 17, 17.95)]
    rail(k, [(math.cos(a) * 3.25, math.sin(a) * 3.25) for a in np.linspace(0, 2 * PI, 25)[:-1]], 15); ladder(k, 0, 3.12, 0, 15.2); ladder(k, 0, 3.08, 15.2, 19.3, cage=False); return k
def crane():
    k = Kit(.45); y = m(HALF, .45, .05, 30, .05, True, contrast=.8); k.box((3.2, .55, 3.2), mat=CONCRETE, bevel=.05).box((2.3, .45, 2.3), (0, .55, 0), CONCRETE, .05); mast(k, list(np.linspace(1, 28.6, 13)), lambda q: .82, .1, .038, y)
    [k.box((.3, .3, .3), (x * .82, .98, z * .82), STEEL, .02) for x in (-1, 1) for z in (-1, 1)]; ladder(k, 0, -.35, 1, 28.6, cage=False, wide=.18); [deck(k, -.75, .75, .1, .75, q) for q in (10.2, 19.4)]
    k.lathe([(1.15, 28.6), (1.25, 28.7), (1.25, 28.95), (1.05, 29), (1.05, 29.2), (1.25, 29.25), (1.25, 29.6), (1.1, 29.7)], mat=STEEL, n=32); k.box((1.9, .35, 1.9), (0, 29.65, 0), y, .03)
    # Flèche et contre-flèche : trois membrures, treillis en triangle.
    def jib(x0, x1, top, n):
        xs = np.linspace(x0, x1, n); main = [((x0, 30.02, s * .55), (x1, 30.02, s * .55)) for s in (-1, 1)] + [((x0, top(x0), 0), (x1, top(x1), 0))]; thin = []
        for a, b in zip(xs, xs[1:]):
            c = (a + b) / 2; thin += [((a, 30.02, -.55), (a, 30.02, .55)), ((a, 30.02, -.55), (b, 30.02, .55))] + [q for s in (-1, 1) for q in (((a, 30.02, s * .55), (c, top(c), 0)), ((c, top(c), 0), (b, 30.02, s * .55)))]
        bars(k, main, .085, y); bars(k, thin, .035, y)
    jib(.9, 31, lambda x: 31.15 - max(0, x - 24) * .05, 23); jib(-11, -.9, lambda x: 30.75, 9); deck(k, -11, -.9, -.5, .5, 30.12, step=.2); rail(k, [(-11, -.55), (-11, .55), (-1, .55)], 30.1, closed=False); rail(k, [(-11, -.55), (-1, -.55)], 30.1, closed=False)
    peak = (0, 35.2, 0); bars(k, [((x * .8, 30, z * .8), peak) for x in (-1, 1) for z in (-1, 1)] + [((x * .53, 31.7, .53), (x * .53, 31.7, -.53)) for x in (-1, 1)] + [((-.53, 31.7, z * .53), (.53, 31.7, z * .53)) for z in (-1, 1)], .07, y); bars(k, [(peak, (11, 31.15, 0)), (peak, (24, 31.15, 0)), (peak, (-10, 30.2, .5)), (peak, (-10, 30.2, -.5))], .03, STEEL)
    k.lathe([(.12, 0), (.12, .16), (.06, .22), (0, .22)], (0, 35.2, 0), RED, 12)
    for i in range(4): k.box((.5, 2.5, 1.7), (-10.6 + i * .56, 28.25, 0), CONCRETE, .03)
    k.box((1.5, .9, .9), (-6.2, 30.15, 0), STEEL, .05).lathe([(.32, 0), (.32, .9)], (-4.6, 30.55, .45), GRATE, 20, (-PI / 2, 0, 0))
    # Cabine vitrée, pendue sur le côté.
    cab = WHITE; k.box((1.5, .1, 1.7), (.55, 29.55, 1.75), cab, .02).box((1.5, .1, 1.7), (.55, 31.35, 1.75), cab, .03).box((.08, 1.8, 1.7), (-.16, 29.6, 1.75), cab, .02).box((1.5, .7, .07), (.55, 29.6, 2.56), cab, .02).box((1.5, 1.8, .07), (.55, 29.6, .93), cab, .02); k.box((.03, 1.75, 1.62), (1.26, 29.62, 1.75), GLASS, .003).box((1.4, 1.05, .03), (.55, 30.3, 2.57), GLASS, .003); [k.box((.07, 1.8, .07), (1.26, 29.6, z), cab, .01) for z in (.97, 2.55)]; k.box((.5, .12, .5), (.35, 30.05, 1.75), BLACK, .04).box((.12, .6, .5), (.08, 30.15, 1.75), BLACK, .04)
    # Chariot, câbles et moufle.
    k.box((1.1, .16, 1.2), (24, 29.78, 0), STEEL, .02); bars(k, [((24 + a, 29.8, b), (24 + a * .5, 24.75, b * .5)) for a in (-.35, .35) for b in (-.3, .3)], .014, STEEL); k.box((.5, .6, .24), (24, 24.2, 0), y, .05); k.tube([(24, 24.2, 0), (24, 23.95, 0), (24.13, 23.8, 0), (24.1, 23.62, 0), (23.95, 23.58, 0), (23.86, 23.7, 0)], .035, STEEL, 8); return k
def stand():
    k = Kit(.9); log = m((.13, .085, .05), .9, 0, 18, .7, streak=1); plank = m((.21, .135, .075), .85, 0, 40, .45, streak=1); roof = m(HALF, .85, 0, 30, .3, True, streak=1); P = lambda x, y, z: (x * (1.02 - y * .055), y, z * (1.02 - y * .055))
    [k.rod(P(x, 0, z), P(x, 5.55, z), .085, log, 10, .07) for x in (-1, 1) for z in (-1, 1)]
    for a, b in ((((-1, .5, 1)), (1, 3.4, 1)), ((1, .5, -1), (-1, 3.4, -1)), ((1, .5, 1), (1, 3.4, -1)), ((-1, .5, -1), (-1, 3.4, 1)), ((-1, 1.8, 1), (-1, 1.8, -1)), ((1, 1.8, 1), (1, 1.8, -1)), ((-1, 1.8, -1), (1, 1.8, -1))): k.rod(P(*a), P(*b), .045, log, 8)
    [k.box((.225, .05, 1.92), (-.84 + i * .24, 3.94, 0), plank, .008) for i in range(8)]; [k.box((1.9, .1, .09), (0, 3.84, z), log, .01) for z in (-.8, 0, .8)]
    for i in range(4):
        y = 4.04 + i * .225; k.box((1.86, .2, .03), (0, y, -.93), plank, .006, (0, 0, .006 * (i % 2 * 2 - 1))); [k.box((.03, .2, 1.86), (s * .93, y, 0), plank, .006, (.006 * (i % 2 * 2 - 1), 0, 0)) for s in (-1, 1)]
    k.box((1.95, .05, .14), (0, 4.93, -.93), plank, .01).box((.14, .05, 1.95), (.93, 4.93, 0), plank, .01).box((.14, .05, 1.95), (-.93, 4.93, 0), plank, .01).box((1.5, .05, .32), (0, 4.42, -.6), plank, .01)
    [k.box((.215, .03, 2.3), (-1.02 + i * .227, 5.62 + .1 * (1 - abs(i - 4.5) / 4.5), 0), roof, .006, (.05, 0, .045 * (1 if i < 5 else -1))) for i in range(10)]; [k.rod((s * .24, 0, 1.55), (s * .24, 4.75, .93), .04, log, 8) for s in (-1, 1)]; [k.rod((-.27, .35 + i * .34, 1.55 - (.35 + i * .34) * .13), (.27, .35 + i * .34, 1.55 - (.35 + i * .34) * .13), .025, log, 7) for i in range(13)]; return k
def billboard():
    k = Kit(.6); posts = [(x, z) for x in (-.85, 2.85) for z in (-.85, 1, 2.85)]; [k.box((.2, 5.85, .2), (x, 0, z), GALVA, .01).box((.7, .3, .7), (x, 0, z), CONCRETE, .04).box((.36, .03, .36), (x, .3, z), STEEL, .004) for x, z in posts]
    seg = []
    for y0, y1 in ((.4, 2.1), (2.1, 3.9), (3.9, 5.7)):
        for z in (-.85, 2.85): seg += [((-.85, y1, z), (2.85, y1, z)), ((-.85, y0, z), (1, y1, z)), ((2.85, y0, z), (1, y1, z))]
        for x in (-.85, 2.85): seg += [((x, y1, -.85), (x, y1, 2.85)), ((x, y0, -.85), (x, y1, 1)), ((x, y0, 2.85), (x, y1, 1))]
    bars(k, seg, .05); deck(k, -1, 3, -1, 1, 6); rail(k, [(-.97, .95), (-.97, -.97), (.62, -.97)], 6, closed=False); rail(k, [(1.38, -.97), (2.97, -.97), (2.97, .95)], 6, closed=False)
    k.box((4, 2.94, 1.8), (1, 6.03, 2), GRATE, .02).box((4.12, .12, 2.05), (1, 8.97, 2), GALVA, .02)
    sky, sun, hill, near, sand = (m(c, .5, 0, 120, .03) for c in ((.16, .36, .52), (.85, .55, .12), (.1, .2, .22), (.03, .1, .07), (.7, .52, .3)))
    for f, z in ((-1, 1.09), (1, 2.91)):
        F = lambda d: z + f * d; k.box((3.8, 2.74, .02), (1, 6.12, F(.01)), sky, .002); k.lathe([(.42, 0), (.42, .006), (0, .006)], (1.9, 8.1, F(.02)), sun, 36, (f * PI / 2, 0, 0), 0)
        for mat, d, line in ((hill, .03, [(-.9, 7.3), (-.3, 7.9), (.25, 7.45), (.9, 8.2), (1.5, 7.5), (2.2, 7.75), (2.9, 7.2)]), (near, .036, [(-.9, 7.0), (0, 7.25), (.8, 6.95), (1.7, 7.15), (2.9, 6.85)]), (sand, .042, [(-.9, 6.6), (.6, 6.75), (1.8, 6.6), (2.9, 6.72)])): k.plate([(-.9, 6.12)] + line + [(2.9, 6.12)], .008, mat, (0, 0, F(d)), plane='xy', bevel=0)
        k.box((2.1, .2, .008), (.5, 6.28, F(.05)), WHITE, .001).box((1.1, .1, .008), (0, 6.52, F(.05)), WHITE, .001); [k.box(s, p, ALU, .01) for s, p in (((4.05, .11, .09), (1, 6.02, F(.03))), ((4.05, .11, .09), (1, 8.86, F(.03))), ((.11, 2.9, .09), (-.97, 6.05, F(.03))), ((.11, 2.9, .09), (2.97, 6.05, F(.03))))]
        for x in (-.2, 1, 2.2): k.tube([(x, 9.02, F(-.1)), (x, 9.3, F(.2)), (x, 9.28, F(.62))], .022, STEEL, 6); k.box((.32, .07, .16), (x, 9.2, F(.68)), STEEL, .015, (f * .4, 0, 0)).box((.27, .012, .11), (x, 9.185, F(.67)), LAMP, .002, (f * .4, 0, 0))
    ladder(k, 1, -1.02, 0, 7, out=(0, -1), cage=False, wide=.3); return k
def relay():
    k = Kit(.4); half = lambda y: 1.32 - y * .012; k.box((3.4, .4, 3.4), mat=CONCRETE, bevel=.05); mast(k, list(np.linspace(.4, 29.7, 14)), half, .1, .038); ladder(k, 0, 1.42, .4, 30)
    deck(k, -2.3, 2.3, -2.3, 2.3, 30, step=.16); rail(k, [(-2.27, -2.27), (2.27, -2.27), (2.27, 2.27), (.45, 2.27)], 30, closed=False); rail(k, [(-.45, 2.27), (-2.27, 2.27), (-2.27, -2.27)], 30, closed=False); mast(k, [30, 31.6, 33.2, 34.8], lambda y: .3, .045, .02); k.rod((0, 34.8, 0), (0, 37.5, 0), .03, GALVA, 8); k.lathe([(.09, 0), (.09, .2), (0, .24)], (.3, 34.85, .3), RED, 12)
    for a in (0, PI / 2, PI, -PI / 2):
        s, c = math.sin(a), math.cos(a)
        for o in (-.75, 0, .75): x, z = s * 2.42 + c * o, c * 2.42 - s * o; k.rod((x, 30.1, z), (x, 32.5, z), .035, GALVA, 8).box((.3, 2.1, .13), (x + s * .15, 30.3, z + c * .15), WHITE, .04, (0, a, 0), steps=2).box((.2, .5, .1), (x - s * .1, 30.5, z - c * .1), ALU, .015, (0, a, 0))
    for y, a, r in ((25, .6, .6), (22.4, 2.6, .45), (26.6, 4.2, .4)): s, c = math.sin(a), math.cos(a); k.lathe([(0, 0), (r * .6, .05), (r, .18), (r, .4), (r * .97, .42), (0, .46)], (s * 1.15, y, c * 1.15), WHITE, 28, (PI / 2, a, 0)); k.rod((s * .7, y, c * .7), (s * 1.2, y, c * 1.2), .06, GALVA, 8)
    k.box((1, 1.7, .7), (-.9, .4, -.1), WHITE, .03).box((.86, 1.5, .02), (-.9, .5, .26), ALU, .01); [k.tube([(x, .5, 1.12), (x, 15, 1.0), (x, 29.8, .85)], .025, BLACK, 5) for x in (-.55, -.62, -.69)]; return k
def turbine():
    k = Kit(.4); w = m((.76, .77, .76), .35, .05, 14, .02, contrast=.5); k.lathe([(1.7, 0), (1.7, .35), (1.45, .5), (1.05, .52)], mat=CONCRETE, n=40).lathe([(1.12, .5), (1.12, .62), (.98, .64), (.96, 9.7), (.985, 9.72), (.985, 9.8), (.93, 9.82), (.84, 18.7), (.86, 18.72), (.86, 18.8), (.82, 18.82), (.72, 27.7), (.95, 27.8), (.95, 28.05)], mat=w, n=40)
    k.box((.72, 1.95, .1), (0, .72, .95), GALVA, .03).box((.6, 1.8, .04), (0, .8, 1.0), w, .02).box((1, .08, .7), (0, .6, 1.25), GRATE, .01); [k.box((.9, .05, .26), (0, .15 + i * .2, 2.1 - i * .25), GRATE, .01) for i in range(3)]
    # Nacelle : coque en long, capot arrondi, dessus plat où l'on se tient (30 m).
    def shell(u, v):
        t = u; z = -2.1 + 5.5 * t; s = min(1, .72 + 1.5 * t) * (1 - .18 * max(0, (t - .75) / .25) ** 2); a = 2 * PI * v; c, q = math.cos(a), math.sin(a); e = lambda f: math.copysign(abs(f) ** .45, f); return (e(c) * .98 * s, 29 + e(q) * (.985 if q > 0 else .98 * s), z)
    k.grid(lambda u, v: shell(u, v), 16, 40, w); [k.plate([(shell(u, i / 40)[0] * .995, shell(u, i / 40)[1]) for i in range(40)], .02, w, (0, 0, shell(u, 0)[2]), plane='xy', bevel=0) for u in (0, 1)]
    k.box((.7, .03, .8), (0, 29.98, 1.2), w, .01).box((.08, .04, .2), (0, 30.01, 1.45), STEEL, .01); [k.box((.02, .5, 1.1), (s * .985, 28.85, 1.6), GRATE, .004) for s in (-1, 1)]; k.rod((0, 29.95, 2.9), (0, 30.95, 2.9), .03, STEEL, 8); [k.rod((0, 30.9, 2.9), (math.cos(a) * .22, 30.9, 2.9 + math.sin(a) * .22), .012, STEEL, 6) for a in (0, 2.1, 4.2)]; k.lathe([(.08, 0), (.08, .16), (0, .2)], (.4, 29.97, 2.7), RED, 12)
    k.lathe([(.72, 0), (.74, .12), (.72, .7), (.55, 1.15), (.28, 1.42), (0, 1.5)], (0, 29, -2.12), w, 36, (-PI / 2, 0, 0))
    def blade(side):
        def f(u, v):
            x = .55 + u * 12.45; root = max(0, 1 - u * 9); c = (.62 - .44 * u) * min(1, .45 + u * 6); c = .42 * root + c * (1 - root); t = (.42 * root + c * (.2 - .06 * u) * (1 - root)); a = 2 * PI * v; tw = .32 * (1 - u) ** 2 * (1 - root); y, z = math.cos(a) * c * .5 * (1 if math.cos(a) > 0 else 1.25), math.sin(a) * t * .5 * (.55 + .45 * math.cos(a) if root < .5 else 1); s, q = math.sin(tw), math.cos(tw); return (side * x, 29 + side * (y * q - z * s), -2.72 + (y * s + z * q) - .25 * u * u)
        k.grid(f, 26, 14, w); return f
    [blade(s) for s in (-1, 1)]; return k
def insulator(k, x, y, z, h=1.33):
    k.rod((x, y, z), (x, y + h, z), .02, STEEL, 6); [k.lathe([(.02, .06), (.11, .02), (.12, 0), (.05, .01), (.02, 0)], (x, y + .1 + i * (h - .2) / 7, z), m((.1, .2, .17), .12, 0, 8, 0), 12, bevel=0, cap=False) for i in range(8)]
def pylon(line=True):
    k = Kit(.4); half = lambda y: 2.1 - y * (1.3 / 6) if y < 6 else .8 - (y - 6) * .018; [k.box((.7, .35, .7), (x * 2.1, 0, z * 2.1), CONCRETE, .04) for x in (-1, 1) for z in (-1, 1)]
    mast(k, [.2, 2.2, 4.2, 6], half, .1, .04, cross=True); mast(k, [6, 7.6, 9.2, 10.8, 12.4, 14, 15.4, 16.6, 17.8], half, .085, .032); deck(k, -2.1, 2.1, -2.1, 2.1, 6.15, step=.24); k.box((.5, .38, .02), (0, 2.8, 1.62), m((.75, .55, .05), .5, 0, 30, .05), .004, (.18, 0, 0)).box((.34, .22, .01), (0, 2.88, 1.63), BLACK, .003, (.18, 0, 0))
    # Consoles : la basse porte deux phases, la haute la troisième et le câble de garde.
    for y, reach in ((13.6, 4.5), (17.35, 3)):
        for s in (-1, 1):
            a, b = s * .68, s * reach; n = 5; zs = np.linspace(a, b, n); seg = [((x * .4, y, a), (0, y + .15, b)) for x in (-1, 1)] + [((x * .4, y + .75 if y < 17 else y + .4, a), (0, y + .2, b)) for x in (-1, 1)]
            for i in range(n - 1): f, g = i / (n - 1), (i + 1) / (n - 1); top = .75 if y < 17 else .4; seg += [q for x in (-1, 1) for q in (((x * .4 * (1 - f), y + .15 * f, zs[i]), (x * .4 * (1 - g), y + top + (.2 - top) * g, zs[i + 1])), ((x * .4 * (1 - f), y + .15 * f, zs[i]), (-x * .4 * (1 - g), y + .15 * g, zs[i + 1])))]
            bars(k, seg, .04)
    deck(k, -3, 3, -.7, .7, 18, step=.24); bars(k, [((x, 17.85, z), (.7 * (1 if x > 0 else -1), 16.6, z)) for x in (-2.9, 2.9) for z in (-.6, .6)], .045); mast(k, [18, 19, 20], lambda y: .3 - (y - 18) * .13, .045, .022)
    [insulator(k, 0, y, z) for y, z in ((12.4, 4), (12.4, -4), (16.3, 2.6))]
    if line:
        for y, z, r, sag in ((12.4, 4, .03, 2.4), (12.4, -4, .03, 2.4), (16.3, 2.6, .03, 2.4), (19.95, 0, .02, 1.8)): q = [(120 * t, y - 4 * sag * t * (1 - t), z) for t in np.linspace(0, 1, 25)]; bars(k, list(zip(q, q[1:])), r, m((.03, .032, .035), .5, .2, 5, 0), 4, .004)
    return k


PROPS = {'water-tower': water_tower, 'tower-crane': crane, 'hunting-stand': stand, 'billboard': billboard, 'relay-mast': relay, 'wind-turbine': turbine, 'power-pylon': pylon, 'power-pylon-end': lambda: pylon(False)}
