"""Matériel roulant : métro, trains de voyageurs et de marchandises, semi-remorque, pick-up de piste, cabine de téléphérique. Sans marque."""
from forms import *
import vehicles as V

GREY, ROOF, RUST = m((.3, .31, .32), .5, .1, 40, .04), m((.16, .165, .17), .7, .1, 60, .1), rust((.12, .06, .04), .5, rough=.85, grain=40, bump=.2)
GREEN = m((.014, .06, .035), .38, .05, 30, .02, contrast=.5)

def bogie(k, z, half=.78, axles=(-1.1, 1.1), r=.46, twins=()):
    """Bogie : châssis latéral, ressorts, essieux et roues à boudin."""
    t = [*twins]; both = (Kit.mirror(), *t, *[Kit.mirror() @ q for q in t]); span = max(axles) - min(axles)
    k.plate([(z - span / 2 - .42, .42), (z - span / 2 - .3, .62), (z - .5, .6), (z - .3, .34), (z + .3, .34), (z + .5, .6), (z + span / 2 + .3, .62), (z + span / 2 + .42, .42), (z + span / 2 + .1, .4), (z + .55, .44), (z + .4, .24), (z - .4, .24), (z - .55, .44), (z - span / 2 - .1, .4)], .09, STEEL, (half + .16, .06, 0), bevel=.012, twins=both)
    for a in axles:
        k.lathe([(0, -.07), (.1, -.07), (.12, -.045), (r * .8, -.04), (r * .84, -.065), (r + .03, -.065), (r + .03, -.035), (r, -.03), (r - .01, .065), (r * .84, .065), (r * .8, .03), (.14, .04), (.12, .09), (0, .09)], (half, r, z + a), STEEL, 28, (0, 0, -PI / 2), 0, both); k.rod((-half, r, z + a), (half, r, z + a), .07, STEEL, 10, twins=t)
        k.box((.13, .2, .24), (half + .17, r - .1, z + a), BLACK, .03, twins=both, steps=2); k.lathe([(.075, 0), (.075, .02), (0, .03)], (half + .235, r, z + a), ALU, 12, (0, 0, -PI / 2), 0, both)
    for s in (-.16, .16): k.tube([(half + .18 + math.cos(i * .9) * .055, .4 + i * .0085, z + s + math.sin(i * .9) * .055) for i in range(36)], .014, BLACK, 4, both)
    k.box((1.3, .16, .34), (0, .52, z), STEEL, .02, twins=t); return k
def car_body(half, L, low, high, square=7., nose=None):
    """Caisse de voiture ; `nose` arrondit l'avant sur cette longueur."""
    h = L / 2; end = [(h - nose, half, low, high, square), (h - nose * .35, half * .985, low, high - .04, square * .8), (h - .08, half * .93, low + .03, high - .22, 5.), (h, half * .86, low + .1, high - .42, 4.5)] if nose else [(h - .02, half, low, high, square), (h, half * .985, low + .02, high - .02, square)]
    return Body([(-h, half * .985, low + .02, high - .02, square), (-h + .02, half, low, high, square), *end])
def underfloor(k, L, y=.62):
    for x, z, w, l, h_ in ((-.72, -.9, .8, 1.7, .42), (.72, .7, .8, 1.5, .4), (-.72, 1.2, .8, 1.1, .36), (.72, -1.3, .75, .9, .44)): k.box((w, h_, l), (x, y - .14, z * L / 15), BLACK, .02, steps=2); [k.box((.012, h_ * .8, .02), (x + math.copysign(w / 2, x), y - .1, z * L / 15 - l * .4 + i * l * .16), STEEL, 0) for i in range(6)]
    k.rod((-.35, y + .2, -L * .42), (-.35, y + .2, L * .42), .035, STEEL, 6).rod((.3, y + .18, -L * .42), (.3, y + .18, L * .42), .025, STEEL, 6)
def buffers(k, z, face=1, y=1.02): k.box((2.5, .3, .14), (0, y - .15, z - face * .07), BLACK, .02).lathe([(.09, 0), (.09, .3), (.06, .32), (.06, .42), (.21, .43), (.22, .47), (.12, .5), (0, .505)], (.875, y, z), STEEL, 24, (face * PI / 2, 0, 0), 0, TWO).box((.12, .2, .16), (0, y - .1, z + face * .06), STEEL, .02).tube([(0, y + .02, z + face * .12), (0, y - .14, z + face * .24), (0, y - .34, z + face * .16)], .03, STEEL, 8).tube([(.32, y - .05, z), (.34, y - .4, z + face * .16), (.36, y - .52, z + face * .05)], .022, BLACK, 6, TWO)
def ribs(k, half, y, z0, z1, n, mat=ROOF, h=.03, w=1.):
    for i in range(n): z = z0 + (z1 - z0) * i / (n - 1); k.tube([(math.sin(a) * half * w, y + math.cos(a * 1.0) * h - h, z) for a in np.linspace(-1, 1, 9)], .012, mat, 4)


