/**
 * The Isles · Bible world, life: the fauna gaps of the Bible settled against the real world, the fauna of each zone,
 * the new species of Nihon, a body of its own (volumes and gait) for every species that borrows the model of another,
 * and the forms of the trees. Data: app/game/data/islesBibleWorldLifeV1.json.
 * Design: docs/campagne/ISLES_MONDE_VIVANT_20261128.md (sections 7, 8 and 12), owner's answers 39, 41 and 46.
 * Pure and deterministic: no clock, no random source; the scene only has to draw what these functions return.
 */

/** One decision on a fauna gap, with the changes it makes to the island lists of islesLivingWorldV1.json. */
export interface IslesBibleFaunaDecisionV1 {
  id: string; subject: string; decision: string; real: string;
  apex?: Record<string, string>; add?: Record<string, string[]>; remove?: Record<string, string[]>;
  class?: Record<string, string>; only?: Record<string, Record<string, string[]>>; group?: Record<string, Record<string, [number, number]>>;
}

/** A trait of a body: horns, a mane, stripes… */
export interface IslesBibleFeatureV1 { k: string; size: number; color: string }

/** The body of a species, as the data writes it. */
export interface IslesBibleFormSpecV1 {
  a: string; len: number; sh: number; w: number; bodyH: number; neck: [number, number]; head: [number, number, number];
  tail: [number, number]; col: [string, string]; feat: IslesBibleFeatureV1[]; gait: string;
}

/** The cycle of a gait. */
export interface IslesBibleGaitV1 { hz: [number, number]; runAt: number; swing: [number, number]; order: number[]; bob: number; sway: number; wave: number; breath: number }

/** A tree form. */
export interface IslesBibleFloraFormV1 {
  label: string; tile: string; height: [number, number]; trunk: [number, number, number];
  crown: {shape: string; size: [number, number]; colors: string[]}; roots: {kind: string; size: [number, number]};
  extras: string[]; ground?: string; cover: string;
}

/** The whole file islesBibleWorldLifeV1.json. */
export interface IslesBibleLifeV1 {
  version: number;
  decisions: IslesBibleFaunaDecisionV1[];
  faunaByZone: Record<string, string[]>;
  newSpecies: Record<string, {label: string; class: string; honor: number; health: number; damage: number; speed: number; temper: string;
    group: [number, number]; active: string; base: string; model: string; note?: string}>;
  gaits: Record<string, IslesBibleGaitV1 | string>;
  archetypes: Record<string, {legs: number; low?: boolean; fins?: number; swims?: boolean} | string>;
  forms: Record<string, IslesBibleFormSpecV1 | string>;
  flora: {forms: Record<string, IslesBibleFloraFormV1>; islands: Record<string, Record<string, [string, number][]>>};
}

/** One volume of a body, in metres: x forward, y up, z to the left; `pitch` in degrees above the horizontal. */
export interface IslesBiblePartV1 {
  id: string; shape: "box" | "ellipsoid" | "cylinder" | "cone";
  size: [number, number, number]; at: [number, number, number]; color: string; pitch?: number;
  /** Leg index (0 front left, 1 front right, 2 hind left, 3 hind right) or "tail", "head", "spine" for the animation. */
  joint?: number | "tail" | "head" | "spine";
}

/** A body ready to draw. */
export interface IslesBibleAnimalFormV1 { species: string; archetype: string; length: number; height: number; parts: IslesBiblePartV1[]; gait: string; swims: boolean }

/** Pose of a body at one instant. Angles in degrees, offsets in metres. */
export interface IslesBibleAnimalPoseV1 {
  /** Rise of the whole body. */
  bob: number;
  /** Swing of each leg around its hip (forward positive). */
  legs: number[];
  /** Yaw of the tail and of the head; side offset of the spine at `spine.length` points from head to tail. */
  tail: number; head: number; spine: number[];
  /** Roll of the whole body: 90 when it lies dead. */
  roll: number;
}

const TAU = Math.PI * 2;
function idHash(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  return h / 4294967296;
}

