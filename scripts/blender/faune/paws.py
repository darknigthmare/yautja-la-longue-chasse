"""Animals on paws: dogs, cats, bears, weasels, rodents, hares and monkeys."""
from quadrupeds import *


def pawed(b, H, xf, zf, zb, t, xb=None, flat=0.0, paw=1.0, k=None, toes=True, upper=1.0, claw=None):
    """Four legs with paws. H: height of the back; t: thickness; flat: 0 walks on its toes, 1 on its whole hind foot."""
    xb = xb or xf; k = k or .06 * H; u = upper; p = .062 * H * t * paw; hock = .27 * (1 - flat) + .09 * flat
    front = dict(hip=(xf, .74 * H, zf), knee=(xf, .30 * H, zf - .02 * H), top=[(xf + .01 * H, .82 * H, zf - .02 * H, .085 * H * t * u, .17 * H * u, .16 * H * u), (xf, .62 * H, zf + .02 * H, .085 * H * t * u, .115 * H * t * u, .13 * H * t * u), (xf, .47 * H, zf - .055 * H, .062 * H * t, .078 * H * t, .075 * H * t), (xf, .31 * H, zf - .02 * H, .050 * H * t, .056 * H * t, .054 * H * t)],
                 low=[(xf, .30 * H, zf - .018 * H, .050 * H * t, .054 * H * t, .053 * H * t), (xf, .19 * H, zf, .046 * H * t, .048 * H * t, .048 * H * t), (xf, .09 * H, zf + .004 * H, .046 * H * t, .046 * H * t, .046 * H * t)],
                 foot=[(xf, .042 * H, zf + .010 * H, p * .92, p * .72, p * .8), (xf, .036 * H, zf + .085 * H * paw, p * 1.02, p * .62, p * .7)], hoof=False, power=2, kf=.02 * H, kl=.03 * H)
    back = dict(hip=(xb, .74 * H, zb), knee=(xb, .36 * H, zb + .06 * H), top=[(xb - .01 * H, .78 * H, zb, .10 * H * t * u, .19 * H * u, .18 * H * u), (xb, .60 * H, zb + .055 * H, .098 * H * t * u, .15 * H * t * u, .16 * H * t * u), (xb, .43 * H, zb + .06 * H, .068 * H * t, .10 * H * t, .085 * H * t), (xb, .33 * H, zb - .03 * H, .048 * H * t, .062 * H * t, .058 * H * t)],
                low=[(xb, .34 * H, zb - .02 * H, .047 * H * t, .060 * H * t, .056 * H * t), (xb, hock, zb - .115 * H, .036 * H * t, .042 * H * t, .046 * H * t) if hock > .1 else (xb, .14 * H, zb - .11 * H, .040 * H * t, .048 * H * t, .050 * H * t), (xb, .055 * H, zb - .10 * H, .038 * H * t, .040 * H * t, .042 * H * t)],
                foot=[(xb, .042 * H, zb - .085 * H, p * .85, p * .68, p * .75), (xb, .036 * H, zb + (.0 + .05 * flat) * H, p * .98, p * .60, p * .7)], hoof=False, power=2, kf=.02 * H, kl=.03 * H)
    if hock > .1: back["low"][1] = (xb, hock * H, zb - .125 * H, .036 * H * t, .042 * H * t, .046 * H * t)
    legs(b, front, back, k)
    if toes:
        for (x, z), bone in (((xf, zf + .085 * H * paw), "shin2"), ((xb, zb + .05 * flat * H), "shin3")):
            for i, a in enumerate((-.62, -.21, .21, .62)):
                tx, tz = x + math.sin(a) * p * 1.15, z + math.cos(a) * p * 1.0; b.loft([(tx, .034 * H, tz - p * .3, p * .30, p * .40, p * .45), (tx + math.sin(a) * p * .25, .028 * H, tz + p * .22, p * .27, p * .32, p * .36)], "paw", bone, .010 * H)
                if claw: b.tube([(tx + math.sin(a) * p * .3, .034 * H, tz + p * .34, p * .13), (tx + math.sin(a) * p * .5, .030 * H, tz + p * (.34 + claw * .6), p * .09), (tx + math.sin(a) * p * .6, .008 * H, tz + p * (.34 + claw), p * .02)], "claw", bone, sides=5, steps=2)


def skull(b, c, r, tip, mw, mh, eye, eyeat, k, jaw=1.0, nose=1.0, cheeks=0.0, bone="head", brow=1.0):
    """A round head with a muzzle. c: centre of the skull (y, z); r: half width, half height, half length; tip: end of the nose; eyeat: (side, up, forward) in half sizes."""
    C, T = V(0, *c), V(0, *tip); d = T - C; long = np.linalg.norm(d); d /= long; up = np.cross(d, V(1, 0, 0)); up *= 1 if up[1] > 0 else -1; w, h, l = r
    b.loft([(*(C - V(0, 0, l * .45)), w * .80, h * .86, h * .86), (*C, w, h, h), (*(C + V(0, 0, l * .42) + d * l * .05), w * .84, h * .80, h * .84)], "head", bone, k)
    b.loft([(*(C + d * long * .40 - up * h * .22), w * .62, h * .56, h * .56), (*(C + d * long * .68 - up * h * .05), mw * 1.12, mh * 1.05, mh * .95), (*(C + d * (long - mw * .55)), mw, mh * .85, mh * .85)], "head", bone, k * .8)
    b.loft([(*(C + d * long * .35 - up * h * .62), w * .50 * jaw, h * .28, h * .26), (*(C + d * (long - mw * 1.0) - up * mh * 1.0), mw * .66 * jaw, mh * .40, mh * .38)], "muzzle", bone, k * .3)
    if cheeks: b.loft([(w * .72, *(C + d * long * .20 - up * h * .35)[1:], w * .34 * cheeks, h * .45, h * .5), (w * .55, *(C + d * long * .42 - up * h * .42)[1:], w * .25 * cheeks, h * .32, h * .34)], "head", bone, k * .9)
    n = mw * .52 * nose; at = T - d * n * .5 + up * mh * .30; b.ball(at, (n * 1.05, n * .78, n * .85), "nose", bone, both=False, sides=10)
    s, u, f = eyeat; e = C + V(s * w, u * h, f * l); b.loft([(*(e + V(-.05 * w, eye * .9 * brow, eye * .1)), eye * 1.1, eye * .7, eye * .7), (*(e + V(-.12 * w, eye * .9 * brow, eye * .8)), eye, eye * .6, eye * .6)], "head", bone, k * .5); eyes(b, e, eye, bone)
    b.marks.update(eye=(e, eye), mouth=(C, d, up, long, mh), nosepad=(at, n), head=(C, r), cheek=mw)


