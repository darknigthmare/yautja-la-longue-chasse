/**
 * V188 — pièces composées du chasseur : plasmacaster en sous-pièces,
 * wristblades (boîtier + lames), backpack ouvrable avec matériel intérieur,
 * accroches conditionnelles du biomask, équipement de ceinture, tri-laser
 * coloré, couleurs indépendantes des dreads et de leurs ornements.
 *
 * Module pur, sans React/Canvas/DOM. Les données décrites ici sont des
 * choix de personnalisation ; aucun sprite n'est déclaré ni présumé existant
 * (voir hunterPartViewsV187.ts pour la disponibilité par vue).
 * Doc : docs/customisation-yautja-v188-pieces-composees.md
 */

export type HexColorV188 = `#${string}`;
const HEX = /^#[0-9a-fA-F]{6}$/;
export const isHexColorV188 = (v: unknown): v is HexColorV188 => typeof v === "string" && HEX.test(v);

// ------------------------------------------------------------ plasmacaster

/** Os du rig existant (hunterRig.ts) auxquels chaque sous-pièce est liée. */
export const CASTER_BONES_V188 = {
  base: ["casterShoulderMount"],
  articulation: ["casterUpperArm", "casterLowerArm", "casterYoke"],
  cannon: ["casterCannon", "casterBarrel", "casterMuzzle"],
} as const;

export const CASTER_LIMITS_V188 = { articulations: { min: 1, max: 3 }, cannonSegments: { min: 1, max: 4 } } as const;

export interface CasterAssemblyV188 {
  readonly baseId: string;                      // socle d'épaule
  readonly articulationIds: readonly string[];  // 1..3 articulations (bras, coude, joug)
  readonly cannonSegmentIds: readonly string[]; // 1..4 segments (corps, fût, bouche, carénage…)
  readonly mountSide: "left" | "right" | "reference"; // côté anatomique, ou fixation propre au modèle
  readonly colors?: Partial<Record<"base" | "articulation" | "cannon" | "energy", HexColorV188>>;
  /** Explicit two-cannon Wolf configuration. Absent preserves every single-cannon save. */
  readonly wolfPairV2?: { readonly fireMode: "alternate" | "salvo" };
}

// --------------------------------------------------------------- tri-laser

export interface TriLaserV188 {
  /** Couleur commune des trois points ; dotColors peut les surcharger un par un. */
  readonly color: HexColorV188;
  readonly dotColors?: readonly [HexColorV188 | null, HexColorV188 | null, HexColorV188 | null];
  readonly intensity?: number; // 0.2..1, purement visuel
}
export const TRI_LASER_DEFAULT_V188: TriLaserV188 = Object.freeze({ color: "#ff2a1a", intensity: 1 });

// ------------------------------------------------------------- wristblades

export const WRISTBLADE_LIMITS_V188 = { blades: { min: 1, max: 4 } } as const;
export type BladeAnimV188 = "retracted" | "extending" | "extended" | "retracting";

export interface WristbladesAssemblyV188 {
  readonly side: "left" | "right";
  readonly housingId: string;               // boîtier / base, fixe sur l'avant-bras
  readonly bladeIds: readonly string[];     // 1..4 lames, chacune animée indépendamment
  /** Décalage d'animation par lame (ms) pour un déploiement échelonné. */
  readonly bladeStaggerMs?: readonly number[];
  readonly colors?: Partial<Record<"housing" | "blade" | "edge", HexColorV188>>;
}

// ----------------------------------------------------------------- backpack

export type BackpackStateV188 = "closed" | "open";
export interface BackpackCompartmentV188 { readonly id: string; readonly capacity: number; readonly accepts: readonly string[] }
export interface BackpackModelV188 {
  readonly id: string;
  readonly openable: boolean;
  readonly compartments: readonly BackpackCompartmentV188[];
}

/** Catalogue de base ; les modèles PHG/NECA du registre V181 s'y ajoutent. */
export const BACKPACK_MODELS_V188: readonly BackpackModelV188[] = Object.freeze([
  { id: "none", openable: false, compartments: [] },
  { id: "field-pack", openable: true, compartments: [
    { id: "main", capacity: 3, accepts: ["medicomp", "net-launcher", "trap", "mine", "tool", "trophy-small"] },
    { id: "side", capacity: 2, accepts: ["cell", "tool", "injector"] }] },
  { id: "survival-pack", openable: true, compartments: [
    { id: "main", capacity: 4, accepts: ["medicomp", "injector", "tool", "cell", "trap"] }] },
  { id: "trophy-frame", openable: false, compartments: [] },
  { id: "caster-rack", openable: true, compartments: [
    { id: "power", capacity: 2, accepts: ["cell", "cable-reel"] }] },
]);

