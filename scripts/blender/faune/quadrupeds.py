"""Four-legged animals: true proportions, one function per build of body."""
from sculpt import *


def eyes(b, at, r, bone="head", color="eye"):
    b.ball(at, r, color, bone, sides=10)


def ear(b, base, tip, wide, cup, tag="ear", bone="ear", rows=7, thick=.006, blunt=.5, turn=0.0):
    """A leaf-shaped cup from its root to its tip, open forward and outwards."""
    base, tip = V(*base), V(*tip); axis = tip - base; axis /= np.linalg.norm(axis); out = V(math.cos(turn), 0, math.sin(turn)); out = out - axis * (out @ axis); out /= np.linalg.norm(out); front = np.cross(axis, out); front *= 1 if front[2] > 0 else -1
    grid = []
    for i in range(rows):
        t = i / (rows - 1); w = wide * (math.sin(math.pi * min(1, .22 + t * .78)) ** blunt * (1 - t ** 4) + .04) * .5; line = []
        for j in range(7):
            u = j / 6 * 2 - 1; line.append(base + (tip - base) * t + out * u * w - front * (1 - u * u) * cup * (1 - t * .7))
        grid.append(line)
    b.sheet(grid, tag, bone, thick)


def legs(b, front, back, k, tag="leg", x=(0, 0)):
    """front, back: rings from the shoulder or hip down. Bones at the hip and at the knee."""
    for i, (rings, name) in enumerate(((front, "2"), (back, "3"))):
        b.bone("leg" + name, rings["hip"]); b.bone("shin" + name, rings["knee"], "leg" + name)
        b.bone("leg" + str(i), V(*rings["hip"]) * V(-1, 1, 1)); b.bone("shin" + str(i), V(*rings["knee"]) * V(-1, 1, 1), "leg" + str(i))
        b.loft(rings["top"], tag, "leg" + name, k); b.loft(rings["low"], tag, "shin" + name, rings.get("kl", .02))
        if "foot" in rings: b.loft(rings["foot"], "hoof" if rings.get("hoof", True) else "paw", "shin" + name, rings.get("kf", .008), power=rings.get("power", 2.6))


def flow_body(s):
    """Back along the trunk, down the limbs and the mane, from the nose to the poll on the head."""
    f = np.tile(V(0, -.35, -1), (len(s.p), 1)); f[s.is_("leg", "hoof", "paw", "mane")] = V(0, -1, -.05); f[s.is_("head", "muzzle")] = V(0, .7, -.8); f[s.is_("neck")] = V(0, -.75, -.6); return f


def trunk(b, rings, tag="body", bone="root", k=.05, **more):
    """rings: (z, y, half width, up, down)."""
    return b.loft([(0, y, z, w, u, d) for z, y, w, u, d in rings], tag, bone, k, **more)


def hoofed(b, zf, zb, tall, low=1.0, top=1.0, xf=.165, xb=None, k=.055, hoof=1.0, cloven=True, lean=1.0):
    """The four legs of a hoofed animal, from those of a horse: `tall` is the height of the elbow line over 0.92 m."""
    xb = xb or xf; a, c = low, top
    f = lambda y, dz, w, d, big=False: (xf + (.018 * c if big else 0), y * tall, zf + dz * lean * tall, w, d, d)
    r = lambda y, dz, w, d, big=False: (xb - (.012 * c if big else 0), y * tall, zb + dz * lean * tall, w, d, d)
    front = dict(hip=(xf, 1.10 * tall, zf), knee=(xf, .55 * tall, zf + .01 * tall),
                 top=[f(1.20, -.03, .085 * c, .17 * c, True), f(1.0, .02, .085 * c, .15 * c, True), f(.82, 0, .066 * c, .095 * c), f(.66, 0, .047 * (a + c) / 2, .058 * (a + c) / 2), f(.56, .005, .047 * a, .054 * a)],
                 low=[f(.55, .005, .044 * a, .052 * a), f(.46, -.005, .031 * a, .037 * a), f(.30, -.01, .026 * a, .032 * a), f(.19, -.005, .032 * a, .039 * a), f(.135, .015, .027 * a, .032 * a), f(.095, .032, .033 * a, .039 * a)],
                 foot=[f(.085, .036, .040 * a * hoof, .044 * a * hoof), f(.0, .062, .054 * a * hoof, .060 * a * hoof)], kl=.03 * a)
    back = dict(hip=(xb, 1.10 * tall, zb), knee=(xb, .62 * tall, zb - .16 * tall * lean),
                top=[r(1.16, 0, .115 * c, .22 * c, True), r(.98, 0, .108 * c, .19 * c), r(.82, -.06, .078 * c, .12 * c), r(.70, -.13, .050 * (a + c) / 2, .076 * (a + c) / 2), r(.60, -.195, .040 * a, .057 * a)],
                low=[r(.60, -.20, .039 * a, .056 * a), r(.50, -.20, .033 * a, .042 * a), r(.32, -.175, .028 * a, .036 * a), r(.19, -.165, .034 * a, .041 * a), r(.135, -.145, .028 * a, .033 * a), r(.095, -.128, .033 * a, .039 * a)],
                foot=[r(.085, -.123, .040 * a * hoof, .043 * a * hoof), r(.0, -.10, .053 * a * hoof, .058 * a * hoof)], kl=.03 * a)
    legs(b, front, back, k); b.marks["cloven"] = [(xf, zf + .06 * tall * lean), (xb, zb - .10 * tall * lean)] if cloven else []; b.marks["hoof"] = .085 * tall


def face(b, poll, nose, cheek, deep, mw, mh, eye, at=.36, k=.045, chin=1.0, dome=0.0, bone="head", nostril=(.93, .62, .25), roman=0.0, power=2.3, eyeout=.86, eyeup=.42):
    """A long head from the poll to the lips: cheeks, brow, nose, chin, eye. Remembers where the details are painted."""
    P, M = V(0, *poll), V(0, *nose); d = M - P; long = np.linalg.norm(d); d /= long; up = np.cross(d, V(1, 0, 0)); up *= 1 if up[1] > 0 else -1
    at3 = lambda t, h=0.0, x=0.0: P + d * t * long + up * h + V(x, 0, 0); ring = lambda t, h, w, u, dn: (*at3(t, h), w, u, dn)
    b.loft([ring(0, 0, cheek * .78, deep * (.62 + dome), deep * .8), ring(.18, .02 * long, cheek, deep * (.72 + dome), deep * 1.08), ring(.38, .02 * long, cheek * .93, deep * (.70 + dome * .5), deep * .88),
            ring(.62, 0, cheek * .42 + mw * .58, deep * .30 + mh * (.55 + roman), deep * .25 + mh * .6), ring(.86, 0, mw, mh * (.98 + roman * .3), mh * .95), ring(1, -.01 * long, mw * .86, mh * .72, mh * .72)], "head", bone, k, power=power)
    b.loft([(*at3(.10, -deep * .25, cheek * .52), cheek * .42, deep * .6, deep * .7), (*at3(.34, -deep * .38, cheek * .45), cheek * .38, deep * .4, deep * .42)], "head", bone, k)
    b.loft([(*at3(at - .07, deep * (eyeup + .13), cheek * .74), cheek * .2, deep * .17, deep * .17), (*at3(at + .06, deep * (eyeup + .06), cheek * .72), cheek * .2, deep * .16, deep * .16)], "head", bone, k * .7)
    if chin: b.loft([(*at3(.78, -mh * 1.0), mw * .58, mh * .34, mh * .30), (*at3(.92, -mh * 1.02), mw * .60 * chin, mh * .34, mh * .34 * chin)], "muzzle", bone, k * .5)
    e = at3(at, deep * eyeup, cheek * eyeout); eyes(b, e, eye, bone)
    b.marks.update(eye=(e, eye), nostril=(at3(nostril[0], mh * nostril[2], mw * nostril[1]), mw * .32, d, up), mouth=(P, d, up, long, mh), at3=at3); return at3