def pointed(b, at, tip, wide, cup=None, turn=.55, blunt=.5, thick=None):
    for e, s in (("L", 1), ("R", -1)): b.bone("ear" + e, V(*at) * V(s, 1, 1), "head")
    ear(b, at, tip, wide, cup or wide * .35, bone="earL", turn=turn, blunt=blunt, thick=thick or wide * .09)


def bushy(b, rings, tag="body"):
    """A furred tail is part of the melted body; it hangs from its own bones."""
    b.bone("tail", rings[0][:3]); mid = len(rings) // 2; b.bone("tail1", rings[mid][:3], "tail"); b.loft(rings[:mid + 1], tag, "tail", rings[0][3] * .8); b.loft(rings[mid:], tag, "tail1", rings[mid][3] * .5)


def beast(name, H, L, depth, W, head, legs_, tailr, ears, look, neck=None, voxel=None, sagb=0.0, tuck=.25, rumpy=0.0, extra=None, hair=None, relief=None, kb=.05, rise=None, neckw=.72):
    """head: arguments of `skull`; legs_: arguments of `pawed`; tailr: rings of the tail."""
    b = Beast(name, voxel or max(.0011, H * .0165)); back, end = -.52 * L, .48 * L; rings = []
    for t, drop, share, wide in ((0, -.20, .46, .42), (.12, -.05, .78, .80), (.32, -.01, 1 - tuck, .90), (.55, -.01, 1 - tuck * .4, 1.0), (.76, .0, 1.0, .94), (.92, -.10, .80, .66), (1, -.26, .48, .38)):
        d = depth * share; y = H + drop * depth + rumpy * math.exp(-((t - .28) / .28) ** 2) - sagb * math.sin(math.pi * t); rings.append((back + (end - back) * t, y - d * .48, W * .5 * wide, d * .48, d * .52))
    trunk(b, rings, k=kb * H); c = head["c"]; base = (H - depth * .38, end - .16 * L); n = neck or (depth * .40, head["r"][1] * .88)
    neckhead(b, (0, *base), (0, c[0], c[1] - head["r"][2] * .5), None); goal = (c[0] - head["r"][1] * .05, c[1] - head["r"][2] * .25)
    b.loft([(0, base[0] + (goal[0] - base[0]) * t, base[1] + (goal[1] - base[1]) * t, (n[0] + (n[1] - n[0]) * t) * neckw, n[0] + (n[1] - n[0]) * t, n[0] + (n[1] - n[0]) * t) for t in (0, .5, 1)], "neck", "neck", .07 * H)
    skull(b, **{"k": .05 * H, **head}); pawed(b, **{"H": H * .97, "zf": .33 * L, "zb": -.34 * L, "xf": W * .30, **legs_})
    if tailr: bushy(b, tailr)
    if ears: pointed(b, **ears)
    if extra: extra(b)
    furred(b, **look)
    if hair: b.hair.update(hair)
    if relief: b.relief = relief
    return b


def furred(b, base, under=None, dark=None, nose="#1c1614", eye="#5a3a14", muzzle=None, inner=None, claw="#2a2420", pattern=None, legs=None, line=.40, vary=.24, knee=.5, whisk=True, pupil=True):
    """The painter of every furred animal on paws."""
    C = rgb(base); U = rgb(under) if under else C * .9 + .06; D = rgb(dark) if dark else C * .35; zs = [p.lo[2] for p in b.parts] + [p.hi[2] for p in b.parts]; size = float(max(zs) - min(zs)); body = [p for p in b.parts if p.tag == "body"]; top = max(float(p.hi[1]) for p in body); bottom = min(float(p.lo[1]) for p in body); mid = bottom + (top - bottom) * line
    P, d, up, long, mh = b.marks["mouth"]; mw = b.marks["cheek"]; e, r = b.marks["eye"]
    def painter(s):
        p, n = s.p, s.n; c = np.tile(C, (len(p), 1)) * (1 - vary / 2 + vary * fbm(p, size * .12, 3))[:, None]; along = (p - P) @ d; high = (p - P) @ up; headed = s.is_("head", "muzzle")
        below = step(mid + (top - bottom) * .08, mid - (top - bottom) * .10, p[:, 1] + (noise(p, size * .04, 6) - .5) * (top - bottom) * .1) * step(.35, -.3, n[:, 1])
        c = mix(c, U, np.clip(np.maximum(below * s.soft(size * .012, "body"), step(-.2, -.7, n[:, 0]) * s.is_("leg") * .7), 0, 1)); c = mix(c, U, step(.1, -.5, n[:, 1] - .3 * n[:, 2]) * s.is_("neck", "head") * .85)
        if legs: c = mix(c, rgb(legs), step(knee * top * 1.2, knee * top * .7, p[:, 1]) * s.is_("leg", "paw"))
        if pattern: c = pattern(s, c)
        if muzzle: c = mix(c, rgb(muzzle), step(long * .52, long * .66, along) * headed * step(mh * 1.3, mh * .7, high))
        c = mix(c, V(.03, .02, .02), step(mh * .13, mh * .04, np.abs(high + mh * (.52 + .25 * step(long * .85, long * .6, along)))) * step(long * .52, long * .60, along) * headed * .8)
        if whisk: spots = (np.sin(along / (mw * .30) * math.pi * 2) * np.sin((high + along * .1) / (mw * .24) * math.pi * 2)) > .86; c = mix(c, D, spots * step(long * .68, long * .74, along) * step(long * .95, long * .9, along) * headed * (np.abs(high + mh * .1) < mh * .42) * .6)
        q = p - e; far = np.linalg.norm(q / r, axis=1); c = mix(c, D * .35, step(1.75, 1.2, far) * ~s.is_("eye")); c = np.where(s.is_("nose")[:, None], rgb(nose) * (.8 + .4 * noise(p, size * .003, 9))[:, None], c)
        out = V(*e) - P; out[1] *= .3; out[2] += r * 2; out /= np.linalg.norm(out); front = q @ out / r
        iris = rgb(eye)[None] * (.7 + .5 * noise(p, r * .3, 4))[:, None]; look = np.where((front > (.90 if pupil else -2))[:, None], V(.01, .008, .008), iris); c = np.where(s.is_("eye")[:, None], look, c)
        c = np.where(s.is_("claw")[:, None], rgb(claw), c); inside = s.is_("ear") & (n[:, 2] > .12); return np.where(inside[:, None], rgb(inner) if inner else C * .5 + V(.18, .11, .10), c)
    b.paint = painter; b.hair = dict(length=.030 * size, width=.0030 * size, depth=.30, mess=.55, bump=.45, flow=flow_body, mask=lambda s: np.where(s.is_("nose", "eye", "claw"), 0, np.where(s.is_("head", "muzzle"), .6, 1)))
    return b


