import data from './data/exoLineages.json';
import giants from './data/exoTitans.json';
import campaign from './data/exoCampaignBeasts.json';
import {spatialHash} from './exoTerrain';
import {seedOf} from './starCatalog';
import {blend, hex, identityOf, identityTuning, type Identity} from './exoIdentity';
import type {ExoWorld, Niche} from './exoBestiary';

/** The living catalogue. A lineage is one kind of being: a body plan, its features, its colours.
 * It is written by rules from fixed data, never saved, and the same everywhere. */
export type Kingdom = 'beast' | 'people' | 'plant' | 'snare' | 'titan';
export type BeastPlan = keyof typeof data.beast.plans;
export type PlantPlan = keyof typeof data.plant.plans;
export type SnarePlan = keyof typeof data.snare.plans;
export type Role = Niche | 'sky' | 'floor';
type Common = {id: string; name: string; label: string; note: string; biomes: string[]; seed: number; size: number;
  /** Skin or leaf, second colour, accent or bloom. */
  hues: [string, string, string]; pattern: number};
export type Beast = Common & {kingdom: 'beast'; plan: BeastPlan; roles: Role[]; head: number; ornament: number; tail: number; eyes: number;
  /** Set on the ten beasts of the first part of the game: a body of their own (exoCampaignBeasts). */
  kin?: CampaignKin};
export type CampaignKin = keyof typeof campaign.beasts;
export type People = Common & {kingdom: 'people'; plan: 'people'; head: number; crest: number; garment: number; tool: number; home: number;
  arms: number; digitigrade: boolean; stature: number};
export type Plant = Common & {kingdom: 'plant'; plan: PlantPlan; storey: number; look: number};
export type Snare = Common & {kingdom: 'snare'; plan: SnarePlan; look: number; attack: string};
/** A colossus. `ornament` is what grew on its back over the centuries. */
export type TitanPlan = keyof typeof giants.plans;
export type Titan = Common & {kingdom: 'titan'; plan: TitanPlan; head: number; ornament: number; tail: number; eyes: number; temper: keyof typeof giants.temper;
  gait: string; attacks: string[]};
export type Lineage = Beast | People | Plant | Snare | Titan;

const {biomes} = data;
/** Independent named sample of a lineage: a new feature never reshuffles the older ones. */
export const gene = (l: {seed: number}, key: string) => spatialHash(l.seed & 1023, l.seed >> 10, 11, seedOf(key));
const between = ([a, b]: readonly number[], t: number) => a + (b - a) * t;
const at = <X>(list: readonly X[], n: number) => list[((n % list.length) + list.length) % list.length];

type Words = {starts: string[]; links: string[]; ends: string[]};
/** Never the same root twice in a kingdom: a taken one moves to the next ending. */
function namer({starts, links, ends}: Words) {
  const taken = new Set<string>();
  return (seed: number) => {
    const all = starts.length * links.length * ends.length;
    let n = Math.floor(spatialHash(seed, 5, 3, seedOf('spee-names')) * all), name = '';
    do {
      name = at(starts, n) + at(links, Math.floor(n / starts.length)) + at(ends, Math.floor(n / starts.length / links.length));
      n = (n + 97) % all;
    } while (taken.has(name));
    taken.add(name);
    return name;
  };
}
const homes = (n: number) => [at(biomes, n), at(biomes, n + 4)];