export interface BackpackAssemblyV188 {
  readonly modelId: string;
  readonly state: BackpackStateV188;              // aperçu ; ouvert = intérieur visible
  readonly contents: Readonly<Record<string, readonly { itemId: string; kind: string }[]>>;
  readonly colors?: Partial<Record<"shell" | "lid" | "straps" | "interior", HexColorV188>>;
}

// ------------------------------------------------------------ biomask : ajouts

export type MaskAttachmentKindV188 = "jaw" | "bone" | "skull" | "horn" | "tusk" | "teeth" | "feather" | "plate";
export type MaskSocketV188 = "brow" | "crest" | "cheek-left" | "cheek-right" | "chin" | "temple-left" | "temple-right";

/** Condition d'accès en jeu (fan-game : à relier aux systèmes existants de trophées, rangs, clans). */
export type UnlockConditionV188 =
  | { readonly type: "always" }
  | { readonly type: "trophy-of"; readonly species: string; readonly count: number }
  | { readonly type: "rank-at-least"; readonly rank: number }
  | { readonly type: "clan"; readonly clanId: string }
  | { readonly type: "trial"; readonly trialId: string };

export interface MaskAttachmentDefV188 {
  readonly id: string;
  readonly kind: MaskAttachmentKindV188;
  readonly sockets: readonly MaskSocketV188[];
  readonly unlock: UnlockConditionV188;
  /** Ne pas obstruer le tri-laser ni la visière (règle de lisibilité). */
  readonly blocksLaser: boolean;
}

export const MASK_ATTACHMENTS_V188: readonly MaskAttachmentDefV188[] = Object.freeze([
  { id: "xeno-jaw", kind: "jaw", sockets: ["chin"], unlock: { type: "trophy-of", species: "xenomorph", count: 1 }, blocksLaser: false },
  { id: "prey-jaw", kind: "jaw", sockets: ["chin", "cheek-left", "cheek-right"], unlock: { type: "trophy-of", species: "beast", count: 3 }, blocksLaser: false },
  { id: "finger-bones", kind: "bone", sockets: ["cheek-left", "cheek-right", "temple-left", "temple-right"], unlock: { type: "always" }, blocksLaser: false },
  { id: "small-skull", kind: "skull", sockets: ["crest", "temple-left", "temple-right"], unlock: { type: "trophy-of", species: "any", count: 5 }, blocksLaser: false },
  { id: "brow-horns", kind: "horn", sockets: ["brow"], unlock: { type: "rank-at-least", rank: 3 }, blocksLaser: false },
  { id: "tusk-pair", kind: "tusk", sockets: ["cheek-left", "cheek-right"], unlock: { type: "trophy-of", species: "beast", count: 1 }, blocksLaser: false },
  { id: "teeth-row", kind: "teeth", sockets: ["chin", "brow"], unlock: { type: "always" }, blocksLaser: false },
  { id: "crest-plate", kind: "plate", sockets: ["crest"], unlock: { type: "clan", clanId: "any" }, blocksLaser: true },
  /**
   * V199 (proposé, création du projet) : bandeau gravé aux glyphes du clan d'origine, posé en retrait sur la crête.
   * Il ne couvre ni la visière ni le tri-laser (règle V188 §5) ; la plaque pleine ci-dessus reste refusée.
   */
  { id: "clan-crest-band", kind: "plate", sockets: ["crest"], unlock: { type: "clan", clanId: "any" }, blocksLaser: false },
]);
export const MASK_ATTACHMENT_MAX_V188 = 4;

export interface MaskAttachmentChoiceV188 { readonly attachmentId: string; readonly socket: MaskSocketV188; readonly color?: HexColorV188 }

// ---------------------------------------------------------------- ceinture

/** `back-hanging` : trophées suspendus dans le dos, comme dans PHG (V189). */
export type BeltMountV188 = "front" | "hip-left" | "hip-right" | "back" | "back-hanging" | "thigh-left" | "thigh-right";
export const BELT_ITEM_KINDS_V188 = ["medicomp", "smart-disc", "combistick", "net-launcher", "pouch", "trophy-small",
  "trophy-skull", "knife", "cell", "injector", "trap", "mine"] as const;