def rosettes(size, dark, ring=None, tags=("body", "leg", "neck", "head", "paw"), open_=True):
    def f(s, c):
        near, second, who = cells(s.p * V(1, 1, .85), size, 5); on = s.is_(*tags); solid = s.is_("leg", "head", "paw", "neck") if open_ else on
        hole = step(.20, .28, near) * step(.50, .42, near) * step(.30, .45, noise(s.p, size * .28, 8)); dot = step(.36, .28, near + .12 * (noise(s.p, size * .3, 9) - .5)); c = mix(c, c * .80, step(.45, .35, near) * on * ~solid); return mix(c, rgb(dark), np.where(solid, dot, hole) * on)
    return f


def cat_like(name):
    if name == "chat": return beast(name, .26, .30, .115, .105, dict(c=(.300, .205), r=(.044, .042, .045), tip=(.286, .268), mw=.018, mh=.015, eye=.0085, eyeat=(.56, .16, .82), cheeks=.8, nose=.55), dict(t=.95, paw=1.05), [(0, .245, -.145, .016), (0, .24, -.22, .014), (0, .27, -.30, .013), (0, .34, -.345, .012), (0, .40, -.335, .008)], dict(at=(.026, .328, .200), tip=(.038, .378, .200), wide=.036), dict(base="#6f6154", under="#b3a694", dark="#241f1b", eye="#a8a52e", nose="#a86a60", pattern=lambda s, c: mix(c, rgb("#2b2520"), step(.35, .75, np.sin((s.p[:, 2] + .25 * np.abs(s.p[:, 0])) / .0072 + 3 * noise(s.p, .05, 3)) * step(-.6, .2, s.n[:, 1] + .3)) * s.is_("body", "neck", "leg") * .75)))
    if name == "ocelot": return beast(name, .46, .60, .20, .18, dict(c=(.50, .40), r=(.062, .058, .066), tip=(.47, .495), mw=.029, mh=.024, eye=.013, eyeat=(.55, .20, .80), cheeks=.8, nose=.6), dict(t=1.05, paw=1.15), [(0, .42, -.29, .026), (0, .36, -.40, .022), (0, .27, -.50, .020), (0, .22, -.60, .019), (0, .23, -.68, .012)], dict(at=(.040, .538, .385), tip=(.062, .590, .385), wide=.05, blunt=.3), dict(base="#c79a5c", under="#f0e6d2", dark="#1f1813", eye="#8a5a20", nose="#8c5a50", pattern=rosettes(.052, "#231a13")))
    if name == "leopard": return beast(name, .68, 1.02, .31, .27, dict(c=(.70, .66), r=(.092, .086, .10), tip=(.655, .81), mw=.047, mh=.040, eye=.0145, eyeat=(.58, .24, .80), cheeks=.8, nose=.6), dict(t=1.12, paw=1.2), [(0, .62, -.50, .038), (0, .48, -.68, .033), (0, .30, -.86, .029), (0, .24, -1.05, .027), (0, .30, -1.18, .018)], dict(at=(.062, .755, .635), tip=(.088, .815, .635), wide=.065, blunt=.25), dict(base="#cf9f58", under="#f1e8d6", dark="#1d1712", eye="#9a7a2a", nose="#7a4a42", pattern=rosettes(.064, "#1f1812")))
    if name == "guepard": return beast(name, .80, 1.05, .32, .23, dict(c=(.88, .66), r=(.070, .070, .080), tip=(.845, .775), mw=.036, mh=.032, eye=.0135, eyeat=(.58, .28, .78), cheeks=.6, nose=.6), dict(t=.82, paw=1.05), [(0, .74, -.52, .032), (0, .56, -.68, .026), (0, .38, -.84, .024), (0, .30, -1.02, .024), (0, .34, -1.16, .016)], dict(at=(.050, .930, .640), tip=(.080, .965, .640), wide=.055, blunt=.25), dict(base="#d6ab66", under="#f4ecdc", dark="#1a1511", eye="#a8701e", nose="#2a1e1a", pattern=lambda s, c: mix(rosettes(.044, "#1c1611", open_=False)(s, c), rgb("#1a1410"), step(.0065, .0035, np.abs(s.p[:, 0] - .034 + (s.p[:, 1] - .85) * -.15)) * step(.70, .73, s.p[:, 2]) * step(.90, .885, s.p[:, 1]) * s.is_("head"))), tuck=.42)
    def tufts(b): b.sheet([[(.066 + .006 * u + q * .003 * (1 - u), .672 + .040 * u, .372 + q * .002) for q in (-1, 0, 1)] for u in (0, .5, 1)], "tuft", "earL", .003); [b.sheet([[(.060 + .030 * u, .555 - .02 * i - .055 * u + q * .010 * (1 - u), .40 + .012 * i - .03 * u) for q in (-1, 0, 1)] for u in (0, .5, 1)], "head", "head", .006) for i in range(3)]
    return beast("lynx", .60, .72, .25, .21, dict(c=(.585, .40), r=(.076, .072, .080), tip=(.55, .515), mw=.036, mh=.030, eye=.0135, eyeat=(.56, .20, .80), cheeks=1.1, nose=.6), dict(t=1.12, paw=1.5), [(0, .55, -.35, .034), (0, .51, -.42, .034), (0, .47, -.48, .028)], dict(at=(.048, .632, .385), tip=(.068, .705, .378), wide=.058), dict(base="#a88f70", under="#e6dccb", dark="#1f1a16", eye="#b08a3a", nose="#8a5a4e", pattern=lambda s, c: np.where(s.is_("tuft")[:, None], V(.03, .025, .02), mix(mix(c, rgb("#5a4634"), step(.30, .22, cells(s.p, .055, 4)[0]) * s.is_("body", "leg") * .6), V(.05, .04, .03), step(-.44, -.47, s.p[:, 2])))), extra=tufts, rumpy=.03)


