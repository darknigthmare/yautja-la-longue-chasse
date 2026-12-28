"""The sea and the rivers: fish, sharks, whales, seals, octopus, squid, jellyfish, lobster and ray. Bodies float: their middle is above y = 0."""
from birds import *


def fin(b, root, tip, back, tag="fin", bone="root", thick=.01, both=True, bow=.12, rows=6, cols=5, notch=0.0):
    """A fin from its root line (front, rear) to its tip line (front, rear); the trailing edge can be notched."""
    A, B = V(*root[0]), V(*root[1]); C, D = V(*tip), V(*back); grid = []
    for i in range(rows):
        u = i / (rows - 1); f = A + (C - A) * u; r = B + (D - B) * u; mid = (A - B) * 0; f = f + (A - B) * bow * math.sin(math.pi * u) * .6; r = r + (A - B) * notch * math.sin(math.pi * u); grid.append([f + (r - f) * w for w in np.linspace(0, 1, cols)])
    return b.sheet(grid, tag, bone, thick, both=both)


def swimmer(name, L, table, power=2.0, voxel=None, y=None, sway=.42, k=None, tags=None):
    """table: rings (share of the length from the tail, centre height, half width, up, down), all in shares of the length."""
    b = Beast(name, voxel or L * .011); b.floor = False; y0 = y if y is not None else max(r[4] for r in table) * L * 1.05; z = lambda t: (t - .5) * L; rings = [(0, y0 + r[1] * L, z(r[0]), r[2] * L, r[3] * L, r[4] * L) for r in table]
    b.bone("tail", (0, y0, z(sway))); b.bone("tail1", (0, y0, z(sway * .42)), "tail"); b.bone("head", (0, y0, z(.76))); parts = [("tail1", 0, sway * .42), ("tail", sway * .42, sway), ("root", sway, .76), ("head", .76, 1)]; dense = smooth_nodes(rings, 5)
    for bone, lo, hi in parts:
        own = [tuple(q) for q in dense if z(lo) - L * .015 <= q[2] <= z(hi) + L * .015]
        if len(own) > 1: b.loft(own, "body", bone, L * .002, steps=1, power=power)
    b.marks.update(z=z, y=y0, L=L); b.hair = dict(length=0); return b


def wet(b, paint): b.paint = lambda s: np.clip(np.where(s.is_("eye")[:, None], step(.62, .55, np.linalg.norm((s.p - b.marks["eye"][0]) / b.marks["eye"][1] - V(.9, .1, .2), axis=1))[:, None] * V(-.55, -.5, -.3) + V(.62, .56, .36) if b.marks.get("ring") else V(.02, .02, .022), paint(s)), 0, 1); return b


