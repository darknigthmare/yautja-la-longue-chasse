"""Véhicules du décor : voitures, utilitaires, engins et bateaux, aux cotes de vrais modèles courants, sans marque."""
from kit import *

TWO = (Kit.mirror(),)
def lamps(k, x, y, z, w, h, mat, face=1, deep=.05):
    """Paire d'optiques : cuvette sombre, bloc et vitre."""
    k.box((w + .02, h + .02, deep), (x, y - .01, z - face * .012), BLACK, .012, twins=TWO, steps=2); k.box((w, h, deep), (x, y, z), mat, .014, twins=TWO, steps=2)
def number(k, y, z, face=1): k.box((.46, .11, .012), (0, y, z), WHITE, .003).box((.36, .055, .004), (0, y + .028, z + face * .0065), BLACK, 0)
def mirrors(k, x, y, z, size=(.17, .12, .09), mat=PAINT): k.box((.09, .025, .05), (x, y, z), PLASTIC, .006, twins=TWO).box(size, (x + .1, y - .01, z - .01), mat, .03, twins=TWO, steps=2).box((size[0] * .82, size[1] * .76, .004), (x + .1, y + .005, z - .01 - size[2] / 2), CHROME, .002, twins=TWO)
def doors(k, s, cuts, low, handles, high=None):
    """Joints de portes, d'un arc de roue à l'autre, et poignées."""
    for z in cuts: s.line(k, [(z, low), (z, high or s.belt(z))])
    s.line(k, [(min(cuts), low), (max(cuts), low)])
    for z in handles: y = s.belt(z) - .1; k.box((.022, .026, .15), (s.at(z, y) + .006, y, z), PAINT, .008, twins=TWO, steps=2)
def wipers(k, y, z, slope=.5):
    for x in (-.28, .3): k.tube([(x, y, z + .02), (x + .05, y + .02, z), (x + .42, y + .05, z - .02)], .006, BLACK, 5)


def sedan(k, paint=PAINT, wreck=False):
    """Berline compacte des années 2010 : 4,20 m, capot court, coffre marqué."""
    A = ((1.3, .31, .355), (-1.26, .31, .355)); s = Shell(4.2, 1.78, [(-2.1, .7), (-2.06, .86), (-1.95, .955), (-1.62, .99), (-.86, 1.405), (-.35, 1.455), (.18, 1.43), (.98, .985), (1.45, .915), (1.88, .8), (2.05, .7), (2.1, .55)],
        [(-2.1, .66), (-2.02, .84), (-1.8, .915), (-1.2, .925), (0, .895), (1., .87), (1.6, .8), (1.95, .7), (2.1, .52)], cowl=.96, roof=.2, back=-.86, rear=-1.56, pillars=(-.33,), side=(-1.28, .7), lean=.36).build(k, paint, arches=A)
    s.liners(k, A, .24); doors(k, s, (.78, -.33, -1.02), .3, (-.17, -.98) if not wreck else ())
    s.line(k, [(z, s.belt(z) + .004) for z in np.linspace(-1.4, .86, 14)], .007, BLACK)
    if not wreck:
        for z, y, r in A: wheel(k, .315, .2, (.79, .315, z), TWO)
        k.box((1.02, .1, .05), (0, .52, 2.062), BLACK, .02, steps=2); [k.box((.94, .01, .02), (0, .54 + i * .026, 2.083), CHROME, .002) for i in range(3)]; k.box((1.2, .12, .05), (0, .315, 2.065), BLACK, .02, steps=2)
        s.optic(k, .5, .6, .3, .16, LAMP); s.optic(k, .56, .68, .24, .2, RED, -1); number(k, .42, 2.1); number(k, .56, -2.108, -1)
        k.box((1.1, .1, .04), (0, .3, -2.085), PLASTIC, .015, steps=2).rod((.52, .3, -2.0), (.52, .3, -2.13), .028, CHROME, 14, twins=()); mirrors(k, .86, .93, .66); wipers(k, .985, .95)
        k.box((.03, .05, .2), (0, 1.46, -.6), PLASTIC, .012, (.1, 0, 0), (1, .4))
    else:
        wheel(k, .3, .19, (.79, .2, -1.26), (), rim=m((.09, .035, .015), .9, 0, 40, .3)); k.box((1.1, .16, .05), (0, .45, 2.06), BLACK, .02); s.optic(k, .5, .6, .3, .16, BLACK); s.optic(k, .56, .68, .24, .2, BLACK, -1)
        k.box((.17, .12, .09), (.94, .9, .66), PLASTIC, .03, (0, 0, -.7), steps=2)
        for i, z in enumerate((-1.4, .2, 1.5)): k.rock((.5, .16, .4), (.95, 0, z), m((.05, .045, .03), .95, 0, 60, .5), i, .4, 2)
    return k
def car(): return sedan(Kit(1.5))
def taxi():
    k = sedan(Kit(1.2)); k.box((.62, .16, .2), (0, 1.455, -.2), WHITE, .03, taper=(.9, .7), steps=2).box((.44, .07, .006), (0, 1.5, -.112), BLACK, 0).box((.44, .07, .006), (0, 1.5, -.288), BLACK, 0)
    for i in range(16): k.box((.008, .055, .055), (.892, .62 + .055 * (i % 2), -.75 + i * .055 * 1.8), BLACK, 0, twins=TWO)
    return k
def wreck(): return sedan(Kit(1.2), m((.16, .15, .13), .85, 0, 16, .4, worn=(.13, .045, .016), wear=.72), True)


def boxy(k, L, W, H, belt, nose, A, front=.0, glass=(), sides=(), lean=.1, sill=.38, corner=.07, back=None, paint=PAINT):
    """Coque d'utilitaire : flancs droits, pare-brise dressé."""
    h = L / 2; return Shell(L, W, [(-h, H - .12), (-h + .05, H - .02), (-h + .3, H), *nose], belt, [(-h, .95), (-h + .05, .99), (-h + .2, 1), (h - .5, 1), (h - .15, .96), (h, .87)], [(-h, sill), (h, sill)], lean, .03, *glass, pillars=sides[2:], side=sides[:2] or (0, 0), corner=corner, back=back[0] if back else None, rear=back[1] if back else None).build(k, paint, arches=A)