def dog_like(name):
    if name in ("renard", "renard-arctique"):
        a = name[-1] == "e"; mask = lambda s, c: mix(mix(c, rgb("#1b1512"), s.is_("ear") * (s.n[:, 2] < .1) * .9), rgb("#f4efe4"), step(-.80, -.86, s.p[:, 2]))
        return beast(name, .40 if not a else .32, .46 if not a else .42, .16, .13 if not a else .15, dict(c=(.455 if not a else .37, .300 if not a else .27), r=(.050, .046, .052), tip=(.42 if not a else .345, .425 if not a else .365), mw=.0175, mh=.0165, eye=.0085, eyeat=(.55, .22, .80), cheeks=.9, nose=.75), dict(t=.82 if not a else 1.1, paw=1.0), [(0, .36 if not a else .30, -.22, .030), (0, .30 if not a else .26, -.36, .055), (0, .25 if not a else .22, -.55, .070), (0, .24 if not a else .21, -.74, .060), (0, .26 if not a else .22, -.90, .014)],
            dict(at=(.034, .485 if not a else .40, .285 if not a else .255), tip=(.050, .565 if not a else .445, .280 if not a else .25), wide=.050, blunt=.55 if not a else .3), dict(base="#b2602c", under="#efe6d8", dark="#1f1713", eye="#b07a22", legs="#1d1613", knee=.42, inner="#d9cbb6", pattern=mask) if not a else dict(base="#e9e6de", under="#f2f0ea", dark="#4a4440", eye="#7a4a18", inner="#dcd6ca"), tuck=.30, neck=(.075, .050) if a else None)
    def ruff(b):
        rng = np.random.default_rng(3)
        for i in range(46):  # guard hairs of the cheeks and the collar, laid back over the shoulder
            a = -.35 + 2.75 * (i % 23) / 22; low = i >= 23; r = .158 if low else .122; y, z = (.75, .455) if low else (.835, .555); long = rng.uniform(.10, .15) * (1.15 if low else .8)
            x, up = math.sin(a) * r * .80, math.cos(a) * r; side = V(math.cos(a), -math.sin(a) * .9, 0)
            b.sheet([[tuple(V(x * (1 + .10 * math.sin(u * 3)), y + up * (1 + .06 * math.sin(u * 3)) - (.55 + .5 * abs(x) / r) * long * u, z - long * .80 * u) + side * q * .021 * (1 - u ** 2)) for q in (-1, 0, 1)] for u in (0, .33, .67, 1)], "neck", "neck", .007)
    if name == "loup": return beast(name, .80, .92, .33, .26, dict(c=(.865, .605), r=(.090, .084, .098), tip=(.805, .800), mw=.033, mh=.037, eye=.0135, eyeat=(.60, .24, .86), cheeks=1.15, nose=1.0), dict(t=.92, paw=1.08), [(0, .73, -.45, .042), (0, .60, -.56, .066), (0, .44, -.62, .074), (0, .30, -.64, .052), (0, .22, -.63, .014)], dict(at=(.056, .928, .575), tip=(.080, 1.032, .572), wide=.088, blunt=.35, cup=.028), dict(base="#7d766b", under="#968c7e", dark="#26221f", eye="#c08a2c", legs="#b09f88", knee=.40, inner="#9a8b7a",
            pattern=lambda s, c: mix(mix(mix(mix(c, rgb("#2f2b29"), step(.45, .95, s.n[:, 1] + .5 * (fbm(s.p, .09, 5, 3) - .5)) * s.is_("body", "neck") * .72), rgb("#1f1c1a"), step(.40, .30, s.p[:, 1]) * step(-.55, -.58, s.p[:, 2]) * s.is_("body")), rgb("#d8cfc0"), step(.62, .70, s.p[:, 2]) * step(.850, .800, s.p[:, 1]) * s.is_("head", "muzzle") * .62), rgb("#191514"), step(.783, .790, s.p[:, 2] + .35 * (s.p[:, 1] - .81)) * s.is_("head", "muzzle"))),
        neck=(.180, .128), neckw=.86, tuck=.30, voxel=.0078, extra=ruff, hair=dict(depth=.42, bump=.7, length=.075))
    if name == "lycaon": return beast(name, .72, .82, .28, .20, dict(c=(.80, .52), r=(.078, .074, .082), tip=(.755, .70), mw=.038, mh=.036, eye=.0125, eyeat=(.58, .20, .80), cheeks=.7, nose=.75), dict(t=.80), [(0, .66, -.40, .030), (0, .52, -.50, .038), (0, .36, -.55, .046), (0, .22, -.56, .014)], dict(at=(.054, .845, .495), tip=(.098, .955, .490), wide=.098, blunt=.22, cup=.035), dict(base="#8f6a3c", under="#a07a48", dark="#17120f", eye="#6a4218", muzzle="#17120f",
            pattern=lambda s, c: mix(mix(mix(c, rgb("#17120f"), step(.50, .54, fbm(s.p, .22, 5, 2)) * s.is_("body", "leg", "neck")), rgb("#ece4d2"), step(.56, .59, fbm(s.p, .18, 15, 2)) * s.is_("body", "leg", "neck")), rgb("#efe8d8"), step(-.52, -.54, s.p[:, 2]) * step(.42, .36, s.p[:, 1]))), tuck=.38)
    if name == "hyene": return beast(name, .82, .92, .36, .28, dict(c=(.93, .62), r=(.098, .094, .10), tip=(.865, .82), mw=.056, mh=.050, eye=.0135, eyeat=(.62, .22, .80), cheeks=.9, nose=.7), dict(t=1.0), [(0, .60, -.45, .026), (0, .48, -.51, .026), (0, .32, -.53, .012)], dict(at=(.066, .99, .585), tip=(.112, 1.065, .575), wide=.085, blunt=.25), dict(base="#a58a62", under="#b89f7a", dark="#241c16", eye="#4a2e14", muzzle="#33271f", legs="#6b553e", pattern=lambda s, c: mix(c, rgb("#3f2f22"), step(.27, .20, cells(s.p, .082, 6)[0]) * s.is_("body", "leg", "neck") * .85)), sagb=-.0, tuck=.28, rumpy=-.10, neck=(.17, .115), extra=lambda b: locks(b, [(.005, .985, .52), (.005, .92, .34), (.005, .85, .15)], .09, .03, 18, "mane", out=.04, back=.05))
    if name == "chien-de-berger": return beast(name, .56, .62, .24, .20, dict(c=(.655, .40), r=(.066, .062, .070), tip=(.61, .555), mw=.027, mh=.027, eye=.0115, eyeat=(.55, .22, .80), cheeks=.6, nose=.75), dict(t=.95), [(0, .50, -.30, .035), (0, .40, -.40, .052), (0, .28, -.47, .062), (0, .20, -.55, .045), (0, .22, -.62, .012)], dict(at=(.044, .700, .385), tip=(.078, .755, .410), wide=.056, blunt=.45), dict(base="#201c1a", under="#efeae0", dark="#120f0e", eye="#5a3414", inner="#6b5148",
            pattern=lambda s, c: mix(c, rgb("#f0ebe1"), np.clip(step(.10, .20, s.p[:, 2] + .25 * (.45 - s.p[:, 1])) * step(.29, .25, s.p[:, 2]) * step(.70, .60, s.p[:, 1]) + step(.24, .19, s.p[:, 1]) * s.is_("leg", "paw") + step(.018, .010, s.p[:, 0]) * s.is_("head") + step(.10, .14, s.p[:, 2] - .3) * s.is_("head", "muzzle") * step(.62, .60, s.p[:, 1]), 0, 1))), neck=(.125, .085), hair=dict(depth=.35, bump=.6, length=.06))