def fish(name):
    """Bony fish: one maker, each species by its measures."""
    #        length  half height  half width  snout  dorsal(shares)  fork  back      flank     belly      pattern
    K = dict(thon=(2.2, .135, .095, .30, 1.0, "#1f2c44", "#8f9aa4", "#d9dcdc"), morue=(.9, .105, .080, .45, .10, "#6f6a48", "#8f8862", "#ddd8c6"), saumon=(.8, .110, .062, .35, .30, "#4a5a62", "#b3bbbd", "#e6e4de"), truite=(.45, .115, .062, .40, .12, "#5e6438", "#a98f52", "#e3d9b8"), hareng=(.3, .105, .045, .35, .75, "#2f4a5e", "#b9c4ca", "#eceeec"), sardine=(.2, .090, .048, .35, .70, "#2f4f66", "#a9b9c4", "#e9ecec"),
             mulet=(.5, .098, .070, .50, .55, "#5d6664", "#a2a7a0", "#dfe0d8"), **{"poisson-perroquet": (.5, .165, .070, .45, .25, "#1f8f92", "#36b3a4", "#7ad0b4")}, merou=(1.2, .165, .110, .50, -.10, "#5b4a38", "#7a6650", "#a6947a"), piranha=(.3, .215, .060, .60, .30, "#4a5258", "#8a9298", "#c2402c"), barracuda=(1.4, .062, .048, .15, .75, "#4b565c", "#b4bec2", "#e8eae8"))
    L, H, W, blunt, fork, back, flank, belly = K[name]; h = lambda a, d=None: (a, d or a); mouth = .5 + 0
    nose = .16 + .5 * blunt; b = swimmer(name, L, [(.10, 0, W * .16, H * .17, H * .17), (.20, 0, W * .34, H * .32, H * .32), (.36, 0, W * .74, H * .74, H * .74), (.56, 0, W, H, H), (.72, 0, W * .98, H * .92, H * .92), (.86, -.01 * blunt, W * .78, H * (.52 + .22 * blunt), H * (.55 + .20 * blunt)), (.95, -.02 * blunt, W * .46, H * nose, H * nose), (.985, -.02 * blunt, W * .26, H * nose * .55, H * nose * .55)], voxel=L * .0092, sway=.40)
    y, z = b.marks["y"], b.marks["z"]; th = L * .006; er = L * dict(thon=.013, barracuda=.013, merou=.016, piranha=.026).get(name, .019); ez = .885 if name != "barracuda" else .84
    e = b.settle(b.settle(V(W * L * .72, y + H * L * .22, z(ez))[None]))[0]; eyes(b, e - V(er * .35, 0, 0), er); b.marks.update(eye=(e - V(er * .35, 0, 0), er), ring=True)
    # Tail fin, two lobes, with rays.
    t = .22 if name not in ("merou", "morue", "truite") else .15
    for s in (1, -1):
        rows = []
        for i in range(6):
            u = i / 5; lead = V(0, y + s * u * (H * L * (1.09 if fork > .4 else .86) + L * .02), z(.115) - (.03 + t * u * (.62 + .30 * max(0, fork))) * L); trail = V(0, y + (lead[1] - y) * .96, z(.115) - (.055 + t * (.42 if fork > .4 else .82) * (1 - .55 * max(0, fork) * (1 - u)) + t * .55 * u * max(.1, fork)) * L); rows.append([lead + (trail - lead) * w for w in (0, .33, .66, 1)])
        b.sheet(rows, "fin", "tail1", th * .8, both=False)
    top = lambda f: y + float(np.interp(f, [.1, .2, .36, .56, .72, .86], [H * .17, H * .32, H * .74, H, H * .92, H * .66])) * L * .93; low = lambda f: 2 * y - top(f)
    def ridge(a, z1, tall, lean=.06, up=True, spiny=False, tag="fin", bone="root"):
        rows = []
        for i in range(9): f = z1 + (a - z1) * i / 8; g = math.sin(min(1, .12 + i / 8 * .95) * math.pi) ** .6 * (1 - .45 * i / 8); base = top(f) if up else low(f); tip = tall * L * g * (1 + (.12 * (i % 2) if spiny else 0)); rows.append([(0, base - (L * .01 if up else -L * .01) + (tip if up else -tip) * w, z(f) - lean * L * w * (1 + i / 8 * .4)) for w in (0, .5, 1)])
        b.sheet(rows, tag, bone, th, both=False)
    if name == "thon":
        ridge(.52, .70, .055, spiny=True); ridge(.40, .50, .095, .10); ridge(.38, .47, .090, .10, up=False)
        for i in range(8): f = .37 - i * .028; [b.sheet([[(0, (top(f) if q > 0 else low(f)) - q * L * .004 + q * L * .012 * w, z(f) - L * .014 * w - L * .010 * v) for w in (0, 1)] for v in (0, 1)], "finlet", "tail", th * .7, both=False) for q in (1, -1)]
    elif name == "morue": ridge(.64, .76, .075); ridge(.42, .61, .055); ridge(.24, .40, .045); ridge(.40, .58, .045, up=False); ridge(.23, .38, .038, up=False)
    elif name in ("saumon", "truite"): ridge(.46, .62, .080); ridge(.25, .30, .028, bone="tail"); ridge(.28, .39, .055, up=False)
    elif name == "barracuda": ridge(.58, .66, .060, spiny=True); ridge(.26, .34, .060, bone="tail"); ridge(.26, .34, .055, up=False, bone="tail")
    elif name == "piranha": ridge(.40, .66, .11); ridge(.22, .30, .035, bone="tail"); ridge(.20, .48, .075, up=False)
    elif name in ("merou", "poisson-perroquet"): ridge(.26, .74, .070, .05, spiny=True); ridge(.24, .42, .065, .05, up=False)
    else: ridge(.46, .60, .070); ridge(.26, .38, .035, up=False)
    side = b.settle(b.settle(V(W * L * .95, y - H * L * .22, z(.735))[None]))[0]; reach = L * (.17 if name != "thon" else .15); fin(b, [side + V(-th, H * L * .13, 0), side + V(-th, -H * L * .16, 0)], side + V(reach * .42, -H * L * .10, -reach), side + V(reach * .30, -H * L * .42, -reach * .72), thick=th * .8, bone="finL", bow=0); b.bone("finL", side); b.bone("finR", side * V(-1, 1, 1))
    bl = V(W * L * .42, low(.62) + H * L * .06, z(.62)); fin(b, [bl, bl - V(0, 0, L * .05)], bl + V(W * L * .3, -H * L * .55, -L * .06), bl + V(W * L * .2, -H * L * .35, -L * .10), thick=th * .8, bow=0)
    if name in ("morue",): b.tube([(0, y - H * L * .22, z(.945), L * .006), (0, y - H * L * .72, z(.935), L * .002)], "fin", "head", both=False, sides=5)
    if name == "piranha": [b.tube([(W * L * (.12 + .09 * i), y - H * L * .20, z(.965) - i * L * .010, L * .0065), (W * L * (.12 + .09 * i), y - H * L * .11, z(.968) - i * L * .010, L * .0008)], "tooth", "head", sides=3, steps=1) for i in range(5)]
    def paint(s):
        p = s.p; v = (p[:, 1] - y) / (H * L); c = mix(np.tile(rgb(flank), (len(p), 1)), rgb(back), step(.10, .62, v + .15 * (noise(p, L * .06, 3) - .5))); c = mix(c, rgb(belly), step(-.12, -.62, v)); f = p[:, 2] / L + .5; size = L * dict(poisson=.02).get(name[:7], .015 if name not in ("sardine", "hareng") else .024)
        # Scales in staggered rows.
        a, d = p[:, 2] / size, p[:, 1] / size; row = np.floor(d * 1.25); q = (a + .5 * (row % 2)) % 1; w = (d * 1.25) % 1; edge = np.abs(np.hypot(q - .5, (w - .5) * .8) - .42); scaled = s.is_("body") * step(.86, .82, f); c = c * (1 - .22 * step(.10, .02, edge) * scaled + .10 * step(.45, .1, np.hypot(q - .4, w - .6)) * scaled)[:, None]
        gill = np.abs(f - .800 - .035 * np.cos(np.clip(v, -1, 1) * 1.7)); c = mix(c, c * .35, step(.0035, .0012, gill) * step(1.0, .8, np.abs(v)) * s.is_("body")); lip = np.abs(v + .10 + (1 - f) * 1.4 * (.5 + blunt) - .12) * H; c = mix(c, c * .22, step(.006, .002, lip) * step(.925 if name not in ("barracuda", "piranha") else .89, .94, f) * s.is_("body"))
        ray = .5 + .5 * np.sin((p[:, 1] * .8 + p[:, 2] * 1.3 + p[:, 0]) / (L * .0022)); c = np.where(s.is_("fin", "finlet")[:, None], (rgb(back) * .55 + rgb(flank) * .4)[None] * (.75 + .4 * ray)[:, None], c)
        near, _, who = cells(p, L * .03, 9)
        if name == "thon": c = np.where(s.is_("finlet")[:, None], rgb("#d9b02a"), c)
        if name == "morue": c = mix(c, rgb("#4f4a2e"), step(.34, .26, near) * step(-.3, .1, v) * .7 * s.is_("body")); c = mix(c, rgb("#e3dfcc"), step(.035, .015, np.abs(v - .12 - .18 * step(.55, .75, f))) * step(.80, .78, f) * s.is_("body"))
        if name == "saumon": c = mix(c, rgb("#23292c"), step(.17, .13, near) * step(.15, .35, v) * s.is_("body")); c = mix(c, rgb("#c46a55"), step(.6, .1, np.abs(v)) * .25 * s.is_("body"))
        if name == "truite": c = mix(c, rgb("#1f1b14"), step(.24, .19, near) * step(-.05, .2, v) * (who < .7) * s.is_("body", "fin")); c = mix(c, rgb("#c8402a"), step(.20, .16, near) * step(.4, .2, np.abs(v)) * (who >= .7) * s.is_("body"))
        if name in ("hareng", "sardine"): c = mix(c, V(1, 1, 1), .25 * noise(p * V(1, 3, 1), L * .03, 2) * step(.2, -.1, v)); c = mix(c, rgb("#26394a"), step(.007, .004, np.abs(((f * 14) % 1) - .5) / 14 + np.abs(v - .20) * .05) * step(.45, .5, f) * step(.78, .75, f) * (name == "sardine") * s.is_("body"))
        if name == "mulet": c = mix(c, c * .62, step(.5, .9, np.sin(v * 16)) * step(-.2, .1, v) * s.is_("body") * step(.84, .8, f) * .7)
        if name == "poisson-perroquet": c = mix(c, rgb("#e0668a"), step(.35, .6, np.sin(q * 6.28) * .5 + .5) * scaled * .45); c = mix(c, rgb("#e0668a"), step(.02, .008, np.abs(v + .05 - (f - .9) * 3) * .1) * step(.84, .87, f)); c = mix(c, rgb("#e8d9b0"), step(.972, .98, f)); c = mix(c, rgb("#e0668a"), s.is_("fin") * step(.4, .7, ray) * .5)
        if name == "merou": c = mix(c, rgb("#30271e"), step(.56, .66, fbm(p, L * .14, 5, 3)) * .75); c = mix(c, rgb("#c9b796"), step(.18, .12, near) * .5)
        if name == "barracuda": c = mix(c, rgb("#2f383d"), step(.6, .9, np.sin(f * 118)) * step(.05, .3, v) * s.is_("body") * step(.8, .76, f) * .8); c = mix(c, rgb("#22282b"), step(.20, .14, near) * step(-.1, -.3, v) * step(.45, .4, f) * s.is_("body"))
        if name == "piranha": c = mix(c, rgb("#dfe4e6"), step(.17, .10, near) * .6 * s.is_("body")); c = np.where(s.is_("tooth")[:, None], rgb("#efeadc"), c)
        return c
    b.relief = lambda s: np.zeros(len(s.p), np.float32); return wet(b, paint)