def van():
    """Fourgon à toit surélevé : 4,80 m, porte latérale coulissante, portes battantes à l'arrière."""
    k = Kit(1.1); A = ((1.62, .34, .385), (-1.5, .34, .385)); s = boxy(k, 4.8, 1.9, 1.98, [(-2.4, 1.1), (1.1, 1.1), (1.8, 1.02), (2.2, .92), (2.4, .7)], [(1., 1.96), (1.75, 1.18), (2.05, 1.06), (2.3, .92), (2.4, .74)], A, glass=(1.8, 1.05), sides=(.62, 1.6), lean=.12, sill=.3)
    s.liners(k, A, .26); [wheel(k, .34, .22, (.83, .34, z), TWO) for z, *_ in A]; doors(k, s, (1.52, .5, -.72), .36, (.62, -.6), 1.72); s.line(k, [(-.7, 1.18), (-2.2, 1.18)], .012); s.line(k, [(z, .68) for z in np.linspace(-2.2, 1.1, 8)], .022, PLASTIC)
    k.box((1.1, .16, .05), (0, .62, 2.36), BLACK, .03, steps=2); [k.box((1., .012, .02), (0, .65 + i * .045, 2.385), CHROME, .002) for i in range(3)]; k.box((1.7, .2, .1), (0, .34, 2.34), PLASTIC, .04, steps=2); s.optic(k, .62, .78, .26, .14, LAMP); number(k, .42, 2.4)
    k.box((.012, 1.5, .012), (0, .42, -2.405), BLACK, 0); k.box((.62, .42, .01), (.42, 1.22, -2.4), GLASS, .02, twins=TWO, steps=2); s.optic(k, .75, 1.05, .1, .07, RED, -1); k.box((1.7, .14, .1), (0, .32, -2.4), PLASTIC, .03, steps=2); number(k, .56, -2.41, -1)
    [k.box((.04, .06, .05), (.9, y, -2.39), STEEL, .008, twins=TWO) for y in (.6, 1.1, 1.6)]; k.box((.1, .02, .03), (.1, .95, -2.42), BLACK, .005); mirrors(k, .92, 1.18, 1.5, (.18, .26, .1), PLASTIC); wipers(k, 1.16, 1.76); return k


def frame(k, L, half, y=.55): k.box((.09, .2, L), (half, y, 0), BLACK, .01, twins=TWO)
def cab(k, z0, z1, W, y0, H, paint=PAINT):
    """Cabine avancée de camion, montée sur une coque courte."""
    L, c = z1 - z0, (z0 + z1) / 2; part = Kit(); A = (); s = Shell(L, W, [(-L / 2, H - .1), (-L / 2 + .06, H - .01), (L / 2 - .5, H), (L / 2 - .32, H - .06), (L / 2 - .1, y0 + 1.02), (L / 2, y0 + .9)], [(-L / 2, y0 + .92), (L / 2 - .1, y0 + .92), (L / 2, y0 + .84)], [(-L / 2, .97), (-L / 2 + .06, 1), (L / 2 - .3, 1), (L / 2 - .1, .97), (L / 2, .9)], [(-L / 2, y0), (L / 2, y0)], .06, .04, L / 2 - .1, L / 2 - .33, side=(-L / 2 + .5, L / 2 - .32), corner=.08).build(part, paint)
    s.line(part, [(L / 2 - .28, y0 + .1), (L / 2 - .28, y0 + .92)]); s.line(part, [(-L / 2 + .42, y0 + .1), (-L / 2 + .42, H - .2)]); s.line(part, [(-L / 2 + .42, y0 + .1), (L / 2 - .28, y0 + .1)]); part.box((.03, .03, .16), (W / 2 + .004, y0 + .78, -L / 2 + .56), BLACK, .008, twins=TWO)
    for o, mat, tw, d in part.parts: o.data.transform(AXES @ Matrix.Translation((0, 0, c)) @ AXES.inverted()); k.parts.append((o, mat, tw, d))
def truck():
    """Porteur bâché : 6,40 m, caisse tôlée à nervures, hayon, réservoir."""
    k = Kit(.8); frame(k, 6., .42, .52); cab(k, 1.62, 3.3, 2.2, .62, 2.62); k.box((2.36, .06, 4.9), (0, .92, -1.0), STEEL, .01)
    k.box((2.4, 2.28, 4.9), (0, .98, -1.0), WHITE, .02)
    for i in range(13): k.box((.022, 2.1, .05), (1.205, 1.06, -3.2 + i * .37), WHITE, .006, twins=TWO)
    for y in (.98, 3.2): k.box((2.44, .08, 4.94), (0, y, -1.0), ALU, .01)
    for x in (-1.19, 1.19): k.box((.07, 2.3, .07), (x, .97, 1.44), ALU, .01).box((.07, 2.3, .07), (x, .97, -3.44), ALU, .01)
    k.box((.02, 2.1, .02), (0, 1.04, -3.46), BLACK, 0); [k.rod((x, 1.0, -3.475), (x, 3.2, -3.475), .016, CHROME, 8, twins=TWO) for x in (.25, .85)]; [k.box((.05, .1, .02), (1.1, y, -3.46), STEEL, .006, twins=TWO) for y in (1.3, 2.1, 2.9)]
    for z in (2.42, -2.1): wheel(k, .48, .3 if z > 0 else .5, (.95 if z > 0 else .9, .48, z), TWO, 'truck')
    for z in (-2.1,): k.grid(lambda u, v: (.62 + v * .56, .48 + math.sin(PI * (1 - u)) * .58, z + math.cos(PI * (1 - u)) * .58), 14, 1, BLACK, .012, TWO)
    k.grid(lambda u, v: (.7 + v * .4, .5 + math.sin(PI * (1 - u)) * .56, 2.42 + math.cos(PI * (1 - u)) * .56), 14, 1, BLACK, .012, TWO)
    k.box((2.2, .3, .14), (0, .4, 3.3), PLASTIC, .04, steps=2); k.box((1.5, .4, .03), (0, .86, 3.3), BLACK, .03, steps=2); [k.box((1.42, .02, .03), (0, .92 + i * .08, 3.312), ALU, .004) for i in range(4)]; lamps(k, .88, .47, 3.36, .26, .16, LAMP); number(k, .5, 3.375); k.box((.08, .06, .03), (.99, 1.02, 3.26), AMBER, .01, twins=TWO)
    k.lathe([(.26, -.45), (.28, -.42), (.28, .42), (.26, .45)], (.86, .52, .35), ALU, 20, (PI / 2, 0, 0)); k.box((.3, .35, .6), (-.86, .36, .4), PLASTIC, .03); [k.box((.05, .5, .3), (1.1, 1.56, 3.05), BLACK, .02, twins=TWO)]; k.tube([(1.08, 1.5, 3.02), (1.2, 1.5, 3.12), (1.2, 2.2, 3.12), (1.08, 2.2, 3.02)], .012, BLACK, 6, TWO); k.box((.06, .46, .2), (1.24, 1.62, 3.12), BLACK, .025, twins=TWO, steps=2)
    lamps(k, .98, .72, -3.46, .3, .12, RED, -1); number(k, .7, -3.47, -1); k.box((2.2, .1, .08), (0, .46, -3.42), WHITE, .01); [k.box((.02, .1, .28), (1.21, 1.02, z), AMBER, .004, twins=TWO) for z in (-3., -.2)]; wipers(k, 1.68, 3.2); return k