/** Island fauna lists after the decisions: `lists` of islesLivingWorldV1.json (`islands.*.fauna`) with species added and
 * removed. Returns a new record; the input is not changed. */
export function islesBibleFaunaListsV1(life: IslesBibleLifeV1, lists: Record<string, string[]>): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [island, list] of Object.entries(lists)) out[island] = [...list];
  for (const decision of life.decisions) {
    for (const [island, species] of Object.entries(decision.remove ?? {})) out[island] = (out[island] ?? []).filter(id => !species.includes(id));
    for (const [island, species] of Object.entries(decision.add ?? {})) for (const id of species) if (!(out[island] ??= []).includes(id)) out[island].push(id);
  }
  return out;
}

/** Apex of each island after the decisions (an island without an entry has none). */
export function islesBibleApexV1(life: IslesBibleLifeV1): Record<string, string> {
  const apex: Record<string, string> = {};
  for (const decision of life.decisions) Object.assign(apex, decision.apex ?? {});
  return apex;
}

/** Class of a species after the decisions, or `fallback` (its class in the living data). */
export function islesBibleSpeciesClassV1(life: IslesBibleLifeV1, species: string, fallback: string): string {
  let found = fallback;
  for (const decision of life.decisions) if (decision.class?.[species]) found = decision.class[species];
  return found;
}

/** True when a species may spawn in a zone of an island: it is in the list of the zone, and no decision keeps it to
 * other zones. A zone without a list accepts every species of its island. */
export function islesBibleFaunaAllowedV1(life: IslesBibleLifeV1, island: string, zone: string, species: string): boolean {
  for (const decision of life.decisions) { const only = decision.only?.[island]?.[species]; if (only && !only.includes(zone)) return false; }
  const list = life.faunaByZone[zone];
  return !list || list.includes(species);
}

/** Group size of a species on an island after the decisions, or `fallback`. */
export function islesBibleFaunaGroupV1(life: IslesBibleLifeV1, island: string, species: string, fallback: [number, number]): [number, number] {
  for (const decision of life.decisions) { const group = decision.group?.[island]?.[species]; if (group) return group; }
  return fallback;
}

/** Species that have a body of their own in the data. */
export function islesBibleFormSpeciesV1(life: IslesBibleLifeV1): string[] {
  return Object.keys(life.forms).filter(id => typeof life.forms[id] !== "string");
}