def shark(name):
    L = 3.4 if name == "requin-marteau" else 4.2; tiger = name == "requin-tigre"; W, H = (.066, .074) if not tiger else (.082, .086)
    b = swimmer(name, L, [(.17, .010, W * .20, H * .26, H * .20), (.25, .006, W * .30, H * .34, H * .32), (.40, 0, W * .72, H * .72, H * .72), (.58, 0, W, H, H), (.72, 0, W * .98, H * .92, H * .92), (.86, .004, W * (.86 if tiger else .60), H * .62, H * .62), (.95, .004, W * (.70 if tiger else .42), H * .36, H * .36), (.99, .004, W * (.48 if tiger else .30), H * .18, H * .18)], sway=.44); y, z = b.marks["y"], b.marks["z"]; th = L * .008
    if not tiger:
        b.loft([(0, y + .004 * L, z(.955), .035 * L, .020 * L, .020 * L), (.055 * L, y + .004 * L, z(.962), .030 * L, .015 * L, .015 * L), (.105 * L, y + .003 * L, z(.950), .028 * L, .014 * L, .014 * L), (.128 * L, y + .003 * L, z(.935), .020 * L, .012 * L, .012 * L)], "body", "head", .02 * L); eye = V(.146 * L, y + .003 * L, z(.945))
    else: eye = b.settle(b.settle(V(W * L * .8, y + .018 * L, z(.905))[None]))[0] - V(.004 * L, 0, 0)
    eyes(b, eye, .0075 * L); b.marks["eye"] = (eye, .0075 * L)
    stem = [(0, y + .008 * L, z(.19), .012 * L, .022 * L, .018 * L), (0, y + .045 * L, z(.12), .008 * L, .022 * L, .020 * L), (0, y + .13 * L, z(.03), .004 * L, .012 * L, .012 * L), (0, y + .18 * L, z(-.02), .002 * L, .005 * L, .005 * L)]; b.loft(stem, "body", "tail1", .02 * L)
    b.sheet([[(0, y + (.010 + .172 * u) * L, z(.165 - .19 * u) + L * .010 * (1 - w) - L * w * (.055 * (1 - u) ** .7 + .012)) for w in (0, .5, 1)] for u in np.linspace(0, 1, 7)], "fin", "tail1", th, both=False); b.sheet([[(0, y - (.008 + .072 * u) * L, z(.16 - .055 * u) - L * w * .050 * (1 - u * .8)) for w in (0, .5, 1)] for u in np.linspace(0, 1, 5)], "fin", "tail1", th, both=False)
    def dorsal(f, tall, wide, up=True, bone="root", lean=.55):
        base = y + (1 if up else -1) * float(np.interp(f, [.17, .25, .40, .58, .72], [H * .24, H * .34, H * .72, H, H * .92])) * L * .90; b.sheet([[(0, base + (1 if up else -1) * tall * L * u, z(f) + L * (wide * .5 * (1 - u * .55) - tall * lean * u) - L * w * wide * (1 - u) ** .75 - L * .006 * w) for w in (0, .33, .66, 1)] for u in np.linspace(0, 1, 7)], "fin", bone, th, both=False)
    dorsal(.62, .125 if not tiger else .095, .105); dorsal(.33, .026, .040, bone="tail"); dorsal(.32, .030, .040, False, "tail"); s = b.settle(b.settle(V(W * L * .8, y - H * L * .55, z(.705))[None]))[0]; b.bone("finL", s); b.bone("finR", s * V(-1, 1, 1))
    fin(b, [s + V(-.01 * L, 0, .035 * L), s + V(-.01 * L, 0, -.045 * L)], s + V(.150 * L, -.050 * L, -.075 * L), s + V(.140 * L, -.050 * L, -.090 * L), bone="finL", thick=th, bow=.10, notch=.25); q = V(W * L * .45, y - H * L * .80, z(.42)); fin(b, [q, q - V(0, 0, .05 * L)], q + V(.035 * L, -.030 * L, -.045 * L), q + V(.02 * L, -.026 * L, -.065 * L), thick=th * .8, bone="root", bow=0)
    def paint(s):
        p = s.p; v = (p[:, 1] - y) / (H * L); f = p[:, 2] / L + .5; top = rgb("#6d7a80") if not tiger else rgb("#66706c"); c = mix(np.tile(rgb("#e4e3dc"), (len(p), 1)), top * 1.0, step(-.42, -.05, v + .25 * (fbm(p, L * .05, 3) - .5))); c = np.where((s.is_("fin") & (s.n[:, 1] > -.3))[:, None], top * .92, c); c = c * (.88 + .24 * fbm(p, L * .02, 7))[:, None]
        for i in range(5): c = mix(c, c * .22, step(.0032, .0012, np.abs(f - .775 + i * .0125 - .012 * v)) * step(.62, .45, np.abs(v + .08)) * s.is_("body"))
        if tiger: c = mix(c, rgb("#3c4642"), step(.35, .75, np.sin(f * 78 + 2.2 * noise(p, L * .05, 4))) * step(-.25, .15, v) * step(.80, .74, f) * .62 * s.is_("body", "fin"))
        under = step(-.1, -.5, s.n[:, 1]) * s.is_("body"); mouth = np.abs(f - (.905 if not tiger else .925) + 9 * (p[:, 0] / L) ** 2 * (1 if tiger else 2)); return mix(c, V(.10, .05, .05), step(.006, .002, mouth) * step(.050, .042, p[:, 0] / L) * under)
    return wet(b, paint)