export type BeltItemKindV188 = (typeof BELT_ITEM_KINDS_V188)[number];

/** Emplacements de ceinture compatibles par type (lisibilité + plausibilité). */
export const BELT_COMPAT_V188: Readonly<Record<BeltItemKindV188, readonly BeltMountV188[]>> = Object.freeze({
  medicomp: ["hip-left", "hip-right", "back"], "smart-disc": ["hip-left", "hip-right", "back"],
  combistick: ["hip-left", "hip-right", "back"], "net-launcher": ["thigh-left", "thigh-right", "hip-left", "hip-right"],
  pouch: ["front", "hip-left", "hip-right", "back", "thigh-left", "thigh-right"],
  "trophy-small": ["front", "hip-left", "hip-right", "thigh-left", "thigh-right", "back-hanging"], "trophy-skull": ["hip-left", "hip-right", "back", "back-hanging"],
  knife: ["front", "hip-left", "hip-right", "thigh-left", "thigh-right"], cell: ["hip-left", "hip-right", "back"],
  injector: ["front", "hip-left", "hip-right"], trap: ["back", "hip-left", "hip-right"], mine: ["hip-left", "hip-right", "back"],
});

export interface BeltAssemblyV188 {
  readonly beltId: string;
  readonly items: readonly { readonly mount: BeltMountV188; readonly kind: BeltItemKindV188; readonly itemId: string; readonly color?: HexColorV188 }[];
  readonly colors?: Partial<Record<"strap" | "buckle" | "loincloth-front" | "loincloth-back", HexColorV188>>;
}

// ------------------------------------------------------------------- dreads

export interface DreadColorsV188 {
  readonly hair: HexColorV188;          // couleur des mèches
  readonly tips?: HexColorV188;         // pointes (dégradé)
  readonly ornament: HexColorV188;      // couleur de tous les ornements
  /** Surcharge par ornement (index de mèche → couleur). */
  readonly ornamentOverrides?: Readonly<Record<string, HexColorV188>>;
}

// ------------------------------------------------------------- assemblage

export interface HunterAssembliesV188 {
  readonly caster?: CasterAssemblyV188;
  readonly triLaser?: TriLaserV188;
  readonly wristblades?: readonly WristbladesAssemblyV188[];
  readonly backpack?: BackpackAssemblyV188;
  readonly maskAttachments?: readonly MaskAttachmentChoiceV188[];
  readonly belt?: BeltAssemblyV188;
  readonly dreadColors?: DreadColorsV188;
}

function removeAssemblyV188(
  assemblies: HunterAssembliesV188 | undefined,
  key: "caster" | "backpack",
): HunterAssembliesV188 | undefined {
  if (!assemblies?.[key]) return assemblies;
  const next = { ...assemblies };
  delete next[key];
  return Object.values(next).some(value => value !== undefined && (!Array.isArray(value) || value.length > 0))
    ? next : undefined;
}

/** Changing shoulders moves the existing caster; only a new mount receives default parts. */
export function setCasterMountV188(
  assemblies: HunterAssembliesV188 | undefined,
  side: CasterAssemblyV188["mountSide"] | "",
): HunterAssembliesV188 | undefined {
  if (side === "") return removeAssemblyV188(assemblies, "caster");
  if (side !== "left" && side !== "right" && side !== "reference") return assemblies;
  const current = assemblies?.caster;
  if (current?.mountSide === side) return assemblies;
  return { ...assemblies, caster: current ? { ...current, mountSide: side } : {
    baseId: "caster-base", articulationIds: ["caster-articulation-1"],
    cannonSegmentIds: ["caster-cannon-1"], mountSide: side,
  } };
}

/** An authored mounting is not an implicit request to move the weapon. In
 * particular, creating a colour override must leave its shoulder unchanged. */
export function casterMountSideV1(assemblies: HunterAssembliesV188 | undefined): "left" | "right" | undefined {
  const side = assemblies?.caster?.mountSide;
  return side === "left" || side === "right" ? side : undefined;
}

