"""Tramway urbain SPEE. Deux demi-rames, dimensions en mètres. Dessin original sans marque.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/spee_tram.py -- out/tram
node scripts/blender/pack.mjs out/tram/tram.glb public/game/models/decor/tram.glb
"""
import os
import sys

out = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [__file__, '/', out]

from kit import Kit, export, m, RUBBER, BLACK, STEEL, WHITE, PAINT, GLASS, AMBER, ALU, RED, LAMP, PI
from forms import Body, TWO, move, row
from rails import front_patch, bogie

SILK = m((.62, .68, .69), rough=.29, metal=.16, bump=.01)
SLATE = m((.03, .058, .078), rough=.31, metal=.18, bump=.015)
DARK = m((.024, .065, .072), rough=.074, metal=.28, bump=.0)
COPPER = m((.28, .095, .03), rough=.36, metal=.44)


def cab():
    """Avant à pare-brise enveloppant, deux bogies, trois portes doubles et soufflet."""
    k = Kit(.66)
    shell = Body([(-7.49, 1.14, .28, 3.04, 5.), (-7.36, 1.21, .22, 3.15, 8.),
                  (5.45, 1.21, .22, 3.15, 8.), (6.34, 1.198, .22, 3.15, 7.),
                  (7.02, 1.142, .25, 3.10, 5.), (7.41, 1.036, .31, 2.92, 4.),
                  (7.68, .86, .4, 2.23, 3.1), (7.81, .61, .57, 1.31, 3.)])
    shell.build(k, SILK, 58, 52)
    shell.side(k, -7.43, 6.05, .3, .92, PAINT, .006, -.23, 24, 6)
    shell.side(k, -7.43, 6.22, 1.14, 2.86, SLATE, .008, -.09, 35, 10)
    shell.side(k, -7.43, 6.1, 2.89, 3.05, PAINT, .007, 0, 27, 4)
    for z in (-6.77, -4.43, -2.57, -.78, 1.64, 3.41):
        shell.side(k, z, z + 1.56, 1.235, 2.75, DARK, .014, -.1, 9, 8, round=.11)
    for z in (-4.53, .05, 4.5):
        for sign in (-1, 1):
            a = z + .348 * sign
            shell.side(k, a - .337, a + .337, .392, 2.837, PAINT, .027, 0, 4, 8, round=.04)
            shell.side(k, a - .298, a + .298, .64, 2.64, GLASS, .037, 0, 4, 7, round=.065)
            k.box((.023, 1.97, .024), (1.248, .52, a - sign*.332), RUBBER, .002, twins=TWO)
        k.box((.128, .072, 1.42), (1.19, .345, z), ALU, .008, twins=TWO)
        k.box((.018, .029, 1.24), (1.262, .416, z), AMBER, twins=TWO)
        k.rod((1.216, 1.109, z+.78), (1.241, 1.109, z+.78), .047, AMBER, 16, twins=TWO)
    shell.side(k, 5.42, 7.24, 1.065, 2.83, GLASS, .02, -.38, 17, 10, round=.18)
    front_patch(k, shell, 7.81, -1.08, 1.06, 1.09, 2.87, GLASS, .02, nu=22, nv=14, round=.31)
    front_patch(k, shell, 7.81, -.7, .7, 2.49, 2.78, BLACK, .033, nu=16, round=.06)
    for i, size in enumerate((.27, .086, .17, .05, .24, .085, .17)):
        x = -.58 + i*.165
        front_patch(k, shell, 7.81, x, x+size*.46, 2.577, 2.656, AMBER, .042, nu=4)
    front_patch(k, shell, 7.81, -.82, .82, .393, .674, PAINT, .015, round=.094)
    front_patch(k, shell, 7.81, .585, .98, .75, .947, BLACK, .015, round=.079, twins=TWO)
    front_patch(k, shell, 7.81, .667, .961, .80, .90, LAMP, .026, round=.041, twins=TWO)
    front_patch(k, shell, 7.81, .629, .65, .80, .90, RED, .028, twins=TWO)
    k.rod((.14, 1.15, 7.84), (-.34, 1.94, 7.78), .012, BLACK, 8)
    k.rod((-.18, 1.51, 7.837), (-.59, 2.38, 7.63), .016, RUBBER, 8)
    k.box((.85, .15, .12), (0, .455, 7.745), RUBBER, .042, steps=3)
    # Gabarit de 2,42 m. Centres des roues à 0,72 m de part et d'autre de l'axe.
    bogie(k, -5.99, half=.72, axles=(-.77, .77), r=.314, twins=(move(z=9.14),))
    k.box((2.1, .17, 11.6), (0, .139, -.6), STEEL, .064, steps=2)
    for z in (-6.91, -5.285, 2.41, 3.948):
        k.box((.095, .205, .71), (1.167, .27, z), SLATE, .033, steps=2, twins=TWO)
        k.box((.022, .073, .49), (1.213, .354, z), BLACK, .016, twins=TWO)
    for i in range(7):
        k.box((1.91 - .13*(i % 2), 2.55, .058), (0, .451, -7.487-.066*i),
              RUBBER if i%2 else STEEL, .015, steps=2)
    # Cassettes du toit et bouches de refroidissement.
    k.box((2.02, .158, 12.52), (0, 3.046, -.226), STEEL, .055, steps=2)
    k.box((.186, .306, 12.04), (1.024, 3.014, -.301), SILK, .054, steps=2, twins=TWO)
    for z in (-5.191, 2.88):
        k.box((1.63, .262, 2.16), (0, 3.137, z), ALU, .084, steps=3)
        k.lathe([(.28, 0), (.326, .035), (.296, .053), (.16, .046), (.02, .058), (0, .061)],
                (.39, 3.383, z+.484), STEEL, 24, twins=TWO)
        k.box((1.29, .05, .047), (0, 3.381, z-.865), SLATE, twins=row(9, .089, sides=False))
    k.box((1.4, .11, 1.77), (0, 3.188, -.91), RUBBER, .024)
    return k