def whale(name):
    """Whales, dolphins and the manatee: tail flukes lie flat."""
    if name == "baleine-a-bosse": L, t = 14, [(.09, 0, .014, .018, .018), (.20, 0, .030, .042, .036), (.38, 0, .068, .076, .076), (.58, -.004, .096, .086, .104), (.72, -.006, .100, .078, .116), (.86, -.010, .082, .052, .096), (.95, -.006, .056, .030, .062), (.99, -.002, .034, .016, .032)]
    elif name == "orque": L, t = 7, [(.09, 0, .014, .020, .020), (.20, 0, .032, .050, .042), (.40, 0, .082, .096, .092), (.60, 0, .104, .110, .110), (.76, 0, .096, .096, .100), (.90, -.004, .068, .064, .070), (.97, -.010, .040, .036, .042)]
    elif name == "beluga": L, t = 4.2, [(.09, 0, .016, .022, .022), (.20, 0, .038, .052, .046), (.40, 0, .092, .098, .098), (.60, 0, .108, .108, .112), (.75, 0, .090, .086, .092), (.85, .006, .062, .064, .066), (.93, .014, .056, .060, .058), (.965, .014, .040, .042, .046)]
    elif name == "narval": L, t = 4.5, [(.09, 0, .015, .020, .020), (.20, 0, .036, .050, .044), (.40, 0, .088, .094, .094), (.62, 0, .102, .102, .106), (.78, 0, .086, .082, .088), (.90, .004, .066, .066, .068), (.96, .006, .048, .050, .050)]
    elif name == "dauphin": L, t = 2.5, [(.08, 0, .012, .018, .018), (.20, 0, .030, .050, .042), (.40, 0, .074, .088, .084), (.60, 0, .086, .096, .094), (.74, 0, .078, .080, .084), (.85, -.004, .058, .060, .060), (.905, -.014, .036, .034, .036), (.95, -.026, .018, .013, .015), (.99, -.028, .012, .009, .010)]
    else: L, t = 3, [(.13, 0, .050, .030, .028), (.26, 0, .080, .066, .060), (.44, 0, .138, .122, .130), (.62, 0, .140, .122, .134), (.76, -.004, .104, .092, .100), (.86, -.014, .070, .062, .066), (.93, -.030, .056, .046, .056), (.975, -.040, .046, .034, .046)]
    b = swimmer(name, L, t, voxel=L * (.0098 if name != "dauphin" else .009), k=L * .04, power=2.0); y, z = b.marks["y"], b.marks["z"]; th = L * .009; at = lambda x, v, f: b.settle(b.settle(b.settle(V(x * L, y + v * L, z(f))[None])))[0]
    e = at(*dict(orque=(.08, .002, .885), **{"baleine-a-bosse": (.09, -.030, .845)}, beluga=(.06, .002, .885), narval=(.07, .0, .895), dauphin=(.06, .000, .855), lamantin=(.07, .002, .885))[name]); r = L * dict(orque=.0055, dauphin=.0085, beluga=.0075, narval=.0075, lamantin=.0065).get(name, .0045); eyes(b, e - V(r * .4, 0, 0), r); b.marks["eye"] = (e - V(r * .4, 0, 0), r)
    if name == "lamantin": b.bone("fluke", (0, y, z(.14)), "tail1"); b.sheet([[(.125 * L * math.sin(math.pi * (.16 + .66 * u)) ** .8 * w, y, z(.17) - .20 * L * u - .012 * L * (1 - w * w) * u) for w in np.linspace(-1, 1, 7)] for u in np.linspace(0, 1, 8)], "fin", "tail1", th * 1.8, both=False)
    else:
        half = dict(orque=.135, dauphin=.125, beluga=.115, narval=.115).get(name, .155); b.sheet([[(half * L * u, y + .004 * L * u, z(.115) - L * (.085 * u ** 1.25 - .0 + w * (.075 * (1 - u) ** .8 * (.72 + .7 * min(1, u * 2.4)) + .006))) for w in (0, .33, .66, 1)] for u in np.linspace(0, 1, 9)], "fluke", "tail1", th, both=True)
    s = at(*dict(orque=(.10, -.055, .755), **{"baleine-a-bosse": (.10, -.060, .735)}, beluga=(.095, -.055, .745), narval=(.095, -.055, .77), dauphin=(.075, -.050, .735), lamantin=(.12, -.075, .755))[name]) - V(.012 * L, 0, 0); b.bone("finL", s); b.bone("finR", s * V(-1, 1, 1)); far, wide = dict(orque=(.155, .085), beluga=(.095, .062), narval=(.085, .050), dauphin=(.135, .055), lamantin=(.130, .055)).get(name, (.30, .062))
    b.sheet([[s + V(far * L * u * .82, -far * L * u * .42, -far * L * .60 * u ** 1.3) + V(0, 0, (.5 - w) * wide * L * (.80 + .45 * math.sin(math.pi * min(1, u * 1.1))) * (1 - max(0, u - .62) ** 2 * 5.4) + (.006 * L * (i % 2) * (w == 0) if name == "baleine-a-bosse" else 0)) for w in (0, .33, .66, 1)] for i, u in enumerate(np.linspace(0, 1, 11))], "flipper", "finL", th * 1.3)
    ups = dict(orque=(.60, .165, .085, .35), dauphin=(.55, .088, .100, .75)).get(name, (.36, .024, .06, .9) if name == "baleine-a-bosse" else None)
    if ups: f, tall, w0, lean = ups; base = y + float(np.interp(f, [q[0] for q in t], [q[3] for q in t])) * L * .93; b.sheet([[(0, base + tall * L * u, z(f) + L * (w0 * .5 - tall * lean * u ** 1.3) - L * w * (w0 * (1 - u) ** .8 + .004)) for w in (0, .33, .66, 1)] for u in np.linspace(0, 1, 8)], "fluke", "root", th * 1.2, both=False)
    if name == "narval": b.tube([(.0, y + .004 * L, z(.955), .0085 * L), (.0, y + .010 * L, z(1.02), .0085 * L), (.0, y + .035 * L, z(1.25), .006 * L), (.0, y + .058 * L, z(1.47), .0012 * L)], "tusk", "head", sides=9, both=False)
    if name == "baleine-a-bosse":
        rng = np.random.default_rng(2)
        for i in range(26): f, a = rng.uniform(.87, .985), rng.uniform(.0, 1.25); w = float(np.interp(f, [q[0] for q in t], [q[2] for q in t])); q = at(w * math.cos(a * .9), float(np.interp(f, [q[0] for q in t], [q[3] for q in t])) * math.sin(a), f); b.loft([(*q, .0045 * L, .0035 * L, .0035 * L), (*(q + V(0, .0005 * L, .0005 * L)), .0040 * L, .0035 * L, .0035 * L)], "body", "head", .004 * L)
    def paint(s):
        p = s.p; f = p[:, 2] / L + .5; v = (p[:, 1] - y) / L; n = s.n; low = noise(p, L * .05, 3); soft = fbm(p, L * .03, 9); scar = step(.03, .01, np.abs(noise(p * V(1, .25, 1), L * .025, 12) - .5))
        if name == "baleine-a-bosse":
            c = np.tile(rgb("#2c3338"), (len(p), 1)) * (.75 + .5 * soft)[:, None]; pleat = step(.0, -.35, n[:, 1]) * step(.52, .58, f) * s.is_("body"); c = mix(c, rgb("#cfd0ca"), pleat * step(.42, .62, low) * .8); c = mix(c, c * .35, pleat * step(.45, .95, np.sin(p[:, 0] / (L * .0021)))); c = mix(c, rgb("#d9dad4"), s.is_("flipper") * step(.35, .55, low + .35 * (n[:, 1] < 0))); c = mix(c, rgb("#c9ccc6"), s.is_("fluke") * (n[:, 1] < 0) * step(.45, .6, low)); near, _, w = cells(p, L * .018, 4)
            c = mix(c, rgb("#b8b5a4"), step(.26, .18, near) * (w > .72) * step(.8, .9, f + .3 * s.is_("flipper", "fluke")) * .85); lip = np.abs(v + .012 + .34 * np.clip(.90 - f, 0, .05)); return mix(c, c * .3, step(.0022, .0008, lip) * step(.80, .82, f) * s.is_("body"))
        if name == "orque":
            c = np.tile(rgb("#111317"), (len(p), 1)) * (.8 + .4 * soft)[:, None]; W = rgb("#eceae3"); x = p[:, 0] / L; patch = np.linalg.norm(np.column_stack([(f - .845) / .040, (v - .034) / .0165]), axis=1); c = mix(c, W, step(1.08, .92, patch) * step(.02, .03, x)); under = v + .050 + .022 * np.cos((f - .5) * 9); c = mix(c, W, step(.004, -.004, under) * step(.30, .34, f) * (x < .5) * s.is_("body")); lobe = np.linalg.norm(np.column_stack([(f - .36 - (v + .02) * -.9) / .085, (v + .012) / .022]), axis=1); c = mix(c, W, step(1.05, .92, lobe) * s.is_("body")); c = mix(c, W, step(-.022, -.028, v) * step(.89, .91, f) * s.is_("body"))
            saddle = np.linalg.norm(np.column_stack([(f - .505) / .055, (v - .100) / .030]), axis=1); c = mix(c, rgb("#7d838a"), step(1.05, .7, saddle) * s.is_("body")); return mix(c, W, s.is_("fluke") * (n[:, 1] < -.5) * .9)
        if name == "beluga": c = np.tile(rgb("#e7e9e5"), (len(p), 1)) * (.92 + .12 * soft)[:, None]
        elif name == "narval": c = mix(np.tile(rgb("#cfd1cb"), (len(p), 1)), rgb("#3f474c"), np.clip(step(.42, .60, fbm(p, L * .022, 5, 3) + .30 * v / .1 * .6 + .03), 0, 1) * .9); T = s.is_("tusk"); c = np.where(T[:, None], rgb("#dccfae") * (.72 + .4 * (.5 + .5 * np.sin(p[:, 2] / (L * .0042) + np.arctan2(p[:, 1] - y - (f - .955) * L * .108, p[:, 0]))))[:, None], c)
        elif name == "dauphin": c = mix(mix(np.tile(rgb("#8c979f"), (len(p), 1)), rgb("#45515b"), step(.020, .055, v + .012 * np.sin(f * 9))), rgb("#dfe2e1"), step(-.028, -.060, v)); c = np.where(s.is_("fluke", "flipper")[:, None], rgb("#46525c"), c); c = c * (.93 + .14 * soft)[:, None]
        else: c = np.tile(rgb("#77756f"), (len(p), 1)) * (.72 + .56 * soft)[:, None]; c = mix(c, rgb("#6d7a58"), step(.55, .72, low) * step(0, .6, n[:, 1]) * .5); c = mix(c, rgb("#8d857b"), step(.93, .97, f) * .6); c = mix(c, c * .6, step(.6, .95, np.sin(f * 150 + 3 * low)) * .25 * s.is_("body"))
        lipy = dict(beluga=-.006, narval=-.012, dauphin=-.0265, lamantin=-.052)[name]; lipz = dict(beluga=.915, narval=.915, dauphin=.875, lamantin=.935)[name]; c = mix(c, c * .35, step(.0024, .0009, np.abs(v - lipy - .25 * np.clip(lipz + .03 - f, 0, .03))) * step(lipz, lipz + .01, f) * s.is_("body")); return mix(c, c * .8, scar * .5)
    b.relief = (lambda s: (-.004 * L * .25 * step(.45, .95, np.sin(s.p[:, 0] / (L * .0021))) * step(.0, -.35, s.n[:, 1]) * step(.52, .58, s.p[:, 2] / L + .5) * s.is_("body"))) if name == "baleine-a-bosse" else (wrinkles(.06, .003) if name == "lamantin" else (lambda s: np.zeros(len(s.p), np.float32))); return wet(b, paint)