def coat(b, base, under=None, legs=None, dark=None, knee=.45, muzzle=None, eye="#1a0f08", hoof="#38302a", ear=None, tail=None, line=.42, more=None, vary=.26, horn="#5a4c3c", mane=None, lips=True, eyering=None):
    """The painter most coats share; `more(s, c)` adds what belongs to one species."""
    C = rgb(base); U = rgb(under) if under else C * .92 + .04; D = rgb(dark) if dark else C * .35; M = rgb(muzzle) if muzzle else D; size = max(float(np.ptp([p.lo[2] for p in b.parts])), .2)
    top = max(float(p.hi[1]) for p in b.parts if p.tag == "body"); bottom = min(float(p.lo[1]) for p in b.parts if p.tag == "body"); mid = bottom + (top - bottom) * line
    def painter(s):
        p, n = s.p, s.n; c = np.tile(C, (len(p), 1)) * (1 - vary / 2 + vary * fbm(p, size * .22, 3))[:, None]
        w = step(mid + (top - bottom) * .10, mid - (top - bottom) * .10, p[:, 1] + (noise(p, size * .06, 6) - .5) * (top - bottom) * .1); low = step(.25, -.35, n[:, 1]); body = s.is_("body", "leg"); inner = step(-.15, -.6, n[:, 0]) * s.is_("leg")
        c = mix(c, U, np.clip(np.maximum(w * low * s.is_("body"), inner * .8), 0, 1))
        if legs: c = mix(c, rgb(legs), step(knee * 1.35, knee * .75, p[:, 1]) * s.is_("leg", "hoof", "paw"))
        if more: c = more(s, c)
        if "nostril" in b.marks:
            at, r, d, up = b.marks["nostril"]; P, d, up, long, mh = b.marks["mouth"]; along = (p - P) @ d; high = (p - P) @ up; head = s.is_("head", "muzzle")
            c = mix(c, M, step(long * .80, long * .93, along) * head)
            q = p - at; q = np.sqrt(((q @ d) / (r * 1.25)) ** 2 + ((q @ up) / (r * .7)) ** 2 + (q[:, 0] / (r * 1.3)) ** 2); c = mix(c, V(.012, .009, .009), step(1.1, .75, q) * head)
            if lips: c = mix(c, V(.03, .02, .02), step(mh * .13, mh * .04, np.abs(high + mh * .52 - (long - along) * .06)) * step(long * .62, long * .7, along) * head * .85)
        if "eye" in b.marks:
            at, r = b.marks["eye"]; r = max(r) if hasattr(r, "__len__") else r; q = np.linalg.norm((p - at) / r, axis=1)
            if eyering: c = mix(c, rgb(eyering), step(2.5, 1.7, q) * ~s.is_("eye"))
            c = mix(c, D * .3, step(1.6, 1.1, q) * ~s.is_("eye"))
        c = np.where(s.is_("hoof")[:, None], rgb(hoof) * (.75 + .5 * noise(p * V(1, .12, 1), .006 * size, 5))[:, None], c)
        for x, z in b.marks.get("cloven", []): c = mix(c, V(.02, .015, .012), step(.0045, .002, np.abs(p[:, 0] - x)) * (p[:, 2] > z) * s.is_("hoof"))
        c = np.where(s.is_("mane", "tuft")[:, None], (rgb(mane or tail) if (mane or tail) else D) * (.7 + .7 * noise(p * V(1, .06, 1), .008 * size, 8))[:, None], c)
        c = np.where(s.is_("horn")[:, None], rgb(horn) * (.7 + .5 * fbm(p, .03 * size, 12))[:, None], c)
        inside = s.is_("ear") & (n[:, 2] > .15); c = np.where(inside[:, None], (rgb(ear) if ear else C * .55 + V(.10, .06, .05)), c)
        return np.where(s.is_("eye")[:, None], rgb(eye) * .5, c)
    b.paint = painter
    b.hair = dict(length=.022 * size, width=.0028 * size, depth=.2, mess=.4, bump=.3, flow=flow_body, mask=lambda s: np.where(s.is_("hoof", "eye", "horn"), .12, np.where(s.is_("mane", "tuft"), 1.8, .85)))
    return b


def locks(b, line, fall, wide, count, tag="mane", bone="neck", thick=.012, out=.08, seed=4, back=.05, both=False, rows=6, droop=1.3):
    """Hanging locks along a line of points."""
    rng = np.random.default_rng(seed); line = np.array(line, np.float32)
    for i in range(count):
        t = i / max(1, count - 1) * (len(line) - 1); j = min(int(t), len(line) - 2); at = line[j] + (line[j + 1] - line[j]) * (t - j); drop = fall * rng.uniform(.75, 1.1); sway = rng.uniform(-.3, .3) * wide
        b.sheet([[(at[0] + s * wide * .3 + out * min(1, u * 1.6) * rng.uniform(.98, 1.02), at[1] + wide * .9 * (1 - u) ** 2 - drop * u ** droop, at[2] + s * wide * (1 - .75 * u ** 2) - u * back + sway * u) for s in (-1, 0, 1)] for u in np.linspace(0, 1, rows)], tag, bone, thick, both=both)


def brush(b, at, long, wide, count=14, back=.13, bone="tail", tag="mane", seed=2, thick=.012):
    """A tail of long hair."""
    rng = np.random.default_rng(seed); at = V(*at)
    for i in range(count):
        a = i / count * 2 * math.pi; x, z = math.cos(a) * wide, math.sin(a) * wide; drop = long * rng.uniform(.8, 1)
        b.sheet([[(at[0] + x * (.7 + 1.1 * math.sin(u * 3)) + s * wide * .85 * (1 - .8 * u ** 3) * math.sin(a), at[1] - drop * u ** 1.12, at[2] - back * math.sin(min(1, u * 2.2) * 1.57) + z * (.7 + 1.1 * math.sin(u * 3)) + s * wide * .85 * (1 - .8 * u ** 3) * math.cos(a)) for s in (-1, 0, 1)] for u in np.linspace(0, 1, 7)], tag, bone, thick, both=False)


def tail(b, rings, tag="body", tuft=None):
    """A thin tail from its root; `tuft`: length and width of the last hairs."""
    b.bone("tail", rings[0][:3]); b.tube(rings, tag, "tail", sides=8, both=False)
    if tuft: brush(b, V(*rings[-1][:3]) + V(0, tuft[0] * .25, 0), tuft[0], tuft[1], 8, .02, tag="tuft")


def neckhead(b, neck, head, ears=None):
    b.bone("neck", neck); b.bone("head", head, "neck")
    if ears is not None:
        for e, s in (("L", 1), ("R", -1)): b.bone("ear" + e, (ears[0] * s, *ears[1:]), "head")


def horse(kind="cheval"):
    b = Beast(kind, .0125); pony, zebra = kind == "poney", kind == "zebre"; fat = 1.12 if pony else 1.0; short = .9 if zebra or pony else 1.0
    neckhead(b, (0, 1.28, .52), (0, 1.76, 1.0), (.055, 1.86, .985)); b.bone("tail", (0, 1.38, -.74))
    trunk(b, [(-.76, 1.22, .11, .12, .15), (-.58, 1.22, .25, .235, .27), (-.34, 1.18, .275 * fat, .255, .29 * fat), (-.08, 1.12, .295 * fat, .290, .33 * fat), (.16, 1.09, .285 * fat, .345, .355), (.36, 1.10, .245, .35, .345), (.54, 1.10, .20, .33, .28), (.68, 1.10, .13, .17, .18)])
    b.loft([(0, 1.18, .48, .16, .27, .24), (0, 1.36, .68, .115, .215, .20), (0, 1.56, .85, .088, .165, .15), (0, 1.73, .97, .075, .115, .105)], "neck", "neck", .10)
    b.loft([(.10, 1.36, .30, .06, .12, .14), (.17, 1.14, .50, .07, .11, .12), (.15, 1.02, .60, .06, .08, .08)], "body", "root", .08)
    b.loft([(0, 1.765, 1.00, .075, .085, .095), (0, 1.70, 1.09, .100, .098, .125), (0, 1.62, 1.18, .092, .088, .105), (0, 1.52, 1.28, .066, .070, .070), (0, 1.43, 1.37, .058, .062, .058), (0, 1.385, 1.415, .052, .050, .050)], "head", "head", .045, power=2.3)
    b.loft([(.062, 1.665, 1.095, .035, .075, .085), (.05, 1.61, 1.13, .03, .06, .06)], "head", "head", .05); b.loft([(.070, 1.735, 1.135, .016, .020, .020), (.078, 1.715, 1.155, .016, .018, .018)], "head", "head", .035)
    b.loft([(.036, 1.415, 1.425, .02, .024, .024), (.03, 1.40, 1.44, .018, .02, .02)], "muzzle", "head", .035); b.loft([(0, 1.335, 1.385, .036, .026, .022), (0, 1.36, 1.34, .040, .03, .03)], "muzzle", "head", .035)
    eyes(b, (.083, 1.712, 1.150), (.017, .021, .021)); ear(b, (.050, 1.825, .985), (.078, (1.95 if pony else 1.985) + (.03 if zebra else 0), 1.005), .085, .030, turn=.55, bone="earL")
    d = V(0, -.68, .73); d /= np.linalg.norm(d); up = V(0, .73, .68) / np.linalg.norm(V(0, .73, .68)); b.marks.update(eye=(V(.083, 1.712, 1.150), .021), nostril=(V(.050, 1.412, 1.440), .02, d, up), mouth=(V(0, 1.765, 1.0), d, up, .56, .058))
    hoofed(b, .42, -.50, 1.0, low=1.12 if pony else 1.0, top=1.0, cloven=False, hoof=1.0)
    if zebra:
        for i in range(24): t = i / 23; b.sheet([[(s * .012 * (1 - u), 1.90 - t * .47 + .135 * u * math.sin(math.pi * (.12 + .85 * t)) ** .5, 1.05 - t * .66 + q * .022 - .03 * u) for q in (-1, 1)] for u in (0, .5, 1) for s in (0,)], "mane", "neck" if t > .12 else "head", .022, both=False)
        tail(b, [(0, 1.38, -.77, .035), (0, 1.25, -.87, .026), (0, .98, -.90, .018), (0, .80, -.90, .014)], tuft=(.42, .035))
    else:
        line = [(.012, 1.875 - t * .44, 1.03 - t * .60) for t in np.linspace(0, 1, 9)]; locks(b, line, .30 if pony else .24, .036, 28, out=.10 if not pony else .12); locks(b, [(-.02, 1.87, 1.03), (.02, 1.87, 1.03)], .24, .018, 5, bone="head", out=0, back=-.13, seed=7); brush(b, (0, 1.39, -.75), .95 if not pony else 1.08, .037, 18)
    def stripes(s, c):
        p = s.p; n = (fbm(p, .22, 9, 2) - .5) * .5; trunk_ = (p[:, 2] + .16 * np.maximum(0, 1.25 - p[:, 1]) * -np.sign(p[:, 2] + .15)) / .072; rump = (p[:, 1] - 1.05 + (p[:, 2] + .5) * .9) / .085; leg = p[:, 1] / .055; neck = (p[:, 2] - (p[:, 1] - 1.3) * .75) / .062; head = ((p[:, 1] - 1.6) * .9 + p[:, 0] * 2.6) / .042
        wave = np.where(s.is_("head", "muzzle"), head, np.where(s.is_("neck"), neck, np.where(p[:, 1] < .86, leg, np.where(p[:, 2] < -.34, rump, trunk_))))
        dark = step(-.12, .12, np.sin((wave + n) * math.pi * 2) + .05); dark *= np.where(s.is_("body") & (s.n[:, 1] < -.7), 0, 1); return mix(c, rgb("#17140f"), dark)
    look = dict(cheval=dict(base="#8a5a38", dark="#2a2018", legs="#1f1814", knee=.52), poney=dict(base="#8f6a48", under="#a8835c", dark="#241c16", mane="#2c241d"), zebre=dict(base="#ece6da", dark="#17140f", more=stripes, mane="#8a8478", muzzle="#241e1a", vary=.1))[kind]
    return coat(b, **look)