def coach(k, L, W, H, A, belt, stripe=None, paint=PAINT, front=True, posts=6, roof=True):
    h = L / 2; s = Shell(L, W, [(-h, H - .16), (-h + .06, H - .03), (-h + .4, H), (h - .5, H), (h - .16, H - .08), (h - .05, belt + .1), (h, belt)], [(-h, belt), (h - .05, belt), (h, belt - .06)], [(-h, .95), (-h + .06, .99), (-h + .3, 1), (h - .4, 1), (h - .1, .97), (h, .9)], [(-h, .34), (h, .34)], .05, .05, h - .05, h - .2, side=(-h + .35, h - .45), pillars=[-h + .35 + (L - .8) * (i + 1) / (posts + 1) for i in range(posts)], corner=.1).build(k, paint, arches=A)
    s.liners(k, A, .32); [wheel(k, .48, .28, (W / 2 - .19, .48, z), TWO, 'truck') for z, *_ in A]; return s
def bus():
    """Autobus urbain à plancher bas : 10 m, girouette, portes vitrées à droite, climatisation de toit."""
    k = Kit(.75); L = 10; A = ((3.15, .48, .56), (-2.75, .48, .56)); s = coach(k, L, 2.5, 3.0, A, 1.25); s.line(k, [(-4.6, .82), (2.4, .82)], .02, PLASTIC)
    for z in (4.25, .3): k.box((.03, 2.16, 1.1), (1.243, .42, z), BLACK, .02).box((.012, 1.98, .47), (1.262, .5, z - .26), GLASS, .02).box((.012, 1.98, .47), (1.262, .5, z + .26), GLASS, .02)
    k.box((1.9, .3, .05), (0, 2.62, 4.95), BLACK, .03, steps=2); k.box((1.3, .16, .01), (0, 2.69, 4.98), AMBER, 0); lamps(k, .95, .62, 4.95, .34, .2, LAMP); number(k, .5, 5.01); k.box((2.3, .22, .1), (0, .34, 4.94), PLASTIC, .04, steps=2); k.box((1.1, .1, .02), (0, .95, 5.), BLACK, .01)
    k.box((1.7, .28, 2.2), (0, 2.98, -1.6), WHITE, .08, taper=(.86, .9), steps=2); k.box((1.5, .2, 1.1), (0, 2.98, 1.6), WHITE, .07, taper=(.86, .86), steps=2); [k.box((1.3, .012, .04), (0, 3.26, -2.4 + i * .16), BLACK, 0) for i in range(11)]
    k.box((1.9, .8, .03), (0, 1.75, -4.99), GLASS, .05, steps=2); k.box((1.7, .62, .03), (0, .7, -5.0), BLACK, .02); [k.box((1.6, .02, .03), (0, .76 + i * .07, -5.012), PLASTIC, 0) for i in range(8)]; lamps(k, 1.08, .75, -4.98, .14, .5, RED, -1); k.box((2.3, .16, .1), (0, .34, -4.96), PLASTIC, .03, steps=2); number(k, 1.5, -5.02, -1)
    k.tube([(1.2, 2.7, 4.8), (1.42, 2.72, 5.02), (1.42, 2.5, 5.05)], .018, BLACK, 6, TWO); k.box((.2, .4, .1), (1.42, 2.1, 5.05), BLACK, .04, twins=TWO, steps=2); wipers(k, 1.3, 5.0); return k
def school():
    """Autocar scolaire américain : capot long, bandes noires, feux clignotants, panneau repliable."""
    k = Kit(.8); A = ((-2.6, .48, .57),); L = 7.6; part = Kit(); s = coach(part, L, 2.4, 2.95, A, 1.42, posts=7)
    for o, mat, tw, d in part.parts: o.data.transform(AXES @ Matrix.Translation((0, 0, -.55)) @ AXES.inverted()); k.parts.append((o, mat, [AXES @ Matrix.Translation((0, 0, 0)) @ AXES.inverted() @ t for t in tw], d))
    hood = Kit(); B = ((-.05, .02, .56),); q = Shell(1.75, 1.9, [(-.875, 1.5), (.3, 1.42), (.7, 1.3), (.84, 1.16), (.875, 1.02)], [(-.875, 1.22), (.5, 1.14), (.875, .9)], [(-.875, 1), (.4, .95), (.8, .88), (.875, .8)], [(-.875, .5), (.875, .5)], .3, .06).build(hood)
    for o, mat, tw, d in hood.parts: o.data.transform(AXES @ Matrix.Translation((0, 0, 4.1)) @ AXES.inverted()); k.parts.append((o, mat, tw, d))
    k.grid(lambda u, v: (.74 + v * .46, .5 + math.sin(PI * (1.02 - 1.04 * u)) * .6, 3.95 + math.cos(PI * (1.02 - 1.04 * u)) * .62), 16, 3, PAINT, .02, TWO); k.box((.5, .3, .06), (.96, .6, 4.56), PAINT, .03, twins=TWO, steps=2); wheel(k, .48, .28, (.98, .48, 3.95), TWO, 'truck')
    k.box((1.1, .6, .05), (0, .7, 4.96), BLACK, .03, steps=2); [k.box((1.04, .018, .02), (0, .76 + i * .06, 4.985), CHROME, .002) for i in range(8)]; lamps(k, .73, .84, 4.95, .24, .2, LAMP); k.box((2.3, .26, .1), (0, .46, 5.02), BLACK, .03, steps=2)
    for y in (.8, 1.1, 1.42): k.box((.02, .05, 7.), (1.2, y, -.6), BLACK, .006, twins=TWO)
    for x in (.55, .82): k.lathe([(.085, 0), (.1, .03), (.1, .06), (.07, .07), (0, .075)], (x, 2.72, 3.12), RED if x > .7 else AMBER, 16, (PI / 2, 0, 0), 0, TWO); k.lathe([(.085, 0), (.1, .03), (.1, .06), (.07, .07), (0, .075)], (x, 2.72, -4.32), RED if x > .7 else AMBER, 16, (-PI / 2, 0, 0), 0, TWO)
    k.box((.9, .22, .02), (0, 2.68, 3.19), WHITE, .01).box((.7, .1, .01), (0, 2.74, 3.202), BLACK, 0); k.lathe([(.2, -.01), (.22, 0), (.2, .01)], (-1.26, 1.5, 2.2), RED, 8, (0, 0, PI / 2), 0); k.box((.012, .1, .28), (-1.275, 1.45, 2.2), WHITE, 0)
    k.box((.03, 2.05, .85), (1.2, .45, 2.65), BLACK, .02).box((.012, .9, .34), (1.22, 1.5, 2.45), GLASS, .02).box((.012, .9, .34), (1.22, 1.5, 2.85), GLASS, .02); k.box((.9, 1.9, .04), (0, .6, -4.36), PAINT, .03, steps=2).box((.6, .5, .02), (0, 1.75, -4.39), GLASS, .03, steps=2); lamps(k, 1.0, .85, -4.34, .16, .16, RED, -1); k.box((2.3, .24, .1), (0, .42, -4.36), BLACK, .03)
    k.tube([(1.0, 1.4, 4.3), (1.32, 1.7, 4.5), (1.32, 2.1, 4.45), (1.12, 2.3, 3.2)], .014, BLACK, 6, TWO); k.box((.2, .32, .08), (1.32, 1.7, 4.5), BLACK, .03, twins=TWO, steps=2); return k
