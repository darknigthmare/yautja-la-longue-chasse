/** The Isles V1 · Infestation · the hunter's kit of the rite (answer 44 of the brief; docs/campagne/ISLES_INFESTATION_20261213.md):
 * the usual arsenal of The Isles, plus three rules of this mode —
 *  1. acid blood: a blade that cuts a creature is eaten by its blood, and so is the armour at arm's length; some weapons resist;
 *  2. the fire tool (« lance-braise ») against resin, eggs and nests;
 *  3. the infestation tracker, a mode of the mask that shows eggs, taken hosts, trails and the edge of the resin.
 * Pure and deterministic. Nothing here knows the creatures, the hive or the scene: they hand over plain positions and
 * kinds, and receive damage intents and markers. Every value comes from app/game/data/islesInfestationKitV1.json. */
import type {VisionSignature} from "../visionMaterials";
import kitJson from "../data/islesInfestationKitV1.json";

/** A table with a `default` entry for the ids it does not name. */
export type InfestationTableV1 = Record<string, number> & {default: number};

export interface InfestationAcidRulesV1 {
  weaponResistance: InfestationTableV1;
  /** Share of the acid that reaches the weapon, by the contact of the hit (blade, throw, projectile, status). */
  contactShare: Record<string, number>;
  /** Acid of one wound by the size of the creature (share of a blade's integrity). */
  volume: InfestationTableV1;
  killBurst: number;
  blade: {warnAt: number; ruinedAt: number; minDamageMultiplier: number; ruinedDamageMultiplier: number};
  armor: {share: number; splashMeters: number; breachAt: number; maxExtraDamage: number; resistance: InfestationTableV1; burnThroughDamage: InfestationTableV1};
  repair: {bladePerSecond: number; armorPerSecond: number};
}
export interface InfestationFireRulesV1 {
  label: string; fuelSeconds: number; refuelPerSecond: number; rangeMeters: number; halfAngleDegrees: number;
  damagePerSecond: InfestationTableV1; rainMultiplier: number; wetMultiplier: number; noiseMeters: number; lightMeters: number;
}
export type InfestationMarkerKindV1 = "egg" | "host" | "trail" | "resin-edge";
export interface InfestationTrackerRulesV1 {
  label: string; pulseSeconds: number; energyPerPulse: number; ranges: Record<InfestationMarkerKindV1, number>;
  undergroundRangeMultiplier: number; trailSeconds: number; trailPoints: number; eggDangerMeters: number;
  maxMarkers: Record<InfestationMarkerKindV1, number>; labels: Record<string, string>;
  signatures: Record<string, VisionSignature> & {default: VisionSignature}; messages: Record<string, string>;
}
export interface InfestationKitRulesV1 { acid: InfestationAcidRulesV1; fire: InfestationFireRulesV1; tracker: InfestationTrackerRulesV1 }

/** The rules of the data file. */
export const ISLES_INFESTATION_KIT_RULES_V1 = kitJson as unknown as InfestationKitRulesV1;

const unit = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
const lookup = (table: InfestationTableV1, id: string | null | undefined) => (id != null && Object.hasOwn(table, id) ? table[id] : table.default);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

// ───────────────────────────── 1. Acid blood ─────────────────────────────

/** Wear of the session: integrity 1 (intact) to 0 of each blade touched, and of the armour. Saved with the run. */
export interface InfestationWearV1 { version: 1; blades: Record<string, number>; armor: number }

/** One hit that drew blood, as the damage owner confirmed it (an immune or blocked hit draws none). */
export interface InfestationAcidContactV1 {
  weaponId: string;
  /** Contact of islesEquipmentV268 hits: only a blade (and, less, a thrown weapon) meets the blood. */
  contact: "blade" | "projectile" | "throw" | "status";
  /** Size class of the creature (petit, humain, gros, reine). */
  size: string;
  killed: boolean;
  /** Metres between the hunter and the wound; beyond `splashMeters` the armour is safe. */
  distance: number;
  armorId?: string;
}
export type InfestationAcidEventV1 = "blade-etched" | "blade-warning" | "blade-ruined" | "armor-etched" | "armor-breached";
export interface InfestationAcidResultV1 {
  state: InfestationWearV1; bladeLoss: number; armorLoss: number;
  /** Health the hunter loses when the acid goes through a breached armour. */
  hunterDamage: number;
  events: InfestationAcidEventV1[];
  /** A line for the player, or "" when nothing is worth saying. */
  message: string;
}