/** Resize one caster chain while retaining its authored prefix and all other settings. */
export function setCasterPartCountV188(
  assemblies: HunterAssembliesV188 | undefined,
  part: "articulationIds" | "cannonSegmentIds",
  count: number,
): HunterAssembliesV188 | undefined {
  const current = assemblies?.caster;
  if (!current || (part !== "articulationIds" && part !== "cannonSegmentIds")) return assemblies;
  const limits = part === "articulationIds" ? CASTER_LIMITS_V188.articulations : CASTER_LIMITS_V188.cannonSegments;
  if (!Number.isInteger(count) || count < limits.min || count > limits.max || current[part].length === count) return assemblies;
  const ids = current[part].slice(0, count);
  const prefix = part === "articulationIds" ? "caster-articulation" : "caster-cannon";
  while (ids.length < count) {
    let slot = ids.length + 1;
    while (ids.includes(`${prefix}-${slot}`)) slot++;
    ids.push(`${prefix}-${slot}`);
  }
  return { ...assemblies, caster: { ...current, [part]: ids } };
}

/**
 * Change the visual backpack model using its existing compartment rules.
 * Retain compatible contents in the same compartment, never transfer items
 * between compartments or change the campaign inventory.
 */
export function setBackpackModelV188(
  assemblies: HunterAssembliesV188 | undefined,
  modelId: string,
): HunterAssembliesV188 | undefined {
  const model = BACKPACK_MODELS_V188.find(item => item.id === modelId);
  if (!model) return assemblies;
  if (modelId === "none") return removeAssemblyV188(assemblies, "backpack");
  const current = assemblies?.backpack;
  if (current?.modelId === modelId) return assemblies;
  const contents: Record<string, readonly { itemId: string; kind: string }[]> = {};
  for (const compartment of model.compartments) {
    const items = current?.contents[compartment.id];
    if (items) contents[compartment.id] = items.filter(item => compartment.accepts.includes(item.kind)).slice(0, compartment.capacity);
  }
  return { ...assemblies, backpack: {
    ...current, modelId, state: model.openable && current?.state === "open" ? "open" : "closed", contents,
  } };
}

/** Resize one wrist mount without replacing its authored parts or the other assemblies. */
export function setWristbladeCountV188(
  assemblies: HunterAssembliesV188 | undefined,
  side: WristbladesAssemblyV188["side"],
  count: number,
): HunterAssembliesV188 | undefined {
  if ((side !== "left" && side !== "right") || !Number.isInteger(count)
    || count < 0 || count > WRISTBLADE_LIMITS_V188.blades.max) return assemblies;
  const mounts = assemblies?.wristblades ?? [];
  const current = mounts.find(mount => mount.side === side);
  if (current?.bladeIds.length === count || (!current && count === 0)) return assemblies;
  if (count === 0) {
    const remaining = mounts.filter(mount => mount.side !== side);
    const next = { ...assemblies };
    if (remaining.length) next.wristblades = remaining;
    else delete next.wristblades;
    return Object.values(next).some(value => value !== undefined && (!Array.isArray(value) || value.length > 0))
      ? next : undefined;
  }
  const bladeIds = current?.bladeIds.slice(0, count) ?? [];
  while (bladeIds.length < count) {
    let slot = bladeIds.length + 1;
    while (bladeIds.includes(`blade-${side}-${slot}`)) slot++;
    bladeIds.push(`blade-${side}-${slot}`);
  }
  const changed: WristbladesAssemblyV188 = {
    ...current, side, housingId: current?.housingId ?? `housing-${side}`, bladeIds,
    // Added slots have no extra delay; recorded delays stay intact.
    ...(current?.bladeStaggerMs ? { bladeStaggerMs: bladeIds.map((_, index) => current.bladeStaggerMs?.[index] ?? 0) } : {}),
  };
  return { ...assemblies, wristblades: current
    ? mounts.map(mount => mount.side === side ? changed : mount) : [...mounts, changed] };
}

export interface PlayerProgressV188 {
  readonly trophies?: Readonly<Record<string, number>>;
  readonly rank?: number;
  readonly clanId?: string;
  readonly trials?: readonly string[];
}

export function isUnlockedV188(cond: UnlockConditionV188, p: PlayerProgressV188): boolean {
  switch (cond.type) {
    case "always": return true;
    case "rank-at-least": return (p.rank ?? 0) >= cond.rank;
    case "clan": return cond.clanId === "any" ? !!p.clanId : p.clanId === cond.clanId;
    case "trial": return (p.trials ?? []).includes(cond.trialId);
    case "trophy-of": {
      const t = p.trophies ?? {};
      const n = cond.species === "any" ? Object.values(t).reduce((a, b) => a + b, 0) : (t[cond.species] ?? 0);
      return n >= cond.count;
    }
  }
}