def fire():
    """Fourgon d'incendie : cabine double, coffres à rideaux, échelle, gyrophares."""
    k = Kit(.8); k = k; red = PAINT; frame(k, 7.2, .42, .5); cab(k, 1.55, 3.95, 2.35, .55, 2.55, red); k.box((2.4, 1.95, 5.2), (0, .72, -1.15), red, .03, steps=2)
    for z in (-3.0, -1.0 + .1, .75): k.box((.02, 1.2, 1.25 if z != -.9 else 1.5), (1.2, 1.25, z), BLACK, .01, twins=TWO); [k.box((.02, .055, 1.18 if z != -.9 else 1.43), (1.208, 1.29 + i * .08, z), ALU, .008, twins=TWO) for i in range(14)]
    k.box((.012, .16, 7.3), (1.2, 1.0, 0), WHITE, 0, twins=TWO); k.box((2.5, .06, 5.3), (0, 2.66, -1.15), ALU, .01); [k.box((.04, .3, 5.2), (1.2, 2.7, -1.15), ALU, .01, twins=TWO)]
    for x in (-.55, -.12): k.rod((x, 2.92, -3.9), (x, 2.92, 1.4), .035, ALU, 8)
    [k.rod((-.55, 2.92, -3.7 + i * .32), (-.12, 2.92, -3.7 + i * .32), .018, ALU, 6) for i in range(16)]; [k.box((.6, .2, .06), (-.33, 2.72, z), STEEL, .01) for z in (-3.2, -1, 1)]; k.lathe([(.2, 0), (.24, .05), (.24, .5), (.2, .55)], (.6, 2.95, -2), RED, 18, (0, 0, PI / 2)); k.lathe([(.3, 0), (.3, .02), (.08, .02), (.08, .5), (.3, .5), (.3, .52)], (.35, 2.98, .6), STEEL, 20, (0, 0, -PI / 2))
    k.box((1.5, .06, .3), (0, 2.55, 3.35), BLACK, .02).box((1.46, .13, .26), (0, 2.6, 3.35), m((.02, .12, .55), .1, 0, 5, 0), .05, steps=2); lamps(k, .92, .5, 4.0, .3, .2, LAMP); k.box((1.3, .42, .03), (0, .78, 3.96), CHROME, .03, steps=2); [k.box((1.2, .03, .03), (0, .84 + i * .08, 3.975), BLACK, .004) for i in range(4)]; k.box((2.4, .3, .3), (0, .36, 4.02), WHITE, .05, steps=2); number(k, .44, 4.175)
    for z in (2.7, -2.0): wheel(k, .5, .32 if z > 0 else .5, (1. if z > 0 else .93, .5, z), TWO, 'truck'); k.grid(lambda u, v, z=z: (.72 + v * .49, .5 + math.sin(PI * (1 - u)) * .6, z + math.cos(PI * (1 - u)) * .6), 14, 1, BLACK, .015, TWO)
    lamps(k, 1.02, .8, -3.76, .16, .5, RED, -1); k.box((1.5, 1.5, .02), (0, .95, -3.76), BLACK, .01); [k.box((1.44, .055, .02), (0, 1. + i * .08, -3.768), ALU, .008) for i in range(17)]; k.box((2.4, .12, .4), (0, .5, -3.9), STEEL, .02); k.tube([(1.1, 1.45, 3.8), (1.36, 1.5, 3.95), (1.36, 2.1, 3.95), (1.1, 2.2, 3.7)], .014, BLACK, 6, TWO); k.box((.08, .44, .22), (1.38, 1.58, 3.95), BLACK, .03, twins=TWO, steps=2); wipers(k, 1.6, 3.86); return k