def bear_like(name):
    if name == "ours-noir": return beast(name, .82, 1.08, .46, .48, dict(c=(.86, .72), r=(.118, .112, .12), tip=(.785, .965), mw=.056, mh=.054, eye=.0125, eyeat=(.56, .22, .84), cheeks=.8, nose=.75), dict(t=1.45, flat=.9, paw=1.05, claw=.8), [(0, .70, -.56, .04), (0, .66, -.62, .03)], dict(at=(.082, .955, .68), tip=(.110, 1.025, .675), wide=.085, blunt=.15), dict(base="#241f1d", under="#2c2623", dark="#0e0c0b", eye="#3a2412", muzzle="#8a6243", claw="#1a1614"), neck=(.22, .15), hair=dict(length=.06, depth=.28), tuck=.12)
    if name == "glouton": return beast(name, .38, .62, .22, .24, dict(c=(.375, .38), r=(.062, .056, .064), tip=(.345, .50), mw=.030, mh=.027, eye=.0075, eyeat=(.56, .22, .84), cheeks=.7, nose=.75), dict(t=1.45, flat=.8, paw=1.25, claw=.9), [(0, .33, -.30, .045), (0, .28, -.40, .062), (0, .22, -.52, .058), (0, .18, -.60, .015)], dict(at=(.046, .415, .355), tip=(.062, .450, .350), wide=.045, blunt=.15), dict(base="#3a2a20", under="#2a1e18", dark="#120d0b", eye="#2a1a10", claw="#d8ccb4",
            pattern=lambda s, c: mix(c, rgb("#b08d5c"), step(.055, .025, np.abs(s.p[:, 1] - .275 - .05 * np.cos(s.p[:, 2] * 4))) * step(.02, .06, s.p[:, 0]) * s.is_("body", "leg") * step(.24, .12, s.p[:, 2]) * .85)), neck=(.105, .068), hair=dict(length=.05, depth=.34, bump=.6), tuck=.10, rumpy=.02)


def weasel_like(name):
    z = dict(loutre=(.30, .62, .155, .155), hermine=(.075, .17, .040, .036), mangouste=(.16, .32, .085, .075), blaireau=(.29, .52, .20, .24), **{"raton-laveur": (.29, .42, .18, .18)})[name]; H, L, D, W = z
    if name == "loutre": return beast(name, H, L, D, W, dict(c=(.315, .40), r=(.058, .045, .062), tip=(.295, .495), mw=.032, mh=.024, eye=.0075, eyeat=(.55, .42, .74), cheeks=.7, nose=.6), dict(t=1.05, flat=.8, paw=1.35, claw=.3), [(0, .24, -.30, .052), (0, .17, -.45, .042), (0, .10, -.62, .030), (0, .06, -.78, .016)], dict(at=(.044, .345, .375), tip=(.056, .362, .372), wide=.022, blunt=.15), dict(base="#5b432f", under="#a58f74", dark="#1f1712", eye="#1a110b", pupil=False), neck=(.072, .056), tuck=.06, rumpy=.02)
    if name == "hermine": return beast(name, H, L, D, W, dict(c=(.098, .112), r=(.0165, .0145, .018), tip=(.093, .142), mw=.0085, mh=.0072, eye=.0030, eyeat=(.56, .30, .76), cheeks=.6, nose=.6), dict(t=1.0, flat=.7, paw=1.1, toes=False), [(0, .062, -.080, .010), (0, .056, -.115, .009), (0, .052, -.150, .009), (0, .050, -.185, .003)], dict(at=(.011, .110, .106), tip=(.016, .119, .105), wide=.012, blunt=.15), dict(base="#efece3", under="#f6f4ee", dark="#2a2522", eye="#120d0b", pupil=False, pattern=lambda s, c: mix(c, V(.05, .045, .04), step(-.140, -.150, s.p[:, 2]))), voxel=.0017, neck=(.019, .0155), rumpy=.012, tuck=.05)
    if name == "mangouste": return beast(name, H, L, D, W, dict(c=(.185, .205), r=(.028, .025, .032), tip=(.170, .262), mw=.0125, mh=.012, eye=.0048, eyeat=(.56, .28, .76), cheeks=.6, nose=.7), dict(t=.95, flat=.6, claw=.5), [(0, .135, -.16, .022), (0, .11, -.25, .018), (0, .085, -.36, .013), (0, .07, -.47, .004)], dict(at=(.021, .200, .190), tip=(.031, .211, .188), wide=.020, blunt=.15), dict(base="#877259", under="#a08c70", dark="#2a211a", eye="#8a4a1a", pattern=lambda s, c: mix(c, c * .58, step(.2, .8, np.sin(s.p[:, 2] / .0052)) * step(.03, -.08, s.p[:, 2]) * s.is_("body") * .7)), voxel=.0030, rumpy=.015)
    if name == "blaireau":
        def stripes(s, c): return mix(mix(c, rgb("#f0ece2"), s.soft(.012, "head", "muzzle")), rgb("#1a1614"), step(.016, .010, np.abs(s.p[:, 0] - .034 + .12 * (s.p[:, 2] - .36))) * step(.24, .27, s.p[:, 2]) * step(.500, .47, s.p[:, 2]) * step(.225, .24, s.p[:, 1]) * s.is_("head", "neck", "muzzle"))
        return beast(name, H, L, D, W, dict(c=(.265, .335), r=(.056, .050, .062), tip=(.225, .475), mw=.024, mh=.022, eye=.0062, eyeat=(.62, .20, .84), cheeks=.6, nose=.9), dict(t=1.35, flat=.9, paw=1.1, claw=1.2, H=.27), [(0, .23, -.27, .04), (0, .19, -.34, .036), (0, .16, -.41, .012)], dict(at=(.042, .300, .305), tip=(.056, .325, .302), wide=.034, blunt=.15), dict(base="#8b867e", under="#1f1a18", dark="#1a1614", legs="#1a1614", knee=.9, eye="#120d0b", inner="#efe9dd", claw="#c8bca4", line=.46, pattern=stripes, pupil=False), neck=(.088, .06), tuck=.05, hair=dict(length=.045, depth=.36, bump=.6))
    def mask(s, c):
        p = s.p; e, r = E["b"].marks["eye"]; band = step(1.0, .7, np.linalg.norm((p - e - V(0, -.004, -.006)) / V(.034, .0165, .030), axis=1)) * s.is_("head"); brow = step(1.0, .7, np.linalg.norm((p - e - V(.006, .021, -.006)) / V(.030, .0085, .034), axis=1)) * s.is_("head"); c = mix(mix(c, rgb("#ebe5d8"), brow), V(.05, .045, .04), band); c = mix(c, rgb("#e6dfd0"), step(.355, .37, p[:, 2]) * s.is_("head") * step(e[1] - .006, e[1] - .012, p[:, 1]) * .8)
        return mix(c, V(.06, .05, .045), step(.0, .5, np.sin((p[:, 2] + .30) / .0118)) * step(-.27, -.30, p[:, 2]))
    E = {}; b = beast(name, H, L, D, W, dict(c=(.315, .27), r=(.056, .050, .054), tip=(.285, .372), mw=.0205, mh=.020, eye=.0078, eyeat=(.56, .16, .84), cheeks=1.0, nose=.8), dict(t=1.0, flat=.85, paw=1.1, claw=.4), [(0, .24, -.21, .034), (0, .18, -.31, .044), (0, .13, -.42, .042), (0, .10, -.52, .012)], dict(at=(.038, .355, .245), tip=(.058, .398, .240), wide=.040, blunt=.25), dict(base="#7b756b", under="#9a9284", dark="#1d1a18", eye="#1a110b", inner="#d9d1c2", pattern=mask, pupil=False), rumpy=.045, neck=(.078, .055), hair=dict(length=.04, depth=.36, bump=.6), tuck=.10); E["b"] = b; return b


