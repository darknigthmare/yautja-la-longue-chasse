"""Navires : porte-conteneurs de 180 m, ferry de 60 m, chalutier de 14 m. La flottaison est à y = 0 ; un peu de carène descend dessous."""
from forms import *
from rails import RUST

ANTIFOUL, DECK, WHITE_, INSIDE = m((.24, .035, .025), .75, 0, 30, .12), m((.1, .16, .12), .85, 0, 60, .2), m((.7, .7, .68), .5, .02, 30, .04, contrast=.5), m((.03, .032, .035), .8, 0, 30, .1)
ORANGE = m((.68, .13, .02), .45, 0, 30, .03)
HULL = m(HALF, .45, .05, 24, .06, True, contrast=.5)


class Ship:
    """Coque : largeur selon z et la hauteur (0 : carène, 1 : livet), étrave élancée, tableau arrière."""
    def __init__(self, L, W, draft, sheer, bow=.45, rake=.07, stern=.12, flare=1.): self.L, self.h, self.d, self.deck, self.bow, self.rake, self.stern, self.flare = L, W / 2, draft, curve(sheer), bow, rake, stern, flare
    def end(self, s): return self.L / 2 * (1 - self.rake * 2 * (1 - s) ** 1.3)
    def half(self, t, s):
        """`t` de -1 (tableau) à 1 (étrave) ; largeur à la hauteur relative `s`."""
        w = 1.
        if t > 1 - self.bow * 2: w *= max(0, 1 - ((t - 1 + self.bow * 2) / (self.bow * 2)) ** (1.55 + 1.5 * s * self.flare)) ** (.95 - .2 * s)
        if t < -1 + self.stern * 2: w *= 1 - (1 - (.2 + .8 * s ** .6)) * ((-1 + self.stern * 2 - t) / (self.stern * 2)) ** 1.6
        return self.h * w * (.93 + .07 * min(1, s * 3))
    def at(self, u, s, inset=0.):
        """Point du flanc droit ; `u` 0…1 de l'arrière à l'avant."""
        t = 2 * u - 1; z = -self.L / 2 + (self.end(s) + self.L / 2) * u; top = self.deck(z); return (max(.02, self.half(t, s) - inset), -self.d + (top + self.d) * s, z)
    def skin(self, k, y0, y1, mat, nu=70, nv=8, lift=0., dense=1.):
        """Bande de bordé entre deux hauteurs réelles (`None` : livet)."""
        def fn(u, v):
            z = self.at(u, .6)[2]; high = self.deck(z); a, b = (y0 + self.d) / (high + self.d), 1. if y1 is None else (y1 + self.d) / (high + self.d); x, y, z = self.at(u, a + (b - a) * v); return (x + lift, y, z)
        bm = bmesh.new(); g = [[bm.verts.new(fn(1 - (1 - i / nu) ** 1.35, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
        for i in range(nu):
            for j in range(nv): bm.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
        k.add(bm, mat, 0, TWO, dense=dense, turned=True); return self
    def closing(self, k, mat):
        """Tableau arrière."""
        k.grid(lambda u, v: ((2 * u - 1) * self.at(0, v)[0], self.at(0, v)[1], -self.L / 2 - .001), 8, 8, mat); return self
    def width(self, z, y):
        s = min(1, (y + self.d) / (self.deck(z) + self.d)); u = (z + self.L / 2) / (self.end(s) + self.L / 2); return self.half(2 * min(1, max(0, u)) - 1, s)
    def floor(self, k, y, z0, z1, mat=DECK, inset=.1, n=40, thick=0.):
        """Pont à la hauteur `y` (nombre ou courbe)."""
        h = y if callable(y) else (lambda z: y); z1 = self.L / 2 - .03 if callable(y) else z1; k.grid(lambda u, v: (lambda z: ((2 * v - 1) * max(.02, self.width(z, h(z)) - inset), h(z), z))(z0 + (z1 - z0) * u), n, 6, mat, thick); return self
    def edge(self, k, r, mat, z0, z1, drop=0., n=50): k.tube([(self.width(z, self.deck(z) - drop) + r * .3, self.deck(z) - drop, z) for z in np.linspace(z0, z1, n)] + ([(0, self.deck(self.L / 2) - drop, self.L / 2 + r * .3)] if z1 > self.L * .4 else []), r, mat, 6, TWO); return self


def windows(k, face, n, step, w, h, at, mat=GLASS, twins=()):
    """Rangée de fenêtres sur une façade `x` (flanc) ou `z` (avant)."""
    x, y, z = at; size = (.03, h, w) if face == 'x' else (w, h, .03); axis = 'z' if face == 'x' else 'x'; shift = [move(**{axis: step * i}) for i in range(n)]; all_ = shift + [Matrix(t) @ q for t in twins for q in shift]
    frame = tuple(q + (.06 if i != (0 if face == 'x' else 2) else -.012) for i, q in enumerate(size)); k.box(frame, (x, y - .03, z), STEEL, 0, twins=tuple(all_[1:]), dense=6.); k.box(size, (x, y, z), mat, 0, twins=tuple(all_[1:]), dense=6.); return k
def raft(k, at, twins=()): k.lathe([(0, -.62), (.2, -.62), (.27, -.55), (.29, -.03), (.31, 0), (.29, .03), (.27, .55), (.2, .62), (0, .62)], at, WHITE_, 16, (PI / 2, 0, 0), 0, twins)
def anchor(k, x, y, z): k.box((.12, 1.6, .16), (x, y - .8, z), STEEL, .03, (0, 0, -.12), twins=TWO).box((.2, .3, 1.5), (x + .06, y - 1.05, z), STEEL, .08, (0, 0, -.12), twins=TWO).lathe([(.34, -.1), (.46, 0), (.34, .1)], (x - .02, y + .1, z), STEEL, 16, (0, 0, -PI / 2 - .12), 0, TWO)


def container_ship():
    """Porte-conteneurs : coque à étrave évasée, piles sur huit travées, château arrière, passerelle à ailerons, cheminée."""
    k = Kit(.05); s = Ship(180, 28, 2., [(-90, 8.4), (52, 8.4), (70, 9.6), (90, 13.2)], .2, .045, .1); s.skin(k, -2., .7, ANTIFOUL, 60, 3).skin(k, .7, None, HULL, 90, 12).closing(k, HULL); s.skin(k, .66, .9, WHITE_, 60, 1, .03); s.floor(k, lambda z: s.deck(z) - .9 * smooth(60, 70, z), -89.8, 88, DECK, .1, 60); s.edge(k, .16, WHITE_, -89.9, 60)
    # Travées de conteneurs : six couleurs, une boîte par couleur, toutes les autres en sont des copies.
    paints = [(.3, .045, .03), (.03, .1, .24), (.32, .13, .03), (.05, .2, .16), (.42, .42, .4), (.12, .13, .15), (.36, .3, .06)]; mats = [m(c, .6, .05, 30, .05, contrast=.8) for c in paints]; bins, ribs = [[] for _ in paints], [[] for _ in paints]; rnd = np.random.default_rng(7); P0, H, W, D = 13.8, 2.59, 2.44, 12.1
    bays = [(61 - P0 * i, (6, 8, 10, 10, 10, 10, 10, 10)[i], 5 if i else 4) for i in range(8)] + [(-77.5, 10, 3)]; base = 9.05
    for z, rows, tiers in bays:
        for r in range(rows):
            x = (r - (rows - 1) / 2) * 2.52; full = tiers - (0 if rnd.random() < .72 else 1 + (rnd.random() < .25)); color = int(rnd.integers(len(paints)))
            for t in range(full):
                if rnd.random() < .62: color = int(rnd.integers(len(paints)))
                bins[color].append(move(x, base + t * H, z))
                for side in (-1, 1):
                    if r == (0 if side < 0 else rows - 1): ribs[color].append(move(x, base + t * H, z) @ (Matrix() if side > 0 else Matrix.Rotation(PI, 4, 'Y')))
    wave = lambda i: (0, .06, .06, 0)[i % 4]
    for c, places in enumerate(bins):
        first = places[0]; tw = tuple(t @ first.inverted() for t in places[1:]); x, y, z = first.translation; k.box((W, H - .05, D), (x, y, z), mats[c], 0, twins=tw, dense=2.2)
        k.box((.07, H - .3, .07), (x + .4, y + .15, z + D / 2 + .02), ALU, 0, twins=tw, dense=.5)
        if ribs[c]:
            f = ribs[c][0]; bm = bmesh.new(); g = [[bm.verts.new(f @ Vector((W / 2 + .012 + wave(i), .1 + v * (H - .25), -D / 2 + .1 + (D - .2) * i / 56))) for v in (0, 1)] for i in range(57)]; [bm.faces.new((g[i][0], g[i][1], g[i + 1][1], g[i + 1][0])) for i in range(56)]; k.add(bm, mats[c], 0, tuple(t @ f.inverted() for t in ribs[c][1:]), dense=2.5, turned=True)
    for z, rows, _ in bays: k.box((rows * 2.52 + .3, .7, D + .5), (0, 8.35, z), RUST, .03, dense=.6)
    for i in range(9):
        z = 61 + P0 / 2 - P0 * i; w = 12.9 if i > 2 else (8.2, 10.2, 12.6)[i]; k.box((w * 2, .18, .7), (0, 11.6, z), STEEL, .02).box((w * 2, .18, .7), (0, 14.2, z), STEEL, .02); [k.box((.22, 5.9, .5), (x, 8.4, z), STEEL, .02, twins=TWO) for x in np.linspace(1.26, w - .1, 4)]
    # Château : sept ponts, coursives, fenêtres, passerelle vitrée, ailerons.
    z = -57.; top = 28.4; k.box((22, top - 8.4, 12), (0, 8.4, z), WHITE_, .12, dense=1.6); [k.box((23.4, .16, 13.2), (0, 8.4 + 2.85 * i, z), WHITE_, .04) for i in range(1, 8)]
    for i in range(1, 7): y = 9.7 + 2.85 * i; windows(k, 'z', 9, 2.2, .75, .9, (-8.8, y, z + 6.03)); windows(k, 'x', 4, 2.5, .75, .9, (11.03, y, z - 3.7), twins=TWO); rail(k, [(11.6, 8.55 + 2.85 * i, z - 6.5), (11.6, 8.55 + 2.85 * i, z + 6.5)], 1.05, 3, 2.2, .035, WHITE_, TWO)
    k.box((27.6, .3, 5.4), (0, top, z + 2.6), WHITE_, .05).box((18, 3, 8.6), (0, top + .3, z + .6), WHITE_, .2, taper=(.97, .94), dense=1.6).box((18.2, .22, 9.2), (0, top + 3.3, z + .6), WHITE_, .06); k.box((16.6, 1.25, .06), (0, top + 1.5, z + 4.82), GLASS, 0, (-.05, 0, 0)); [k.box((.14, 1.3, .12), (x, top + 1.48, z + 4.84), WHITE_, 0, (-.05, 0, 0)) for x in np.linspace(-7.2, 7.2, 8)]; k.box((.06, 1.25, 6.6), (8.93, top + 1.5, z + .9), GLASS, 0, twins=TWO)
    rail(k, [(9.2, top + .3, z + 5.2), (13.7, top + .3, z + 5.2), (13.7, top + .3, z), (9.2, top + .3, z)], 1.15, 3, 1.6, .04, WHITE_, TWO); k.box((1.5, 1.2, 1.6), (12.9, top + .3, z + 4.2), WHITE_, .08, twins=TWO)
    k.box((.7, 6.4, .8), (0, top + 3.5, z - 1.), WHITE_, .1, taper=(.5, .5)).box((5.6, .16, .3), (0, top + 7., z - 1.), WHITE_, .03).box((3.6, .28, .3), (0, top + 7.9, z - .7), WHITE_, .08).box((2.4, .22, .24), (0, top + 9.6, z - .9), WHITE_, .06).rod((0, top + 9.8, z - 1), (0, top + 12.4, z - 1), .05, WHITE_, 6); [k.lathe([(0, 0), (.6, .05), (.78, .5), (.6, 1.), (0, 1.25)], (x, top + 3.6, z - 2.4), WHITE_, 20, bevel=0) for x in (-5.6, 5.4)]
    # Cheminée, grues de service, canot de chute, bossoirs, treuils et bittes.
    c = z - 9.6; k.box((6.4, 21, 6.2), (0, 8.4, c), PAINT, .5, taper=(.92, .86), steps=2, dense=1.4).box((6.1, 1.2, 5.5), (0, 27.2, c), INSIDE, .3).box((6.02, 1.7, 5.7), (0, 24.6, c), WHITE_, .3); [k.lathe([(.42, 0), (.42, 2.), (.36, 2.), (.36, .2), (0, .2)], (x, 28.2, c + d), INSIDE, 14, bevel=0) for x, d in ((-1.3, 1), (1.2, 1), (0, -1.2))]
    b = Body([(-4.4, .5, 0, 1.9, 2.2), (-3.4, 1.25, -.5, 2.4, 2.4), (2., 1.35, -.5, 2.5, 2.6), (4., .8, -.1, 2.2, 2.2), (4.7, .15, .7, 1.3, 2.)]); bm = bmesh.new(); tilt = Matrix.Translation((6.6, 13.6, -84.)) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(.55, 4, 'X'); rings = [[bm.verts.new(tilt @ Vector(b.at(-4.4 + 9.1 * i / 24, 2 * PI * j / 24))) for j in range(24)] for i in range(25)]; [bm.faces.new((A[j], A[(j + 1) % 24], B[(j + 1) % 24], B[j])) for A, B in zip(rings, rings[1:]) for j in range(24)]; bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1]); k.add(bm, ORANGE, 0); [k.rod((x, 8.4, -86.5), (x, 15.4, -80.), .2, STEEL, 8) for x in (5.2, 8.)]; [k.rod((x, 8.4, -80.), (x, 15.4, -80.), .2, STEEL, 8) for x in (5.2, 8.)]
    for z in (-86.5, 74., 79.): k.lathe([(1.0, -1.), (1.0, -.92), (.45, -.9), (.45, .9), (1.0, .92), (1., 1.)], (2.6, s.deck(z) + .2 - (.9 if z > 0 else 0) + .8, z), STEEL, 18, (0, 0, PI / 2), 0, TWO)
    for z in (-88, -72, -46, 20, 66, 76): [k.lathe([(.24, 0), (.24, .75), (.32, .78), (.32, .86), (0, .9)], (s.width(z, 8.3) - 1.1, s.deck(z) - (.9 if z > 65 else 0), z + d), STEEL, 12, bevel=0, twins=TWO) for d in (-.5, .5)]
    k.box((.7, 9.5, .7), (0, 10., 76.), WHITE_, .08, taper=(.5, .5)).box((2.4, .14, .5), (0, 17.6, 76.), WHITE_, .03).lathe([(0, 0), (.16, .1), (0, .3)], (0, 19.6, 76.), LAMP, 10, bevel=0); anchor(k, s.width(78, 7.4) + .1, 7.6, 78); rail(k, [(s.width(q, s.deck(q) - .1) - .3, s.deck(q), q) for q in np.linspace(-89, 52, 8)], 1.05, 3, 3., .035, WHITE_, TWO)
    return k


def ferry():
    """Ferry côtier : pont voitures traversant, salon vitré, pont soleil à 9 m, timonerie, deux cheminées."""
    k = Kit(.11); s = Ship(60, 14, 1.2, [(-30, 2.9), (14, 2.9), (24, 3.6), (30, 4.6)], .22, .05, .08, .7); s.skin(k, -1.2, .35, ANTIFOUL, 46, 3).skin(k, .35, None, HULL, 60, 8).closing(k, HULL); s.skin(k, .34, .46, WHITE_, 46, 1, .02); s.floor(k, 2.2, -29.8, 27.5, m((.12, .125, .13), .85, 0, 60, .25), .1, 40); s.edge(k, .11, RUBBER, -29.9, 29.4, .1)
    # Flancs du pont voitures : montants et ouvertures, puis bandeau et salon.
    k.box((.16, .55, 47.), (6.86, 5.2, -1.5), WHITE_, .03, twins=TWO)
    k.box((.16, 2.6, 1.3), (6.86, 2.85, -24.3), WHITE_, .05, twins=row(9, 5.65)); k.box((13.9, .16, 47.4), (0, 5.72, -1.5), WHITE_, .04); k.box((13.5, 3.1, 45.6), (0, 5.8, -1.4), WHITE_, .14, dense=1.6, steps=2); k.box((14., .18, 48.6), (0, 8.84, -1.2), WHITE_, .06); k.box((13.7, .02, 48.2), (0, 9.02, -1.2), m((.1, .17, .18), .85, 0, 60, .2), 0)
    windows(k, 'x', 17, 2.5, 1.9, 1.15, (6.76, 6.95, -21.4), twins=TWO); windows(k, 'z', 6, 2.05, 1.65, 1.15, (-5.12, 6.95, 21.42)); k.box((.04, .22, 45.), (6.78, 6.1, -1.4), PAINT, 0, twins=TWO).box((.04, .1, 45.), (6.78, 8.5, -1.4), PAINT, 0, twins=TWO); k.box((.5, 3.4, 40), (5.4, 2.2, -2), INSIDE, .03, twins=TWO)
    # Voitures à bord, vues par les ouvertures.
    for i, c in enumerate(((.35, .03, .025), (.05, .1, .25), (.5, .5, .48))):
        t = tuple(move(x=a, z=b) for a, b in ((-2.6, -5.4), (2.6 if i else -5.2, -10.8), (0, -21.6), (-2.6, -27))); k.box((1.75, .72, 4.2), (2.6 - 2.6 * i, 2.5, 18.4 - .6 * i), m(c, .3, .1, 30, 0), .16, twins=t, steps=2).box((1.5, .55, 2.2), (2.6 - 2.6 * i, 3.18, 18.2 - .6 * i), GLASS, .14, taper=(.85, .68), twins=t, steps=2)
    # Pont soleil : garde-corps, bancs, canots, radeaux, cheminées, timonerie.
    rail(k, [(0, 9., 22.9), (6.85, 9., 22.9), (6.85, 9., -25.4), (0, 9., -25.4)], 1.1, 4, 1.9, .032, WHITE_, TWO, .5)
    k.box((2.2, .06, .42), (2.6, 9.46, -2.), WOOD, .015, twins=row(6, 1.7)).box((2.2, .4, .05), (2.6, 9.55, -2.26), WOOD, .015, twins=row(6, 1.7)); [k.box((.06, .46, .4), (x, 9.02, -2.), STEEL, 0, twins=row(6, 1.7)) for x in (1.7, 3.5)]
    b = Body([(-3.4, .1, .35, .95, 2.), (-2.8, .72, .02, 1.12, 2.2), (2.3, .78, 0, 1.14, 2.3), (3.2, .3, .25, 1.05, 2.), (3.5, .06, .55, .95, 2.)]); bm = bmesh.new(); rings = [[bm.verts.new(Vector(b.at(-3.4 + 6.9 * i / 20, 2 * PI * j / 20)) + Vector((6.2, 9.95, -12.5))) for j in range(20)] for i in range(21)]; [bm.faces.new((A[j], A[(j + 1) % 20], B[(j + 1) % 20], B[j])) for A, B in zip(rings, rings[1:]) for j in range(20)]; bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1]); k.add(bm, ORANGE, 0, TWO); [k.tube([(5., 9.02, z), (5., 11.6, z), (5.4, 12.1, z), (6.2, 12.1, z)], .1, WHITE_, 8, TWO) for z in (-14.6, -10.4)]; [k.rod((6.2, 11.1, z), (6.2, 12.1, z), .03, STEEL, 5, twins=TWO) for z in (-14.6, -10.4)]
    raft(k, (6.2, 9.5, 4.), row(4, 1.7)); k.box((1.8, 4.4, 3.4), (2.6, 9., -20.5), PAINT, .3, taper=(.9, .8), twins=TWO, steps=2).box((1.78, .8, 3.1), (2.6, 12.1, -20.5), WHITE_, .25, taper=(.97, .95), twins=TWO, steps=2); [k.lathe([(.26, 0), (.26, 1.), (.21, 1.), (.21, .1), (0, .1)], (2.6 + d, 13.2, -20.5), INSIDE, 14, bevel=0, twins=TWO) for d in (-.35, .35)]
    k.box((9.6, 2.8, 6.4), (0, 9., 15.6), WHITE_, .18, taper=(.94, .86), steps=2, dense=1.6).box((13.2, .16, 3.2), (0, 9.05, 17.2), WHITE_, .04).box((10., .16, 6.6), (0, 11.8, 15.6), WHITE_, .05); k.box((8.9, 1.15, .06), (0, 10.2, 18.52), GLASS, 0, (-.15, 0, 0)); [k.box((.1, 1.2, .1), (x, 10.18, 18.55), WHITE_, 0, (-.15, 0, 0)) for x in np.linspace(-3.6, 3.6, 7)]; k.box((.06, 1.1, 4.4), (4.68, 10.2, 15.8), GLASS, 0, (0, 0, .055), twins=TWO)
    k.box((.35, 4., .4), (0, 11.9, 14.4), WHITE_, .06, taper=(.5, .5)).box((2.6, .1, .2), (0, 14., 14.4), WHITE_, .02).box((2., .18, .18), (0, 14.7, 14.6), WHITE_, .05).rod((0, 15.8, 14.4), (0, 17.6, 14.4), .03, WHITE_, 6).lathe([(0, 0), (.4, .04), (.5, .35), (.36, .7), (0, .82)], (2.6, 11.95, 14.2), WHITE_, 18, bevel=0); [k.lathe([(0, .0), (.1, .06), (0, .22)], (x, 14.1, 14.4), LAMP, 10, bevel=0) for x in (-1.2, 1.2)]
    # Rampes, bouées, bittes.
    k.box((7.6, .25, 5.2), (0, 2.6, 27.6), HULL, .05, (-1.05, 0, 0)).box((9.6, 3.4, .3), (0, 2., -30.1), HULL, .05, (.12, 0, 0)); [k.box((.25, 3.3, .12), (x, 2.05, -30.35), STEEL, .02, (.12, 0, 0)) for x in np.linspace(-4, 4, 5)]
    [k.lathe([(.3, -.06), (.42, -.06), (.42, .06), (.3, .06), (.3, -.06)], (6.92, 9.6, z), ORANGE, 20, (0, 0, -PI / 2), 0, TWO, cap=False) for z in (-19., -6, 9.)]; [k.lathe([(.16, 0), (.16, .5), (.22, .52), (0, .6)], (s.width(z, 2.9) - .35, s.deck(z) - .02, z), STEEL, 12, bevel=0, twins=TWO) for z in (-28.5, -27.6, 24.2, 25.)]; return k