def grazer(name, H, L, front, rear, W, poll, nose, cheek, deep, mw, mh, eye, tall, low, top, neck=(.24, .13), hump=0.0, humpat=.75, xf=None, voxel=None, ears=None, look=None, horns=None, tailed=None, extra=None,
           sag=.02, hoof=1.0, cloven=True, lean=1.0, faced=None, neckw=.52, zf=.34, zb=-.36, legz=None, belly=0.0, k=.05):
    """Any grazing animal from its measures, in metres. H back height, L trunk length, front and rear depth, W width; poll and nose as (y, z)."""
    b = Beast(name, voxel or max(.004, H * .0095)); back, end = -.54 * L, .46 * L; rings = []
    table = ((0, -.16, .46, .40), (.10, -.03, .82, .82), (.30, -sag, .97, .98), (.52, -sag * 1.5, 1.0, 1.0), (.74, 0, 1.0, .86), (.90, -.06, .86, .60), (1, -.24, .50, .34))
    for t, drop, share, wide in table:
        depth = (rear + (front - rear) * step(.15, .75, np.float32(t))) * share + belly * math.sin(math.pi * min(1, t * 1.2)); y = H + drop * front + hump * math.exp(-((t - humpat) / .2) ** 2)
        rings.append((back + (end - back) * t, y - depth * .48, W * .5 * wide, depth * .48, depth * .52))
    trunk(b, rings, k=.04 * H); base = (H - front * .34 + hump * .35, end - .16 * L); P = V(0, *poll); start = V(0, *base); up = P - start
    neckhead(b, (0, *base), (0, *poll), None); nk = []
    for t in (0, .36, .72, 1): h = neck[0] + (neck[1] - neck[0]) * t; nk.append((0, base[0] + up[1] * t + .03 * H * math.sin(math.pi * t) * (1 if up[1] > .1 else 0), base[1] + up[2] * t, h * neckw * (1.12 - .12 * t), h, h * .95))
    b.loft(nk, "neck", "neck", .07 * H); face(b, poll, nose, cheek, deep, mw, mh, eye, k=.032 * H, **(faced or {}))
    if ears: e = ears; [b.bone("ear" + q, V(*e["base"]) * V(o, 1, 1), "head") for q, o in (("L", 1), ("R", -1))]; ear(b, e["base"], e["tip"], e["wide"], e.get("cup", e["wide"] * .3), bone="earL", turn=e.get("turn", .5), thick=max(.003, .004 * H), blunt=e.get("blunt", .6))
    hoofed(b, (legz or (zf * L, 0))[0], legz[1] if legz else zb * L, tall, low, top, xf or W * .30, k=.045 * H, hoof=hoof, cloven=cloven, lean=lean)
    if horns: horns(b)
    if tailed: tailed(b)
    if extra: extra(b)
    return coat(b, knee=.5 * tall, **(look or {}))


def horn(b, points, r0, r1=.004, sides=10, ribs=0, flat=1.0, bone="head", tag="horn"):
    """A curved horn through its points, thinner and thinner; `ribs` rings it."""
    pts = smooth_nodes([(*p, 0) for p in points], 6)[:, :3]; n = len(pts); rings = []
    for i, p in enumerate(pts):
        t = i / (n - 1); r = r0 + (r1 - r0) * t ** 1.1; r *= 1 + (.13 * math.sin(t * ribs * 2 * math.pi) if ribs and t < .8 else 0); rings.append((*p, r, r * flat, r * flat))
    b.tube(rings, tag, bone, sides=sides, steps=1)


def antlers(b, root, beam, tines, r):
    horn(b, [root] + beam, r, .006 * r / .02, sides=8)
    for i, (a, *c) in enumerate(tines): horn(b, [a] + c, r * .62, .003 * r / .02, sides=6)


def patches(color, size, share, seed=5, tags=("body", "leg", "neck"), soft=.02):
    return lambda s, c: mix(c, rgb(color), step(share - soft, share + soft, 1 - fbm(s.p, size, seed, 2)) * s.is_(*tags))


def cow(name="vache"):
    def udder(b): b.loft([(.04, .60, -.36, .09, .10, .11), (.04, .60, -.22, .08, .09, .09)], "udder", "root", .05); b.tube([(.07, .53, -.36, .016), (.07, .46, -.36, .013)], "udder", "root"); b.tube([(.07, .53, -.25, .016), (.07, .46, -.25, .013)], "udder", "root")
    spots = patches("#2b2320", .75, .50, 11, ("body", "leg", "neck", "head"))
    def more(s, c):
        c = spots(s, c); blaze = step(.045, .025, s.p[:, 0]) * s.is_("head"); c = mix(c, rgb("#efe9dd"), blaze); c = mix(c, rgb("#efe9dd"), step(.55, .45, s.p[:, 1]) * s.is_("leg")); return np.where(s.is_("udder")[:, None], rgb("#e0a595"), c)
    return grazer(name, 1.38, 1.62, .78, .66, .62, (1.40, 1.05), (1.02, 1.42), .125, .13, .092, .070, .019, .86, 1.25, 1.0, neck=(.30, .16), voxel=.013, belly=.05, cloven=True,
        ears=dict(base=(.11, 1.40, 1.05), tip=(.30, 1.35, 1.01), wide=.12, turn=1.4, cup=.04), horns=lambda b: horn(b, [(.075, 1.48, 1.04), (.15, 1.51, 1.05), (.19, 1.58, 1.10)], .024),
        tailed=lambda b: tail(b, [(0, 1.32, -.86, .035), (0, 1.15, -.93, .022), (0, .75, -.93, .014)], tuft=(.26, .035)), extra=udder, look=dict(base="#ece6da", muzzle="#b98a7c", more=more, vary=.1, horn="#cfc4ac"))


def gnou():
    def more(s, c): return mix(c, rgb("#2a2826"), .75 * step(.55, .8, np.sin(s.p[:, 2] / .032 + 4 * noise(s.p, .3, 3))) * s.is_("body", "neck") * step(-.15, .2, s.p[:, 2]) * step(.85, 1.05, s.p[:, 1]))
    def hair(b):
        locks(b, [(.01, 1.46, .86), (.01, 1.40, .60), (.01, 1.32, .36)], .22, .045, 18, out=.06); locks(b, [(0, 1.10, .98), (0, .98, .72), (0, .86, .52)], .20, .045, 16, out=0, bone="neck", seed=9)
    return grazer("gnou", 1.24, 1.42, .66, .46, .44, (1.32, .92), (.92, 1.20), .088, .105, .070, .058, .016, .82, .95, .82, neck=(.24, .14), hump=.09, voxel=.011,
        faced=dict(roman=.35), ears=dict(base=(.075, 1.34, .92), tip=(.22, 1.33, .87), wide=.075, turn=1.3), horns=lambda b: horn(b, [(.03, 1.41, .92), (.17, 1.37, .94), (.27, 1.42, .97), (.26, 1.54, .98), (.21, 1.60, .97)], .040),
        tailed=lambda b: tail(b, [(0, 1.12, -.76, .028), (0, .95, -.82, .02), (0, .72, -.82, .014)], tuft=(.48, .04)), extra=hair, look=dict(base="#6f6b68", under="#5d564f", dark="#26221f", mane="#1c1917", more=more, horn="#3a342e"))