/** The body of a species in simple volumes, or null when the data has none (the species keeps its model). */
export function islesBibleAnimalFormV1(life: IslesBibleLifeV1, species: string): IslesBibleAnimalFormV1 | null {
  const spec = life.forms[species], arch = spec && typeof spec !== "string" ? life.archetypes[spec.a] : undefined;
  if (!spec || typeof spec === "string" || !arch || typeof arch === "string") return null;
  const {len, sh, w, bodyH} = spec, [coat, belly] = spec.col, low = !!arch.low, parts: IslesBiblePartV1[] = [];
  const bodyY = low ? bodyH * 0.7 : sh - bodyH / 2, legLen = Math.max(0.04, bodyY - bodyH / 2);
  parts.push({id: "body", shape: "ellipsoid", size: [len, bodyH, w], at: [0, bodyY, 0], color: coat, joint: "spine"});
  parts.push({id: "belly", shape: "ellipsoid", size: [len * 0.8, bodyH * 0.5, w * 0.85], at: [0, bodyY - bodyH * 0.22, 0], color: belly, joint: "spine"});
  const [neckLen, neckDeg] = spec.neck, rad = neckDeg * Math.PI / 180, nx = len / 2 + Math.cos(rad) * neckLen, ny = bodyY + bodyH * 0.2 + Math.sin(rad) * neckLen;
  if (neckLen > 0) parts.push({id: "neck", shape: "cylinder", size: [neckLen, bodyH * 0.45, w * 0.5], at: [len / 2 + Math.cos(rad) * neckLen / 2, bodyY + bodyH * 0.2 + Math.sin(rad) * neckLen / 2, 0], color: coat, pitch: neckDeg, joint: "head"});
  const [headLen, headH, headW] = spec.head, hx = nx + headLen / 2 - headLen * 0.15;
  parts.push({id: "head", shape: "ellipsoid", size: [headLen, headH, headW], at: [hx, ny, 0], color: coat, joint: "head"});
  if (arch.legs === 4) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([fx, fz], i) => parts.push({id: "leg-" + i, shape: "cylinder",
    size: [Math.max(0.03, w * 0.22), legLen, Math.max(0.03, w * 0.22)], at: [fx * len * 0.36, legLen / 2, fz * w * (low ? 0.62 : 0.3)], color: coat, joint: i}));
  if (arch.legs === 2) [1, -1].forEach((fz, i) => parts.push({id: "leg-" + i, shape: "cylinder", size: [0.03, legLen, 0.03], at: [0, legLen / 2, fz * w * 0.2], color: belly, joint: i}));
  if (arch.fins) [1, -1].forEach((fz, i) => parts.push({id: "fin-" + i, shape: "box", size: [len * 0.2, bodyH * 0.12, w * 0.5], at: [len * 0.22, bodyY - bodyH * 0.3, fz * w * 0.6], color: coat, joint: i}));
  const [tailLen, tailThick] = spec.tail;
  if (tailLen > 0) parts.push({id: "tail", shape: "cone", size: [tailLen, tailThick, tailThick], at: [-len / 2 - tailLen / 2, bodyY + (low ? 0 : bodyH * 0.15), 0], color: coat, pitch: low ? 0 : -25, joint: "tail"});
  // Traits: each one is a volume placed where its name says, sized by the data.
  for (const feature of spec.feat) {
    const k = feature.k, s = feature.size, c = feature.color, top = ny + headH / 2;
    if (/antler|horn/.test(k) && k !== "nose-horn" && k !== "second-horn") [1, -1].forEach((fz, i) => parts.push({id: `${k}-${i}`, shape: k.includes("palmate") ? "box" : "cone",
      size: k.includes("palmate") ? [s * 0.5, s * 0.35, s * 0.5] : [s * 0.12, s, s * 0.12], at: [hx - headLen * 0.25, top + s * (k.includes("palmate") ? 0.2 : 0.5), fz * (headW / 2 + (k.includes("palmate") ? s * 0.3 : 0.02))], color: c, pitch: k.includes("curl") || k.includes("back") ? -40 : 0, joint: "head"}));
    else if (k === "nose-horn" || k === "second-horn") parts.push({id: k, shape: "cone", size: [s * 0.25, s, s * 0.25], at: [hx + headLen * (k === "nose-horn" ? 0.38 : 0.12), top + s / 2, 0], color: c, joint: "head"});
    else if (k === "tusks") [1, -1].forEach((fz, i) => parts.push({id: `tusk-${i}`, shape: "cone", size: [s * 0.14, s, s * 0.14], at: [hx + headLen * 0.3, ny - headH / 2 - s / 2 + 0.04, fz * headW * 0.3], color: c, pitch: 180, joint: "head"}));
    else if (/ear/.test(k)) [1, -1].forEach((fz, i) => parts.push({id: `${k}-${i}`, shape: "cone", size: [s * 0.6, s, s * 0.3], at: [hx - headLen * 0.3, top + s / 2, fz * headW * 0.4], color: c, joint: "head"}));
    else if (/mane|ruff|forelock|crest|spines|scutes/.test(k)) parts.push({id: k, shape: "box", size: [k === "ruff" || k === "forelock" ? headLen * 0.6 : len * (/scutes|spines/.test(k) ? 0.8 : 0.4), s, k === "ruff" ? w * 0.9 : Math.max(0.03, w * 0.2)],
      at: [k === "ruff" || k === "forelock" ? nx - headLen * 0.2 : /scutes|spines/.test(k) ? 0 : len * 0.3, (/scutes|spines/.test(k) ? bodyY + bodyH / 2 : ny - headH * 0.2) + s / 2, 0], color: c, joint: /scutes|spines/.test(k) ? "spine" : "head"});
    else if (/hump|slope|fleece/.test(k)) parts.push({id: k, shape: "ellipsoid", size: [len * (k === "fleece" ? 0.95 : 0.45), bodyH * (k === "fleece" ? 1 : 0.5) + s, w * (k === "fleece" ? 1.1 : 0.8)], at: [k === "fleece" ? 0 : len * 0.25, bodyY + (k === "fleece" ? 0 : bodyH * 0.35), 0], color: c, joint: "spine"});
    else if (/dorsal-fin|tail-crest/.test(k)) parts.push({id: k, shape: "cone", size: [s * 0.9, s, 0.04], at: [k === "dorsal-fin" ? -len * 0.05 : -len / 2 - tailLen * 0.4, bodyY + bodyH / 2 + s / 2, 0], color: c, pitch: -20, joint: k === "dorsal-fin" ? "spine" : "tail"});
    else if (/fluke|tail-tuft|tail-tip|tail-plumes|tail-up|tail-kink|tail-rings/.test(k)) parts.push({id: k, shape: k === "flukes" ? "box" : "ellipsoid", size: k === "flukes" ? [s * 0.35, 0.05, s] : [s, s * 0.6, s * 0.6],
      at: [-len / 2 - tailLen, bodyY + (k === "tail-up" ? s : 0), 0], color: c, joint: "tail"});
    else if (/snout|beak|bill|proboscis|muzzle|underbite/.test(k)) parts.push({id: k, shape: k.includes("broad") ? "box" : "cone", size: [s, headH * 0.5, k.includes("broad") ? s : headW * 0.5], at: [hx + headLen / 2 + s * 0.3, ny - headH * 0.15, 0], color: c, pitch: k === "proboscis" ? -50 : 0, joint: "head"});
    else if (/udder|dewlap|beard|whiskers|collar|face|mask|crown|blaze|tear|arrow|blowhole/.test(k)) parts.push({id: k, shape: "ellipsoid", size: [s, s, Math.min(s, headW)],
      at: k === "udder" ? [-len * 0.25, bodyY - bodyH / 2, 0] : [hx + (k === "collar" ? -headLen : headLen * 0.2), k === "crown" || k === "blowhole" ? top : ny - (/dewlap|beard/.test(k) ? headH / 2 + s / 2 : 0), 0], color: c, joint: k === "udder" ? "spine" : "head"});
    // Coat patterns (stripes, spots, patches, bars…) are drawn on the body: one marker volume carries size and colour.
    else parts.push({id: "pattern-" + k, shape: "box", size: [len * 0.9, s, w * 1.02], at: [0, bodyY, 0], color: c, joint: "spine"});
  }
  let height = 0;
  for (const part of parts) height = Math.max(height, part.at[1] + part.size[1] / 2);
  return {species, archetype: spec.a, length: len + neckLen + headLen + tailLen, height, parts, gait: spec.gait, swims: !!arch.swims};
}