/** Intact blades, intact armour. */
export function createInfestationWearV1(): InfestationWearV1 { return {version: 1, blades: {}, armor: 1}; }

/** Reads a saved wear; null when it cannot be trusted (the caller then starts intact). */
export function normalizeInfestationWearV1(value: unknown): InfestationWearV1 | null {
  if (!record(value) || value.version !== 1 || !record(value.blades) || typeof value.armor !== "number" || !Number.isFinite(value.armor)) return null;
  const blades: Record<string, number> = {}, entries = Object.entries(value.blades);
  if (entries.length > 64) return null;
  for (const [id, integrity] of entries) {
    if (!id || id.length > 64 || typeof integrity !== "number" || !Number.isFinite(integrity)) return null;
    blades[id] = unit(integrity);
  }
  return {version: 1, blades, armor: unit(value.armor)};
}

/** Share 0..1 of the acid a weapon shrugs off (1: the alloy of the rite, untouched). */
export function infestationAcidResistanceV1(rules: InfestationAcidRulesV1, weaponId: string): number {
  return unit(lookup(rules.weaponResistance, weaponId));
}

/** Integrity 0..1 of a blade (1 when it never met the blood). */
export function infestationBladeIntegrityV1(state: InfestationWearV1, weaponId: string): number {
  return Object.hasOwn(state.blades, weaponId) ? unit(state.blades[weaponId]) : 1;
}

/** Applies the blood of one confirmed hit to the weapon and, at arm's length, to the armour. */
export function applyInfestationAcidV1(state: InfestationWearV1, rules: InfestationAcidRulesV1, contact: InfestationAcidContactV1): InfestationAcidResultV1 {
  const events: InfestationAcidEventV1[] = [];
  const share = Math.max(0, rules.contactShare[contact.contact] ?? 0);
  const acid = Math.max(0, lookup(rules.volume, contact.size)) * (contact.killed ? rules.killBurst : 1);
  const before = infestationBladeIntegrityV1(state, contact.weaponId);
  const bladeLoss = Math.min(before, acid * share * (1 - infestationAcidResistanceV1(rules, contact.weaponId)));
  const after = before - bladeLoss;
  let message = "";
  if (bladeLoss > 0) {
    events.push("blade-etched");
    if (after <= rules.blade.ruinedAt && before > rules.blade.ruinedAt) { events.push("blade-ruined"); message = "L’acide a ruiné la lame."; }
    else if (after <= rules.blade.warnAt && before > rules.blade.warnAt) { events.push("blade-warning"); message = "L’acide ronge la lame."; }
  }
  // The armour: only a blow given at arm's length puts the hunter under the spray.
  const distance = Number.isFinite(contact.distance) ? Math.max(0, contact.distance) : Infinity;
  const reach = contact.contact === "blade" && rules.armor.splashMeters > 0 ? Math.max(0, 1 - distance / rules.armor.splashMeters) : 0;
  const armorLoss = Math.min(state.armor, acid * rules.armor.share * reach * (1 - unit(lookup(rules.armor.resistance, contact.armorId))));
  const armor = state.armor - armorLoss;
  let hunterDamage = 0;
  if (armorLoss > 0) {
    events.push("armor-etched");
    if (armor <= rules.armor.breachAt) {
      if (state.armor > rules.armor.breachAt) { events.push("armor-breached"); message = "L’acide a percé l’armure."; }
      hunterDamage = Math.max(0, lookup(rules.armor.burnThroughDamage, contact.size)) * (contact.killed ? rules.killBurst : 1) * reach;
    }
  }
  const next: InfestationWearV1 = bladeLoss > 0 || armorLoss > 0
    ? {version: 1, blades: bladeLoss > 0 ? {...state.blades, [contact.weaponId]: after} : state.blades, armor}
    : state;
  return {state: next, bladeLoss, armorLoss, hunterDamage, events, message};
}