def bison():
    def hair(b):
        b.loft([(0, 1.30, .52, .33, .42, .42), (0, 1.22, .88, .27, .33, .36), (0, 1.17, 1.05, .20, .22, .24)], "wool", "neck", .10); locks(b, [(.03, .97, 1.20), (.03, .93, 1.08)], .30, .05, 9, "wool", "head", out=.02)
        locks(b, [(.27, .80, .30), (.30, .82, .48), (.24, .84, .64)], .34, .06, 12, "wool", "root", out=.02, both=True, seed=3)
    def more(s, c):
        z = s.p[:, 2] + .16 * (noise(s.p, .16, 4) - .5); wool = .6 + .85 * fbm(s.p, .05, 7, 3); c = mix(c, rgb("#8a6038") * wool[:, None], step(.02, .20, z) * ~s.is_("horn", "eye", "hoof", "ear")); c = mix(c, rgb("#2f2018") * wool[:, None], np.maximum(step(.50, .82, z), step(.02, .2, z) * step(1.0, .8, s.p[:, 1])) * ~s.is_("horn", "eye", "hoof", "ear"))
        return c
    b = grazer("bison", 1.42, 1.95, .98, .66, .72, (1.30, 1.16), (.82, 1.42), .15, .17, .098, .08, .018, .78, 1.2, 1.15, neck=(.42, .28), hump=.38, humpat=.66, voxel=.016, sag=.0, legz=(.55, -.66),
        ears=dict(base=(.16, 1.24, 1.12), tip=(.27, 1.20, 1.08), wide=.09, turn=1.3), horns=lambda b: horn(b, [(.14, 1.36, 1.14), (.27, 1.38, 1.15), (.32, 1.50, 1.16), (.29, 1.58, 1.16)], .042),
        tailed=lambda b: tail(b, [(0, 1.26, -1.03, .03), (0, 1.05, -1.10, .02), (0, .85, -1.10, .014)], tuft=(.24, .03)), extra=hair, look=dict(base="#5e4230", under="#3a2a20", legs="#2a1e17", dark="#1c1410", more=more, horn="#2c2723"))
    b.relief = lambda s: np.where(s.is_("wool", "tuft"), .022 * (fbm(s.p, .07, 21, 3) - .5), 0) + np.where(s.is_("body"), .014 * step(.0, .25, s.p[:, 2]) * (fbm(s.p, .06, 23, 3) - .5), 0); return b


def muskox():
    def hair(b):
        b.loft([(0, 1.03, -.92, .30, .26, .46), (0, .96, -.50, .42, .36, .52), (0, .98, .10, .45, .40, .56), (0, 1.05, .55, .38, .40, .58), (0, 1.02, .82, .25, .26, .40)], "coat", "root", .10)
        locks(b, [(.36, .66, -.85), (.45, .62, -.4), (.48, .60, .1), (.42, .62, .55), (.24, .66, .85)], .42, .085, 26, "coat", "root", out=.02, both=True, back=.02)
    def boss(b): horn(b, [(.012, 1.30, 1.07), (.13, 1.27, 1.09), (.21, 1.12, 1.10), (.23, .98, 1.13), (.27, .95, 1.22), (.30, 1.03, 1.27)], .068, .008, flat=.75)
    def more(s, c): c = np.where(s.is_("coat")[:, None], rgb("#3d2d22") * (.55 + 1.0 * fbm(s.p * V(1, .22, 1), .06, 7, 3))[:, None], c); return mix(c, rgb("#a08c6c"), step(1.24, 1.34, s.p[:, 1]) * step(.35, .0, np.abs(s.p[:, 2])) * s.is_("coat") * .8)
    b = grazer("boeuf-musque", 1.32, 1.70, .72, .62, .62, (1.20, 1.05), (.80, 1.32), .125, .14, .078, .066, .016, .62, 1.25, 1.1, neck=(.34, .22), hump=.10, voxel=.015, legz=(.50, -.58),
        horns=boss, extra=hair, look=dict(base="#3b2c22", legs="#b9a78a", dark="#211813", more=more, horn="#b3a184"))
    b.relief = lambda s: np.where(s.is_("coat"), .02 * (fbm(s.p * V(1, .25, 1), .06, 21, 3) - .5), 0); return b


def goat(kind):
    W = dict(chevre=("#d9cfba", "#efe8da", "#3a322a"), mouflon=("#7c5236", "#e9e0cf", "#241b15"), bouquetin=("#8d7657", "#d8ccb4", "#3a3028"), mouton=("#ece5d6", None, "#3b332c"))[kind]
    def curl(turns, r, x0, spread):  # A ram's horn: a spiral opening outwards.
        return [(x0 + spread * t, .86 + r * math.sin(1.9 - t * turns * 2 * math.pi) * (1 - .25 * t) - r * .62, .545 + r * math.cos(1.9 - t * turns * 2 * math.pi) * (1 - .25 * t)) for t in np.linspace(0, 1, 9)]
    horns = dict(chevre=lambda b: horn(b, [(.025, .955, .555), (.04, 1.06, .52), (.065, 1.13, .44), (.10, 1.14, .35)], .017, ribs=6), bouquetin=lambda b: horn(b, [(.028, .955, .56), (.06, 1.15, .53), (.11, 1.30, .38), (.15, 1.33, .18), (.17, 1.27, .04)], .032, .008, ribs=11, flat=1.25),
                 mouflon=lambda b: horn(b, curl(.80, .105, .040, .115), .030, .007, ribs=12, flat=1.15), mouton=None)[kind]
    def extra(b):
        if kind in ("chevre", "bouquetin"): locks(b, [(0, .78, .70), (0, .775, .665)], .13 if kind == "chevre" else .07, .018, 5, "tuft", "head", out=0, thick=.006)
        if kind == "mouton":
            b.loft([(0, .60, -.46, .17, .17, .20), (0, .58, -.25, .235, .215, .24), (0, .58, .05, .245, .22, .25), (0, .60, .28, .20, .20, .23), (0, .66, .38, .14, .16, .17)], "wool", "root", .04); b.loft([(0, .70, .36, .115, .13, .14), (0, .84, .48, .085, .095, .10), (0, .925, .545, .06, .045, .05)], "wool", "neck", .04)
    def more(s, c):
        p = s.p
        if kind == "mouton": return np.where(s.is_("wool")[:, None], rgb("#e6dcc6") * (.72 + .5 * fbm(p, .04, 7, 3))[:, None], mix(c, rgb("#3b332c"), s.is_("head", "muzzle", "leg", "ear") * 1.0))
        if kind == "mouflon": c = mix(c, rgb("#e2d6c0"), step(.13, .09, np.linalg.norm((p - V(.19, .66, -.05)) / V(1, 1, 1.4), axis=1)) * s.is_("body") * .85); c = mix(c, rgb("#efe7d8"), step(.40, .34, p[:, 1]) * s.is_("leg"))
        if kind == "bouquetin": c = mix(c, rgb("#2f261f"), step(.42, .36, p[:, 1]) * step(-.02, .03, s.n[:, 2]) * s.is_("leg") * .85)
        if kind == "chevre": c = patches("#7b5a40", .5, .53, 17, ("body", "neck", "leg", "head"))(s, c)
        return c
    b = grazer(kind, .80, .86, .40, .35, .30, (.93, .53), (.74, .75), .058, .062, .034, .032, .0115, .50, .62, .50, neck=(.15, .085), voxel=.0072, belly=.02,
        ears=dict(base=(.050, .925, .52), tip=(.155, .915 if kind != "chevre" else .885, .50), wide=.052, turn=1.35), horns=horns, tailed=lambda b: tail(b, [(0, .76, -.46, .022), (0, .72, -.52, .018), (0, .66 if kind != "mouton" else .52, -.53, .010)]), extra=extra,
        look=dict(base=W[0], under=W[1], dark=W[2], more=more, horn="#6b5a45", eye="#6b4a16", tail=W[0] if kind == "chevre" else None))
    if kind == "mouton": b.relief = lambda s: np.where(s.is_("wool"), .016 * (cells(s.p, .03, 5)[0] * -1 + .5), 0); b.hair["depth"] = .08
    return b