def trawler():
    """Chalutier côtier : coque bordée, timonerie avant, portique arrière, enrouleur de filet, treuil, mât."""
    k = Kit(.5); wood = m((.5, .48, .43), .55, 0, 60, .2, streak=1); s = Ship(14, 4.5, .8, [(-7, 1.55), (-1, 1.45), (4, 1.95), (7, 2.75)], .3, .07, .1, .8); s.skin(k, -.8, .16, ANTIFOUL, 40, 4).skin(k, .16, None, HULL, 56, 10).closing(k, HULL); s.skin(k, .15, .21, WHITE_, 40, 1, .008).skin(k, .98, 1.12, WHITE_, 40, 1, .012)
    s.floor(k, lambda z: .82 + .5 * smooth(3.2, 5.2, z), -6.95, 6.5, WOOD, .07, 40); inner = lambda u, v: (lambda p: (max(0, p[0] - .09), max(.82, p[1]), p[2] - .06 * u))(s.at(u, .62 + .38 * v)); bm = bmesh.new(); g = [[bm.verts.new(inner(i / 40, j / 3)) for j in range(4)] for i in range(41)]; [bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])) for i in range(40) for j in range(3)]; k.add(bm, wood, 0, TWO, turned=True); s.edge(k, .07, WOOD_DARK, -6.95, 6.7); k.box((3.7, .72, .1), (0, .84, -6.92), wood, .02).box((3.9, .1, .18), (0, 1.52, -6.93), WOOD_DARK, .03)
    [k.box((.012, .008, 9.4), (-1.9 + i * .19, .826, -2.2), WOOD_DARK, 0) for i in range(21)]; [k.box((.05, .62, .08), (s.width(z, 1.4) - .12, .84, z), WOOD_DARK, .01, twins=TWO) for z in np.linspace(-6., 3.5, 12)]
    # Timonerie.
    k.box((2.5, 2.15, 2.7), (0, .84, 1.7), WHITE_, .1, taper=(.94, .92), steps=2, dense=1.3).box((2.8, .1, 3.1), (0, 2.96, 1.65), PAINT, .04, steps=2); [k.box((.68, .62, .03), (x, 2.12, 3.005), GLASS, .03, (-.05, 0, 0), steps=2) for x in (-.77, 0, .77)]; [k.box((.03, .6, .72), (1.215, 2.12, z), GLASS, .03, (0, 0, .035), twins=TWO, steps=2) for z in (1.2, 2.2)]; k.box((.8, 1.75, .04), (-.55, .9, .36), WOOD, .02).box((.4, .45, .05), (-.55, 1.95, .35), GLASS, .02).box((.62, .5, .03), (.6, 2.05, .37), GLASS, .02, steps=2); k.box((2.56, .12, 2.76), (0, 1.5, 1.7), PAINT, .01)
    # Mât, haubans, feux, radar ; portique et enrouleur.
    k.rod((0, 3., .9), (0, 6.4, .8), .07, WHITE_, 12, .045).rod((-.8, 5.2, .82), (.8, 5.2, .82), .03, WHITE_, 8).box((1.1, .1, .12), (0, 4.6, 1.02), WHITE_, .03).box((.2, .2, .3), (0, 4.4, .95), WHITE_, .04); [k.rod((0, 6.2, .8), q, .009, BLACK, 4) for q in ((0, 2.75, 6.7), (0, 4.1, -5.6))]; k.rod((0, 6.2, .8), (1.9, 1.6, -.6), .009, BLACK, 4, twins=TWO); [k.lathe([(0, 0), (.06, .02), (.06, .12), (0, .15)], (x, 5.24, .82), mat, 10, bevel=0) for x, mat in ((-.7, RED), (.7, m((.01, .4, .12), .15, 0, 5, 0)), (0, LAMP))]; k.rod((.1, 3.6, .8), (.9, 4.9, -3.2), .045, WHITE_, 10).rod((0, 6., .8), (.9, 4.88, -3.2), .01, BLACK, 4).rod((.9, 4.8, -3.2), (.9, 2.2, -3.2), .01, BLACK, 4).lathe([(.09, -.04), (.12, 0), (.09, .04)], (.9, 4.74, -3.2), STEEL, 14, (0, 0, PI / 2), 0)
    k.tube([(-1.7, .84, -5.7), (-1.6, 3.7, -5.9), (-1.35, 4., -5.9), (1.35, 4., -5.9), (1.6, 3.7, -5.9), (1.7, .84, -5.7)], .085, PAINT, 12); [k.box((.12, .3, .16), (x, 3.6, -5.9), STEEL, .02).lathe([(.13, -.05), (.17, -.02), (.11, 0), (.17, .02), (.13, .05)], (x, 3.5, -5.9), STEEL, 18, (0, 0, PI / 2), 0) for x in (-.9, .9)]
    net = m((.03, .1, .085), .95, 0, 260, .9); k.lathe([(.62, -1.), (.62, -.96), (.16, -.95), (.16, .95), (.62, .96), (.62, 1.)], (0, 1.62, -4.7), STEEL, 26, (0, 0, PI / 2), 0).lathe([(.2, -.92), (.46, -.85), (.52, -.3), (.48, .2), (.53, .6), (.44, .88), (.2, .92)], (0, 1.62, -4.7), net, 24, (0, 0, PI / 2), 0, warp=lambda a, y: 1 + .05 * math.sin(a * 5 + y * 9)); k.box((.1, .85, .5), (1.12, .84, -4.7), STEEL, .02, twins=TWO, taper=(1, .5))
    k.lathe([(.32, -.5), (.32, -.45), (.13, -.44), (.13, -.03), (.32, -.02), (.32, .02), (.13, .03), (.13, .44), (.32, .45), (.32, .5)], (0, 1.28, -.9), STEEL, 22, (0, 0, PI / 2), 0).box((1.3, .3, .5), (0, .84, -.9), STEEL, .03); k.box((1.2, .14, 1.1), (0, .84, -2.4), wood, .02).box((1.05, .06, .95), (0, .97, -2.4), WOOD, .01); [k.box((1.0, .75, .06), (x, 1., -6.55), WOOD, .02, (.1, 0, 0)) for x in (-1.2, 1.2)]
    # Caisses à poisson, casiers, flotteurs, pneus, ancre.
    crate = m((.05, .16, .34), .5, 0, 60, .06); k.box((.72, .24, .46), (-1.35, .84, -3.2), crate, .02, twins=(move(y=.25), move(y=.5), move(z=.55), move(z=.55, y=.25))); [k.rock((.22, .22, .22), (1.3 + .12 * math.cos(i * 2.4), .84 + .13 * (i // 4), -2.6 + .26 * math.sin(i * 2.4)), ORANGE, 1, .02, 2) for i in range(9)]
    for i in range(3): z = -1.6 - i * .62; k.box((.5, .06, .5), (1.45, .84, z), WOOD, .01); [k.tube([(1.22, .9, z + d), (1.22, 1.2, z + d), (1.45, 1.32, z + d), (1.68, 1.2, z + d), (1.68, .9, z + d)], .014, WOOD_DARK, 5) for d in (-.22, 0, .22)]
    for z in (-4.6, -1.8, 1.2): k.lathe([(.17, -.08), (.3, -.09), (.34, 0), (.3, .09), (.17, .08), (.17, -.08)], (s.width(z, 1.) + .09, .92, z), RUBBER, 20, (0, 0, -PI / 2), 0, TWO, cap=False)
    k.box((.6, .4, .5), (0, 1.36, 5.), STEEL, .05).lathe([(.16, -.25), (.2, -.22), (.12, 0), (.2, .22), (.16, .25)], (0, 1.75, 5.), STEEL, 16, (0, 0, PI / 2), 0); k.tube([(.7, s.deck(5.6) - .05, 5.6), (.7, s.deck(5.6) + .5, 5.6), (0, s.deck(6.7) + .5, 6.7), (-.7, s.deck(5.6) + .5, 5.6), (-.7, s.deck(5.6) - .05, 5.6)], .025, WHITE_, 7); return k


def coaster():
    """Caboteur vraquier de 70 m : deux cales à panneaux, grues de bord, château arrière bas."""
    k = Kit(.09); s = Ship(70, 12, 1.4, [(-35, 4.4), (20, 3.9), (27, 5.), (35, 6.6)], .2, .05, .1); s.skin(k, -1.4, .5, ANTIFOUL, 50, 3).skin(k, .5, None, HULL, 70, 10).closing(k, HULL); s.skin(k, .48, .62, WHITE_, 50, 1, .02); s.floor(k, lambda z: s.deck(z) - .5 * smooth(20, 28, z), -34.8, 33.5, DECK, .1, 50); s.edge(k, .1, WHITE_, -34.9, 34.2)
    for z in (-6.5, 12.): k.box((8.6, 1.5, 16.4), (0, 3.7, z), RUST, .06); [k.box((8.9, .3, 2.6), (0, 5.2, z - 6.7 + i * 2.68), m((.1, .2, .17), .7, 0, 30, .1), .06, twins=()) for i in range(6)]; [k.box((.16, 1.3, .3), (4.36, 3.8, z - 7.5 + i * 2.1), RUST, .02, twins=TWO) for i in range(8)]
    for z in (2.8, 21.6): k.lathe([(.75, 0), (.7, 3.6), (.95, 3.7), (.95, 4.4), (.6, 4.7), (0, 4.8)], (0, 3.8, z), PAINT, 20).box((1.7, 1.8, 1.5), (0, 8.2, z), PAINT, .12, steps=2).box((.06, .9, .9), (.87, 8.7, z), GLASS, .02).rod((0, 8.9, z - .5), (0, 10.6, z - 15.2), .26, PAINT, 10, .12).rod((0, 9.9, z), (0, 10.6, z - 15.), .03, BLACK, 4).rod((0, 10.5, z - 15.1), (0, 6.3, z - 15.1), .025, BLACK, 4).box((.26, .4, .26), (0, 6., z - 15.1), AMBER, .04)
    z = -25.; k.box((10.2, 7.6, 9.4), (0, 4.2, z), WHITE_, .12, dense=1.6); [k.box((11., .14, 10.2), (0, 4.2 + 2.55 * i, z), WHITE_, .03) for i in (1, 2, 3)]; [windows(k, 'z', 5, 1.9, .6, .8, (-3.8, 5.5 + 2.55 * i, z + 4.73)) and windows(k, 'x', 4, 2., .6, .8, (5.13, 5.5 + 2.55 * i, z - 3.), twins=TWO) for i in range(3)]; [rail(k, [(5.4, 4.28 + 2.55 * i, z - 5.), (5.4, 4.28 + 2.55 * i, z + 5.)], 1., 3, 1.7, .025, WHITE_, TWO) for i in (1, 2, 3)]
    k.box((9., 2.5, 5.6), (0, 11.9, z + 1.4), WHITE_, .15, taper=(.96, .92), dense=1.6).box((11.4, .16, 2.6), (0, 11.86, z + 3.), WHITE_, .03).box((9.2, .16, 6.), (0, 14.4, z + 1.4), WHITE_, .04); k.box((8., 1., .05), (0, 13.05, z + 4.12), GLASS, 0, (-.06, 0, 0), dense=4.).box((.05, 1., 4.2), (4.42, 13.05, z + 1.5), GLASS, 0, (0, 0, .07), twins=TWO, dense=4.); [k.box((.1, 1.04, .1), (x, 13.03, z + 4.15), WHITE_, 0) for x in np.linspace(-3.2, 3.2, 6)]
    k.box((2.8, 4.8, 3.), (0, 11.8, z - 3.4), PAINT, .3, taper=(.9, .8), steps=2).box((2.6, .5, 2.6), (0, 16.4, z - 3.45), INSIDE, .2); k.box((.3, 4.2, .36), (0, 14.5, z + 1.6), WHITE_, .05, taper=(.5, .5)).box((2.4, .1, .18), (0, 17., z + 1.6), WHITE_, .02).box((1.9, .18, .18), (0, 17.6, z + 1.8), WHITE_, .05); raft(k, (4.6, 12.2, z - 2.), (Kit.mirror(),)); anchor(k, s.width(30, 3.6) + .05, 3.8, 30.)
    k.lathe([(.7, -.8), (.7, -.74), (.32, -.72), (.32, .72), (.7, .74), (.7, .8)], (0, 5.5, 29.), STEEL, 18, (0, 0, PI / 2), 0); k.box((.3, 5., .3), (0, 5., 31.), WHITE_, .04, taper=(.5, .5)); [k.lathe([(.18, 0), (.18, .55), (.25, .58), (0, .66)], (s.width(q, 4.) - .5, s.deck(q) - (.5 if q > 27 else 0), q), STEEL, 12, bevel=0, twins=TWO) for q in (-33.8, -32.6, 24., 28.5)]; rail(k, [(s.width(q, s.deck(q) - .1) - .2, s.deck(q), q) for q in np.linspace(-34, 20, 9)], 1., 3, 2.2, .025, WHITE_, TWO); return k


PROPS = {'container-ship': container_ship, 'coaster': coaster, 'ferry': ferry}