def rodent(name):
    """Gnawers and hares: a round back, a blunt nose, legs folded under."""
    q = dict(rat=.20, souris=.082, ragondin=.52, castor=.78, marmotte=.50, capybara=1.10, agouti=.48, lemming=.115, herisson=.22, ecureuil=.20, **{"chien-de-prairie": .32, "lievre-arctique": .52, "lapin": .36})[name]
    m = dict(rat=(.36, .30), souris=(.38, .32), ragondin=(.40, .36), castor=(.44, .42), marmotte=(.42, .40), capybara=(.50, .36), agouti=(.46, .30), lemming=(.46, .44), herisson=(.46, .48), ecureuil=(.40, .30), **{"chien-de-prairie": (.40, .36), "lievre-arctique": (.52, .32), "lapin": (.50, .34)})[name]
    H, W = m[0] * q, m[1] * q; L = .80 * q; big = name == "capybara"; hare = name in ("lapin", "lievre-arctique"); head = dict(c=(H * (.80 if not hare else 1.02), .44 * q), r=(.115 * q, .105 * q, .125 * q), tip=(H * (.68 if not hare else .93), .595 * q), mw=.062 * q, mh=.062 * q, eye=.018 * q, eyeat=(.80, .30, .55), cheeks=.8, nose=.55)
    if big: head = dict(c=(.49 * q, .42 * q), r=(.092 * q, .095 * q, .13 * q), tip=(.445 * q, .625 * q), mw=.066 * q, mh=.070 * q, eye=.0115 * q, eyeat=(.88, .52, .35), cheeks=.7, nose=.6, jaw=1.1)
    if name == "agouti": head = dict(c=(.46 * q, .42 * q), r=(.075 * q, .078 * q, .11 * q), tip=(.405 * q, .60 * q), mw=.036 * q, mh=.038 * q, eye=.0145 * q, eyeat=(.82, .40, .5), cheeks=.8, nose=.6)
    if name in ("rat", "souris", "herisson"): head |= dict(tip=(H * .56, .66 * q), mw=.036 * q, mh=.038 * q)
    legs_ = dict(H=H * (.90 if not big else .95), t=1.15 if not big else 1.0, flat=1.0 if not big and name != "agouti" else .0, paw=1.15, xf=W * .27, xb=W * .32, zf=.28 * q, zb=-.24 * q, toes=q > .3, upper=1.15)
    if name == "agouti": legs_ |= dict(t=.72, paw=.9)
    thin = lambda long, r0, y=.35: [(0, H * y, -.40 * q, r0 * q), (0, H * y * .5, -(.40 + long * .35) * q, r0 * .75 * q), (0, r0 * .9 * q, -(.40 + long * .7) * q, r0 * .5 * q), (0, r0 * .6 * q, -(.40 + long) * q, r0 * .22 * q)]
    tails = dict(rat=thin(.92, .030), souris=thin(.95, .026), ragondin=thin(.75, .036), lemming=thin(.10, .03), marmotte=[(0, H * .5, -.38 * q, .06 * q), (0, H * .35, -.52 * q, .075 * q), (0, H * .25, -.68 * q, .03 * q)], agouti=thin(.05, .03, .6), ecureuil=[(0, H * .5, -.36 * q, .05 * q), (0, H * .7, -.55 * q, .095 * q), (0, H * 1.25, -.66 * q, .125 * q), (0, H * 1.8, -.56 * q, .130 * q), (0, H * 2.15, -.66 * q, .110 * q), (0, H * 2.10, -.84 * q, .05 * q)], **{"chien-de-prairie": [(0, H * .5, -.38 * q, .04 * q), (0, H * .4, -.52 * q, .042 * q), (0, H * .35, -.62 * q, .02 * q)], "lievre-arctique": [(0, H * .62, -.38 * q, .06 * q), (0, H * .66, -.45 * q, .055 * q)], "lapin": [(0, H * .62, -.38 * q, .06 * q), (0, H * .66, -.45 * q, .06 * q)]}).get(name)
    top = head["c"][0] + head["r"][1] * .75; ex, ez = head["r"][0] * .62, head["c"][1] - head["r"][2] * .30; tall, wide, blunt = dict(rat=(.10, .10, .15), souris=(.13, .125, .12), ecureuil=(.13, .075, .5), lapin=(.36, .085, .35), agouti=(.055, .06, .15), capybara=(.045, .05, .15), **{"lievre-arctique": (.34, .085, .35)}).get(name, (.045, .06, .15)); lean = -.10 * q if hare else 0
    ears = dict(at=(ex, top, ez), tip=(ex + tall * q * (.30 if not hare else .16), top + tall * q, ez + lean), wide=wide * q, blunt=blunt, turn=.75, thick=max(.0006, wide * q * .07))
    def extra(b):
        if name == "castor": b.bone("tail", (0, H * .35, -.40 * q)); b.sheet([[(s * .085 * q * math.sin(math.pi * min(1, .28 + u * .70)) ** .6, H * .30 * (1 - u) ** 1.5 + .015 * q, (-.36 - .40 * u) * q) for s in np.linspace(-1, 1, 7)] for u in np.linspace(0, 1, 8)], "scales", "tail", .030 * q, both=False)
        if name in ("castor", "ragondin", "rat", "marmotte"):
            P, d, up, long, mh = b.marks["mouth"]; at = P + d * (long - .045 * q) - up * mh * .75; b.tube([(.010 * q, *at[1:], .009 * q, .006 * q, .006 * q), (.010 * q, *(at - up * .030 * q + d * .006 * q)[1:], .008 * q, .004 * q, .004 * q)], "teeth", "head", sides=6, steps=1)
        if name == "herisson":
            rng = np.random.default_rng(3); body = b.parts[0]
            for i in range(420):
                a, z = rng.uniform(-.15, 1.35), rng.uniform(-.40, .36) * q; near = V(math.cos(a) * W * .5, H * .52 + math.sin(a) * H * .5, z); near = b.settle(b.settle(b.settle(near[None].astype(np.float32))))[0]
                if near[1] < H * .42: continue
                n = b.gradient(near[None])[0]; way = n * .8 + V(rng.uniform(-.3, .3), rng.uniform(-.1, .3), -.75); way /= np.linalg.norm(way); b.tube([(*(near - n * .004 * q), .0085 * q), (*(near + way * .07 * q), .0070 * q), (*(near + way * .135 * q), .0008 * q)], "spine", "root", sides=3, steps=1, cap=False)
    def pattern(s, c):
        p = s.p / q
        if name in ("rat", "souris", "ragondin"): bare = step(-.40, -.44, p[:, 2]); c = mix(c, rgb("#a8857a" if name != "ragondin" else "#5b4a40") * (.8 + .4 * (np.sin(p[:, 2] / .004) > 0))[:, None], bare); c = mix(c, rgb("#c49a8e"), s.is_("paw") * .8 * (name != "ragondin"))
        if name == "castor": near, second, _ = cells(p * V(1, .2, 1), .022, 4); c = np.where(s.is_("scales")[:, None], rgb("#3b332e") * (.6 + .8 * step(.0, .25, second - near))[:, None], c)
        if name == "herisson": t = s.is_("spine"); c = np.where(t[:, None], mix(np.tile(rgb("#d9c8a4"), (len(p), 1)), rgb("#2f241b"), step(.4, .6, noise(s.p, .012 * q, 5))), c)
        if name == "ecureuil": c = mix(c, rgb("#f1e9dc"), step(.0, -.4, s.n[:, 1]) * s.is_("body", "neck") * .9)
        if name == "lievre-arctique": c = mix(c, V(.07, .06, .055), s.is_("ear") * step(H + .28 * q, H + .32 * q, s.p[:, 1] - .10 * q))
        if name == "chien-de-prairie": c = mix(c, V(.10, .07, .05), step(-.54, -.58, p[:, 2]))
        return np.where(s.is_("teeth")[:, None], rgb("#d98a2e") if name != "rat" else rgb("#dcb060"), c)
    looks = dict(rat=dict(base="#574c43", under="#8f8478"), souris=dict(base="#8a7056", under="#c9bca8"), ragondin=dict(base="#5e4631", under="#7a624a", muzzle="#c9beac"), castor=dict(base="#553a27", under="#6e5038"), marmotte=dict(base="#8b7252", under="#a4814f", muzzle="#c8b898"), capybara=dict(base="#87613f", under="#94714c", muzzle="#4f3b2b"), agouti=dict(base="#8d5a2c", under="#b98d56"), lemming=dict(base="#a47e46", under="#d0b68c"), herisson=dict(base="#8c7558", under="#a8906e", muzzle="#5b4836"), ecureuil=dict(base="#a5522a", under="#efe6d8"),
                 **{"chien-de-prairie": dict(base="#c2a071", under="#dcc7a2"), "lievre-arctique": dict(base="#eceae4", under="#f4f3ee"), "lapin": dict(base="#94826c", under="#d9d0c0")})[name]
    b = beast(name, H, L, H * (.88 if not hare else .78) if not big else H * .76, W, head, legs_, tails, ears, dict(eye="#1a100a", pupil=False, dark="#1c1613", nose="#b07a70" if name in ("rat", "souris", "lapin", "lievre-arctique") else "#2a201c", pattern=pattern, **looks), voxel=max(.0008, .0105 * q), rumpy=H * ((.16 if hare else .12) if not big else .0), tuck=.05 if not hare else .15, neck=(H * .30, head["r"][1] * .92), extra=extra, hair=dict(length=.055 * q, width=.0055 * q, depth=.32, bump=.4)); return b