def moto():
    """Roadster : cadre tubulaire, bicylindre à ailettes, fourche inversée."""
    k = Kit(1.6)
    for z in (.72, -.72): wheel(k, .31, .13 if z > 0 else .17, (0, .31, z), (), 'car'); k.lathe([(.05, -.004), (.145, -.004), (.145, .004), (.05, .004)], (.075, .31, z), CHROME, 24, (0, 0, -PI / 2))
    for x in (-.1, .1): k.rod((x, .31, .72), (x, .66, .56), .022, CHROME, 10).rod((x, .62, .58), (x, .95, .43), .03, BLACK, 10).tube([(x * .4, .86, .4), (x * .9, .78, .15), (x * 1.3, .72, -.2), (x * 1.2, .78, -.62)], .016, STEEL).tube([(x * .4, .8, .4), (x * 1.1, .4, .2), (x * 1.2, .27, -.02), (x * 1.2, .34, -.28)], .017, STEEL).rod((x, .4, -.25), (x * 1.05, .31, -.72), .024, BLACK, 8)
    k.lathe([(0, -.24), (.09, -.22), (.145, -.1), (.155, .04), (.13, .18), (0, .25)], (0, .86, .16), PAINT, 22, (PI / 2 + .12, 0, 0), warp=lambda a, y: 1 + .18 * math.cos(2 * a) ** 2); k.lathe([(.03, 0), (.03, .012)], (0, 1.0, .16), CHROME, 14)
    k.grid(lambda u, v: ((v - .5) * (.27 - .1 * abs(u - .35)) , .84 + .05 * math.cos((v - .5) * 2.6) + .07 * (u - .4) ** 2 * 4 - .015, -.05 - u * .62), 14, 8, m((.014, .013, .013), .75, 0, 150, .3), .05); k.box((.16, .06, .3), (0, .72, -.62), PAINT, .025, (-.2, 0, 0), (.7, .9), steps=2); lamps(k, 0, .75, -.8, .1, .05, RED, -1, .03)
    k.box((.3, .2, .36), (0, .3, -.06), ALU, .04, steps=2)
    for a, z in ((.35, .1), (-.4, -.1)):
        for i in range(7): k.box((.2, .012, .2 if i < 6 else .16), (0, .47 + i * .032 * math.cos(a), z + math.sin(a) * i * .034), STEEL, .004, (a, 0, 0))
    for s in (1, .84): k.tube([(.09, .55, .16 * s), (.13, .42, .27 * s), (.15, .26, .16), (.16, .26 + (1 - s) * .5, -.4), (.17, .33 + (1 - s) * .5, -.85)], .026, CHROME, 10)
    k.lathe([(0, -.05), (.07, -.045), (.095, .02), (.095, .05), (.085, .055)], (0, .92, .56), BLACK, 20, (PI / 2, 0, 0)); k.lathe([(.082, 0), (.05, .02), (0, .026)], (0, .92, .612), LAMP, 20, (PI / 2, 0, 0)); k.tube([(-.37, 1.02, .28), (-.2, 1.03, .4), (0, 1.0, .42), (.2, 1.03, .4), (.37, 1.02, .28)], .013, BLACK); k.rod((.28, 1.026, .335), (.38, 1.02, .272), .019, RUBBER, 10, twins=TWO); k.tube([(.22, 1.03, .38), (.26, 1.16, .36)], .005, BLACK, 5, TWO); k.box((.12, .07, .015), (.3, 1.14, .355), BLACK, .02, twins=TWO, steps=2)
    k.lathe([(.05, 0), (.06, .02), (.05, .05), (0, .055)], (0, 1.0, .46), BLACK, 16, (PI / 2 - .6, 0, 0)); k.rod((.1, .28, -.2), (.24, .28, -.2), .014, RUBBER, 8, twins=TWO); k.rod((-.12, .28, 0), (-.27, .02, .02), .011, STEEL, 8)
    k.grid(lambda u, v: ((v - .5) * .13, .31 + math.sin(PI * (.2 + u * .5)) * .335, .72 + math.cos(PI * (.2 + u * .5)) * .335), 12, 4, PAINT, .006); return k
def cycle():
    """Vélo de ville : cadre à deux tubes, garde-boue, panier et porte-bagages."""
    k = Kit(1.2)
    for z in (.55, -.55): wheel(k, .335, .04, (0, .335, z), (), 'spoke'); k.grid(lambda u, v, z=z: ((v - .5) * .05, .335 + math.sin(PI * (.12 + u * .8)) * .36, z + (-1 if z < 0 else 1) * math.cos(PI * (.3 + u * .75) if z > 0 else PI * (.05 + u * .75)) * .36 * (1 if z > 0 else -1)), 14, 2, PAINT, .004)
    head, seat, crank = (0, .82, .4), (0, .78, -.16), (0, .3, -.06); [k.rod(a, b, r, PAINT, 10) for a, b, r in ((head, crank, .019), ((0, .72, .42), seat, .016), (seat, crank, .017), ((0, .9, .37), (0, .62, .455), .02))]
    for x in (-.045, .045): k.rod((x, .3, -.06), (x, .335, -.55), .01, PAINT, 8).rod((x * .5, .75, -.16), (x, .335, -.55), .009, PAINT, 8).tube([(x * .6, .64, .45), (x, .55, .47), (x, .335, .55)], .012, PAINT).rod((x * 1.6, .62, -.72), (x, .335, -.55), .005, STEEL, 6)
    k.rod(seat, (0, .92, -.2), .013, CHROME, 8); k.grid(lambda u, v: ((v - .5) * (.05 + .16 * u ** 1.6), .93 + .02 * math.cos((v - .5) * 3) - .01 * math.sin(PI * u), -.06 - u * .26), 10, 6, m((.04, .02, .012), .6, 0, 90, .2), .03); k.tube([(-.28, .97, .2), (-.24, 1.0, .3), (-.06, .98, .37), (.06, .98, .37), (.24, 1., .3), (.28, .97, .2)], .011, CHROME); k.rod((.27, .977, .22), (.28, .965, .1), .016, RUBBER, 8, twins=TWO)
    k.lathe([(.02, -.01), (.09, -.008), (.09, .008), (.02, .01)], (.05, .3, -.06), STEEL, 22, (0, 0, -PI / 2)); k.rod((.06, .3, -.06), (.07, .14, .0), .009, CHROME, 6).box((.09, .02, .06), (.12, .12, .0), BLACK, .005).rod((-.06, .3, -.06), (-.07, .46, -.12), .009, CHROME, 6).box((.09, .02, .06), (-.12, .46, -.12), BLACK, .005); k.tube([(.05, .39, -.06), (.05, .365, -.55), (.05, .3, -.55), (.05, .21, -.06)], .005, STEEL, 4, closed=True)
    for i in range(4): k.rod((-.06 + i * .04, .7, -.3), (-.06 + i * .04, .7, -.76), .005, STEEL, 6)
    for y in (.72, .8, .88): k.tube([(-.15, y, .48), (.15, y, .48), (.16, y, .72), (-.16, y, .72)], .005, STEEL, 5, closed=True)
    for i in range(9): x = -.15 + i * .0375; k.rod((x * .85, .7, .72), (x * 1.06, .92, .74), .003, STEEL, 4).rod((x * .85, .7, .49), (x * .85, .7, .72), .003, STEEL, 4)
    lamps(k, 0, .62, .52, .06, .06, LAMP, 1, .05); lamps(k, 0, .58, -.9, .05, .05, RED, -1, .03); return k