def seal(name):
    """Seal, sea lion and walrus, ashore: chest raised, flippers on the ground."""
    L = dict(phoque=1.7, otarie=2.2, morse=3.2)[name]; up = dict(phoque=.17, otarie=.40, morse=.34)[name]; fat = dict(phoque=.135, otarie=.115, morse=.165)[name]; b = Beast(name, L * .0105); q = lambda *a: tuple(x * L for x in a); f = fat
    b.loft([q(0, .045, -.46, f * .22, f * .22, f * .22), q(0, f * .52, -.32, f * .55, f * .50, f * .50), q(0, f * .92, -.08, f * 1.0, f * .92, f * .92), q(0, f * 1.02 + up * .16, .13, f * .98, f * .95, f * 1.0), q(0, f * .95 + up * .55, .26, f * .70, f * .70, f * .80)], "body", "root", .05 * L); hy, hz = f * .9 + up, .36 if name != "morse" else .35; hr = dict(phoque=.062, otarie=.050, morse=.066)[name]
    b.bone("neck", q(0, f * .9 + up * .4, .22)); b.bone("head", q(0, hy, hz - .04), "neck"); b.loft([q(0, f * .92 + up * .45, .24, f * .74, f * .72, f * .80), q(0, hy - .04, hz - .035, hr * 1.02, hr * 1.02, hr * 1.10)], "neck", "neck", .05 * L); snout = dict(phoque=.095, otarie=.115, morse=.085)[name]
    skull(b, (hy * L, hz * L), (hr * L, hr * .92 * L, hr * 1.05 * L), ((hy - .022) * L, (hz + snout) * L), hr * (.62 if name != "morse" else .98) * L, hr * (.50 if name != "morse" else .74) * L, L * dict(phoque=.0125, otarie=.0095, morse=.0065)[name], (.60, .16, .82), .025 * L, nose=.62 if name != "morse" else .34)
    if name == "otarie": pointed(b, q(hr * .92, hy + .008, hz - .030), q(hr * 1.28, hy - .002, hz - .062), .020 * L, blunt=.4)
    if name == "morse": P, d, u, lo, mh = b.marks["mouth"]; b.tube([(.030 * L, *(P + d * lo * .82 - u * .030 * L)[1:], .0125 * L), (.034 * L, *(P + d * lo * .82 - u * .10 * L)[1:], .0110 * L), (.030 * L, *(P + d * lo * .66 - u * .20 * L)[1:], .0030 * L)], "tusk", "head", sides=9)
    s = V(*q(f * .72, f * .72 + up * .10, .14)); b.bone("leg2", s); b.bone("leg0", s * V(-1, 1, 1)); wide = dict(phoque=.055, otarie=.075, morse=.080)[name]; long = dict(phoque=.13, otarie=.22, morse=.20)[name]; tip = V(s[0] + long * L * .72, .012 * L, s[2] - .03 * L)
    b.loft([(*s, .035 * L, .05 * L, .05 * L), (*(s + (tip - s) * .5 + V(.01 * L, .01 * L, 0)), .030 * L, .022 * L, .022 * L)], "flipper", "leg2", .035 * L); M = s + (tip - s) * .42; b.sheet([[M + (tip - M) * v + V(0, .014 * L * math.sin(math.pi * v), (.5 - w) * wide * L * (1 + .35 * v) * (1 - .35 * v ** 6)) for w in (0, .25, .5, .75, 1)] for v in np.linspace(0, 1, 6)], "flipper", "leg2", .014 * L)
    b.bone("leg3", q(.03, .04, -.44)); b.bone("leg1", q(-.03, .04, -.44)); b.sheet([[(L * (.020 + .075 * v + (w - .5) * .055 * (.6 + v)), L * (.040 - .026 * v), L * (-.43 - .13 * v + (.012 if j % 2 else 0) * v)) for j, w in enumerate((0, .25, .5, .75, 1))] for v in np.linspace(0, 1, 6)], "flipper", "leg3", .012 * L)
    look = dict(phoque=dict(base="#858a8c", under="#c4c3ba", dark="#26282a", eye="#0c0a09", pattern=rosettes(.050 * L, "#3b3f42", open_=False)), otarie=dict(base="#553c29", under="#6e5038", dark="#1e1511", eye="#140d09"), morse=dict(base="#8a654c", under="#9c7760", dark="#3a2a22", eye="#1f130d", pattern=lambda s, c: np.where(s.is_("tusk")[:, None], rgb("#e6dcc2"), mix(c, rgb("#b98d78"), step(.5, .72, fbm(s.p, .10 * L, 5)) * .5))))[name]
    furred(b, **look, pupil=False); inner = b.paint; b.paint = lambda s: mix(inner(s), rgb(look["dark"]) * 1.2, s.is_("flipper") * (.75 if name != "morse" else .35)); b.hair.update(length=.020 * L, width=.0024 * L, depth=.16 if name != "morse" else .05, bump=.25)
    if name == "morse": b.relief = wrinkles(.035 * L, .0022 * L)
    P, d, u, lo, mh = b.marks["mouth"]; rng = np.random.default_rng(5)
    for i in range(12 if name != "morse" else 22): a, c = rng.uniform(.25, .85), rng.uniform(-.5, .25); w = P + d * lo * rng.uniform(.80, .95) + u * mh * c; w[0] = b.marks["cheek"] * a; b.tube([(*w, L * .0011), (*(w + V(.7, -.35, .35) * L * (.030 if name != "morse" else .022)), L * .0003)], "whisker", "head", sides=3, steps=1)
    fine = b.paint; b.paint = lambda s: np.where(s.is_("whisker")[:, None], rgb("#d9d2c0"), fine(s)); return b