function beasts(): Beast[] {
  const d = data.beast, name = namer(d), out: Beast[] = [];
  Object.entries(d.plans).forEach(([plan, p], i) => {
    for (let f = 0; f < d.forms; f++) {
      const seed = 1000 + i * 64 + f, l = {seed}, where = homes(f + i), hues = d.hues[where[0] as keyof typeof d.hues];
      const head = at(p.heads, f), ornament = (3 * f + i) % 8, pattern = (5 * f + 3 * i) % 8, tail = ((f >> 2) + i) % 4;
      const tint = Math.floor(gene(l, 'hue') * hues.length);
      out.push({kingdom: 'beast', id: `beast-${plan}-${f}`, plan: plan as BeastPlan, seed, name: `${name(seed)} ${d.ornaments[ornament]}`,
        label: p.label, note: `Robe ${d.patterns[pattern].replace(/^uni$/, 'unie').replace(/é$/, 'ée')} · ${d.tails[tail]}`,
        biomes: where, roles: p.niches as Role[], head, ornament, pattern, tail, eyes: at([2, 2, 4, 6], f + i),
        size: between(p.size, gene(l, 'size')), hues: [hues[tint], at(hues, tint + 1 + Math.floor(gene(l, 'second') * 4)), at(d.accents, f * 3 + i)]});
    }
  });
  return out;
}
function peoples(): People[] {
  const d = data.people, name = namer(d), out: People[] = [];
  biomes.forEach((biome, i) => {
    const hues = data.beast.hues[biome as keyof typeof data.beast.hues];
    for (let f = 0; f < d.forms; f++) {
      const seed = 9000 + i * 64 + f, l = {seed}, head = f % 8, crest = (f + (f >> 3) + i) % 6, garment = (f * 5 + (f >> 2) + i) % 6;
      const arms = (f + i) % 4 === 3 ? 4 : 2, digitigrade = (f + (f >> 3)) % 3 === 0;
      out.push({kingdom: 'people', plan: 'people', id: `people-${biome}-${f}`, seed, name: name(seed), label: 'Peuple ' + ['frêle', 'élancé', 'trapu'][(f >> 1) % 3],
        note: `${d.heads[head]} · ${d.crests[crest]}${arms > 2 ? ' · quatre bras' : ''} · ${d.garments[garment]}`, biomes: [biome, at(biomes, i + 4)],
        head, crest, garment, tool: (f * 7 + i) % 6, home: (f + (f >> 2)) % 4, arms, digitigrade, stature: (f >> 1) % 3, pattern: (3 * f + i) % 8,
        size: between([.86, 1.16], gene(l, 'size')), hues: [at(hues, f), at(data.beast.hues[at(biomes, i + 3 + f % 3) as keyof typeof data.beast.hues], f * 3 + 1), at(data.beast.accents, f + i * 3)]});
    }
  });
  return out;
}
function plants(): Plant[] {
  const d = data.plant, name = namer(d), out: Plant[] = [];
  Object.entries(d.plans).forEach(([plan, p], i) => {
    for (let f = 0; f < d.forms; f++) {
      const seed = 20000 + i * 64 + f, l = {seed}, where = [at(p.biomes, f), at(p.biomes, f + 2)], hues = d.hues[where[0] as keyof typeof d.hues];
      const tint = Math.floor(gene(l, 'hue') * hues.length), size = d.looks[f] === 'nain' ? .62 : d.looks[f] === 'géant' ? 1.42 : between([.82, 1.2], gene(l, 'size'));
      out.push({kingdom: 'plant', id: `plant-${plan}-${f}`, plan: plan as PlantPlan, seed, name: `${name(seed)} ${d.looks[f]}`, label: p.label,
        note: ['Couvre le sol', 'Pousse à hauteur d’épaule', 'Domine le couvert'][p.storey], biomes: where, storey: p.storey, look: f, pattern: (f + i) % 8, size,
        hues: [hues[tint], at(hues, tint + 1), at(d.blooms, f * 3 + i)]});
    }
  });
  return out;
}
function snares(): Snare[] {
  const d = data.snare, name = namer(d), out: Snare[] = [];
  Object.entries(d.plans).forEach(([plan, p], i) => {
    for (let f = 0; f < d.forms; f++) {
      const seed = 40000 + i * 64 + f, l = {seed}, where = homes(f + i * 2), hues = d.hues[where[0] as keyof typeof d.hues], look = f % d.looks.length;
      const size = d.looks[look] === 'naine' ? .72 : d.looks[look] === 'géante' ? 1.38 : between([.88, 1.16], gene(l, 'size'));
      out.push({kingdom: 'snare', id: `snare-${plan}-${f}`, plan: plan as SnarePlan, seed, name: `${name(seed)} ${d.looks[look]}`, label: p.label,
        note: p.habit, attack: p.attack, biomes: where, look, pattern: (f * 3 + i) % 8, size,
        hues: [at(hues, f), at(hues, f + 1), at(d.lures, f + i)]});
    }
  });
  return out;
}
function titans(): Titan[] {
  const name = namer(giants), out: Titan[] = [], moods = {doux: 'Paisible tant qu’on ne le blesse pas', farouche: 'Farouche · Garde ses distances', predateur: 'Chasse ce qu’il voit'};
  Object.entries(giants.plans).forEach(([plan, p], i) => {
    for (let f = 0; f < giants.forms; f++) {
      const seed = 60000 + i * 64 + f, l = {seed}, where = homes(f * 2 + i), hues = data.beast.hues[where[0] as keyof typeof data.beast.hues];
      const ornament = (3 * f + (f >> 3) + i) % 8, pattern = (5 * f + 3 * i) % 8, tint = Math.floor(gene(l, 'hue') * hues.length);
      out.push({kingdom: 'titan', id: `titan-${plan}-${f}`, plan: plan as TitanPlan, seed, name: `${name(seed)} ${giants.crowns[ornament]}`, label: p.label,
        note: p.gait === 'fly' ? 'Dérive hors de portée des lames' : moods[p.temper as keyof typeof moods], biomes: where, head: at(p.heads, f), ornament, pattern, tail: ((f >> 2) + i) % 4, eyes: at([2, 4, 6, 2], f + i),
        temper: p.temper as Titan['temper'], gait: p.gait, attacks: p.attacks, size: between(p.size, gene(l, 'size')),
        hues: [hues[tint], at(hues, tint + 1 + Math.floor(gene(l, 'second') * 4)), at(data.beast.accents, f * 3 + i)]});
    }
  });
  return out;
}