def quad_track():
    """Motoneige : capot plongeant, chenille, skis suspendus, bulle."""
    k = Kit(1.2); s = Shell(1.5, .84, [(-.75, .82), (-.5, .92), (-.1, .98), (.3, .86), (.6, .66), (.75, .48)], [(-.75, .62), (0, .66), (.5, .52), (.75, .4)], [(-.75, .62), (-.3, .9), (.1, 1), (.5, .82), (.75, .42)], [(-.75, .3), (.3, .26), (.75, .32)], .5, .06).build(k)
    for o, mat, tw, d in k.parts: o.data.transform(AXES @ Matrix.Translation((0, 0, .45)) @ AXES.inverted())
    k.grid(lambda u, v: ((v - .5) * (.3 + .1 * u), .72 + .1 * math.cos((v - .5) * 2.4) + .05 * u * u, -.1 - u * 1.05), 14, 8, m((.014, .013, .014), .8, 0, 140, .3), .2); k.box((.5, .1, 1.5), (0, .42, -.55), PLASTIC, .03, steps=2)
    for i in range(34):
        t = i / 34 * 2 * (1.5 + .3); z, y, a = (-1.25 + t, .02, 0) if t < 1.5 else (.25 + .14 * math.sin((t - 1.5) / .3 * PI), .16 - .14 * math.cos((t - 1.5) / .3 * PI), (t - 1.5) / .3 * PI) if t < 1.8 else (.25 - (t - 1.8), .3, PI) if t < 3.3 else (-1.25 - .14 * math.sin((t - 3.3) / .3 * PI), .16 + .14 * math.cos((t - 3.3) / .3 * PI), PI + (t - 3.3) / .3 * PI)
        k.box((.38, .028, .06), (0, y - .014, z), RUBBER, .005, (-a, 0, 0))
    for z in (-1.2, -.7, -.2, .2): k.lathe([(.1, -.02), (.12, -.015), (.12, .015), (.1, .02)], (.14, .16, z), PLASTIC, 16, (0, 0, -PI / 2), twins=TWO)
    k.grid(lambda u, v: (.44 + (v - .5) * .15, .03 + .2 * max(0, u - .82) ** 1.4 * 6, .1 + u * 1.15), 18, 3, m((.02, .02, .022), .4, 0, 60, .05), .02, TWO); k.rod((.44, .06, .72), (.4, .34, .62), .024, STEEL, 8, twins=TWO).rod((.4, .3, .62), (.16, .42, .5), .02, STEEL, 8, twins=TWO).rod((.4, .22, .62), (.16, .3, .55), .018, STEEL, 8, twins=TWO)
    k.grid(lambda u, v: ((v - .5) * (.52 - .12 * u), .92 + u * .3, .5 - u * .22 - .3 * (abs(v - .5) * 2) ** 2 * .5), 8, 10, m((.02, .025, .03), .05, .2, 5, 0), .006); k.tube([(-.34, 1.02, .02), (-.18, 1.06, .14), (.18, 1.06, .14), (.34, 1.02, .02)], .014, BLACK); lamps(k, .15, .62, .98, .15, .07, LAMP); lamps(k, 0, .72, -1.16, .2, .05, RED, -1, .03); return k


def tractor():
    """Tracteur agricole : grandes roues crantées, capot étroit, cabine vitrée, échappement droit."""
    k = Kit(1.); s = Shell(1.75, .72, [(-.875, 1.5), (.5, 1.42), (.78, 1.34), (.875, 1.2)], [(-.875, 1.32), (.6, 1.24), (.875, 1.1)], [(-.875, 1), (.6, .92), (.875, .8)], [(-.875, .82), (.875, .74)], .3, .05).build(k)
    for o, mat, tw, d in k.parts: o.data.transform(AXES @ Matrix.Translation((0, 0, .85)) @ AXES.inverted())
    k.box((.5, .42, 2.5), (0, .5, .3), STEEL, .04, steps=2); wheel(k, .8, .44, (.78, .8, -.72), TWO, 'farm', m((.55, .36, .05), .5, 0, 40, .05)); wheel(k, .48, .28, (.72, .48, 1.25), TWO, 'farm', m((.55, .36, .05), .5, 0, 40, .05)); k.rod((-.7, .48, 1.25), (.7, .48, 1.25), .06, STEEL, 10).rod((-.8, .8, -.72), (.8, .8, -.72), .1, STEEL, 12)
    k.box((.5, .52, .03), (0, .8, 1.735), BLACK, .03, steps=2); [k.box((.46, .014, .02), (0, .84 + i * .055, 1.75), PLASTIC, 0) for i in range(8)]; lamps(k, .2, 1.18, 1.70, .13, .09, LAMP); [k.box((.012, .3, .9), (.352, .92, .95), BLACK, .02, twins=TWO)]
    k.grid(lambda u, v: (.55 + v * .46, .8 + math.sin(PI * (.95 - .75 * u)) * .9, -.72 + math.cos(PI * (.95 - .75 * u)) * .9), 14, 3, PAINT, .025, TWO); W = .62
    for x, z0, z1 in ((W, .02, -.02), (W, -1.2, -1.12)): k.rod((x, 1.3, z0), (x * .94, 2.42, z1), .032, BLACK, 8, twins=TWO)
    k.box((1.34, .1, 1.36), (0, 2.42, -.58), PAINT, .05, taper=(.92, .92), steps=2); k.box((1.16, 1.02, .01), (0, 1.38, 0), GLASS, .02).box((1.16, .98, .01), (0, 1.4, -1.16), GLASS, .02).box((.01, 1.0, 1.08), (.6, 1.38, -.58), GLASS, .02, twins=TWO); k.box((1.2, .5, 1.2), (0, .9, -.58), PLASTIC, .03)
    k.rod((.24, 1.4, .55), (.24, 2.2, .55), .04, BLACK, 12).rod((.24, 1.7, .55), (.24, 2.02, .55), .062, CHROME, 14).rod((.24, 2.2, .55), (.24, 2.3, .52), .036, CHROME, 10); k.box((.24, .5, .04), (.62, 1.5, .1), BLACK, .02, twins=TWO); lamps(k, .45, 2.46, .1, .14, .1, LAMP); k.box((.34, .04, .26), (.6, .6, .05), STEEL, .01, twins=TWO); k.rod((-.35, .5, -1.4), (-.35, .56, -1.75), .03, STEEL, 8, twins=TWO).rod((0, .75, -1.2), (0, .62, -1.72), .025, STEEL, 8); k.lathe([(.05, 0), (.05, .1), (.035, .13), (0, .135)], (0, 2.52, -.9), AMBER, 14); return k