def soft(name):
    """Octopus, squid and jellyfish."""
    if name == "pieuvre":
        L = .9; b = Beast(name, .0072); b.loft([(0, .150, -.17, .055, .055, .055), (0, .165, -.11, .092, .090, .080), (0, .135, -.02, .072, .074, .068), (0, .095, .06, .055, .055, .060)], "body", "root", .03); b.bone("head", (0, .1, .04)); b.loft([(.040, .150, .055, .024, .026, .026), (.044, .152, .065, .020, .022, .022)], "body", "head", .02); eyes(b, (.057, .155, .070), .014); b.marks.update(eye=(V(.057, .155, .070), .014), ring=True)
        for i, (a, r) in enumerate(((.25, .40), (.95, .43), (1.75, .42), (2.6, .38))):
            bone = f"arm{i}L"; b.bone(bone, (math.sin(a) * .04, .06, .05 + math.cos(a) * .03)); b.bone(f"arm{i}R", (-math.sin(a) * .04, .06, .05 + math.cos(a) * .03)); path = []
            for t in np.linspace(0, 1, 8): c = a + .55 * math.sin(t * 3.6 + i) * t; g = .030 * (1 - t) ** .8 + .0035; path.append((math.sin(c) * (.03 + r * t), max(g * .9, .062 * (1 - t) ** 2 + g * .85 + .018 * math.sin(t * 6 + i) * t), .05 + math.cos(c) * (.03 + r * t), g, g, g))
            b.loft(path, "arm", bone, .035, steps=2)
        def paint(s): p = s.p; c = np.tile(rgb("#a24c34"), (len(p), 1)) * (.65 + .7 * fbm(p, .05, 3))[:, None]; c = mix(c, rgb("#d9a184"), step(.55, .75, fbm(p, .03, 8)) * .55); low = step(-.2, -.7, s.n[:, 1]); c = mix(c, rgb("#e3c2ac"), low); near, _, _ = cells(p, .017, 3); return mix(c, rgb("#8a4636"), step(.36, .30, near) * low * s.is_("arm"))
        b.relief = lambda s: .0022 * (fbm(s.p, .018, 5, 3) - .5); b.hair = dict(length=0); return wet(b, paint)
    if name == "calmar":
        L = .6; b = Beast(name, .0050); b.floor = False; y = .06; b.loft([(0, y, -.30, .006, .006, .006), (0, y, -.22, .026, .026, .026), (0, y, -.08, .042, .042, .042), (0, y, .06, .040, .040, .040)], "body", "root", .01); b.bone("head", (0, y, .08)); b.loft([(0, y, .07, .026, .026, .026), (0, y, .115, .031, .028, .028), (0, y, .145, .022, .022, .022)], "body", "head", .012); eyes(b, (.029, y + .004, .112), .0105); b.marks.update(eye=(V(.029, y + .004, .112), .0105), ring=True); b.bone("finL", (.02, y + .01, -.20)); b.bone("finR", (-.02, y + .01, -.20))
        b.sheet([[(.008 + .088 * u, y + .012 * (1 - u), -.295 + (.175 - .085 * abs(u) ** 1.0) * w + .075 * u) for w in np.linspace(0, 1, 5)] for u in np.linspace(0, 1, 6)], "body", "finL", .0035)
        for i, (x, h, r, long) in enumerate(((.005, .014, .0062, .13), (.016, .006, .0064, .14), (.016, -.006, .0066, .15), (.006, -.014, .0062, .14))): b.bone(f"arm{i}L", (x, y + h, .145), "head"); b.bone(f"arm{i}R", (-x, y + h, .145), "head"); b.tube([(x, y + h, .135, r), (x * 1.5, y + h * 1.5, .135 + long * .4, r * .85), (x * 1.2, y + h * 1.9, .135 + long * .8, r * .5), (x * 1.6, y + h * 1.4, .135 + long, r * .12)], "arm", f"arm{i}L", sides=7, steps=3)
        b.tube([(.010, y, .135, .0032), (.022, y - .012, .24, .0028), (.012, y - .008, .32, .0028), (.018, y - .004, .345, .0070), (.017, y - .002, .385, .0008)], "arm", "arm1L", sides=6)
        def paint(s): p = s.p; c = np.tile(rgb("#e0b9b0"), (len(p), 1)); a, _, w = cells(p, .0062, 3); c = mix(c, rgb("#9c3a34"), step(.40, .28, a) * step(-.5, .4, s.n[:, 1]) * (.45 + .55 * w)); return c * (.9 + .2 * noise(p, .05, 2))[:, None]
        b.hair = dict(length=0); return wet(b, paint)
    # The jellyfish pulses: its bell opens and closes on one bone, the tentacles trail on others.
    L = .4; b = Beast(name, .0062); b.floor = False; b.paint = None; y = .34; b.bone("bell", (0, y, 0)); b.bone("trail", (0, y - .02, 0)); bell = []
    for i, a in enumerate(np.linspace(.02, 1, 8)): r = .115 * math.sin(a * math.pi * .56) ** .85; h = y + .085 * math.cos(a * math.pi * .56); bell.append([(r * math.sin(t) * (1 + .03 * (j % 2) * (i > 5)), h - .006 * (j % 2) * (i > 6), r * math.cos(t)) for j, t in enumerate(np.linspace(0, math.pi, 17))])
    b.sheet(bell, "bell", "bell", .006); b.sheet([[(q[0] * .82, q[1] - .012, q[2] * .82) for q in row] for row in bell[:6]], "gut", "bell", .004)
    b.loft([(0, y + .02, 0, .020, .020, .020), (0, y - .05, 0, .012, .012, .012)], "gut", "trail", .01)
    for i in range(4): a = math.pi * (i + .5) / 4; b.sheet([[(math.sin(a) * (.012 + .018 * math.sin(v * 5 + i)) + math.cos(a) * w * .016 * (1 - v * .7), y - .03 - .20 * v, math.cos(a) * (.012 + .018 * math.sin(v * 5 + i)) - math.sin(a) * w * .016 * (1 - v * .7) + .006 * math.sin(v * 14) * w) for w in (-1, 0, 1)] for v in np.linspace(0, 1, 9)], "frill", "trail", .002)
    for i in range(12): a = math.pi * (i + .5) / 12; b.tube([(math.sin(a) * .108, y - .008, math.cos(a) * .108, .0016), (math.sin(a) * .100, y - .11, math.cos(a) * .104 + .008 * math.sin(i * 2), .0013), (math.sin(a) * .092, y - .22, math.cos(a) * .096 - .010 * math.sin(i), .0010), (math.sin(a) * .094, y - .32 + .03 * math.sin(i * 1.7), math.cos(a) * .10, .0004)], "tentacle", "trail", sides=4, steps=3)
    def paint(s): p = s.p; r = np.hypot(p[:, 0], p[:, 2]); a = np.arctan2(p[:, 0], p[:, 2]); c = np.tile(rgb("#cdbbe6"), (len(p), 1)); c = mix(c, rgb("#8a62b8"), step(.4, .95, np.abs(np.cos(a * 8))) * step(.02, .10, r) * s.is_("bell") * .75); c = mix(c, rgb("#e4a6c8"), s.is_("gut", "frill") * .75); return mix(c, rgb("#a07ac4"), s.is_("tentacle") * .6) * (.9 + .2 * noise(p, .02, 3))[:, None]
    b.paint = paint; b.hair = dict(length=0); return b