def metro_shell(k, cab):
    b = car_body(1.49, 14.9, .92, 3.56, 6.5, 1.1 if cab else None); b.build(k, m((.52, .53, .54), .3, .35, 30, .01, contrast=.25), 60, 56); b.skin(k, lambda u, v: (b.x(-7.42 + 13.8 * u, 1.16 + .34 * v) + .009, 1.16 + .34 * v, -7.42 + 13.8 * u), 30, 1, PAINT, TWO, 1.); b.skin(k, lambda u, v: (b.x(-7.42 + 13.8 * u, 3.0 + .1 * v) + .009, 3.0 + .1 * v, -7.42 + 13.8 * u), 30, 1, PAINT, TWO, 1.)
    # Portes louvoyantes à deux vantaux, fenêtres entre elles : une pièce de chaque, puis ses copies.
    step = 4.45; at = [-4.75 + step * i for i in range(3)]; shift = tuple([move(z=step * i) for i in (1, 2)] + [Kit.mirror() @ move(z=step * i) for i in range(3)])
    for s in (-1, 1): z = at[0] + s * .335; b.side(k, z - .32, z + .32, 1.0, 2.92, m((.5, .51, .52), .3, .4, 30, .02), .012, 0, 2, 8, shift); b.side(k, z - .23, z + .23, 1.72, 2.78, GLASS, .018, 0, 3, 6, shift, round=.07)
    k.box((.02, 1.92, .012), (1.488, 1.0, at[0]), RUBBER, 0, twins=shift); b.seam(k, [(at[0] - .68, .98), (at[0] - .68, 2.95), (at[0] + .68, 2.95), (at[0] + .68, .98)], .01, BLACK, shift); k.box((.03, .05, 1.5), (1.47, .92, at[0]), AMBER, .006, twins=shift); k.lathe([(.05, 0), (.045, .02), (0, .025)], (1.47, 3.02, at[0]), AMBER, 12, (0, 0, -PI / 2), 0, shift)
    b.side(k, at[0] + 1.05, at[0] + 3.4, 1.72, 2.78, GLASS, .01, 0, 8, 6, (move(z=step), Kit.mirror(), Kit.mirror() @ move(z=step)), round=.1); k.box((.02, 1.06, .03), (1.5, 1.72, at[0] + 2.225), BLACK, .003, twins=(move(z=step), Kit.mirror(), Kit.mirror() @ move(z=step)))
    # Toit : climatiseurs, gaines ; dessous : bogies et coffres.
    k.box((1.7, .16, 2.4), (0, 3.44, -2.6), GREY, .05, taper=(.86, .93), twins=(move(z=5.),), steps=2); [k.lathe([(.3, 0), (.32, .02), (.3, .035), (.05, .03), (0, .035)], (0, 3.6, -3.1 + i * 1.), BLACK, 22, bevel=0, twins=(move(z=5.),)) for i in range(2)]; k.box((.16, .06, 13.4), (.92, 3.38, 0), ROOF, .015, (0, 0, -.3), twins=TWO)
    bogie(k, -5.0, .72, (-1., 1.), .42, (move(z=10.),)); underfloor(k, 12); k.box((1.2, 2.1, .3), (0, 1.0, -7.5), RUBBER, .06, steps=2); [k.box((1.26, 2.16, .03), (0, .97, -7.62 + i * .08), RUBBER, .01) for i in range(3)]; return b