export interface AssemblyIssueV188 { readonly code: string; readonly detail: string }

/** `p` absent : contrôle structurel seul (chargement de sauvegarde) ; présent : conditions de déblocage vérifiées. */
export function validateAssembliesV188(a: HunterAssembliesV188, p?: PlayerProgressV188): AssemblyIssueV188[] {
  const out: AssemblyIssueV188[] = [];
  const add = (code: string, detail: string) => out.push({ code, detail });
  const colors = (obj: Record<string, unknown> | undefined, where: string) => {
    for (const [k, v] of Object.entries(obj ?? {})) if (v !== undefined && v !== null && !isHexColorV188(v)) add("bad-color", `${where}.${k}`);
  };
  if (a.caster) {
    const c = a.caster, L = CASTER_LIMITS_V188;
    if (typeof c.baseId !== "string" || !c.baseId) add("caster-base-missing", "socle obligatoire");
    if (!Array.isArray(c.articulationIds) || c.articulationIds.length < L.articulations.min || c.articulationIds.length > L.articulations.max
      || c.articulationIds.some(id => typeof id !== "string" || !id)) add("caster-articulations", "pièces articulées invalides");
    if (!Array.isArray(c.cannonSegmentIds) || c.cannonSegmentIds.length < L.cannonSegments.min || c.cannonSegmentIds.length > L.cannonSegments.max
      || c.cannonSegmentIds.some(id => typeof id !== "string" || !id)) add("caster-cannon", "segments invalides");
    if (c.mountSide !== "left" && c.mountSide !== "right" && c.mountSide !== "reference") add("caster-side", "fixation invalide");
    if (c.wolfPairV2 !== undefined && (!c.wolfPairV2 ||
      (c.wolfPairV2.fireMode !== "alternate" && c.wolfPairV2.fireMode !== "salvo"))) add("caster-pair", "mode double canon invalide");
    colors(c.colors, "caster");
  }
  if (a.triLaser) {
    if (!isHexColorV188(a.triLaser.color)) add("bad-color", "triLaser.color");
    a.triLaser.dotColors?.forEach((d, i) => { if (d !== null && !isHexColorV188(d)) add("bad-color", `triLaser.dot${i}`); });
    const it = a.triLaser.intensity;
    if (it !== undefined && (it < 0.2 || it > 1)) add("laser-intensity", String(it));
  }
  const sides = new Set<string>();
  for (const w of a.wristblades ?? []) {
    if (sides.has(w.side)) add("wristblades-duplicate-side", w.side);
    sides.add(w.side);
    if (!w.housingId) add("wristblades-housing-missing", w.side);
    const n = w.bladeIds.length, L = WRISTBLADE_LIMITS_V188.blades;
    if (n < L.min || n > L.max) add("wristblades-count", `${w.side}:${n}`);
    if (w.bladeStaggerMs && w.bladeStaggerMs.length !== n) add("wristblades-stagger", w.side);
    colors(w.colors, `wristblades.${w.side}`);
  }
  if (a.backpack) {
    const model = BACKPACK_MODELS_V188.find(m => m.id === a.backpack!.modelId);
    if (!model) add("backpack-unknown", a.backpack.modelId);
    else {
      if (a.backpack.state === "open" && !model.openable) add("backpack-not-openable", model.id);
      for (const [compId, items] of Object.entries(a.backpack.contents)) {
        const comp = model.compartments.find(c => c.id === compId);
        if (!comp) { add("backpack-compartment", compId); continue; }
        if (items.length > comp.capacity) add("backpack-capacity", compId);
        for (const it of items) if (!comp.accepts.includes(it.kind)) add("backpack-item-kind", `${compId}:${it.kind}`);
      }
    }
    colors(a.backpack.colors, "backpack");
  }
  if (a.maskAttachments) {
    if (a.maskAttachments.length > MASK_ATTACHMENT_MAX_V188) add("mask-too-many", String(a.maskAttachments.length));
    const used = new Set<string>();
    for (const m of a.maskAttachments) {
      const def = MASK_ATTACHMENTS_V188.find(d => d.id === m.attachmentId);
      if (!def) { add("mask-unknown", m.attachmentId); continue; }
      if (!def.sockets.includes(m.socket)) add("mask-socket", `${def.id}@${m.socket}`);
      if (used.has(m.socket)) add("mask-socket-taken", m.socket);
      used.add(m.socket);
      if (p && !isUnlockedV188(def.unlock, p)) add("mask-locked", def.id);
      if (def.blocksLaser) add("mask-blocks-laser", def.id);
      if (m.color !== undefined && !isHexColorV188(m.color)) add("bad-color", `mask.${def.id}`);
    }
  }
  if (a.belt) {
    const used = new Map<string, number>();
    for (const it of a.belt.items) {
      if (!BELT_COMPAT_V188[it.kind]?.includes(it.mount)) add("belt-mount", `${it.kind}@${it.mount}`);
      used.set(it.mount, (used.get(it.mount) ?? 0) + 1);
      if (it.color !== undefined && !isHexColorV188(it.color)) add("bad-color", `belt.${it.itemId}`);
    }
    for (const [m, n] of used) if (n > 2) add("belt-overloaded", m);
    colors(a.belt.colors, "belt");
  }
  if (a.dreadColors) {
    const d = a.dreadColors;
    colors({ hair: d.hair, tips: d.tips, ornament: d.ornament }, "dreads");
    colors(d.ornamentOverrides as Record<string, unknown>, "dreads.ornament");
  }
  return out;
}