def forklift():
    """Chariot élévateur : contrepoids arrondi, arceau, mât double, fourches."""
    k = Kit(1.3); k.grid(lambda u, v: (math.cos(PI * (1 - u)) * .53, .28 + v * .62 - .06 * v * v * math.sin(PI * u), -.55 - math.sin(PI * u) ** .6 * .42), 20, 6, PAINT, .08); k.box((1.06, .5, .9), (0, .26, -.12), PAINT, .05, steps=2); k.box((.9, .12, .7), (0, .78, -.4), BLACK, .04, steps=2)
    for z in (.42, -.55): wheel(k, .25 if z > 0 else .2, .2, (.5, .25 if z > 0 else .2, z), TWO, 'truck')
    k.box((.5, .12, .46), (0, .88, -.36), m((.014, .013, .013), .8, 0, 140, .3), .04, steps=2).box((.48, .5, .1), (0, .94, -.62), m((.014, .013, .013), .8, 0, 140, .3), .04, (-.15, 0, 0), steps=2); k.rod((0, .75, .3), (0, 1.12, .12), .022, BLACK, 8); k.tube([(math.cos(a) * .17, 1.13 + math.sin(a) * .07, .11 + math.sin(a) * .15) for a in np.linspace(0, 2 * PI, 19)[:-1]], .012, BLACK, 6, closed=True)
    for x in (.47,): k.tube([(x, .76, .32), (x, 1.5, .26), (x * .95, 2.08, .05), (x * .95, 2.1, -.62), (x, .85, -.82)], .032, BLACK, 8, TWO)
    [k.box((.92, .03, .05), (0, 2.09, -.6 + i * .13), BLACK, .008) for i in range(6)]
    for x in (.36, .27): k.box((.07, 2.05, .09), (x, .1, .72 if x > .3 else .78), STEEL, .01, twins=TWO)
    k.rod((0, .15, .74), (0, 1.75, .74), .035, CHROME, 12); [k.box((.75, .07, .05), (0, y, .74), STEEL, .008) for y in (.14, 1.1, 2.08)]; k.box((.9, .08, .05), (0, .3, .87), STEEL, .008).box((.9, .08, .05), (0, .62, .87), STEEL, .008); [k.box((.035, .6, .035), (x, .3, .91), STEEL, .006) for x in (-.42, -.14, .14, .42)]
    k.box((.11, .62, .045), (.24, .08, .91), STEEL, .006, twins=TWO).box((.11, .045, 1.02), (.24, .06, 1.42), STEEL, .006, taper=(1, .98), twins=TWO); lamps(k, .47, 1.6, .33, .1, .1, LAMP); k.lathe([(.05, 0), (.05, .09), (.03, .12), (0, .125)], (0, 2.13, -.4), AMBER, 14)
    [k.box((.13, .1, .012), (-.42 + i * .21, .36, -.985 + .11 * abs(i - 2) ** 1.6 * .5), BLACK, 0, (0, 0, .6)) for i in range(5)]; return k


def hull(k, L, W, H, mat, inside=None, bow=1.9, stern=.8, deck=.1, rocker=.12):
    """Coque ouverte : étrave fine, fond arrondi, plat-bord. Renvoie la demi-largeur à une position."""
    def half(z): u = (z + L / 2) / L; return W / 2 * max(.02, (1 - max(0, (u - .45) / .55) ** bow)) * (stern + (1 - stern) * min(1, u / .4))
    def y(z, s): u = abs(z) * 2 / L; return rocker * max(0, u - .35) ** 2 * 2.2 + (H + .22 * max(0, (z * 2 / L)) ** 2 * H) * s
    def at(u, v, t=0.): z = -L / 2 + u * L; a = (v - .5) * 2; s = abs(a); c = s ** .62; h = half(z) - t; return (math.copysign(h * (1 - (1 - c) ** 2.2), a) if s > 1e-6 else 0, y(z, s ** 2.1) + t * (1 - s), z)
    k.grid(lambda u, v: at(u, v), 30, 22, mat, .03); k.grid(lambda u, v: at(.01 + u * .97, v, .035), 24, 16, inside or WOOD, .008); k.tube([(half(z) - .005, y(z, 1), z) for z in np.linspace(-L / 2, L / 2, 26)], .032, inside or WOOD, 6, TWO); k.plate([(a * half(-L / 2), y(-L / 2, abs(a) ** 2.1 if abs(a) < 1 else 1)) for a in np.linspace(-1, 1, 15)], .04, mat, (0, 0, -L / 2 + .01), plane='xy'); return half, y
def boat():
    """Barque de pêche à moteur : timonerie avant, mât, treuil, moteur hors-bord."""
    k = Kit(.9); w = m((.5, .48, .43), .55, 0, 60, .2, streak=1); half, y = hull(k, 5.8, 1.9, .82, PAINT, w); k.box((1.5, .04, 4.0), (0, .3, -.6), WOOD, .005); [k.box((.012, .006, 4.), (-.6 + i * .2, .341, -.6), WOOD_DARK, 0) for i in range(7)]
    k.box((1.06, 1.25, 1.2), (0, .34, .55), WHITE, .05, taper=(.88, .84), steps=2).box((1.16, .06, 1.36), (0, 1.58, .52), PAINT, .03, steps=2); k.box((.78, .42, .02), (0, 1.02, 1.09), GLASS, .03, (-.08, 0, 0), steps=2).box((.02, .42, .6), (.478, 1.02, .55), GLASS, .03, (0, 0, .05), twins=TWO, steps=2)
    k.rod((0, 1.6, .3), (0, 3.1, .2), .035, WOOD, 10).rod((0, 2.5, .24), (0, 2.1, -1.5), .025, WOOD, 8).rod((0, 3.05, .2), (0, 2.12, -1.48), .006, BLACK, 4).rod((0, 3.05, .2), (0, 1.0, 2.7), .006, BLACK, 4); lamps(k, 0, 2.9, .26, .1, .1, LAMP, 1, .08)
    for z in (-.75, -1.75): k.box((1.6 if z > -1 else 1.5, .05, .28), (0, .56, z), w, .01)
    k.lathe([(.16, 0), (.16, .02), (.09, .03), (.09, .32), (.16, .33), (.16, .35)], (-.17, .62, -1.2), STEEL, 18, (0, 0, -PI / 2)); k.box((.3, .42, .3), (0, .78, -3.0), BLACK, .07, taper=(.8, .85), steps=2).box((.12, .7, .16), (0, .12, -3.02), PLASTIC, .03); k.lathe([(.05, 0), (.14, .01), (.13, .03), (.05, .04)], (0, .16, -3.14), STEEL, 3, (-PI / 2, 0, 0))
    k.grid(lambda u, v: (-.45 + .3 * math.cos(2 * PI * u) * (1 - .5 * v), .36 + .16 * math.sin(PI * v * .5) + .03 * math.sin(9 * u), -2.15 + .32 * math.sin(2 * PI * u) * (1 - .5 * v)), 20, 6, m((.05, .11, .09), .95, 0, 260, .9), 0, wrap_u=True); k.lathe([(.12, 0), (.16, .28)], (.5, .34, -2.1), m((.5, .15, .03), .5, 0, 40, .05), 16)
    for z in (-1.5, 0, 1.3): k.lathe([(.0, 0), (.07, .02), (.1, .1), (.1, .32), (.07, .4), (0, .42)], (half(z) + .08, .28, z), RUBBER, 14, twins=TWO)
    return k