/** The ten beasts of the first part of the game, under their own names. They keep their colours wherever they live. */
export const campaignBeasts = Object.entries(campaign.beasts).map(([kin, b], i): Beast => ({kingdom: 'beast', id: 'campagne-' + kin, kin: kin as CampaignKin, plan: b.plan as BeastPlan, seed: 70000 + i, name: b.name,
  label: b.label, note: b.note, biomes: b.biomes, roles: b.roles as Role[], head: 0, ornament: 5, pattern: b.pattern, tail: 0, eyes: 2, size: b.size, hues: b.hues as Beast['hues']}));

type Catalogue = {beast: Beast[]; people: People[]; plant: Plant[]; snare: Snare[]; titan: Titan[]};
let written: Catalogue | undefined, index: Map<string, Lineage> | undefined;
export const lineages = (): Catalogue => written ??= {beast: beasts(), people: peoples(), plant: plants(), snare: snares(), titan: titans()};
export const lineage = (id: string) => (index ??= new Map([...Object.values(lineages()).flat(), ...campaignBeasts].map(l => [l.id, l] as const))).get(id);

export type Ecology = {
  beasts: Record<Niche, Beast>; sky: Beast[]; floor: Beast[]; people: People | null;
  /** By storey: low growth, middle, canopy. */
  plants: [Plant[], Plant[], Plant[]]; snares: Snare[];
  /** Most worlds, never all of them, carry one or two kinds of colossus. */
  titans: Titan[];
};
const {coat, province} = identityTuning;
/** The same kind, as this world grew it: other branches on the same trunk, other colours on the same body.
 * Its name, its size and its habits never move. */