/** What a blade still gives: 1 intact, down to `minDamageMultiplier` as it is eaten, `ruinedDamageMultiplier` once ruined. */
export function infestationBladeDamageMultiplierV1(state: InfestationWearV1, rules: InfestationAcidRulesV1, weaponId: string): number {
  const integrity = infestationBladeIntegrityV1(state, weaponId);
  if (integrity <= rules.blade.ruinedAt) return rules.blade.ruinedDamageMultiplier;
  return rules.blade.minDamageMultiplier + (1 - rules.blade.minDamageMultiplier) * integrity;
}

/** Factor (≥ 1) on the damage the hunter takes: an eaten armour stops less. */
export function infestationArmorDamageMultiplierV1(state: InfestationWearV1, rules: InfestationAcidRulesV1): number {
  return 1 + (1 - unit(state.armor)) * rules.armor.maxExtraDamage;
}

/** The forge of a lair or of the ship: `dt` seconds of repair on every blade and on the armour. */
export function repairInfestationWearV1(state: InfestationWearV1, rules: InfestationAcidRulesV1, dt: number): InfestationWearV1 {
  const seconds = Number.isFinite(dt) ? Math.max(0, dt) : 0;
  if (!seconds) return state;
  const blades: Record<string, number> = {};
  for (const [id, integrity] of Object.entries(state.blades)) {
    const repaired = unit(integrity + rules.repair.bladePerSecond * seconds);
    if (repaired < 1) blades[id] = repaired;
  }
  return {version: 1, blades, armor: unit(state.armor + rules.repair.armorPerSecond * seconds)};
}

// ───────────────────────────── 2. Fire tool ─────────────────────────────

/** The fire tool: seconds of flame left. */
export interface InfestationFireToolV1 { fuel: number; burning: boolean }

/** Something the flame may reach. `holdsHost`: resin or a nest that holds a living host; `protected`: never burnt
 * (a host, a child, a bystander): the flame gives it nothing, whatever its kind. */
export interface InfestationBurnTargetV1 {
  id: string; kind: "resin" | "egg" | "nest" | "parasite" | "larva" | "creature" | (string & {});
  x: number; z: number; radius?: number; wet?: boolean; holdsHost?: boolean; protected?: boolean; dead?: boolean;
}
export interface InfestationFireInputV1 {
  dt: number; firing: boolean; x: number; z: number; facing: number; raining?: boolean;
  /** The hunter cannot use it now (downed, stunned, in water, a parasite on the mask…). */
  locked?: boolean;
  targets: readonly InfestationBurnTargetV1[];
  /** Line of fire from the hunter to a target; absent: nothing stands in the way. */
  clear?: (target: InfestationBurnTargetV1) => boolean;
}
export interface InfestationFireStepV1 {
  state: InfestationFireToolV1;
  /** Damage intents for the owner of each target (the hive, the eggs, the creatures). */
  burns: {targetId: string; kind: string; amount: number}[];
  /** Targets in the flame that it refuses to burn because a host is held there. */
  spared: string[];
  noiseMeters: number; lightMeters: number;
  events: ("ignite" | "extinguish" | "empty")[];
  message: string;
}

/** A full tool. */
export function createInfestationFireToolV1(rules: InfestationFireRulesV1): InfestationFireToolV1 { return {fuel: rules.fuelSeconds, burning: false}; }

/** Whether a target stands in the cone of the flame (facing as in the scene: x = sin, z = cos). */
export function infestationFireReachesV1(rules: InfestationFireRulesV1, from: {x: number; z: number; facing: number}, target: {x: number; z: number; radius?: number}): boolean {
  const dx = target.x - from.x, dz = target.z - from.z, d = Math.hypot(dx, dz), radius = Math.max(0, target.radius ?? 0);
  if (!(d - radius <= rules.rangeMeters)) return false;
  if (d <= radius + 0.5) return true;
  const along = (dx * Math.sin(from.facing) + dz * Math.cos(from.facing)) / d;
  // A wide target is reached when its edge enters the cone.
  const half = rules.halfAngleDegrees * Math.PI / 180 + Math.asin(Math.min(1, radius / d));
  return along >= Math.cos(Math.min(Math.PI, half));
}