def deer(kind):
    """The slim deer and antelopes, from the roe to the moose."""
    m = dict(chevreuil=(.68, .72), gazelle=(.68, .72), antilope=(.88, .92), antilocapre=(.90, .95))
    look = dict(chevreuil=dict(base="#9c6238", under="#d9bd97", dark="#2a1d15", ear="#d8c8b0"), gazelle=dict(base="#c98f52", under="#f4eee2", dark="#2a1f18", line=.40, ear="#e0d2bc"), antilope=dict(base="#b8733c", under="#f1e8d8", dark="#241a14", line=.36, ear="#e3d6c2"),
                antilocapre=dict(base="#c08a50", under="#f4eee0", dark="#241c16", line=.46, ear="#e3d6c2"), **{"cerf-de-virginie": dict(base="#a06f48", under="#efe4d0", dark="#2a1f18", line=.30, ear="#e6d9c6")})[kind]
    H, L = m.get(kind, (.98, 1.12)); q = H / .90
    def horns(b):
        t = lambda *v: tuple(V(*v) * q)
        if kind == "chevreuil": antlers(b, t(.028, 1.245, .60), [t(.04, 1.36, .59), t(.055, 1.46, .56), t(.05, 1.54, .55)], [(t(.045, 1.39, .585), t(.05, 1.44, .64), t(.05, 1.48, .67)), (t(.055, 1.46, .56), t(.062, 1.49, .51), t(.065, 1.53, .48))], .016 * q)
        if kind == "cerf-de-virginie": antlers(b, t(.03, 1.24, .60), [t(.09, 1.33, .52), t(.20, 1.42, .50), t(.25, 1.50, .62), t(.21, 1.55, .76)], [(t(.055, 1.27, .56), t(.055, 1.34, .60), t(.05, 1.38, .62)), (t(.15, 1.385, .505), t(.145, 1.50, .52), t(.14, 1.58, .54)), (t(.22, 1.44, .52), t(.225, 1.54, .55), t(.215, 1.62, .575)), (t(.25, 1.50, .62), t(.245, 1.58, .645), t(.235, 1.63, .66))], .019 * q)
        if kind == "gazelle": horn(b, [t(.028, 1.235, .60), t(.045, 1.36, .575), t(.075, 1.46, .51), t(.07, 1.55, .50)], .016 * q, ribs=12)
        if kind == "antilope": horn(b, [t(.028, 1.235, .60), t(.05, 1.38, .57), t(.13, 1.47, .47), t(.155, 1.58, .44), t(.10, 1.68, .47)], .018 * q, ribs=14)
        if kind == "antilocapre": horn(b, [t(.045, 1.235, .62), t(.055, 1.40, .61), t(.06, 1.50, .58), t(.03, 1.55, .52)], .024 * q, flat=1.6); horn(b, [t(.055, 1.37, .62), t(.06, 1.41, .67)], .018 * q)
    def more(s, c):
        p = s.p / q
        rump = step(.20, .16, np.linalg.norm((p - V(0, .74, -.54)) / V(1, 1.2, .8), axis=1)) * s.is_("body", "leg"); c = mix(c, rgb("#f3ecdf"), rump * (kind != "cerf-de-virginie"))
        c = mix(c, rgb("#f1e8d8"), step(.10, .06, np.abs(p[:, 1] - 1.02)) * step(.02, .2, s.n[:, 2]) * s.is_("neck") * step(.10, .04, p[:, 0]))
        if kind == "gazelle": u = np.clip((p[:, 2] + .36) / .62, 0, 1); band = step(1.15, .85, np.abs(p[:, 1] - .70 + .07 * u + .02 * (noise(p, .06, 5) - .5)) / (.012 + .032 * np.sin(np.pi * np.clip(u, .0, .97)) ** .6)) * step(-.40, -.30, p[:, 2]) * step(.30, .22, p[:, 2]); c = mix(c, rgb("#2b1f17"), band * s.is_("body", "leg"))
        if kind in ("gazelle", "antilope"):
            at, _ = b_["b"].marks["eye"]; P, d, up, long, mh = b_["b"].marks["mouth"]; along, high = (s.p - P) @ d / long, (s.p - P) @ up; c = mix(c, rgb("#f4ecdd"), step(.024 * q, .012 * q, np.abs(high - .036 * q + along * .02)) * step(.25, .35, along) * step(.95, .85, along) * s.is_("head") * .8); c = mix(c, rgb("#33241a"), step(.012 * q, .005 * q, np.abs(high - .012 * q + along * .012)) * step(.38, .44, along) * step(.9, .8, along) * s.is_("head"))
        if kind == "antilocapre": band = np.minimum(np.abs(p[:, 1] - .98 - .45 * (p[:, 2] - .45)), np.abs(p[:, 1] - 1.12 - .45 * (p[:, 2] - .45))); c = mix(c, rgb("#f3ecdf"), step(.034, .024, band) * s.is_("neck") * step(-.1, .1, s.n[:, 2] + .4)); c = mix(c, rgb("#1f1814"), step(1.07, 1.02, p[:, 1]) * s.is_("head") * step(1.0, .9, p[:, 1] - .1))
        return c
    b_ = {}; b = grazer(kind, H, L, .40 * q, .34 * q, .27 * q, (1.20 * q, .60 * q), (1.06 * q, .86 * q), .052 * q, .056 * q, .024 * q, .024 * q, .0135 * q ** .6, .63 * q, .54 * q, .56 * q, neck=(.135 * q, .068 * q), voxel=.0078 * q,
        ears=dict(base=(.042 * q, 1.225 * q, .58 * q), tip=(.135 * q, 1.345 * q, .55 * q), wide=.072 * q, turn=.9), horns=horns, tailed=lambda b: tail(b, [(0, .84 * q, -.50 * q, .022 * q), (0, .80 * q, -.575 * q, .024 * q), (0, .70 * q if kind != "cerf-de-virginie" else .62 * q, -.60 * q, .010 * q)]), look=dict(more=more, horn="#3d332a" if kind in ("gazelle", "antilope", "antilocapre") else "#8a7355", **look))
    b_["b"] = b; return b


def moose():
    def palms(b):
        horn(b, [(.05, 1.86, 1.06), (.22, 1.90, 1.02), (.36, 1.95, 1.00)], .034, .026)
        fan = []
        for i, u in enumerate(np.linspace(0, 1, 6)):
            row = []
            for j, w in enumerate(np.linspace(-1, 1, 9)): row.append((.32 + u * (.50 - .10 * w * w + (.05 * (j % 2) if i == 5 else 0)), 1.94 + .30 * u ** 1.7 + .10 * w * w * u, .98 + .04 * u + .36 * w * (.18 + .82 * u ** .7)))
            fan.append(row)
        b.sheet(fan, "horn", "head", .018)
        for j in range(7): w = -1 + j / 3; x = .80 - .10 * w * w; horn(b, [(x, 2.23 + .10 * w * w, 1.02 + .35 * w), (x + .08, 2.32 + .10 * w * w, 1.02 + .42 * w), (x + .11, 2.44 + .10 * w * w, 1.02 + .46 * w)], .019, .004, sides=6)
        horn(b, [(.36, 1.95, 1.05), (.40, 1.97, 1.22), (.38, 2.06, 1.34)], .022, .005, sides=6)
    def bell(b): b.loft([(0, 1.56, 1.08, .045, .08, .08), (0, 1.42, 1.13, .034, .07, .07), (0, 1.28, 1.15, .020, .05, .05)], "head", "head", .06); b.loft([(0, 1.52, 1.42, .072, .075, .07), (0, 1.43, 1.57, .080, .07, .075), (0, 1.375, 1.615, .066, .05, .05)], "muzzle", "head", .06)
    return grazer("elan", 1.72, 1.62, .78, .58, .56, (1.76, 1.02), (1.42, 1.56), .098, .115, .070, .070, .018, 1.12, 1.15, .95, neck=(.27, .17), hump=.17, voxel=.014, faced=dict(roman=.55, nostril=(.93, .75, .2)), legz=(.52, -.62),
        ears=dict(base=(.075, 1.84, .99), tip=(.20, 2.00, .93), wide=.12, turn=.9), horns=palms, extra=bell, tailed=lambda b: tail(b, [(0, 1.56, -.88, .03), (0, 1.50, -.93, .025), (0, 1.43, -.94, .012)]), look=dict(base="#4a3526", under="#3a2a1f", legs="#a39684", dark="#1f1712", horn="#a5895f", muzzle="#5a4a3d", more=lambda s, c: mix(c, rgb("#2c2019"), step(1.30, .95, s.p[:, 1]) * s.is_("body") * .7)))