def metro_car(): k = Kit(.45); metro_shell(k, False); k.box((1.2, 2.1, .3), (0, 1.0, 7.5), RUBBER, .06, steps=2); return k
def front_patch(k, b, z, x0, x1, y0, y1, mat, lift=.01, sag=.0, nu=10, nv=5, round=0., twins=(), dense=1.):
    """Panneau posé sur la face avant (au plan `z`), bombé avec elle."""
    def face(x, y):
        lo, hi = z - 1.6, z
        for _ in range(26):
            q = (lo + hi) / 2
            if b.lo(q) < y < b.hi(q) and b.x(q, y) > abs(x): lo = q
            else: hi = q
        return lo
    def fn(u, v):
        v = (1 - math.cos(PI * v)) / 2 if round else v; y = y0 + (y1 - y0) * v; e = min(v, 1 - v) * (y1 - y0); cut = round - math.sqrt(max(0, round * round - max(0, round - e) ** 2)) if round else 0; x = x0 + cut + (x1 - x0 - 2 * cut) * u; return (x, y, face(x, y) + lift)
    bm = bmesh.new(); g = [[bm.verts.new(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    k.add(bm, mat, 0, twins, dense=dense, turned=True); return k
def metro_cab():
    """Motrice de métro : grand pare-brise, porte de secours, feux, girouette."""
    k = Kit(.45); b = metro_shell(k, True); front_patch(k, b, 7.45, -1.2, 1.2, 1.98, 3.0, GLASS, .012, nu=16, nv=8, round=.14); front_patch(k, b, 7.45, -.6, .6, 3.05, 3.22, BLACK, .012); front_patch(k, b, 7.45, -.42, .42, 3.08, 3.19, AMBER, .018); front_patch(k, b, 7.45, -1.26, 1.26, 1.2, 1.9, PAINT, .006, nu=16)
    for x, mat in ((.98, LAMP), (.74, RED)): k.lathe([(0, .03), (.06, .02), (.085, 0)], (x, 1.5, 7.36 if x > .9 else 7.41), mat, 20, (PI / 2, 0, 0), 0, TWO, cap=False).lathe([(.085, 0), (.105, 0), (.105, .02), (.085, .02)], (x, 1.5, 7.355 if x > .9 else 7.405), BLACK, 20, (PI / 2, 0, 0), 0, TWO, cap=False)
    k.box((.3, .26, .5), (0, .7, 7.35), STEEL, .03, steps=2).box((2.1, .34, .08), (0, .28, 7.15), BLACK, .02, (.2, 0, 0)); [k.tube([(x, 2.0, 7.44), (x * .6 + .1, 2.4, 7.44)], .008, BLACK, 4) for x in (-.7, .7)]; b.side(k, 6.35, 6.95, 1.8, 2.75, GLASS, .012, 0, 5, 6, TWO, round=.08); b.seam(k, [(6.3, 1.0), (6.3, 2.85), (7.0, 2.85), (7.0, 1.0)], .008); return k


def locomotive():
    """Locomotive diesel de ligne à deux cabines, persiennes, bogies à trois essieux."""
    k = Kit(.42); h = 8.35; b = Body([(-h, 1.24, 1.12, 3.0, 5.), (-h + .22, 1.36, 1.02, 3.35, 6.), (-h + 1., 1.45, .98, 3.72, 7.), (-h + 1.6, 1.46, .98, 3.8, 7.), (h - 1.6, 1.46, .98, 3.8, 7.), (h - 1., 1.45, .98, 3.72, 7.), (h - .22, 1.36, 1.02, 3.35, 6.), (h, 1.24, 1.12, 3.0, 5.)]); b.build(k, GREEN, 64, 56)
    band = m((.68, .62, .42), .4, .05, 40, .02); b.skin(k, lambda u, v: (b.x(-8.3 + 16.6 * u, 1.98 + .2 * v) + .009, 1.98 + .2 * v, -8.3 + 16.6 * u), 60, 1, band, TWO, 1.); b.skin(k, lambda u, v: (b.x(-8.2 + 16.4 * u, 1.12 + .06 * v) + .009, 1.12 + .06 * v, -8.2 + 16.4 * u), 60, 1, band, TWO, 1.); turn = Matrix.Rotation(PI, 4, 'Y')
    ends = (turn,)
    front_patch(k, b, h, .06, 1.12, 2.42, 3.16, GLASS, .012, nu=8, nv=8, round=.1, twins=(turn,)); front_patch(k, b, h, -1.12, -.06, 2.42, 3.16, GLASS, .012, nu=8, nv=8, round=.1, twins=(turn,)); front_patch(k, b, h, -1.18, 1.18, 1.98, 2.18, band, .006, nu=14, twins=(turn,)); front_patch(k, b, h, -.62, .62, 1.32, 1.56, m((.55, .4, .03), .45, 0, 40, .02), .008, twins=(turn,))
    both = (Kit.mirror(), turn, Kit.mirror() @ turn); b.side(k, 6.9, 7.55, 2.36, 3.12, GLASS, .012, 0, 5, 6, both, round=.09); b.seam(k, [(6.1, 1.12), (6.1, 3.2), (6.72, 3.2), (6.72, 1.12), (6.1, 1.12)], .009, BLACK, both); b.side(k, 6.22, 6.6, 2.42, 3.05, GLASS, .012, 0, 4, 6, both, round=.07); [k.rod((1.5, 1.3, z), (1.5, 2.5, z), .014, CHROME, 6, twins=both) for z in (6.03, 6.8)]
    for x, y in ((.92, 1.72), (0, 3.38)): k.lathe([(0, .04), (.09, .03), (.12, 0)], (x, y, h - .02 if y < 2 else h - .28), LAMP, 20, (PI / 2, 0, 0), 0, both if x else ends, cap=False).lathe([(.12, 0), (.145, 0), (.145, .05), (.12, .05)], (x, y, h - .03 if y < 2 else h - .29), BLACK, 20, (PI / 2, 0, 0), 0, both if x else ends, cap=False)
    k.lathe([(0, .025), (.06, .018), (.075, 0)], (.66, 1.72, h), RED, 16, (PI / 2, 0, 0), 0, both, cap=False)
    # Persiennes, trappes et hublots de la salle des machines.
    for z in (-4.2, -2.1, 2.1, 4.2): k.box((.03, .92, 1.5), (1.455, 2.42, z), BLACK, .01, twins=TWO); [k.box((.04, .03, 1.46), (1.468, 2.46 + i * .082, z), GREEN, .008, (0, 0, .4), twins=TWO) for i in range(11)]
    for z in (-3.15, 0, 3.15): k.lathe([(0, .012), (.2, .01), (.2, 0)], (1.462, 2.75, z), GLASS, 24, (0, 0, -PI / 2), 0, TWO, cap=False).lathe([(.2, 0), (.24, 0), (.24, .02), (.2, .02)], (1.46, 2.75, z), CHROME, 24, (0, 0, -PI / 2), 0, TWO, cap=False)
    b.seam(k, [(-5.4, 1.25), (-5.4, 1.9), (5.4, 1.9), (5.4, 1.25), (-5.4, 1.25)], .008); [b.seam(k, [(z, 1.25), (z, 1.9)], .008) for z in np.linspace(-3.6, 3.6, 5)]
    for z in (-2.6, 2.6): k.lathe([(.72, 0), (.74, .08), (.66, .1), (.64, .03), (0, .03)], (0, 3.76, z), ROOF, 32, bevel=0); [k.box((.05, .02, 1.3), (0, 3.83, z), STEEL, .004, (0, a, 0)) for a in np.linspace(0, PI, 7)[:-1]]
    k.box((.7, .22, 1.1), (0, 3.74, 0), ROOF, .05, taper=(.8, .9), steps=2).lathe([(.16, 0), (.16, .3), (.2, .32), (.14, .32), (.13, .05), (0, .05)], (0, 3.88, .1), BLACK, 18).tube([(-.4, 3.86, 6.2), (.4, 3.86, 6.2)], .05, CHROME, 8); [k.lathe([(.04, 0), (.05, .3), (.1, .42)], (x, 3.86, 6.2), CHROME, 14, (PI / 2, 0, 0), 0, cap=False) for x in (-.3, .3)]
    bogie(k, 5.2, .75, (-1.75, 0, 1.75), .52, (turn,)); k.box((2.3, .62, 3.4), (0, .36, 0), BLACK, .1, taper=(1.05, 1.06), steps=2); [buffers(k, s * (h - .02), s) for s in (1, -1)]; k.box((2.4, .32, .1), (0, .22, h - .2), BLACK, .02, (.25, 0, 0), twins=(turn,)); return k
def coach_car():
    """Voiture de voyageurs de 23 m : baies fixes, portes d'extrémité, toit nervuré."""
    k = Kit(.36); L = 23.1; h = L / 2; b = car_body(1.45, L, 1.0, 3.95, 5.5); b.build(k, GREEN, 60, 56); b.skin(k, lambda u, v: (b.x(-h + .1 + (L - .2) * u, 1.98 + 1.02 * v) + .009, 1.98 + 1.02 * v, -h + .1 + (L - .2) * u), 48, 3, m((.66, .61, .44), .4, .05, 40, .02), TWO, 1.); n = 9; step = 2.06; first = -step * 4
    shift = tuple([move(z=step * i) for i in range(1, n)] + [Kit.mirror() @ move(z=step * i) for i in range(n)]); b.side(k, first - .72, first + .72, 2.12, 2.9, GLASS, .012, 0, 6, 6, shift, round=.09); k.box((.02, .03, 1.44), (1.462, 2.66, first), ALU, .003, twins=shift)
    turn = Matrix.Rotation(PI, 4, 'Y'); both = (Kit.mirror(), turn, Kit.mirror() @ turn); z = h - .95; b.seam(k, [(z - .42, 1.05), (z - .42, 3.15), (z + .42, 3.15), (z + .42, 1.05), (z - .42, 1.05)], .009, BLACK, both); b.side(k, z - .26, z + .26, 2.15, 2.98, GLASS, .012, 0, 4, 6, both, round=.09); k.box((.06, .04, .8), (1.46, .84, z), STEEL, .008, twins=both).box((.22, .03, .7), (1.36, .58, z), STEEL, .008, twins=both); [k.rod((1.5, 1.35, z + s * .52), (1.5, 2.45, z + s * .52), .015, CHROME, 6, twins=both) for s in (-1, 1)]
    k.box((1.24, 2.25, .22), (0, 1.1, h + .08), RUBBER, .05, twins=(turn,), steps=2).box((.84, 1.95, .03), (0, 1.16, h + .19), GREY, .01, twins=(turn,)); k.lathe([(0, .03), (.07, .02), (.09, 0)], (1.05, 3.0, h + .01), RED, 16, (PI / 2, 0, 0), 0, both, cap=False)
    [k.box((.36, .16, .5), (0, 3.88, -9 + i * 3), ROOF, .05, taper=(.7, .8), steps=2) for i in range(7)]; [k.tube([(*b.at(0, a, .002)[:2], q) for a in np.linspace(.62, PI - .62, 13)], .014, ROOF, 4) for q in np.linspace(-h + .5, h - .5, 22)]
    bogie(k, 8.2, .75, (-1.25, 1.25), .46, (turn,)); underfloor(k, 24); [buffers(k, s * h, s) for s in (1, -1)]; return k


def wagon_frame(k, L, top=1.12):
    h = L / 2; k.box((2.5, .1, L - .3), (0, top - .1, 0), RUST, .01).box((.12, .32, L - .2), (1.15, top - .36, 0), RUST, .015, twins=TWO).box((.3, .34, L - 2), (0, top - .44, 0), RUST, .02); [k.box((2.3, .2, .12), (0, top - .3, z), RUST, .01) for z in np.linspace(-h + .4, h - .4, 7)]
    turn = Matrix.Rotation(PI, 4, 'Y'); bogie(k, h - 2.3, .75, (-.9, .9), .46, (turn,)); [buffers(k, s * (h - .1), s, .98) for s in (1, -1)]; k.lathe([(.16, 0), (.18, .02), (.18, .7), (.16, .72)], (-.55, .5, -.4), BLACK, 16, (PI / 2, 0, 0)); k.lathe([(.2, 0), (.22, 0), (.22, .02), (.2, .02)], (1.27, .82, 1.6), WHITE, 18, (0, 0, -PI / 2), 0, cap=False); [k.box((.02, .02, .42), (1.27, .82, 1.6), WHITE, .004, (a, 0, 0)) for a in (0, PI / 3, -PI / 3)]; return k
def wagon_gondola():
    """Wagon-trémie à hautes parois nervurées, trappes, chargement de minerai."""
    k = Kit(.42); L = 14.6; wagon_frame(k, L); body = rust(HALF, .1, rough=.7, grain=14, bump=.12); body['region'] = 'coat'; h = L / 2 - .35
    k.box((.05, 2.72, h * 2), (1.36, 1.12, 0), body, .008, twins=TWO).box((2.7, 2.72, .05), (0, 1.12, h), body, .008, twins=(Kit.mirror((1, 1, -1)),)).box((.12, .12, h * 2 + .1), (1.38, 3.81, 0), body, .02, twins=TWO).box((2.8, .12, .12), (0, 3.81, h), body, .02, twins=(Kit.mirror((1, 1, -1)),)).box((.1, .14, h * 2), (1.39, 1.1, 0), body, .02, twins=TWO)
    k.box((.09, 2.63, .13), (1.41, 1.16, -h + .1), body, .016, twins=row(12, (2 * h - .2) / 11)); k.box((.13, 2.63, .09), (-1.1, 1.16, h + .05), body, .016, twins=tuple(q for i in range(5) for q in ((move(x=.55 * i),) if i else ()) + (Matrix.Rotation(PI, 4, 'Y') @ move(x=.55 * i),))); k.box((.05, 1.3, 1.5), (1.41, 1.3, 0), body, .012, twins=TWO); [k.box((.05, .08, 1.56), (1.45, y, 0), STEEL, .01, twins=TWO) for y in (1.5, 2.3)]
    ore = m((.07, .055, .05), .95, 0, 200, .9); k.grid(lambda u, v: ((u - .5) * 2.66, 3.4 + .45 * (1 - (2 * u - 1) ** 2) * (.7 + .3 * math.sin(v * 19)) + .12 * noise.noise(Vector((u * 9, v * 44, 3))) + .06 * noise.noise(Vector((u * 25, v * 120, 1))), (v - .5) * 2 * h * .995), 16, 80, ore)
    [k.box((.03, .03, .4), (1.44, 1.24 + i * .3, -h + .42), STEEL, .004, twins=TWO) for i in range(9)]; k.box((.012, .5, .9), (1.392, 1.95, 2.4), BLACK, .0, twins=TWO).box((.014, .06, .7), (1.394, 2.25, 2.4), WHITE, 0, twins=TWO).box((.014, .05, .5), (1.394, 2.12, 2.3), WHITE, 0, twins=TWO); return k
def wagon_tank():
    """Wagon-citerne : cuve, dôme, passerelle, échelles."""
    k = Kit(.42); L = 14.6; wagon_frame(k, L); r = 1.3; c = 2.62; h = 6.7; k.lathe([(0, -h - .02), (.5, -h + .03), (.95, -h + .2), (1.2, -h + .46), (r, -h + .8), (r, h - .8), (1.2, h - .46), (.95, h - .2), (.5, h - .03), (0, h + .02)], (0, c, 0), MATTE, 44, (PI / 2, 0, 0), 0)
    [k.lathe([(r + .001, -.04), (r + .014, -.035), (r + .014, .035), (r + .001, .04)], (0, c, z), MATTE, 44, (PI / 2, 0, 0), 0, cap=False) for z in (-5.2, -2.6, 0, 2.6, 5.2)]; [k.box((2.3, .7, .24), (0, 1.05, z), RUST, .02) for z in (-4.6, 4.6)]; k.lathe([(.42, 0), (.42, .3), (.46, .31), (.46, .37), (.2, .42), (0, .42)], (0, c + r - .06, 0), MATTE, 28); [k.lathe([(.1, 0), (.1, .16), (.13, .17), (0, .22)], (0, c + r - .03, z), STEEL, 14) for z in (-1.5, 1.5)]
    k.box((.7, .03, 5.4), (.62, c + 1.16, 0), STEEL, .004, twins=TWO); rail(k, [(.96, c + 1.18, -2.7), (.96, c + 1.18, 2.7)], .62, 2, 1.35, .016, STEEL, TWO, 1.); [k.rod((1.42, 1.1, z), (1.0, c + 1.16, z), .02, STEEL, 6, twins=TWO) for z in (-.24, .24)]; [k.rod((1.42 - i * .042, 1.35 + i * .26, -.24), (1.42 - i * .042, 1.35 + i * .26, .24), .014, STEEL, 6, twins=TWO) for i in range(10)]
    k.box((.012, .55, .55), (r + .02, c - .27, 3.6), AMBER, 0, (PI / 4, 0, 0), twins=TWO); k.grid(lambda u, v: (math.cos((v - .5) * .5) * (r + .006), c + math.sin((v - .5) * .5) * (r + .006), (u - .5) * 11.6), 4, 4, PAINT, 0, TWO); return k
def iso(k, z, L=12.19, y=1.12, H=2.9, mat=MATTE, twins=(), dense=1.):
    """Conteneur de 40 pieds simplifié mais ondulé."""
    W = 2.44; t = tuple(twins); sides = (Kit.mirror(), *t, *[q @ Kit.mirror() for q in t]); wave = lambda q: .034 * min(1, max(0, 1.5 - abs((q % 1) - .5) * 5))
    n = 160; bm = bmesh.new(); g = [[bm.verts.new((W / 2 - .02 - wave(i / 4), y + .16 + v * (H - .3), z - L / 2 + .12 + (L - .24) * i / n)) for v in (0, 1)] for i in range(n + 1)]; [bm.faces.new((g[i][0], g[i][1], g[i + 1][1], g[i + 1][0])) for i in range(n)]; k.add(bm, mat, 0, sides, dense=dense, turned=True)
    bm = bmesh.new(); g = [[bm.verts.new((v * (W / 2 - .05), y + H - .03 - wave(i / 4) * .6, z - L / 2 + .12 + (L - .24) * i / n)) for v in (-1, 1)] for i in range(n + 1)]; [bm.faces.new((g[i][0], g[i + 1][0], g[i + 1][1], g[i][1])) for i in range(n)]; k.add(bm, mat, 0, t, dense=dense, turned=True)
    k.box((.1, H, .14), (W / 2 - .05, y, z - L / 2 + .07), mat, .01, twins=(*sides, *[move(z=L - .14) @ q for q in (Matrix(), *sides)])); k.box((.09, .14, L), (W / 2 - .045, y, z), mat, .01, twins=sides).box((.07, .1, L), (W / 2 - .035, y + H - .1, z), mat, .01, twins=sides)
    k.box((W - .1, H - .04, .05), (0, y + .02, z + L / 2 - .04), mat, .01, twins=t).box((W - .1, H - .04, .05), (0, y + .02, z - L / 2 + .04), mat, .01, twins=t); [k.rod((x, y + .1, z - L / 2), (x, y + H - .1, z - L / 2), .02, ALU, 8, twins=(Kit.mirror(), *t, *[q @ Kit.mirror() for q in t])) for x in (.3, .85)]; return k
def wagon_flat():
    """Wagon plat chargé d'un conteneur."""
    k = Kit(.42); wagon_frame(k, 14.6); iso(k, 0); [k.box((.18, .1, .18), (1.1, 1.08, z), STEEL, .01, twins=TWO) for z in (-6., 6.)]; k.box((.012, .4, 1.8), (1.2, 2.9, -3.6), WHITE, 0, twins=TWO); return k


def semi():
    """Tracteur à cabine avancée et semi-remorque fourgon, 16 m."""
    k = Kit(.42); V.frame(k, 6.2, .42, .6); f = k.parts[-1]; f[0].data.transform(AXES @ move(z=4.7) @ AXES.inverted()); V.cab(k, 5.85, 8.0, 2.46, .78, 3.3)
    k.box((2.2, .55, 1.5), (0, 3.2, 6.5), PAINT, .14, (-.16, 0, 0), (.92, .55), steps=3).box((2.42, .34, .16), (0, .42, 7.95), PLASTIC, .05, steps=2).box((1.7, .62, .04), (0, 1.0, 8.0), BLACK, .04, steps=2); [k.box((1.62, .035, .04), (0, 1.06 + i * .1, 8.015), CHROME, .006) for i in range(6)]; V.lamps(k, .98, .62, 8.0, .34, .2, LAMP); V.lamps(k, 1.1, .9, 7.98, .12, .1, AMBER); V.number(k, .5, 8.04); k.box((2.3, .14, .4), (0, 3.12, 7.84), PLASTIC, .05, (.35, 0, 0), steps=2)
    k.tube([(1.2, 2.1, 7.6), (1.42, 2.1, 7.86), (1.42, 2.9, 7.86), (1.2, 2.95, 7.6)], .02, BLACK, 6, TWO).box((.08, .6, .26), (1.44, 2.2, 7.84), BLACK, .04, twins=TWO, steps=2); V.wipers(k, 1.92, 8.0); [k.box((.3, .05, .5), (1.05, y, 7.1), ALU, .01, twins=TWO) for y in (.45, .75)]
    for z, w in ((7.05, .32), (3.45, .56)): wheel(k, .5, w, (1.05 if w < .4 else .95, .5, z), TWO, 'truck'); k.grid(lambda u, v, z=z: (.72 + v * .5, .5 + math.sin(PI * (1 - u)) * .6, z + math.cos(PI * (1 - u)) * .6), 14, 1, BLACK, .015, TWO)
    k.lathe([(.3, -.62), (.32, -.6), (.32, .6), (.3, .62)], (.92, .72, 5.1), ALU, 22, (PI / 2, 0, 0), 0, TWO); k.rod((.95, .9, 5.75), (.95, 3.25, 5.72), .07, CHROME, 12); k.lathe([(.5, 0), (.5, .05), (0, .06)], (0, 1.1, 3.7), STEEL, 24)
    # Remorque : fourgon à rivets, montants d'angle, portes, béquilles, trois essieux.
    k.box((2.52, 2.72, 13.1), (0, 1.24, -1.48), WHITE, .03, steps=2); k.box((.03, .1, 13.14), (1.265, 1.24, -1.48), ALU, .006, twins=TWO).box((.03, .1, 13.14), (1.265, 3.86, -1.48), ALU, .006, twins=TWO).box((.014, 2.5, .05), (1.262, 1.33, -7.4), WHITE, .003, twins=row(25, .496)); k.box((.02, .8, 8.6), (1.275, 2.2, -1.4), PAINT, 0, twins=TWO)
    k.box((.02, 2.6, .02), (0, 1.28, -8.035), BLACK, 0); [k.rod((x, 1.26, -8.06), (x, 3.9, -8.06), .018, CHROME, 8, twins=TWO) for x in (.3, .95)]; [k.box((.06, .1, .03), (1.18, y, -8.05), STEEL, .008, twins=TWO) for y in (1.5, 2.1, 2.8, 3.5)]; k.box((2.5, .1, .1), (0, 1.14, -8.0), ALU, .01).box((2.3, .14, .08), (0, .52, -7.9), STEEL, .01); V.lamps(k, .95, .72, -7.98, .4, .13, RED, -1); V.number(k, .8, -7.97, -1); [k.box((.02, .08, .18), (1.27, 1.12, z), AMBER, .004, twins=TWO) for z in np.linspace(-7, 4, 6)]
    k.box((.1, .3, 12.6), (.5, .94, -1.5), BLACK, .01, twins=TWO).box((.14, .75, .14), (.85, .4, 1.4), STEEL, .01, twins=TWO).box((.26, .03, .3), (.85, .38, 1.4), STEEL, .006, twins=TWO).box((.03, .4, 5.2), (1.2, .58, -2.), ALU, .008, twins=TWO)
    for z in (-3.9, -5.2, -6.5): wheel(k, .5, .5, (.96, .5, z), TWO, 'truck')
    return k
def lorry():
    """Porteur à caisse bâchée, cabine avancée, hayon élévateur, 11 m."""
    k = Kit(.6); V.frame(k, 10.6, .42, .6); V.cab(k, 3.35, 5.45, 2.4, .78, 2.9); k.box((2.36, .34, .16), (0, .42, 5.4), PLASTIC, .05, steps=2).box((1.6, .56, .04), (0, 1.0, 5.45), BLACK, .04, steps=2); [k.box((1.52, .035, .04), (0, 1.05 + i * .1, 5.465), CHROME, .006) for i in range(5)]; V.lamps(k, .95, .62, 5.45, .32, .2, LAMP); V.lamps(k, 1.06, .9, 5.43, .12, .1, AMBER); V.number(k, .5, 5.49)
    k.box((2., .4, 1.2), (0, 2.86, 4.1), PAINT, .12, (-.18, 0, 0), (.92, .5), steps=3).tube([(1.17, 2., 5.05), (1.38, 2., 5.3), (1.38, 2.7, 5.3), (1.17, 2.75, 5.05)], .02, BLACK, 6, TWO).box((.08, .56, .24), (1.4, 2.06, 5.28), BLACK, .04, twins=TWO, steps=2); V.wipers(k, 1.9, 5.45)
    for z, w in ((4.35, .3), (-2.9, .52)): wheel(k, .48, w, (1.02 if w < .4 else .92, .48, z), TWO, 'truck'); k.grid(lambda u, v, z=z: (.7 + v * .5, .48 + math.sin(PI * (1 - u)) * .58, z + math.cos(PI * (1 - u)) * .58), 14, 1, BLACK, .015, TWO)
    tarp = m((.62, .6, .55), .8, 0, 40, .2); k.box((2.4, .12, 8.4), (0, 1.02, -1.15), STEEL, .02); k.grid(lambda u, v: (1.21 + .025 * math.sin(v * 60) * math.sin(u * PI) - .02 * (2 * u - 1) ** 2, 1.14 + 2.42 * u, -5.3 + 8.3 * v), 8, 90, tarp, 0, TWO).box((2.42, .1, 8.36), (0, 3.52, -1.15), tarp, .05, steps=2).box((2.4, 2.4, .06), (0, 1.12, 3.02), tarp, .01).box((2.4, 2.4, .06), (0, 1.12, -5.32), ALU, .01)
    k.box((.02, .1, .06), (1.24, 1.08, -5.1), STEEL, .004, twins=row(22, .39)); [k.box((.05, 2.44, .07), (1.21, 1.1, z), ALU, .01, twins=TWO) for z in (-5.3, 3.)]; k.grid(lambda u, v: (1.245, 1.9 + .8 * u, -3.6 + 4.9 * v), 2, 2, PAINT, 0, TWO)
    k.box((2.3, .05, 1.3), (0, .5, -5.45), STEEL, .01, (1.45, 0, 0)).box((2.3, .13, .08), (0, .5, -5.3), STEEL, .01); V.lamps(k, .95, .72, -5.36, .34, .12, RED, -1); V.number(k, .8, -5.36, -1); k.lathe([(.27, -.5), (.29, -.48), (.29, .48), (.27, .5)], (.9, .7, 1.4), ALU, 20, (PI / 2, 0, 0), 0, TWO).box((.03, .36, 2.6), (1.15, .56, -.9), ALU, .008, twins=TWO); return k
def pickup():
    """Pick-up de piste à benne, arceau, treuil et pneus crantés, 5,4 m."""
    k = Kit(1.05); A = ((1.72, .44, .5), (-1.62, .44, .5))
    s = Shell(5.3, 1.88, [(-2.65, 1.12), (-.66, 1.13), (-.56, 1.86), (-.4, 1.9), (.5, 1.9), (.66, 1.85), (1.18, 1.22), (1.9, 1.18), (2.4, 1.1), (2.6, .98), (2.65, .9)], [(-2.65, 1.1), (.9, 1.1), (1.9, 1.06), (2.4, .98), (2.65, .82)], [(-2.65, .97), (-2.5, 1), (2.2, 1), (2.5, .95), (2.65, .86)], [(-2.65, .52), (2.65, .52)], .17, .03, 1.16, .64, None, None, side=(-.4, 1.04), pillars=(.42,)).build(k, PAINT, arches=A); s.liners(k, A, .28); [wheel(k, .44, .28, (.8, .44, z), TWO, 'farm') for z in (1.72, -1.62)]; V.doors(k, s, (.98, -.42), .56, (-.2,)); s.line(k, [(-2.5, .9), (-.7, .9)], .012)
    # Benne ouverte : plancher strié, ridelles, passages de roue, hayon.
    k.box((1.62, .02, 1.86), (0, 1.128, -1.62), BLACK, 0).box((1.5, .015, 1.76), (0, 1.142, -1.62), STEEL, .002); [k.box((.05, .014, 1.7), (-.65 + i * .163, 1.154, -1.62), STEEL, .004) for i in range(9)]; k.box((.09, .3, 1.98), (.87, 1.1, -1.64), PAINT, .025, twins=TWO, steps=2).box((1.84, .3, .08), (0, 1.1, -2.62), PAINT, .025, steps=2).box((1.72, .3, .06), (0, 1.1, -.68), PAINT, .02, steps=2).box((.1, .025, 2.), (.87, 1.4, -1.64), PLASTIC, .01, twins=TWO); k.box((1.1, .05, .012), (0, 1.22, -2.664), BLACK, .006)
    k.tube([(-.82, 1.4, -.85), (-.72, 2.02, -.86), (-.6, 2.08, -.86), (.6, 2.08, -.86), (.72, 2.02, -.86), (.82, 1.4, -.85)], .036, BLACK, 10).rod((.76, 1.98, -.88), (.8, 1.42, -1.75), .03, BLACK, 8, twins=TWO); [k.lathe([(.04, -.06), (.085, .02), (.085, .04), (0, .05)], (x, 2.18, -.84), CHROME, 18, (PI / 2, 0, 0)) for x in (-.4, -.14, .14, .4)]; k.box((.62, .1, .012), (0, 1.5, -.665), BLACK, 0).box((1.16, .44, .02), (0, 1.3, -.6), GLASS, .03, steps=2) 
    k.box((1.3, .24, .06), (0, .74, 2.6), BLACK, .03, steps=2); [k.box((1.24, .02, .03), (0, .77 + i * .05, 2.635), PLASTIC, .004) for i in range(4)]; V.lamps(k, .74, .76, 2.58, .26, .18, LAMP); k.box((1.86, .16, .16), (0, .5, 2.68), STEEL, .03, steps=2).tube([(-.5, .58, 2.72), (-.5, .98, 2.78), (.5, .98, 2.78), (.5, .58, 2.72)], .03, STEEL, 10).lathe([(.07, -.2), (.09, -.19), (.09, .19), (.07, .2)], (0, .66, 2.74), STEEL, 16, (0, 0, PI / 2)); V.number(k, .53, 2.77)
    V.lamps(k, .8, .82, -2.63, .12, .3, RED, -1); k.box((1.8, .14, .14), (0, .5, -2.7), STEEL, .02, steps=2); V.number(k, .62, -2.68, -1); V.mirrors(k, .92, 1.2, .82, (.18, .18, .09), PLASTIC); V.wipers(k, 1.23, 1.18); k.tube([(.98, .46, .95), (1.0, .42, .8), (1.0, .42, -.7), (.98, .46, -.85)], .032, BLACK, 8, TWO); k.tube([(.72, .9, 1.6), (.99, 1.0, 1.2), (.97, 1.6, .85), (.9, 1.96, .55)], .032, BLACK, 8)
    k.lathe([(.18, -.13), (.3, -.13), (.42, -.09), (.43, .09), (.3, .13), (.18, .13)], (.0, 1.33, -1.0), RUBBER, 26, bevel=0, cap=False); k.box((.36, .3, .5), (-.55, 1.15, -1.9), OLIVE_, .02, steps=2).box((.3, .34, .16), (.5, 1.15, -2.2), RED_CAN, .03, steps=2); return k


OLIVE_, RED_CAN = m((.06, .07, .035), .75, 0, 60, .1), m((.36, .02, .015), .5, 0, 40, .03)
def cable_cabin():
    """Cabine de téléphérique : coque arrondie, grandes baies, porte coulissante, bras de suspension et chariot à galets."""
    k = Kit(.7); b = Body([(-2.45, 1.18, .16, 2.72, 4.5), (-2.3, 1.36, .06, 2.84, 5.5), (-1.9, 1.46, 0, 2.9, 6.5), (1.9, 1.46, 0, 2.9, 6.5), (2.3, 1.36, .06, 2.84, 5.5), (2.45, 1.18, .16, 2.72, 4.5)]); b.build(k, PAINT, 40, 56); step = 1.02; b.side(k, -2.02, -1.08, 1.02, 2.4, GLASS, .012, 0, 5, 8, tuple([Kit.mirror(), move(z=3.1), Kit.mirror() @ move(z=3.1)]), round=.12); turn = Matrix.Rotation(PI, 4, 'Y')
    front_patch(k, b, 2.45, -1.06, 1.06, 1.0, 2.42, GLASS, .012, nu=16, nv=10, round=.16, twins=(turn,)); b.skin(k, lambda u, v: (b.x(-2.3 + 4.6 * u, .62 + .12 * v) + .005, .62 + .12 * v, -2.3 + 4.6 * u), 20, 1, WHITE, TWO, 1.)
    for z in (-.46, .46): b.side(k, z - .4, z + .4, .16, 2.5, m((.45, .46, .47), .3, .4, 30, .02), .016, 0, 2, 8, TWO); b.side(k, z - .3, z + .3, 1.02, 2.34, GLASS, .022, 0, 4, 8, TWO, round=.09)
    k.box((.04, .06, 2.7), (1.49, 2.52, 0), STEEL, .01, twins=TWO).box((.16, .04, 1.9), (1.5, .04, 0), STEEL, .008, twins=TWO).box((2.3, .07, 4.2), (0, 2.88, 0), GREY, .03, steps=2).box((.07, .1, 4.8), (1.4, .72, 0), RUBBER, .03, twins=TWO, steps=2); k.box((2.3, .1, .07), (0, .72, 2.44), RUBBER, .03, twins=(turn,), steps=2)
    k.plate([(-.5, 2.94), (.5, 2.94), (.2, 3.3), (.13, 4.05), (-.13, 4.05), (-.2, 3.3)], .16, GREY, bevel=.03).box((.9, .16, 1.5), (0, 2.92, 0), STEEL, .03, steps=2); k.box((.22, .3, 2.6), (0, 3.9, 0), GREY, .05, steps=2); [k.lathe([(0, -.05), (.17, -.05), (.17, -.03), (.13, 0), (.17, .03), (.17, .05), (0, .05)], (.12, 4.36, z), STEEL, 20, (0, 0, -PI / 2), 0) for z in (-1.05, -.6, .6, 1.05)]
    k.lathe([(0, .03), (.05, .02), (.07, 0)], (.9, .5, 2.42), LAMP, 14, (PI / 2, 0, 0), 0, (turn,), cap=False); rail(k, [(-1., 2.95, -1.9), (1., 2.95, -1.9), (1., 2.95, 1.9), (-1., 2.95, 1.9), (-1., 2.95, -1.9)], .35, 1, .95, .018, STEEL, dense=1.); return k


PROPS = {'metro-cab': metro_cab, 'metro-car': metro_car, 'locomotive': locomotive, 'coach-car': coach_car, 'wagon-gondola': wagon_gondola, 'wagon-tank': wagon_tank, 'wagon-flat': wagon_flat, 'semi-truck': semi, 'lorry': lorry, 'pickup': pickup, 'cable-cabin': cable_cabin}
