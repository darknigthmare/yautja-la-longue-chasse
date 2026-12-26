import data from './data/exoIdentity.json';
import {spatialHash} from './exoRelief';
import {countryOf} from './exoReserve';
import {STAR_SYSTEMS, clamp, seedOf, starSystem, type StarNode} from './starCatalog';

/** What makes a world unlike any other: one signature, its own colours, three provinces. All of it is
 * derived from the catalogue; nothing is saved, so an old save finds the same world again. */
export const identityTuning = data;
export type SignatureKey = keyof typeof data.signatures;
export type Relief = Partial<Record<'peaks' | 'cliffs' | 'gorges' | 'spires' | 'needle' | 'craters' | 'strata', number>>;
export type Stream = {width: number; hues: string[]; glow: number};
type Signature = {
  name: string; note: string; biomes: string[]; palettes: string[][]; relief: Relief; landmarks: Record<string, number>;
  plants: {density: number; size: number; glow: number};
  /** Growth forms and body plans met here before any other. */
  plans?: string[]; looks?: number[]; beasts?: string[]; turf?: number; stream?: Stream;
  titan?: {plans: string[]; crowns: number[]; scale: number};
};
/** soil, crest, sky, leaf, bloom */
export type Tones = [number, number, number, number, number];
export type Identity = Signature & {key: SignatureKey; seed: number; tones: [Tones, Tones, Tones]};

const signatures = data.signatures as unknown as Record<SignatureKey, Signature>;
export const signatureKeys = Object.keys(signatures) as SignatureKey[];
const channels = (c: number) => [c >> 16 & 255, c >> 8 & 255, c & 255].map(v => v / 255);
/** Turns the hue and moves the light of a colour; greys stay grey. */
export function shade(c: number, turn: number, light: number) {
  const [r, g, b] = channels(c), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const hue = (h / 6 + turn + 2) % 1 * 6, lum = clamp(l + light, .03, .97), k = s * (1 - Math.abs(2 * lum - 1)), low = lum - k / 2, x = k * (1 - Math.abs(hue % 2 - 1));
  const [u, v, w] = hue < 1 ? [k, x, 0] : hue < 2 ? [x, k, 0] : hue < 3 ? [0, k, x] : hue < 4 ? [0, x, k] : hue < 5 ? [x, 0, k] : [k, 0, x];
  return [u, v, w].reduce((n, p) => n * 256 + Math.round(255 * clamp(p + low, 0, 1)), 0);
}
export const blend = (a: number, b: number, t: number) => channels(a).reduce((n, v, i) => n * 256 + Math.round(255 * (v + (channels(b)[i] - v) * t)), 0);
export const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

const roll = (id: string, tag: string, n = 0) => spatialHash(seedOf(id), n, 5, seedOf('spee-identity-v1/' + tag));
let given: Map<string, SignatureKey> | undefined;
/** Two worlds of one system never share a signature, and the rarest one so far goes first. */
function assign() {
  const out = new Map<string, SignatureKey>(), used = new Map<string, number>();
  for (const {id} of STAR_SYSTEMS) {
    const here = new Set<string>();
    for (const b of starSystem(id)?.bodies ?? []) {
      if (b.kind === 'gas-giant') continue;
      const rank = (k: SignatureKey) => (used.get(k) ?? 0) + (here.has(k) ? 50 : 0) + .9 * roll(b.id, k);
      const fit = fits(b.biome).sort((x, y) => rank(x) - rank(y))[0];
      out.set(b.id, fit); here.add(fit); used.set(fit, (used.get(fit) ?? 0) + 1);
    }
  }
  return out;
}
const fits = (biome: string) => { const list = signatureKeys.filter(k => signatures[k].biomes.includes(biome)); return list.length ? list : signatureKeys.filter(k => signatures[k].biomes.includes('ruins')); };

const known = new Map<string, Identity>();
export function identityOf(body: Pick<StarNode, 'id' | 'biome'>): Identity {
  const tag = body.id + '/' + body.biome, seen = known.get(tag);
  if (seen) return seen;
  given ??= assign();
  const list = fits(body.biome), first = given.get(body.id), key = first && list.includes(first) ? first : list[Math.floor(roll(body.id, 'alone') * list.length)];
  const laid = countryOf(body.id)?.world, s = signatures[(laid?.signature as SignatureKey) ?? key], own = (laid ? laid.palette : s.palettes[Math.floor(roll(body.id, 'palette') * s.palettes.length)]).map(c => parseInt(c.slice(1), 16));
  // A country drawn by hand keeps its own hue; only the light changes from one province to the next.
  const {hue, light} = data.province, turn = laid ? 0 : (roll(body.id, 'turn') - .5) * .07, side = roll(body.id, 'side') < .5 ? -1 : 1;
  const made: Identity = {...s, ...laid?.molten && {stream: laid.molten}, ...laid?.settled && {turf: 0}, key, seed: seedOf('spee-identity-v1/' + body.id),
    tones: [-1, 0, 1].map(p => own.map((c, i) => shade(c, turn + p * side * (laid ? hue * .2 : hue) * (i === 2 ? .35 : i > 2 ? 1.5 : 1), p * light * (i < 2 ? 1 : .3))) as Tones) as Identity['tones']};
  known.set(tag, made);
  return made;
}
/** Colours at a place: `where` runs from 0 to 2, one whole number per province. */
export function tonesAt(i: Identity, where = 1): Tones {
  const n = Math.min(1, Math.floor(where)), t = where - n;
  return t < 1e-3 ? i.tones[n] : t > .999 ? i.tones[n + 1] : i.tones[n].map((c, k) => blend(c, i.tones[n + 1][k], t)) as Tones;
}