function adapt<L extends Lineage>(l: L, i: Identity): L {
  if ('kin' in l && l.kin) return l;
  const [soil, crest, , leaf, bloom] = i.tones[1], [a, b, c] = l.hues.map(h => parseInt(h.slice(1), 16)), plant = l.kingdom === 'plant' || l.kingdom === 'snare';
  const own = plant ? coat.leaf : coat.skin, home = plant ? leaf : l.seed & 1 ? blend(soil, crest, .45) : blend(leaf, soil, .4);
  const hues: Lineage['hues'] = [hex(blend(a, home, own)), hex(blend(b, plant ? blend(leaf, bloom, .3) : crest, plant ? own * .7 : coat.second)), hex(blend(c, bloom, coat.accent))];
  if (l.kingdom !== 'plant') return {...l, hues};
  const looks = i.looks ?? (i.plants.glow ? [11] : undefined), pick = spatialHash(l.seed, i.seed & 0xffff, 3, seedOf('spee-graft-v1'));
  return {...l, hues, seed: Math.floor(pick * 1e6) + 1, look: looks && pick < .72 ? looks[Math.floor(pick / .72 * looks.length)] : l.look};
}
const known = new Map<string, Ecology>();
/** What lives on a world. Everything drawn for it belongs to its biome, nothing repeats within it. */
export function ecologyOf(w: ExoWorld, biome: string): Ecology {
  const key = w.system + '/' + w.body + '/' + biome, seen = known.get(key);
  if (seen) return seen;
  if (known.size > 24) known.clear();
  const home = biomes.includes(biome) ? biome : 'other', all = lineages(), i = identityOf({id: w.body, biome});
  // What this world favours comes first, whatever its biome usually grows.
  const loved = new Set<string>([...i.plans ?? [], ...i.beasts ?? []]);
  const roll = (tag: string, n = 0) => spatialHash(seedOf(w.system), seedOf(w.body), n, seedOf('spee-ecology-v1/' + tag));
  const used = new Set<string>(), plans = new Set<string>();
  function draw<L extends Lineage>(list: readonly L[], tag: string, count: number): L[] {
    // Those of the biome first; then those that can also live here.
    const rank = (l: L) => (l.biomes[0] === home ? .55 : 0) + (loved.has(l.plan) ? 1.1 : 0) + roll(tag + '/' + l.id);
    const taken = list.filter(l => (l.biomes.includes(home) || loved.has(l.plan)) && !used.has(l.id)).map(l => [l, rank(l)] as const).sort((a, b) => b[1] - a[1]);
    const out: L[] = [];
    // One body plan at a time: two neighbours never look alike.
    for (const pass of [0, 1]) for (const [l] of taken) {
      if (out.length >= count || out.includes(l) || (!pass && out.some(o => o.plan === l.plan))) continue;
      out.push(l);
    }
    for (const l of out) used.add(l.id);
    return out;
  }
  function beast(role: Role, count = 1) {
    const list = draw(all.beast.filter(b => b.roles.includes(role) && !plans.has(b.plan)), role, count);
    for (const b of list) plans.add(b.plan);
    return list;
  }
  const life: Ecology = {
    beasts: {alpha: beast('alpha')[0], stalker: beast('stalker')[0], runner: beast('runner')[0], grazer: beast('grazer')[0]},
    sky: beast('sky', 2), floor: beast('floor', 2),
    people: roll('people') < .62 ? draw(all.people, 'people', 1)[0] : null,
    plants: [0, 1, 2].map(s => draw(all.plant.filter(p => p.storey === s), 'plant' + s, [5, 6, 6][s]).map(l => adapt(l, i))) as Ecology['plants'],
    snares: draw(all.snare, 'snare', 3).map(l => adapt(l, i)),
    titans: i.titan ? draw(all.titan.filter(t => i.titan!.plans.includes(t.plan) && i.titan!.crowns.includes(t.ornament)).map(t => ({...t, biomes: [home, home]})), 'titan', giants.place.kinds)
      : roll('titan') < giants.place.worlds ? draw(all.titan, 'titan', giants.place.kinds) : [],
  };
  // On some worlds a beast of the campaign holds one place, in its own biome: the hunter knows it by sight.
  const met = campaignBeasts.filter(b => b.biomes.includes(home));
  if (met.length && roll('campaign') < campaign.share) {
    const b = met[Math.floor(roll('campaign', 6) * met.length)], role = b.roles[0];
    life.beasts[role as Niche] = b;
    // What flies also crosses the sky with its own.
    if (b.roles.includes('sky')) life.sky[0] = b;
  }
  for (const n of Object.keys(life.beasts) as Niche[]) life.beasts[n] = adapt(life.beasts[n], i);
  life.sky = life.sky.map(l => adapt(l, i)); life.floor = life.floor.map(l => adapt(l, i));
  known.set(key, life);
  return life;
}

/** Growth gathers: one or two kinds rule a patch of ground, the others are visitors. */
export function plantAt(life: Ecology, seed: number, patch: number, land = 1) {
  const roll = spatialHash(Math.floor(seed * 1e6), patch, 7, seedOf('spee-grove-v1'));
  const height = spatialHash(Math.floor(seed * 1e6), patch, 9, seedOf('spee-storey-v1')), all = life.plants[height < .3 ? 0 : height < .58 ? 1 : 2];
  // Each province has its own share of the kinds: two meet at a border, none is everywhere.
  const count = Math.max(1, Math.ceil(all.length * province.share)), first = Math.round(land * all.length / 3), list = Array.from({length: count}, (_, k) => all[(first + k) % all.length]);
  const lead = Math.floor(spatialHash(patch, list[0].seed, 1, 77) * list.length);
  return list[roll < .5 ? lead : roll < .76 ? (lead + 1) % list.length : Math.floor((roll - .76) / .24 * list.length)];
}
/** Every individual differs: build, tint, depth of its markings. Values centred on 1. */
export function individual(seed: number) {
  const r = (n: number) => spatialHash(Math.floor(seed * 1e7) & 0xfffff, n, 3, 991) * 2 - 1;
  return {size: 1 + .14 * r(1), girth: 1 + .1 * r(2), tint: r(3), light: 1 + .16 * r(4), mark: 1 + .35 * r(5), phase: r(6) * 3.14};
}
/** Horns that a hunter could take, on the beast that holds this niche here. */
export const beastHorns = (w: ExoWorld, biome: string, niche: Niche) => ecologyOf(w, biome).beasts[niche].ornament === 1;