def reindeer():
    def rack(b):
        antlers(b, (.04, 1.42, .82), [(.13, 1.52, .66), (.27, 1.66, .55), (.34, 1.86, .60), (.31, 2.05, .74), (.27, 2.12, .88)], [((.06, 1.445, .79), (.055, 1.47, .92), (.04, 1.47, 1.05)), ((.17, 1.56, .62), (.19, 1.62, .78), (.20, 1.70, .88)), ((.33, 1.80, .58), (.36, 1.86, .46), (.37, 1.95, .42)), ((.34, 1.93, .65), (.37, 2.05, .60), (.38, 2.16, .60)), ((.32, 2.02, .72), (.33, 2.15, .76), (.33, 2.24, .80))], .020)
        b.sheet([[(.045 + .012 * u, 1.46 + .15 * u * (.4 + .6 * w), .96 + .09 * w - .02 * u) for w in (0, .5, 1)] for u in (0, .5, 1)], "horn", "head", .010)
    def ruff(b): locks(b, [(.03, 1.18, .74), (.05, 1.04, .62), (.05, .92, .50)], .22, .05, 14, "tuft", "neck", out=.03, both=True)
    return grazer("renne", 1.12, 1.24, .54, .46, .40, (1.36, .78), (1.13, 1.10), .070, .078, .046, .044, .015, .68, .85, .72, neck=(.21, .115), voxel=.0098, legz=(.40, -.46), hoof=1.2, belly=.03,
        ears=dict(base=(.055, 1.38, .76), tip=(.15, 1.42, .72), wide=.065, turn=1.1), horns=rack, extra=ruff, tailed=lambda b: tail(b, [(0, 1.02, -.68, .03), (0, .96, -.73, .025), (0, .89, -.73, .012)]),
        look=dict(base="#7d6a58", under="#a99b88", legs="#4a3c32", dark="#2a221c", mane="#d9cfbf", horn="#7b6248", muzzle="#b5a796", more=lambda s, c: mix(c, rgb("#d8cdbc"), step(.42, .62, s.p[:, 2] + .3 * (s.p[:, 1] - 1.0) + .2 * (noise(s.p, .12, 4) - .5)) * s.is_("body", "neck") * step(.95, .80, s.p[:, 2]) * .85)))


def giraffe():
    b = Beast("girafe", .028); trunk(b, [(-1.0, 2.25, .15, .16, .24), (-.80, 2.35, .30, .30, .40), (-.45, 2.42, .37, .36, .48), (.0, 2.52, .40, .44, .56), (.40, 2.66, .36, .52, .62), (.72, 2.70, .24, .42, .52), (.90, 2.62, .13, .22, .26)], k=.10)
    neckhead(b, (0, 2.8, .62), (0, 4.62, 1.32)); b.loft([(0, 2.86, .60, .22, .46, .42), (0, 3.35, .86, .155, .27, .26), (0, 3.95, 1.09, .115, .185, .18), (0, 4.45, 1.25, .098, .145, .14), (0, 4.64, 1.32, .09, .11, .12)], "neck", "neck", .14)
    face(b, (4.66, 1.32), (4.28, 1.88), .118, .115, .062, .060, .026, k=.05)
    for e, s in (("L", 1), ("R", -1)): b.bone("ear" + e, (.09 * s, 4.70, 1.30), "head")
    ear(b, (.095, 4.70, 1.29), (.30, 4.76, 1.24), .13, .04, bone="earL", turn=1.3); horn(b, [(.055, 4.74, 1.36), (.06, 4.84, 1.33), (.065, 4.91, 1.31)], .028, .030, tag="ossicone")
    hoofed(b, .62, -.62, 1.95, low=1.75, top=1.65, xf=.22, k=.10, hoof=1.1, lean=.52); tail(b, [(0, 2.40, -1.02, .05), (0, 2.0, -1.12, .03), (0, 1.55, -1.12, .02)], tuft=(.62, .05)); locks(b, [(0, 4.60, 1.22), (0, 3.9, .93), (0, 3.2, .52)], .01, .055, 30, "crest", "neck", out=0, back=.10, thick=.03)
    def more(s, c):
        near, second, who = cells(s.p * V(1, 1, 1), .255, 7); size = np.where(s.is_("neck"), .8, 1); near2, second2, who2 = cells(s.p, .165, 8); small = s.is_("leg", "neck", "head"); gap = np.where(small, second2 - near2, second - near); tone = np.where(small, who2, who)
        patch = step(.10, .15, gap) * step(.55, .95, s.p[:, 1]) * ~s.is_("muzzle", "eye", "ear", "horn"); patch *= np.where(s.is_("head"), .55, 1) * np.where(s.is_("body") & (s.n[:, 1] < -.8), .2, 1); c = mix(c, rgb("#8a5226")[None] * (.75 + .5 * tone)[:, None], patch)
        c = np.where(s.is_("crest")[:, None], rgb("#6b3f1f"), c); return np.where(s.is_("ossicone")[:, None], np.where((s.p[:, 1] > 4.86)[:, None], rgb("#1f1712"), rgb("#b98a55")), c)
    b = coat(b, base="#e6cb98", under="#f1e4c8", dark="#2a1f16", muzzle="#8d7257", knee=.6, more=more, mane="#1f1712", ear="#f0e6d2"); b.hair.update(length=.05, width=.007, depth=.12); return b


def boarlike(kind):
    """Pigs: a wedge of a body on short legs and a flat disc of a nose."""
    n = dict(cochon=(.78, 1.12, .48, .44, .42), pecari=(.50, .62, .32, .27, .24), phacochere=(.72, 1.0, .42, .34, .34), sanglier=(.84, 1.12, .55, .43, .37))[kind]; H, L, F, R, W = n; q = H / .72; low = .72 * q ** .8
    def snout(b):
        P, d, up, long, mh = b.marks["mouth"]; tip = P + d * long; b.loft([(*(tip - d * .05 * q), .040 * q, .040 * q, .038 * q), (*(tip + d * .012 * q), .048 * q, .046 * q, .044 * q)], "muzzle", "head", .012 * q, power=3)
        b.marks["nostril"] = (tip + d * .045 * q + V(.018 * q, 0, 0), .009 * q, up, d)
        if kind == "phacochere":
            horn(b, [(.052, .52, .80), (.115, .53, .83), (.15, .60, .83), (.12, .68, .81)], .016, tag="tusk"); horn(b, [(.050, .50, .78), (.09, .52, .80), (.10, .57, .79)], .011, tag="tusk")
            b.loft([(.10, .62, .70, .03, .03, .03), (.135, .625, .70, .014, .014, .014)], "head", "head", .02); b.loft([(.085, .56, .79, .022, .02, .02), (.11, .565, .79, .01, .01, .01)], "head", "head", .02)
            locks(b, [(.01, .93, .52), (.01, .84, .30), (.01, .76, 0), (.01, .74, -.25)], .20, .04, 26, out=.07, seed=5)
        if kind == "sanglier":
            for a, r, w in ((.80, .0125, 1.0), (.88, .008, .8)):
                r0 = P + d * long * a; horn(b, [(.034, r0[1] - .038, r0[2]), (.066 * w + .006, r0[1] - .020, r0[2] + .012), (.070 * w + .006, r0[1] + .028 * w, r0[2] - .002)], r, tag="tusk")
            [locks(b, [(x, .865 - x, .52), (x, .905 - x, .30), (x, .865 - x, .02), (x, .80 - x, -.34)], .09, .026, 58, out=.03, seed=7 + i, back=.13, droop=1.7) for i, x in enumerate((.006, .028))]
        if kind == "pecari": locks(b, [(.01, .57, .26), (.01, .54, 0), (.01, .52, -.2)], .06, .03, 20, out=.04, back=.05)
    def curly(b):
        if kind == "cochon": tail(b, [(.03 * math.cos(t * 9), .66 + .03 * math.sin(t * 9) - .04 * t, -.60 - .10 * t, .012 - .006 * t) for t in np.linspace(0, 1, 9)])
        elif kind == "sanglier": tail(b, [(0, .72, -.62, .017), (0, .62, -.68, .012), (0, .46, -.685, .008)], tuft=(.13, .014))
        elif kind == "phacochere": tail(b, [(0, .66, -.54, .016), (0, .60, -.60, .011), (0, .40, -.60, .008)], tuft=(.10, .012))
    def more(s, c):
        c = np.where(s.is_("tusk")[:, None], rgb("#e6dcc2"), c)
        if kind == "pecari": c = mix(c, rgb("#b3ab98"), step(.045, .03, np.abs(s.p[:, 2] - .17 - .35 * (s.p[:, 1] - .4))) * s.is_("body", "neck", "leg") * step(.25, .35, s.p[:, 1])); c = mix(c, c * 1.9, step(.6, .75, noise(s.p, .012, 4)) * .6)
        return c
    looks = dict(cochon=dict(base="#e3ab98", under="#ecc0ae", dark="#a8705f", muzzle="#d98f7e", hoof="#8a7360", vary=.12, lips=False), pecari=dict(base="#4e463e", under="#6a6155", dark="#211c18", lips=False), phacochere=dict(base="#75665a", under="#86776a", dark="#2b231d", mane="#7a4f2c", lips=False), sanglier=dict(base="#54463a", under="#6b5b4b", dark="#1d1713", legs="#241d19", muzzle="#6e5a4e", mane="#2a211b", lips=False))[kind]
    head = dict(cochon=((.72, .58), (.50, .90), .10, .12, .042, .044), pecari=((.47, .33), (.31, .58), .068, .075, .024, .025), phacochere=((.72, .52), (.47, .90), .098, .10, .056, .048), sanglier=((.80, .60), (.475, .955), .112, .160, .043, .052))[kind]
    b = grazer(kind, H, L, F, R, W, *head, .010 * q ** .6, .37 * q if kind != "phacochere" else .44, low * (.90 if kind == "sanglier" else 1), .62 * q, neck=(.20 * q, .15 * q), voxel=.0078 * q ** .8, belly=.03 if kind == "cochon" else 0, faced=dict(at=.34 if kind != "phacochere" else .16, eyeup=.5, nostril=(1, .4, 0)), hump=.04 if kind != "cochon" else 0,
        ears=dict(base=(.075 * q, head[0][0] + .06 * q, head[0][1] - .01), tip=((.13 if kind != "cochon" else .15) * q, head[0][0] + (.19 if kind != "cochon" else .15) * q, head[0][1] + (.0 if kind != "cochon" else .10)), wide=(.10 if kind == "cochon" else .06) * q, turn=.7), horns=snout, tailed=curly, neckw=.62, look=looks)
    if kind == "phacochere": b.hair["depth"] = .12; b.relief = lambda s: .004 * (fbm(s.p, .03, 33, 3) - .5) * ~s.is_("eye", "tusk", "mane")
    if kind == "sanglier": b.hair.update(depth=.42, bump=.7, length=.05)
    if kind == "cochon": b.hair.update(depth=.05, bump=.15)
    return b