def collector():
    """Pantographe monobras et deux bandes de contact. Cote de contact de 5,60 m."""
    k = Kit(.82)
    for z in (-.43, .43):
        k.rod((.43, 3.225, z), (.43, 3.554, z), .065, COPPER, 12, twins=TWO)
        for y in (3.315, 3.385, 3.455):
            k.rod((.43, y, z), (.43, y+.027, z), .11, STEEL, 12, twins=TWO)
    k.box((1.09, .074, 1.077), (0, 3.522, 0), STEEL, .021)
    for y, z, w in ((3.62, .33, .38), (4.61, -.73, .24), (5.397, .52, .33)):
        k.rod((-w, y, z), (w, y, z), .061, ALU)
    k.rod((.302, 3.62, .33), (.185, 4.61, -.73), .036, RED, 10, twins=TWO)
    k.rod((.18, 4.61, -.73), (.29, 5.397, .52), .027, STEEL, 10, twins=TWO)
    k.rod((0, 3.62, -.42), (0, 4.61, -.66), .017, ALU, 8)
    k.rod((0, 4.61, -.64), (0, 5.352, .652), .019, ALU, 8)
    k.box((.058, .14, .508), (.28, 5.391, .52), STEEL, .015, twins=TWO)
    for z in (.324, .709):
        k.tube([(-.95, 5.357, z), (-.879, 5.453, z), (-.753, 5.53, z),
                (.753, 5.53, z), (.879, 5.453, z), (.95, 5.357, z)], .023, ALU)
        k.box((1.398, .047, .084), (0, 5.553, z), BLACK, .017)
    return k


export({'tram-cab': cab, 'tram-contact': collector}, 'tram', out, size=1536, samples=16, most=35500)