/**
 * Nettoyage au chargement d'une sauvegarde : garde ce qui est valide,
 * retire silencieusement le reste (règle V180 : jamais d'erreur bloquante,
 * jamais de chemin d'image inventé). Les accroches verrouillées sont retirées.
 */
export function normalizeAssembliesV188(raw: unknown, p?: PlayerProgressV188): HunterAssembliesV188 | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const a = raw as HunterAssembliesV188;
  const out: { -readonly [K in keyof HunterAssembliesV188]: HunterAssembliesV188[K] } = {};
  const ok = (x: HunterAssembliesV188) => validateAssembliesV188(x, p).length === 0;
  if (a.caster) {
    const { wolfPairV2, ...caster } = a.caster;
    if (ok({ caster })) out.caster = {
      ...caster,
      ...(wolfPairV2 && (wolfPairV2.fireMode === "alternate" || wolfPairV2.fireMode === "salvo")
        ? { wolfPairV2: { fireMode: wolfPairV2.fireMode } } : {}),
    };
  }
  if (a.triLaser && ok({ triLaser: a.triLaser })) out.triLaser = a.triLaser;
  if (Array.isArray(a.wristblades)) {
    const keep = a.wristblades.filter(w => ok({ wristblades: [w] }));
    const seen = new Set<string>();
    const unique = keep.filter(w => !seen.has(w.side) && !!seen.add(w.side));
    if (unique.length) out.wristblades = unique;
  }
  if (a.backpack && ok({ backpack: a.backpack })) out.backpack = a.backpack;
  else if (a.backpack && BACKPACK_MODELS_V188.some(m => m.id === a.backpack!.modelId)) {
    out.backpack = { modelId: a.backpack.modelId, state: "closed", contents: {} };
  }
  if (Array.isArray(a.maskAttachments)) {
    const kept: MaskAttachmentChoiceV188[] = [];
    for (const m of a.maskAttachments) {
      if (kept.length >= MASK_ATTACHMENT_MAX_V188) break;
      if (ok({ maskAttachments: [...kept, m] })) kept.push(m);
    }
    if (kept.length) out.maskAttachments = kept;
  }
  if (a.belt && typeof a.belt.beltId === "string" && Array.isArray(a.belt.items)) {
    const items = a.belt.items.filter(it => ok({ belt: { beltId: a.belt!.beltId, items: [it] } }));
    const count = new Map<string, number>();
    const capped = items.filter(it => { const n = (count.get(it.mount) ?? 0) + 1; count.set(it.mount, n); return n <= 2; });
    out.belt = { beltId: a.belt.beltId, items: capped, colors: ok({ belt: { beltId: "x", items: [], colors: a.belt.colors } }) ? a.belt.colors : undefined };
  }
  if (a.dreadColors && ok({ dreadColors: a.dreadColors })) out.dreadColors = a.dreadColors;
  return Object.keys(out).length ? out : undefined;
}

/** Couleur effective de chaque point du tri-laser. */
export function triLaserDotColorsV188(l: TriLaserV188 = TRI_LASER_DEFAULT_V188): [HexColorV188, HexColorV188, HexColorV188] {
  const d = l.dotColors ?? [null, null, null];
  return [d[0] ?? l.color, d[1] ?? l.color, d[2] ?? l.color];
}