def canoe():
    """Canoë à membrures, deux bancs cannés, pagaie."""
    k = Kit(1.1); L = 4.9
    def half(z): return .44 * max(.0, 1 - abs(z * 2 / L) ** 2.4) + .012
    def y(z, s): return .06 * abs(z * 2 / L) ** 3 + (.34 + .2 * abs(z * 2 / L) ** 4) * s
    def at(u, v, t=0.): z = -L / 2 + u * L; a = (v - .5) * 2; s = abs(a); return (math.copysign((half(z) - t) * (1 - (1 - s ** .6) ** 2.4), a) if s > 1e-6 else 0, y(z, s ** 2.4) + t, z)
    k.grid(lambda u, v: at(u, v), 34, 18, PAINT, .015); k.grid(lambda u, v: at(.03 + u * .94, v, .018), 28, 14, WOOD, .006); [k.tube([at((z + L / 2) / L, v, .026) for v in np.linspace(.03, .97, 13)], .012, WOOD_DARK, 4) for z in np.linspace(-1.8, 1.8, 13)]; k.tube([(half(z), y(z, 1), z) for z in np.linspace(-L / 2 + .02, L / 2 - .02, 26)], .018, WOOD_DARK, 6, TWO)
    for z in (-1.35, 1.1): k.box((.7, .03, .24), (0, .26, z), WOOD, .008); [k.box((.56, .004, .008), (0, .291, z - .09 + i * .025), WOOD_DARK, 0) for i in range(8)]
    k.box((.84, .03, .06), (0, .33, -.1), WOOD, .008); k.rod((-.18, .3, -.9), (.12, .4, .5), .016, WOOD, 8).box((.17, .015, .5), (.17, .41, .7), WOOD, .006, (.07, .2, 0), steps=2); return k


def container():
    """Conteneur de 6 m : tôle ondulée, montants, coins ISO, portes à crémones."""
    k = Kit(.7); W, H, L = 2.44, 2.6, 6.06
    for s, a in ((1, 0),): k.grid(lambda u, v: (W / 2 - .03 - (.036 if (u * 22) % 1 > .5 else 0) * 1, .16 + v * (H - .3), -L / 2 + .1 + u * (L - .2)), 176, 1, MATTE, 0, TWO)
    k.grid(lambda u, v: (-W / 2 + .1 + v * (W - .2), H - .07 - (.02 if (u * 20) % 1 > .5 else 0), -L / 2 + .1 + u * (L - .2)), 160, 1, MATTE); k.grid(lambda u, v: (-W / 2 + .1 + u * (W - .2), .16 + v * (H - .3), -L / 2 + .03 + (.036 if (u * 9) % 1 > .5 else 0)), 72, 1, MATTE); k.box((W - .1, .12, L - .1), (0, .02, 0), BLACK, 0)
    for x in (W / 2 - .06,): [k.box((.12, H - .2, .12), (x, .1, z), MATTE, .01, twins=TWO) for z in (-L / 2 + .06, L / 2 - .06)]; k.box((.1, .16, L - .2), (x, .03, 0), MATTE, .01, twins=TWO).box((.08, .1, L - .2), (x + .01, H - .12, 0), MATTE, .01, twins=TWO)
    for z in (-L / 2 + .05, L / 2 - .05): k.box((W - .2, .14, .1), (0, .04, z), MATTE, .01).box((W - .2, .12, .1), (0, H - .13, z), MATTE, .01); [k.box((.18, .12, .18), (W / 2 - .085, y, z * (1 - .012)), STEEL, .012, twins=TWO) for y in (0, H - .12)]
    for s in (-1, 1):
        k.box((W / 2 - .13, H - .34, .04), (s * (W / 4 - .055), .18, L / 2 - .05), MATTE, .008); [k.box((W / 2 - .3, .035, .02), (s * (W / 4 - .055), .42 + i * .42, L / 2 - .025), MATTE, .006) for i in range(5)]
        for x in (.28, .82): k.rod((s * x, .12, L / 2 + .005), (s * x, H - .1, L / 2 + .005), .018, ALU, 8); [k.box((.09, .05, .05), (s * x, y, L / 2), STEEL, .006) for y in (.25, 1.2, 2.2)]; k.box((.3, .035, .02), (s * (x - .1), 1.12, L / 2 + .03), ALU, .006)
    k.box((.5, .34, .004), (.62, 1.9, L / 2 - .026), WHITE, 0).box((.38, .03, .004), (.62, 2.14, L / 2 - .023), BLACK, 0).box((.38, .03, .004), (.62, 2.06, L / 2 - .023), BLACK, 0).box((.26, .03, .004), (.62, 1.98, L / 2 - .023), BLACK, 0); return k
def cart():
    """Charrette à bras à deux roues de bois cerclées."""
    k = Kit(1.); W = 1.1; [k.box((.14, .035, 1.9), (-.49 + i * .163, .56, 0), WOOD, .006) for i in range(7)]; [k.box((.03, .13, 1.9), (W / 2 + .02, .62 + i * .15, 0), WOOD, .006, twins=TWO) for i in range(3)]; [k.box((.05, .56, .06), (W / 2 - .01, .52, z), WOOD_DARK, .006, twins=TWO) for z in (-.85, 0, .85)]
    [k.box((W, .13, .03), (0, .62 + i * .15, -.95), WOOD, .006) for i in range(3)]; k.rod((.42, .53, -.9), (.36, .66, 2.25), .032, WOOD, 8, .024, twins=TWO).rod((-.36, .66, 2.2), (.36, .66, 2.2), .02, WOOD, 8).rod((-.74, .46, -.1), (.74, .46, -.1), .035, STEEL, 10); k.box((W, .09, .09), (0, .47, -.1), WOOD_DARK, .01)
    q, at = .45, (.68, .46, -.1); k.lathe([(q - .06, -.03), (q, -.03), (q, .03), (q - .06, .03), (q - .06, -.03)], at, WOOD, 32, (0, 0, -PI / 2), 0, TWO, cap=False).lathe([(q, -.032), (q + .01, -.032), (q + .01, .032), (q, .032)], at, STEEL, 32, (0, 0, -PI / 2), 0, TWO, cap=False).lathe([(0, -.09), (.05, -.09), (.075, -.03), (.075, .03), (.05, .09), (0, .09)], at, WOOD_DARK, 16, (0, 0, -PI / 2), 0, TWO)
    for i in range(10): a = 2 * PI * i / 10; k.rod(at, (at[0], at[1] + math.cos(a) * (q - .05), at[2] + math.sin(a) * (q - .05)), .022, WOOD, 6, .016, 0, TWO)
    k.rock((.8, .3, 1.3), (0, .58, -.1), m((.33, .22, .07), .95, 0, 260, .9), 3, .3, 3, .1); return k


PROPS = {'car': car, 'taxi': taxi, 'wreck-car': wreck, 'van': van, 'truck': truck, 'bus': bus, 'school-bus': school, 'fire-truck': fire, 'motorbike': moto, 'bike': cycle, 'snowmobile': quad_track, 'tractor': tractor, 'forklift': forklift, 'boat': boat, 'canoe': canoe, 'container': container, 'cart': cart}