def lobster():
    b = Beast("homard", .0052); y = .050; b.loft([(0, y, .015, .036, .034, .026), (0, y + .004, .07, .040, .040, .028), (0, y + .004, .125, .028, .030, .022), (0, y + .012, .165, .008, .008, .008)], "shell", "root", .012); b.bone("tail", (0, y, .01)); b.bone("tail1", (0, y, -.08), "tail")
    for i in range(6): z = -.002 - .027 * i; r = .033 - .0028 * i; b.loft([(0, y - .002 * i, z + .012, r, r * .92, r * .55), (0, y - .002 * i, z - .014, r * .90, r * .82, r * .5)], "shell", "tail" if i < 3 else "tail1", .003)
    for i, a in enumerate((0, .55, 1.05)): b.sheet([[(math.sin(a) * (.012 + .062 * v) + math.cos(a) * w * .016 * (.6 + .6 * v), y - .020 - .006 * v, -.160 - math.cos(a) * .060 * v + math.sin(a) * w * .016) for w in (-1, 0, 1)] for v in (0, .5, .9, 1)], "shell", "tail1", .004, both=i > 0)
    b.bone("armL", (.03, y, .11)); b.bone("armR", (-.03, y, .11)); b.loft([(.030, y - .010, .115, .010, .009, .009), (.062, y - .008, .150, .011, .010, .010), (.072, y - .006, .190, .013, .011, .011)], "claw", "armL", .008); b.loft([(.072, y - .006, .195, .016, .013, .013), (.068, y - .004, .235, .031, .018, .018), (.056, y - .004, .275, .020, .013, .013), (.044, y - .004, .310, .004, .004, .004)], "claw", "armL", .006); b.loft([(.092, y - .004, .245, .010, .010, .010), (.082, y - .004, .285, .009, .008, .008), (.058, y - .004, .312, .003, .003, .003)], "claw", "armL", .003)
    for i in range(4): z = .095 - .026 * i; bone = ("leg2", "leg3")[i // 2]; b.tube([(.028, y - .012, z, .0052), (.075, y + .010, z + .010 - .012 * i, .0042), (.112, y - .028, z + .012 - .018 * i, .0032), (.122, .002, z + .012 - .020 * i, .0010)], "limb", bone, sides=6, steps=2)
    b.bone("leg2", (.03, y, .08)); b.bone("leg0", (-.03, y, .08)); b.bone("leg3", (.03, y, .03)); b.bone("leg1", (-.03, y, .03)); b.bone("head", (0, y, .13)); b.tube([(.012, y + .010, .148, .0026), (.05, y + .05, .22, .0018), (.11, y + .055, .20, .0014), (.17, y + .03, .08, .0005)], "limb", "head", sides=5); b.tube([(.006, y + .010, .155, .0014), (.020, y + .04, .215, .0004)], "limb", "head", sides=4); eyes(b, (.013, y + .026, .148), .0052); b.marks["eye"] = (V(.013, y + .026, .148), .0052)
    def paint(s): p = s.p; c = np.tile(rgb("#26304a"), (len(p), 1)) * (.7 + .6 * fbm(p, .02, 3))[:, None]; c = mix(c, rgb("#b0502f"), np.maximum(step(.5, .75, fbm(p, .035, 7)) * .7, step(0, -.6, s.n[:, 1]) * .8)); near, _, _ = cells(p, .006, 5); c = mix(c, rgb("#d9b48a"), step(.22, .14, near) * .5); return mix(c, rgb("#9c3f28"), s.is_("limb") * .7)
    b.relief = lambda s: .0006 * step(.5, .2, cells(s.p, .005, 6)[0]) * s.is_("shell", "claw"); b.hair = dict(length=0); return wet(b, paint)


def ray():
    L = 1.3; b = Beast("raie", .0115); b.floor = False; y = .075; b.loft([(0, y, -.36, .040, .034, .026), (0, y, -.18, .095, .055, .040), (0, y + .005, .08, .115, .066, .046), (0, y, .27, .075, .036, .030), (0, y - .003, .385, .018, .012, .012)], "disc", "root", .05); b.bone("wingL", (.10, y, .02)); b.bone("wingR", (-.10, y, .02)); b.bone("tipL", (.27, y, .0), "wingL"); b.bone("tipR", (-.27, y, .0), "wingR")
    lead = lambda x: .385 - .46 * (x / .46) ** 1.25; trail = lambda x: -.36 + .30 * (x / .46) ** 1.7
    for xs, bone in ((np.linspace(.03, .27, 5), "wingL"), (np.linspace(.27, .46, 5), "tipL")): b.sheet([[(x, y + .012 * math.sin(x * 7) + .002, lead(x) + (trail(x) - lead(x)) * w) for w in np.linspace(0, 1, 7)] for x in xs], "disc", bone, .030 if bone == "wingL" else .016)
    b.bone("head", (0, y, .10)); b.bone("tail", (0, y, -.34)); b.bone("tail1", (0, y, -.60), "tail"); b.tube([(0, y, -.33, .022), (0, y, -.48, .013), (0, y, -.62, .010)], "tail", "tail", both=False); b.tube([(0, y, -.61, .010), (0, y, -.80, .006), (0, y + .005, -1.02, .0015)], "tail", "tail1", both=False); b.tube([(0, y + .012, -.52, .005), (0, y + .020, -.60, .0008)], "sting", "tail", both=False, sides=5); b.loft([(.060, y + .055, .150, .020, .018, .02), (.062, y + .052, .115, .020, .016, .02)], "disc", "root", .02); eyes(b, (.074, y + .066, .152), .0105); b.marks.update(eye=(V(.074, y + .066, .152), .0105), ring=True)
    def paint(s): p = s.p; c = np.tile(rgb("#82704f"), (len(p), 1)) * (.7 + .6 * fbm(p, .16, 3))[:, None]; near, _, w = cells(p * V(1, .3, 1), .055, 5); c = mix(c, rgb("#3f5f86"), step(.30, .24, near) * (w > .45) * .85); c = mix(c, rgb("#4a3d29"), step(.36, .32, near) * step(.28, .32, near) * .5); c = mix(c, rgb("#ece7da"), step(-.1, -.4, s.n[:, 1])); return mix(c, rgb("#d9cfb4"), s.is_("sting") * 1.0)
    b.relief = lambda s: .0008 * (fbm(s.p, .010, 5, 2) - .5); b.hair = dict(length=0); return wet(b, paint)


FISH = ("thon", "morue", "saumon", "truite", "hareng", "sardine", "mulet", "poisson-perroquet", "merou", "piranha", "barracuda")
SPECIES = {k: (lambda k=k: fish(k), {"levels": (1900, 700, 220), "size": 256}) for k in FISH} | {k: (lambda k=k: shark(k), {"levels": (3200, 1000, 320)}) for k in ("requin-marteau", "requin-tigre")} | {k: (lambda k=k: whale(k), {"levels": (3600, 1100, 340), "size": 1024 if k in ("baleine-a-bosse", "orque") else 512}) for k in ("baleine-a-bosse", "orque", "beluga", "narval", "dauphin", "lamantin")} | {k: (lambda k=k: seal(k), {}) for k in ("phoque", "otarie", "morse")} | {k: (lambda k=k: soft(k), {"levels": (3200, 1000, 320), "size": 256}) for k in ("pieuvre", "calmar", "meduse")} | {"homard": (lobster, {"levels": (3200, 1000, 320), "size": 256}), "raie": (ray, {"levels": (1500, 600, 200)})}
for k in ("thon", "merou"): SPECIES[k][1]["size"] = 512
