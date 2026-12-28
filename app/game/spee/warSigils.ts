/** Seals of the clans at war, after the words of the 2D campaign (`clanWarConquestV1.json`, field `sigil`): the same outlines are
 * sewn on the banners and drawn on the war map. Unit square, y up; `cut` shapes are carved into what lies under them. */
type P = [number, number];
export type SealPart = {shape: P[]; cut?: boolean};
const {sin, cos, PI} = Math, add = (...list: (SealPart | SealPart[])[]) => list.flat(), cut = (shape: P[]): SealPart => ({shape, cut: true}), solid = (shape: P[]): SealPart => ({shape});
const arc = (r: number, a: number, b: number, n = 24, x = 0, y = 0): P[] => Array.from({length: n + 1}, (_, i) => { const t = a + (b - a) * i / n; return [x + r * sin(t), y + r * cos(t)]; });
const disc = (r: number, x = 0, y = 0, n = 32): P[] => arc(r, 0, 2 * PI * (1 - 1 / n), n - 1, x, y), ring = (r: number, w: number, x = 0, y = 0): SealPart[] => [solid(disc(r, x, y)), cut(disc(r - w, x, y))];
const bar = (x: number, y: number, u: number, v: number, w: number, end = w): P[] => { const l = Math.hypot(u - x, v - y), a = -(v - y) / l, b = (u - x) / l; return [[x + a * w, y + b * w], [u + a * end, v + b * end], [u - a * end, v - b * end], [x - a * w, y - b * w]]; };
/** A thick line that tapers at its end. */
const stroke = (p: P[], w: (t: number) => number): P[] => { const side = (s: number) => p.map(([x, y], i): P => { const [a, b] = p[Math.max(0, i - 1)], [c, d] = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(c - a, d - b) || 1, k = s * w(i / (p.length - 1)); return [x - (d - b) / l * k, y + (c - a) / l * k]; }); return [...side(1), ...side(-1).reverse()]; };
const wave = (y: number, w: number): P[] => stroke(Array.from({length: 25}, (_, i): P => [-1 + i / 12, y + .1 * sin(i * PI / 4)]), () => w);

export const SEALS: Record<string, SealPart[]> = {
  // A disc of bone split by three parallel cuts.
  'super-predators': add(solid(disc(.88)), ...[-.36, 0, .36].map(x => cut(stroke([[x + .22, .8], [x + .02, .1], [x - .2, -.8]], t => .1 * sin(PI * (.08 + .84 * t)))))),
  // An ember set in a ring of blackened iron.
  'maisons-des-braises': add(ring(.95, .2), solid([[0, .6], [.3, .22], [.42, -.12], [.26, -.44], [0, -.56], [-.26, -.44], [-.42, -.12], [-.24, .14], [-.12, .02]]), cut([[.02, .12], [.15, -.14], [.08, -.36], [-.08, -.36], [-.14, -.16]])),
  // A round cistern crossed by a spear.
  'peuple-des-citernes': add(ring(.72, .16), ring(.42, .1), solid(bar(-.9, -.9, .62, .62, .05)), solid([[.98, .98], [.44, .72], [.6, .6], [.72, .44]])),
  // Three branches tied around a fang.
  'gardiens-des-hautes-branches': add(...[-1, 0, 1].map(k => solid(stroke([[k * .16, -.95], [k * .34, -.3], [k * .5, .2], [k * .78, .92 - .1 * Math.abs(k)]], t => .085 * (1 - .75 * t)))), solid([[-.24, .34], [.24, .34], [.16, -.2], [0, -.72], [-.16, -.2]]), solid(bar(-.56, -.02, .56, -.02, .07)), cut(bar(-.5, -.02, .5, -.02, .02))),
  // A circle of water barred by a curved blade.
  'veilleurs-des-eaux-calmes': add(ring(.8, .14), solid(stroke(arc(1.5, -.72, .72, 20, 0, -1.52), t => .15 * sin(PI * (.03 + .9 * t))))),
  // A broken lightning over a ridge of three points.
  'veilleurs-des-cretes': add(solid([[-.98, -.9], [-.62, -.16], [-.38, -.5], [0, .08], [.38, -.5], [.62, -.16], [.98, -.9]]), solid([[.12, .98], [-.36, .46], [-.08, .44], [-.2, .2], [.3, .6], [.04, .62], [.34, .98]])),
  // The vertebra of a great swimmer laid on a wave.
  'maisons-du-rivage': add(solid(disc(.32, 0, .24)), cut(disc(.13, 0, .24)), solid([[-.12, .5], [0, .98], [.12, .5]]), ...[-1, 1].map(s => solid([[s * .26, .34], [s * .92, .5], [s * .7, .22], [s * .26, .1]])), solid(wave(-.42, .08)), solid(wave(-.74, .06))),
  // A hammer of stone over a hot spring.
  'artisans-de-la-roche-chaude': add(solid([[-.52, .5], [.52, .5], [.58, .72], [.5, .95], [-.5, .95], [-.58, .72]]), solid(bar(0, .52, 0, -.34, .08)), ...[-.5, .5].map(x => solid(stroke([[x, -.3], [x + .1, -.08], [x - .06, .12], [x + .05, .34]], t => .06 * (1 - .8 * t)))), solid(stroke(arc(.72, PI * .62, PI * 1.38, 16, 0, -.04), t => .11 * sin(PI * (.1 + .8 * t))))),
  // A crown of ice with six points.
  'maisons-du-givre': add(...Array.from({length: 6}, (_, i) => { const a = i * PI / 3, r = (d: number, o: number): P => [d * sin(a + o), d * cos(a + o)]; return solid([r(.98, 0), r(.56, .2), r(.4, 0), r(.56, -.2)]); }), ring(.4, .11)),
  // The engraved stone of the first city, ringed with bone.
  'conservateurs-des-anciennes-pierres': add(ring(.96, .13), solid([[-.44, -.6], [.44, -.6], [.4, .36], [.22, .6], [-.22, .6], [-.4, .36]]), cut(bar(-.22, .3, .22, .3, .04)), cut(bar(-.24, .3, -.24, -.02, .04)), cut(bar(-.24, -.02, .1, -.02, .04)), cut(bar(.24, .12, .24, -.36, .04)), cut(bar(-.24, -.36, .24, -.36, .04))),
  // A cage shut by four crossed blades.
  'gardiens-du-confinement': add(ring(.7, .1), ...[-.26, .26].flatMap(o => [solid(stroke([[o, -.98], [o, 0], [o, .98]], t => .075 * sin(PI * (.06 + .88 * t)))), solid(stroke([[-.98, o], [0, o], [.98, o]], t => .075 * sin(PI * (.06 + .88 * t))))])),
};
/** The same seal for the screen, y down. */
export const sealPath = (id: string) => (SEALS[id] ?? []).map(p => ({d: 'M' + p.shape.map(([x, y]) => x.toFixed(3) + ' ' + (-y).toFixed(3)).join('L') + 'z', cut: !!p.cut}));