def armadillo():
    q = .60; b = Beast("tatou", .0062); H = .24
    neckhead(b, (0, .15, .16), (0, .15, .22)); b.loft([(0, .150, .14, .062, .058, .055), (0, .145, .24, .044, .042, .040)], "neck", "neck", .03); skull(b, (.150, .245), (.036, .034, .045), (.115, .375), .0125, .012, .0048, (.80, .20, .30), .015, nose=.7)
    b.loft([(0, .125, -.21, .055, .075, .06), (0, .130, -.12, .095, .10, .075), (0, .130, .02, .100, .105, .075), (0, .130, .13, .082, .088, .065), (0, .135, .18, .05, .055, .045)], "body", "root", .02); pawed(b, H=.17, xf=.055, xb=.062, zf=.115, zb=-.125, t=1.35, flat=1, paw=1.25, claw=1.5); bushy(b, [(0, .11, -.22, .036), (0, .065, -.31, .026), (0, .035, -.41, .016), (0, .020, -.52, .005)], "tailring"); pointed(b, (.020, .178, .215), (.034, .240, .200), .034, blunt=.25)
    furred(b, base="#8a7a68", under="#b39a84", dark="#2a221c", nose="#9a7468", eye="#120d0a", claw="#d6c8ac", pupil=False, pattern=lambda s, c: plates(s, c)); b.hair = dict(length=0)
    band = lambda s: (s.p[:, 2] + .035) / .0165; middle = lambda s: step(.095, .085, np.abs(s.p[:, 2] + .03))
    def lattice(s): near, second, _ = cells(s.p, .017, 3); return second - near
    shell = lambda s: s.is_("body") & (s.p[:, 1] > .085)
    def plates(s, c): g = lattice(s); c = mix(c, c * .55, step(.14, .02, g) * shell(s) * (1 - middle(s))); f = np.abs((band(s) % 1) - .5) * 2; c = mix(c, c * .50, step(.72, .96, f) * middle(s) * shell(s)); return mix(c, c * .6, step(.6, .95, np.abs(((s.p[:, 2] + .2) / .016 % 1) - .5) * 2) * s.is_("tailring"))
    b.relief = lambda s: (-.0016 * step(.14, .02, lattice(s)) * (1 - middle(s)) - .003 * step(.6, 1, np.abs((band(s) % 1) - .5) * 2) * middle(s)) * shell(s) - .002 * step(.6, .95, np.abs(((s.p[:, 2] + .2) / .016 % 1) - .5) * 2) * s.is_("tailring"); return b


