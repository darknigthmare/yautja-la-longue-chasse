"""Panneaux routiers français : cédez-le-passage, priorité à droite, limites 20, 30, 50. Face tournée vers +z."""
from forms import *
SHEET, SCARLET, INK = m((.74, .73, .7), .42, .05, 60, .02), m((.5, .012, .015), .4, .05, 60, .02), m((.012, .012, .014), .45, 0, 60, .02)

def mast(k, top):
    k.rod((0, 0, 0), (0, top, 0), .03, ALU, 14).lathe([(.031, 0), (.031, .01), (0, .02)], (0, top, 0), PLASTIC, 14, bevel=0).lathe([(.09, 0), (.085, .02), (.034, .035)], mat=CONCRETE, n=16, cap=False); return k
def disc(k, y, points, turn=0.):
    """Tôle à bord tombé, revers gris, deux brides."""
    for scale, z, mat, thick in ((1., .046, ALU, .012), (.985, .0535, SCARLET, .003), (.8 if len(points) > 8 else .66, .0565, SHEET, .003)): k.plate([(x * scale, y_ * scale) for x, y_ in points], thick, mat, (0, y, z), plane='xy', bevel=0)
    [k.box((.1, .035, .05), (0, y + s, .012), STEEL, .006) for s in (-.17, .17)]; return k
def triangle(up, r=.52):
    out = []; base = PI / 2 if up else -PI / 2
    for i in range(3):
        c = base + 2 * PI * i / 3
        for j in range(6): a = c - PI / 3 + 2 * PI / 3 * j / 5; out.append((math.cos(c) * (r - .06) + math.cos(a) * .06, math.sin(c) * (r - .06) + math.sin(a) * .06))
    return out
def give_way(): k = mast(Kit(1.4), 2.75); return disc(k, 2.42, triangle(False))
def right_first():
    k = mast(Kit(1.4), 2.75); disc(k, 2.2, triangle(True))
    for s in (-1, 1): k.plate([(-.026, -.17), (.026, -.17), (.026, .17), (-.026, .17)], .003, INK, (0, 2.17, .0595 + s * .0003), (0, 0, s * .66), bevel=0, plane='xy')
    return k
def limit(speed):
    def make(): k = mast(Kit(1.4), 2.62); disc(k, 2.3, [(math.cos(2 * PI * i / 40) * .325, math.sin(2 * PI * i / 40) * .325) for i in range(40)]); return letters(str(speed), .23, INK, (0, 2.3, .06), k, .003, wide=.92)
    return make

PROPS = {'road-give-way': give_way, 'road-right-first': right_first, **{f'road-limit-{n}': limit(n) for n in (20, 30, 50)}}