/** One step of the tool: burns fuel while it fires, and asks the owners of what stands in the flame to take the heat. */
export function stepInfestationFireToolV1(state: InfestationFireToolV1, rules: InfestationFireRulesV1, input: InfestationFireInputV1): InfestationFireStepV1 {
  const out: InfestationFireStepV1 = {state, burns: [], spared: [], noiseMeters: 0, lightMeters: 0, events: [], message: ""};
  const dt = Number.isFinite(input.dt) ? Math.max(0, Math.min(0.5, input.dt)) : 0;
  const wants = input.firing && !input.locked;
  if (!wants || !(state.fuel > 0)) {
    if (state.burning) out.events.push("extinguish");
    if (wants) { out.events.push("empty"); out.message = "Le lance-braise est vide."; }
    out.state = state.burning ? {fuel: state.fuel, burning: false} : state;
    return out;
  }
  if (!state.burning) out.events.push("ignite");
  const seconds = Math.min(dt, state.fuel), fuel = state.fuel - seconds;
  out.state = {fuel, burning: fuel > 0};
  if (!(fuel > 0)) { out.events.push("extinguish", "empty"); out.message = "Le lance-braise est vide."; }
  out.noiseMeters = rules.noiseMeters; out.lightMeters = rules.lightMeters;
  for (const target of input.targets) {
    if (target.dead || target.protected || !infestationFireReachesV1(rules, input, target)) continue;
    if (input.clear && !input.clear(target)) continue;
    const perSecond = Math.max(0, lookup(rules.damagePerSecond, target.kind));
    if (!(perSecond > 0)) continue;
    if (target.holdsHost) { out.spared.push(target.id); continue; }
    const amount = perSecond * seconds * (input.raining ? rules.rainMultiplier : 1) * (target.wet ? rules.wetMultiplier : 1);
    if (amount > 0) out.burns.push({targetId: target.id, kind: target.kind, amount});
  }
  if (out.spared.length && !out.message) out.message = "Un hôte est pris dans cette résine : délivre-le d’abord.";
  return out;
}

/** Refuels at a lair or at the ship. */
export function refuelInfestationFireToolV1(state: InfestationFireToolV1, rules: InfestationFireRulesV1, dt: number): InfestationFireToolV1 {
  const seconds = Number.isFinite(dt) ? Math.max(0, dt) : 0;
  return {fuel: Math.min(rules.fuelSeconds, Math.max(0, state.fuel) + rules.refuelPerSecond * seconds), burning: false};
}

// ───────────────────────────── 3. Infestation tracker ─────────────────────────────

/** The tracker of the mask: on or off, and the seconds since its last pulse. */
export interface InfestationTrackerV1 { on: boolean; sincePulse: number }
export interface InfestationTrackerInputV1 {
  dt: number; toggle?: boolean;
  /** The mask is worn and works (islesBiomaskV1 lifecycle); `jammed`: the scene's jamming. */
  maskOnline: boolean; jammed?: boolean;
  /** Energy of the equipment (islesEquipmentV268.energy). */
  energy: number;
}
export interface InfestationTrackerStepV1 {
  state: InfestationTrackerV1;
  /** A pulse left this step: the view is to be taken again and `energyCost` paid. */
  pulsed: boolean; energyCost: number; message: string;
}

/** The tracker, off. */
export function createInfestationTrackerV1(): InfestationTrackerV1 { return {on: false, sincePulse: 0}; }