def tapir():
    def trunkle(b):
        P, d, up, long, mh = b.marks["mouth"]; tip = P + d * long; b.loft([(*(tip - d * .10 + up * .02), .042, .045, .04), (*(tip - d * .01 + up * .01), .036, .036, .034), (*(tip + d * .015 - V(0, .03, 0)), .030, .028, .028)], "muzzle", "head", .03)
        locks(b, [(0, 1.0, .74), (0, 1.0, .56), (0, .96, .36)], .02, .04, 24, out=.0, back=.05, thick=.02)
    return grazer("tapir", .95, 1.30, .54, .52, .46, (.93, .74), (.68, 1.04), .092, .108, .046, .046, .011, .50, .95, .82, neck=(.24, .16), voxel=.0098, belly=.03, neckw=.6, extra=trunkle, sag=.0, hoof=1.1,
        ears=dict(base=(.078, .985, .72), tip=(.125, 1.09, .69), wide=.075, turn=.8, blunt=.35), tailed=lambda b: tail(b, [(0, .82, -.70, .02), (0, .78, -.74, .012)]), look=dict(base="#4b3d33", under="#6a594b", dark="#1f1915", more=lambda s, c: mix(c, rgb("#e8e0d2"), step(.115, .125, np.linalg.norm(s.p[:, 1:] - np.array([1.12, .70]), axis=1) * -1 + .25) * s.is_("ear") * step(1.105, 1.115, s.p[:, 1]))))


def pillar_legs(b, zf, zb, x, hip, r, toe, k, back=1.0):
    """Thick straight legs that end in a round foot with nails."""
    for i, (z, bend) in enumerate(((zf, .02), (zb, -.05))):
        s = back if i else 1; f = "2" if i == 0 else "3"
        for n, side in ((f, 1), (str(i), -1)): b.bone("leg" + n, (x * side, hip, z)); b.bone("shin" + n, (x * side, hip * .48, z - bend), "leg" + n)
        b.loft([(x, hip, z, r * 1.25, r * 1.7, r * 1.7), (x, hip * .75, z + bend * .4, r * 1.12, r * 1.3, r * 1.3), (x, hip * .50, z - bend, r * .88, r * .95, r * .95)], "leg", "leg" + f, k)
        b.loft([(x, hip * .48, z - bend, r * .86, r * .93, r * .93), (x, hip * .26, z - bend, r * .74, r * .78, r * .78), (x, hip * .10, z, r * .86, r * .94, r * .90), (x, 0, z + .02, toe, toe * 1.12, toe * 1.04)], "leg", "shin" + f, k * .4)
        for a in (-.75, 0, .75): b.loft([(x + math.sin(a) * toe * .93, toe * .34, z + .02 + math.cos(a) * toe * 1.05, toe * .27, toe * .22, toe * .22), (x + math.sin(a) * toe * 1.0, .0, z + .02 + math.cos(a) * toe * 1.14, toe * .30, toe * .2, toe * .2)], "hoof", "shin" + f, .008)


def wrinkles(size, deep):
    """Folds and cracks of a bare hide."""
    def relief(s): a, b, _ = cells(s.p * V(1, 1.6, 1), size, 3); c, d, _ = cells(s.p, size * .35, 5); return (-deep * step(.16, .0, b - a) - deep * .4 * step(.2, 0, d - c)) * ~s.is_("eye", "horn", "hoof") + deep * .8 * (fbm(s.p, size * 2, 6, 2) - .5)
    return relief


def elephant():
    b = Beast("elephant", .034, True); trunk(b, [(-1.55, 2.25, .32, .34, .50), (-1.25, 2.32, .66, .62, .80), (-.65, 2.28, .84, .78, .92), (.10, 2.30, .86, .80, .92), (.75, 2.38, .72, .80, .86), (1.20, 2.40, .46, .58, .62)], k=.16)
    neckhead(b, (0, 2.6, 1.0), (0, 2.75, 1.45), None); b.loft([(0, 2.55, 1.05, .45, .58, .60), (0, 2.72, 1.50, .36, .46, .50)], "neck", "neck", .2)
    b.loft([(0, 2.86, 1.42, .34, .40, .44), (0, 2.80, 1.72, .38, .42, .50), (0, 2.62, 2.0, .30, .34, .38), (0, 2.38, 2.14, .23, .24, .26)], "head", "head", .14)
    for i in range(7): b.bone(f"trunk{i}", (0, [2.38, 2.05, 1.72, 1.38, 1.05, .74, .48][i], [2.16, 2.27, 2.33, 2.35, 2.35, 2.34, 2.36][i]), "head" if i == 0 else f"trunk{i-1}")
    path = [(0, 2.42, 2.12, .24, .23, .23), (0, 2.05, 2.28, .185, .18, .18), (0, 1.72, 2.34, .155, .15, .15), (0, 1.38, 2.36, .13, .128, .128), (0, 1.05, 2.36, .112, .11, .11), (0, .74, 2.35, .098, .095, .095), (0, .48, 2.38, .088, .084, .084), (0, .28, 2.47, .080, .070, .070)]
    for i in range(7): b.loft(path[i:i + 2], "trunk", f"trunk{i}", .05 if i else .12)
    b.loft([(0, 2.16, 1.86, .14, .13, .15), (0, 2.02, 2.02, .09, .08, .09)], "head", "head", .10); eyes(b, (.335, 2.66, 1.93), .030); b.marks["eye"] = (V(.335, 2.66, 1.93), .030)
    horn(b, [(.17, 2.25, 2.12), (.23, 1.86, 2.28), (.26, 1.55, 2.52), (.25, 1.42, 2.82)], .075, .018, tag="tusk", sides=12)
    for e, s in (("L", 1), ("R", -1)): b.bone("ear" + e, (.36 * s, 2.9, 1.45), "head")
    grid = []
    for i, u in enumerate(np.linspace(0, 1, 9)):
        row = []
        for j, w in enumerate(np.linspace(0, 1, 9)):
            top = 3.18 + .22 * math.sin(math.pi * min(1, u * 1.15)) - .30 * max(0, u - .75); low = 2.45 - 1.05 * math.sin(math.pi * min(1, .18 + u * .72)) + .55 * max(0, u - .7) / .3; y = top + (low - top) * w
            away = u * (1.12 - .35 * max(0, w - .55) - .25 * max(0, .25 - w)); row.append((.36 + away * .62 + .05 * math.sin(w * 8 + 2) * u, y, 1.52 - away * .78 - .06 * math.sin(w * 6 + u * 3) * u))
        grid.append(row)
    b.sheet(grid, "ear", "earL", .035); pillar_legs(b, .82, -1.05, .44, 1.75, .27, .29, .16, 1.0); tail(b, [(0, 2.45, -1.62, .06), (0, 1.9, -1.80, .035), (0, 1.25, -1.80, .022)], tuft=(.45, .035))
    b.paint = lambda s: hide(s, "#847c74", "#6b635c"); 
    def hide(s, base, dark):
        p = s.p; c = rgb(base) * (.72 + .5 * fbm(p, .5, 3))[:, None]; c = mix(c, rgb("#8f7860"), step(1.3, .2, p[:, 1]) * .45); near, second, _ = cells(p * V(1, 1.6, 1), .055, 3); c = mix(c, rgb(dark) * .7, step(.16, 0, second - near) * .35)
        rings = step(.45, .95, np.sin((p[:, 1] - .15 * p[:, 2]) / .013)); c = mix(c, c * .62, rings * s.is_("trunk")); c = np.where(s.is_("tusk")[:, None], rgb("#e9dec4") * (.85 + .25 * fbm(p, .08, 5))[:, None], c); c = np.where(s.is_("hoof")[:, None], rgb("#b3a58c"), c); c = np.where(s.is_("tuft")[:, None], rgb("#211c18"), c)
        q = np.linalg.norm((p - V(.335, 2.66, 1.93)) / .03, axis=1); c = mix(c, rgb("#2d2825"), step(2.2, 1.2, q) * ~s.is_("eye")); return np.where(s.is_("eye")[:, None], rgb("#1a0f08"), c)
    b.hair = dict(length=0); b.relief = lambda s: wrinkles(.055, .004)(s) + np.where(s.is_("trunk"), .008 * np.sin((s.p[:, 1] - .15 * s.p[:, 2]) / .013), 0); return b