/** Couleur effective d'un ornement de dread. */
export function dreadOrnamentColorV188(d: DreadColorsV188, ornamentKey: string): HexColorV188 {
  return d.ornamentOverrides?.[ornamentKey] ?? d.ornament;
}

/** Rangs du jeu, du plus bas au plus haut (types.ts : RankId). */
const RANK_ORDER_V196 = ["young-blood", "blooded", "elite", "elder"] as const;

/**
 * V199 — clan d'origine du chasseur.
 * Bible de campagne : « Le clan d'origine est tiré au hasard parmi les 15 clans » (classeur V6, CL1 → CL15,
 * mêmes identifiants que TROPHY_EXCHANGE_CLANS_V147 ; un test vérifie la concordance).
 * Le tirage est déterministe : il dépend seulement de la date de création de la campagne, sans nouveau champ
 * de sauvegarde ni migration. Le clan reconnaît le chasseur au rite Blooded (rang 2) ; avant, aucun clan
 * n'est transmis aux verrous de la forge.
 */
export const ORIGIN_CLAN_IDS_V199 = Object.freeze([
  "CL1", "CL2", "CL3", "CL4", "CL5", "CL6", "CL7", "CL8", "CL9", "CL10", "CL11", "CL12", "CL13", "CL14", "CL15",
] as const);
export type OriginClanIdV199 = (typeof ORIGIN_CLAN_IDS_V199)[number];
export const CLAN_RECOGNITION_RANK_V199 = 2;

export function originClanIdV199(createdAt: string): OriginClanIdV199 {
  let h = 0x811c9dc5;
  for (let i = 0; i < createdAt.length; i++) { h ^= createdAt.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ORIGIN_CLAN_IDS_V199[h % ORIGIN_CLAN_IDS_V199.length];
}

/** Libellé de la condition d'accès, pour l'infobulle d'une accroche verrouillée. */
export function unlockHintV199(cond: UnlockConditionV188): string {
  switch (cond.type) {
    case "always": return "";
    case "rank-at-least": return `rang requis : ${["Young Blood", "Blooded", "Elite", "Elder"][cond.rank - 1] ?? cond.rank}`;
    case "clan": return "reconnaissance par ton clan d'origine (rite Blooded)";
    case "trial": return `épreuve requise : ${cond.trialId}`;
    case "trophy-of": return cond.species === "any"
      ? `${cond.count} trophée(s) au total`
      : `${cond.count} trophée(s) : ${cond.species === "xenomorph" ? "Xénomorphe" : cond.species === "beast" ? "bête" : cond.species}`;
  }
}

/**
 * V196 — construit la progression utilisée par les verrous d'accroches à partir de la sauvegarde.
 * Typage structurel pour éviter une dépendance circulaire avec types.ts.
 * Rang : young-blood = 1 … elder = 4 (le rang acquis V166 prime s'il existe).
 * Trophées : « xenomorph » si l'identifiant de la cible l'indique, sinon la nature de la cible (human / beast / yautja).
 */
export function progressFromSaveV196(save: {
  createdAt?: string;
  profile: { rankId: string; acquiredRankIdV166?: string };
  trophies: readonly { targetKind: string; definitionId: string; sourceEnemyId?: string }[];
}): PlayerProgressV188 {
  const rankId = save.profile.acquiredRankIdV166 ?? save.profile.rankId;
  const rank = RANK_ORDER_V196.indexOf(rankId as (typeof RANK_ORDER_V196)[number]) + 1;
  const trophies: Record<string, number> = {};
  for (const t of save.trophies) {
    const isXeno = /xeno|alien|queen|predalien/i.test(`${t.definitionId} ${t.sourceEnemyId ?? ""}`);
    const key = isXeno ? "xenomorph" : t.targetKind;
    trophies[key] = (trophies[key] ?? 0) + 1;
  }
  const progress: PlayerProgressV188 = { rank: Math.max(rank, 0), trophies };
  // V199 : le clan d'origine n'est transmis qu'une fois le chasseur reconnu (Blooded ou plus).
  return save.createdAt && rank >= CLAN_RECOGNITION_RANK_V199 ? { ...progress, clanId: originClanIdV199(save.createdAt) } : progress;
}