/** One step: the toggle, the mask and the energy decide whether it stays on; a pulse leaves every `pulseSeconds`. */
export function stepInfestationTrackerV1(state: InfestationTrackerV1, rules: InfestationTrackerRulesV1, input: InfestationTrackerInputV1): InfestationTrackerStepV1 {
  const off = (key: string): InfestationTrackerStepV1 => ({state: {on: false, sincePulse: 0}, pulsed: false, energyCost: 0, message: state.on || input.toggle ? rules.messages[key] ?? "" : ""});
  const dt = Number.isFinite(input.dt) ? Math.max(0, input.dt) : 0;
  let on = state.on, message = "", sincePulse = state.sincePulse;
  if (input.toggle) { on = !on; message = on ? "" : rules.messages.off ?? ""; if (!on) return {state: {on: false, sincePulse: 0}, pulsed: false, energyCost: 0, message}; }
  if (!on) return {state, pulsed: false, energyCost: 0, message: ""};
  if (!input.maskOnline) return off("no-mask");
  if (input.jammed) return off("jammed");
  // The first pulse leaves as it is switched on.
  const due = input.toggle || sincePulse + dt >= rules.pulseSeconds;
  if (!due) return {state: {on: true, sincePulse: sincePulse + dt}, pulsed: false, energyCost: 0, message};
  if (!(input.energy >= rules.energyPerPulse)) return off("no-energy");
  sincePulse = input.toggle ? 0 : (sincePulse + dt) % rules.pulseSeconds;
  return {state: {on: true, sincePulse}, pulsed: true, energyCost: rules.energyPerPulse, message: input.toggle ? rules.messages.on ?? "" : message};
}

/** What the scene knows of the infestation around the hunter (plain positions; any order). */
export interface InfestationTrackerWorldV1 {
  hunter: {x: number; z: number};
  /** Seconds of the session, on the clock of the trail points. */
  time: number;
  underground?: boolean;
  eggs: readonly {id: string; x: number; z: number; state: "closed" | "opening" | "spent"}[];
  /** Hosts taken: carried away, held in the resin, or bearing (progress 0..1 of the gestation). */
  hosts: readonly {id: string; x: number; z: number; stage: "carried" | "held" | "gestating"; progress?: number}[];
  /** Trails left by creatures: points in the order they were laid, `at` on the session clock. */
  trails: readonly {id: string; points: readonly {x: number; z: number; at: number}[]}[];
  /** The resin as square cells of `cellMeters` (cx, cz); absent: no resin yet. */
  resin?: {cellMeters: number; cells: readonly (readonly [number, number])[]};
}
export interface InfestationMarkerV1 {
  id: string; kind: InfestationMarkerKindV1; x: number; z: number; meters: number;
  /** 1 close or fresh, towards 0 at the edge of the range or of the memory of a trail. */
  intensity: number;
  tone: "egg" | "danger" | "spent" | "host" | "urgent" | "trail" | "resin";
  label: string;
  /** Trails: the way the creature went (radians, facing as in the scene). Resin edge: the other end of the segment. */
  heading?: number; x2?: number; z2?: number;
  /** Hosts in gestation: 0..1. */
  progress?: number;
}
export interface InfestationTrackerViewV1 {
  markers: InfestationMarkerV1[];
  counts: Record<InfestationMarkerKindV1, number>;
  /** Eggs about to open beside the hunter. */
  danger: number;
  /** One line for the HUD. */
  summary: string;
}

const KINDS: readonly InfestationMarkerKindV1[] = ["egg", "host", "trail", "resin-edge"];