def hippo():
    b = Beast("hippopotame", .022); trunk(b, [(-1.45, .88, .26, .30, .36), (-1.15, .90, .56, .50, .56), (-.5, .88, .72, .56, .62), (.25, .88, .72, .56, .62), (.85, .92, .55, .52, .56), (1.15, .94, .36, .36, .40)], k=.12)
    neckhead(b, (0, 1.0, .9), (0, 1.08, 1.3), (.20, 1.38, 1.24)); b.loft([(0, .98, .95, .42, .42, .48), (0, 1.02, 1.32, .34, .34, .38)], "neck", "neck", .14)
    b.loft([(0, 1.08, 1.28, .28, .28, .32), (0, 1.06, 1.52, .25, .24, .28), (0, .98, 1.76, .19, .18, .22), (0, .90, 1.98, .25, .20, .20), (0, .86, 2.16, .27, .18, .20), (0, .84, 2.26, .22, .12, .14)], "head", "head", .06, power=2.5)
    b.loft([(0, .74, 1.42, .16, .12, .12), (0, .68, 1.80, .20, .10, .10), (0, .67, 2.10, .235, .09, .10)], "head", "head", .03, power=2.6); b.loft([(.16, 1.30, 1.50, .05, .06, .06), (.18, 1.30, 1.58, .045, .05, .05)], "head", "head", .06); b.loft([(.13, 1.04, 2.13, .05, .05, .05), (.13, 1.03, 2.20, .045, .04, .04)], "head", "head", .06)
    eyes(b, (.213, 1.315, 1.55), .026); b.marks["eye"] = (V(.213, 1.315, 1.55), .026); ear(b, (.20, 1.35, 1.27), (.27, 1.46, 1.25), .09, .03, bone="earL", turn=.9, blunt=.3, thick=.02)
    pillar_legs(b, .78, -.95, .40, .78, .185, .185, .12); tail(b, [(0, .98, -1.50, .05), (0, .85, -1.62, .035), (0, .70, -1.64, .02)])
    def paint(s):
        p = s.p; c = rgb("#6f5d5e") * (.75 + .45 * fbm(p, .4, 3))[:, None]; pink = np.maximum(step(.62, .35, p[:, 1]) * s.is_("body", "leg") * .55, step(.80, .66, p[:, 1]) * s.is_("head", "neck") * .75); c = mix(c, rgb("#c08d83"), pink); q = np.linalg.norm((p - V(.213, 1.315, 1.55)) / .026, axis=1); c = mix(c, rgb("#c49388"), step(3, 1.6, q) * .7 * ~s.is_("eye")); c = mix(c, rgb("#b98579"), s.is_("ear") * .5)
        slit = np.linalg.norm((p - V(.135, 1.08, 2.18)) / V(.014, .03, .036), axis=1); c = mix(c, V(.03, .02, .02), step(1.2, .8, slit)); lip = np.abs(p[:, 1] - (.785 - .02 * np.sin((p[:, 2] - 1.4) * 7))); c = mix(c, rgb("#2e2222"), step(.014, .005, lip) * step(1.48, 1.55, p[:, 2]) * s.is_("head")); c = np.where(s.is_("hoof")[:, None], rgb("#4a3f3c"), c); return np.where(s.is_("eye")[:, None], rgb("#2a170c"), c)
    b.paint = paint; b.hair = dict(length=0); b.relief = wrinkles(.09, .006); return b


def rhino():
    b = Beast("rhinoceros", .021); trunk(b, [(-1.45, 1.10, .22, .26, .36), (-1.15, 1.12, .48, .46, .54), (-.5, 1.06, .62, .52, .58), (.2, 1.06, .62, .54, .58), (.75, 1.14, .50, .60, .60), (1.10, 1.12, .32, .42, .48)], k=.12)
    neckhead(b, (0, 1.20, .95), (0, 1.12, 1.45), (.15, 1.32, 1.42)); b.loft([(0, 1.24, .95, .36, .46, .48), (0, 1.14, 1.42, .24, .28, .32)], "neck", "neck", .14)
    face(b, (1.14, 1.42), (.66, 2.02), .175, .20, .135, .105, .016, at=.45, k=.06, nostril=(.90, .80, .35), eyeup=.30, eyeout=.93); at3 = b.marks["at3"]
    horn(b, [at3(.86, .10), at3(.90, .30), at3(.82, .55), at3(.66, .82)], .115, .014, sides=14); horn(b, [at3(.60, .14), at3(.62, .28), at3(.56, .44)], .085, .016, sides=12)
    ear(b, (.12, 1.32, 1.40), (.19, 1.56, 1.38), .13, .05, bone="earL", turn=.75, blunt=.35, thick=.016); pillar_legs(b, .78, -.92, .36, .92, .165, .175, .12); tail(b, [(0, 1.25, -1.50, .045), (0, .95, -1.60, .025), (0, .70, -1.60, .015)], tuft=(.18, .02))
    b = coat(b, base="#8b857b", under="#7b746a", dark="#38332e", muzzle="#756d63", hoof="#4a433b", horn="#4b4239", ear="#6d665d", vary=.36, more=lambda s, c: mix(mix(c, rgb("#94775a"), step(.9, .2, s.p[:, 1]) * .5 * step(.35, .6, fbm(s.p, .3, 8))), c * .55, step(.03, .008, np.minimum(np.abs(s.p[:, 2] - .52 + .3 * (s.p[:, 1] - 1)), np.abs(s.p[:, 2] + .72 - .3 * (s.p[:, 1] - 1)))) * s.is_("body", "leg") * .6))
    b.hair = dict(length=0); base = wrinkles(.07, .006); b.relief = lambda s: base(s) - .02 * step(.03, .0, np.minimum(np.abs(s.p[:, 2] - .52 + .3 * (s.p[:, 1] - 1)), np.abs(s.p[:, 2] + .72 - .3 * (s.p[:, 1] - 1)))) * s.is_("body", "leg"); return b


SPECIES = {k: (lambda k=k: horse(k), {"size": 1024}) for k in ("cheval", "poney", "zebre")}
SPECIES |= {"vache": (cow, {"size": 1024}), "gnou": (gnou, {"size": 1024}), "bison": (bison, {"size": 1024}), "boeuf-musque": (muskox, {"size": 1024}), "elan": (moose, {"size": 1024}), "renne": (reindeer, {"size": 1024}), "girafe": (giraffe, {"size": 1024}), "tapir": (tapir, {}),
            "elephant": (elephant, {"size": 1024}), "hippopotame": (hippo, {"size": 1024}), "rhinoceros": (rhino, {"size": 1024})}
SPECIES |= {k: (lambda k=k: goat(k), {}) for k in ("chevre", "mouflon", "bouquetin", "mouton")}
SPECIES |= {k: (lambda k=k: deer(k), {}) for k in ("chevreuil", "gazelle", "antilope", "antilocapre", "cerf-de-virginie")}
SPECIES |= {k: (lambda k=k: boarlike(k), {}) for k in ("cochon", "pecari", "phacochere", "sanglier")}


def young(make, mark=None):
    """The same body before its first horns; the game shrinks it. `mark`: the coat of a fawn or of a piglet."""
    b = make(); b.extra = [e for e in b.extra if e["tag"] not in ("horn", "tusk", "mane", "tuft")]; adult = b.paint
    if mark: b.paint = lambda s: mark(s, adult(s))
    return b


def fawn(s, c):
    """Rows of pale spots along the back and the flanks."""
    near, _, who = cells(s.p * V(1, 1.15, 1), .062, 9); top = s.is_("body") * step(.62, .70, s.p[:, 1]) + s.is_("leg") * step(.72, .80, s.p[:, 1])
    return mix(c, rgb("#f2e9d8"), step(.27, .18, near) * np.clip(top, 0, 1) * .9)


def piglet(s, c):
    """Cream stripes from the shoulder to the rump."""
    back = s.is_("body", "neck", "leg") * step(.44, .52, s.p[:, 1]); wave = np.sin(s.p[:, 1] * 62 + 1.1 * noise(s.p, .22, 4) + 2.2 * np.abs(s.p[:, 0]) * 6)
    return mix(mix(c, rgb("#8a6040"), .55 * s.is_("body", "neck", "head", "leg")), rgb("#e0c08c"), step(.45, .72, wave) * back * step(-.60, -.50, s.p[:, 2]) * .9)


SPECIES |= {"cerf-jeune": (lambda: young(lambda: deer("cerf-de-virginie"), fawn), {}), "gazelle-jeune": (lambda: young(lambda: deer("gazelle")), {}), "bouquetin-jeune": (lambda: young(lambda: goat("bouquetin")), {}),
            "renne-jeune": (lambda: young(reindeer), {}), "sanglier-jeune": (lambda: young(lambda: boarlike("sanglier"), piglet), {})}