/** Pose of a body: `speed` in m/s, `time` in seconds, `state` idle, move, attack or dead; `id` shifts the phase so that
 * two animals of a herd do not step together. The same inputs give the same pose. */
export function islesBibleAnimalPoseV1(life: IslesBibleLifeV1, form: IslesBibleAnimalFormV1, input: {speed: number; time: number; state?: "idle" | "move" | "attack" | "dead"; id?: string}): IslesBibleAnimalPoseV1 {
  const gait = life.gaits[form.gait], points = 5, still: IslesBibleAnimalPoseV1 = {bob: 0, legs: [0, 0, 0, 0], tail: 0, head: 0, spine: new Array(points).fill(0), roll: 0};
  if (!gait || typeof gait === "string") return still;
  if (input.state === "dead") return {...still, roll: 90};
  const offset = input.id ? idHash(input.id) : 0, moving = input.speed > 0.05 && input.state !== "idle";
  if (!moving) {
    const t = (input.time * 0.25 + offset) * TAU;
    return {...still, bob: gait.breath * (0.5 + 0.5 * Math.sin(t)), tail: gait.sway * 0.3 * Math.sin(t * 0.7), head: input.state === "attack" ? 0 : 6 * Math.sin(t * 0.31)};
  }
  const run = Math.min(1, Math.max(0, input.speed / gait.runAt)), hz = gait.hz[0] + (gait.hz[1] - gait.hz[0]) * run;
  const swing = gait.swing[0] + (gait.swing[1] - gait.swing[0]) * run, phase = input.time * hz + offset;
  return {
    bob: gait.bob * (0.4 + 0.6 * run) * Math.abs(Math.sin(phase * TAU)),
    legs: gait.order.map(shift => swing * Math.sin((phase + shift) * TAU)),
    tail: gait.sway * Math.sin(phase * TAU + Math.PI / 2),
    head: input.state === "attack" ? -12 : gait.sway * 0.15 * Math.sin(phase * TAU),
    spine: Array.from({length: points}, (_, i) => gait.wave * Math.sin((phase - i / points) * TAU)),
    roll: 0,
  };
}