/** What one pulse of the tracker shows: the nearest eggs, taken hosts, fresh trails and the edge of the resin in range. */
export function infestationTrackerViewV1(rules: InfestationTrackerRulesV1, world: InfestationTrackerWorldV1): InfestationTrackerViewV1 {
  const scale = world.underground ? rules.undergroundRangeMultiplier : 1, at = world.hunter;
  const range = (kind: InfestationMarkerKindV1) => Math.max(0, rules.ranges[kind] * scale);
  const far = (x: number, z: number) => Math.hypot(x - at.x, z - at.z);
  const found: Record<InfestationMarkerKindV1, InfestationMarkerV1[]> = {egg: [], host: [], trail: [], "resin-edge": []};
  const label = (key: string) => rules.labels[key] ?? "";

  for (const egg of world.eggs) {
    const meters = far(egg.x, egg.z), reach = range("egg");
    if (!(meters <= reach)) continue;
    const danger = egg.state !== "spent" && (egg.state === "opening" || meters <= rules.eggDangerMeters);
    found.egg.push({id: egg.id, kind: "egg", x: egg.x, z: egg.z, meters, intensity: 1 - meters / reach,
      tone: egg.state === "spent" ? "spent" : danger ? "danger" : "egg", label: label(egg.state === "spent" ? "egg-spent" : danger ? "egg-danger" : "egg")});
  }
  for (const host of world.hosts) {
    const meters = far(host.x, host.z), reach = range("host");
    if (!(meters <= reach)) continue;
    const progress = host.stage === "gestating" ? unit(host.progress ?? 0) : undefined;
    found.host.push({id: host.id, kind: "host", x: host.x, z: host.z, meters, intensity: 1 - meters / reach,
      tone: host.stage === "gestating" ? "urgent" : "host", label: label("host-" + host.stage), ...(progress !== undefined ? {progress} : {})});
  }
  for (const trail of world.trails) {
    const reach = range("trail");
    let kept = 0;
    // The freshest points first: a trail is read from where the creature is going.
    for (let i = trail.points.length - 1; i >= 0 && kept < rules.trailPoints; i--) {
      const point = trail.points[i], age = world.time - point.at, meters = far(point.x, point.z);
      if (!(age >= 0) || age >= rules.trailSeconds) { if (age >= rules.trailSeconds) break; continue; }
      if (!(meters <= reach)) continue;
      const next = trail.points[i + 1] ?? null, previous = trail.points[i - 1] ?? null;
      const heading = next ? Math.atan2(next.x - point.x, next.z - point.z) : previous ? Math.atan2(point.x - previous.x, point.z - previous.z) : undefined;
      found.trail.push({id: trail.id + ":" + i, kind: "trail", x: point.x, z: point.z, meters, intensity: (1 - age / rules.trailSeconds) * (1 - meters / reach),
        tone: "trail", label: label("trail"), ...(heading !== undefined ? {heading} : {})});
      kept++;
    }
  }
  if (world.resin && world.resin.cellMeters > 0) {
    const size = world.resin.cellMeters, reach = range("resin-edge"), cells = new Set(world.resin.cells.map(([cx, cz]) => cx + ":" + cz));
    // A side of a resin cell whose neighbour is clean is a piece of the edge.
    const sides: readonly (readonly [number, number, number, number, number, number])[] = [[1, 0, 1, 0, 1, 1], [-1, 0, 0, 0, 0, 1], [0, 1, 0, 1, 1, 1], [0, -1, 0, 0, 1, 0]];
    for (const [cx, cz] of world.resin.cells) for (const [nx, nz, ax, az, bx, bz] of sides) {
      if (cells.has((cx + nx) + ":" + (cz + nz))) continue;
      const x = (cx + ax) * size, z = (cz + az) * size, x2 = (cx + bx) * size, z2 = (cz + bz) * size, meters = far((x + x2) / 2, (z + z2) / 2);
      if (!(meters <= reach)) continue;
      found["resin-edge"].push({id: "resin:" + cx + ":" + cz + ":" + nx + ":" + nz, kind: "resin-edge", x, z, x2, z2, meters, intensity: 1 - meters / reach, tone: "resin", label: label("resin-edge")});
    }
  }
  const counts = {egg: 0, host: 0, trail: 0, "resin-edge": 0} as Record<InfestationMarkerKindV1, number>, markers: InfestationMarkerV1[] = [];
  for (const kind of KINDS) {
    const list = found[kind].sort((a, b) => a.meters - b.meters || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).slice(0, Math.max(0, rules.maxMarkers[kind]));
    counts[kind] = list.length; markers.push(...list);
  }
  const danger = markers.filter(marker => marker.tone === "danger").length;
  const live = markers.filter(marker => marker.kind === "egg" && marker.tone !== "spent").length;
  const parts = [live ? live + (live > 1 ? " œufs" : " œuf") : "", counts.host ? counts.host + (counts.host > 1 ? " hôtes pris" : " hôte pris") : "",
    counts.trail ? "piste fraîche" : "", counts["resin-edge"] ? "résine proche" : ""].filter(Boolean);
  const summary = (danger ? "Danger : œuf prêt à s’ouvrir. " : "") + (parts.length ? parts.join(" · ") : "Rien à portée du pisteur.");
  return {markers, counts, danger, summary};
}

/** How the mask draws a thing of the infestation in its vision modes (the creatures are cold: little heat). */
export function infestationVisionSignatureV1(rules: InfestationTrackerRulesV1, kind: string): VisionSignature {
  return {...(Object.hasOwn(rules.signatures, kind) ? rules.signatures[kind] : rules.signatures.default)};
}