def primate(name):
    """Monkeys walk on four hands; the sloth hangs its long arms the same way."""
    if name == "babouin":
        return beast(name, .60, .56, .26, .22, dict(c=(.66, .33), r=(.070, .068, .072), tip=(.565, .52), mw=.036, mh=.036, eye=.0095, eyeat=(.38, .20, .92), cheeks=.6, nose=.6, brow=1.5), dict(t=.86, flat=.9, paw=1.15), [(0, .54, -.27, .024), (0, .57, -.38, .020), (0, .44, -.47, .017), (0, .25, -.50, .012)], dict(at=(.066, .665, .315), tip=(.092, .690, .305), wide=.036, blunt=.15, turn=.2), dict(base="#77694a", under="#968868", dark="#2a2119", eye="#7a4a1c", muzzle="#4a3b34", nose="#3a2c27", inner="#6b554a", pattern=lambda s, c: mix(mix(c, rgb("#4f3f36"), step(1.0, .7, np.linalg.norm((s.p - V(0, .625, .43)) / V(.050, .050, .055), axis=1)) * s.is_("head")), rgb("#b0675c"), step(.055, .035, np.linalg.norm(s.p - V(.035, .47, -.30), axis=1)))), neck=(.12, .085), hair=dict(length=.05, depth=.40, bump=.6))
    if name == "singe":
        return beast(name, .30, .28, .125, .11, dict(c=(.345, .165), r=(.043, .043, .040), tip=(.327, .222), mw=.020, mh=.018, eye=.0062, eyeat=(.38, .06, .94), cheeks=.5, nose=.45, brow=1.3), dict(t=.80, flat=.9, paw=1.25), [(0, .28, -.13, .014), (0, .33, -.22, .012), (0, .42, -.30, .011), (0, .52, -.30, .010), (0, .555, -.24, .008), (0, .51, -.21, .006)], dict(at=(.040, .345, .155), tip=(.056, .358, .150), wide=.024, blunt=.12, turn=.2), dict(base="#5a3b24", under="#a8865f", dark="#1c1410", eye="#5a3414", muzzle="#c79b80", nose="#8a5f4c", inner="#b98d76", pattern=lambda s, c: mix(c, rgb("#cda488"), step(1.0, .75, np.linalg.norm((s.p - V(0, .338, .205)) / V(.036, .034, .036), axis=1)) * s.is_("head"))), neck=(.060, .042), hair=dict(length=.03, depth=.36, bump=.5))
    return beast(name, .34, .36, .19, .20, dict(c=(.36, .24), r=(.058, .052, .052), tip=(.345, .308), mw=.028, mh=.022, eye=.0060, eyeat=(.42, .06, .92), cheeks=.4, nose=.75, brow=.6), dict(t=1.05, flat=.6, paw=1.0, toes=False, claw=None), [(0, .28, -.19, .03), (0, .27, -.22, .02)], None, dict(base="#8b7d62", under="#6f624c", dark="#2a211a", eye="#150f0b", nose="#1c1512", pupil=False, pattern=lambda s, c: mix(mix(mix(c, rgb("#77835a"), step(.45, .65, fbm(s.p, .10, 5)) * s.is_("body", "leg", "neck") * step(-.1, .5, s.n[:, 1]) * .55), rgb("#d8c8a4"), step(1.0, .75, np.linalg.norm((s.p - V(0, .362, .285)) / V(.050, .040, .040), axis=1)) * s.is_("head")), rgb("#2f241c"), step(1.0, .7, np.linalg.norm((s.p - V(.031, .356, .287)) / V(.024, .010, .02), axis=1)) * s.is_("head"))), neck=(.085, .055), hair=dict(length=.06, width=.0045, depth=.5, bump=.9),
                 extra=lambda b: [b.tube([(x + (i - 1) * .015, .018, z, .0062), (x + (i - 1) * .017, .030, z + .045, .0052), (x + (i - 1) * .018, .006, z + .082, .0012)], "claw", bone, sides=6) for i in range(3) for x, z, bone in ((.060, .150, "shin2"), (.060, -.118, "shin3"))])


SPECIES = {k: (lambda k=k: cat_like(k), {}) for k in ("chat", "ocelot", "leopard", "guepard", "lynx")}
SPECIES |= {k: (lambda k=k: dog_like(k), {}) for k in ("renard", "renard-arctique", "lycaon", "hyene", "chien-de-berger", "loup")}
SPECIES |= {k: (lambda k=k: bear_like(k), {}) for k in ("ours-noir", "glouton")}
SPECIES |= {k: (lambda k=k: weasel_like(k), {"size": 512}) for k in ("loutre", "hermine", "mangouste", "blaireau", "raton-laveur")}
SPECIES |= {k: (lambda k=k: rodent(k), {"levels": (2600, 900, 280)}) for k in ("rat", "souris", "ragondin", "castor", "marmotte", "capybara", "agouti", "lemming", "herisson", "ecureuil", "chien-de-prairie", "lievre-arctique", "lapin")}
SPECIES |= {"tatou": (armadillo, {}), **{k: (lambda k=k: primate(k), {}) for k in ("babouin", "singe", "paresseux")}}
for k in ("rat", "souris", "lemming", "hermine"): SPECIES[k][1]["size"] = 256