/** A tree form by id, or null. */
export function islesBibleFloraFormV1(life: IslesBibleLifeV1, id: string): IslesBibleFloraFormV1 | null { return life.flora.forms[id] ?? null; }

/** The form that draws a `tree`, `pine` or `palm` tile on an island: weighted by the data, picked by `pick` (0 to 1, the
 * hash of the tile). `forced` is the form a place of the Bible world asks for. */
export function islesBibleFloraPickV1(life: IslesBibleLifeV1, island: string, tile: string, pick: number, forced?: string): {id: string; form: IslesBibleFloraFormV1; height: number} | null {
  let id = forced && life.flora.forms[forced] ? forced : "";
  if (!id) {
    const table = life.flora.islands[island]?.[tile] ?? life.flora.islands.default?.[tile];
    if (!table || !table.length) return null;
    const total = table.reduce((sum, [, weight]) => sum + weight, 0);
    let at = Math.min(0.999999, Math.max(0, pick)) * total;
    id = table[table.length - 1][0];
    for (const [name, weight] of table) { if (at < weight) { id = name; break; } at -= weight; }
  }
  const form = life.flora.forms[id];
  if (!form) return null;
  // The height uses another slice of the same hash, so that two trees of one form differ.
  const share = (pick * 7.31) % 1;
  return {id, form, height: Math.round((form.height[0] + (form.height[1] - form.height[0]) * share) * 10) / 10};
}

/** The living-world data with the Bible life applied (a copy; the JSON is not touched): the fauna lists of each island
 * after the decisions, the new species of Nihon as full species sheets, and a model for each of them (its own model, or
 * the model of its base species when it is drawn as a `form`). */
export function islesBibleLivingWithLifeV1<L extends {species: Record<string, unknown>; islands: Record<string, {fauna?: string[]}>; speciesModels: {models: Record<string, string>}}>(living: L, life: IslesBibleLifeV1): L {
  const lists: Record<string, string[]> = {};
  for (const [id, island] of Object.entries(living.islands)) if (island.fauna) lists[id] = island.fauna;
  const decided = islesBibleFaunaListsV1(life, lists), islands: Record<string, {fauna?: string[]}> = {};
  for (const [id, island] of Object.entries(living.islands)) islands[id] = decided[id] ? {...island, fauna: decided[id]} : island;
  const species: Record<string, unknown> = {...living.species}, models = {...living.speciesModels.models};
  for (const [id, sheet] of Object.entries(life.newSpecies)) {
    const {label, class: kind, honor, health, damage, speed, temper, group, active} = sheet;
    species[id] ??= {label, class: kind, honor, health, damage, speed, temper, group, active};
    const base = (sheet as {base?: string}).base ?? id, model = (sheet as {model?: string}).model;
    models[id] ??= !model || model === "form" ? models[base] ?? base : model;
  }
  return {...living, species, islands, speciesModels: {...living.speciesModels, models}};
}
