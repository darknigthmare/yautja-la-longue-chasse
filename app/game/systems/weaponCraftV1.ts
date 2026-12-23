import data from "../data/weaponCraftV1.json" with { type: "json" };
import type { PlayerInventory, RankId, SaveGame, WeaponCraftV1, WeaponId } from "../types";
import { anatomyPartsV112 } from "./anatomyHarvestV112.ts";
import { harvestArchiveKeyV285, normalizeHarvestInventoryV112, type HarvestInventoryV112 } from "./harvestInventoryV112.ts";
import { HONOR_RANK_THRESHOLDS_V166 } from "./honorProgressionV166.ts";

/** Weapon tree of the workshop (campaign bible, « Équipement et IA » and « Matériaux »): three branches a weapon,
 * paid in honour and in what the hunts really brought back to the depot. Every number lives in weaponCraftV1.json. */
export const CRAFT_BRANCHES_V1 = ["power", "stealth", "utility"] as const;
export type CraftBranchV1 = (typeof CRAFT_BRANCHES_V1)[number];
export type CraftMaterialV1 = keyof typeof data.materials;
export const CRAFT_MATERIALS_V1 = data.materials;
export const CRAFT_BRANCH_LABELS_V1: Readonly<Record<CraftBranchV1, string>> = { power: "Puissance", stealth: "Discrétion", utility: "Utilitaire" };
/** Multipliers, except `hits` which adds targets. */
export interface CraftEffectV1 {
  damage?: number; heavyDamage?: number; cooldownSeconds?: number; rangePx?: number; projectileSpeedPx?: number;
  staminaCost?: number; energyCost?: number; noise?: number; splash?: number; hits?: number;
}
export interface CraftRungV1 { name: string; text: string; needs: CraftMaterialV1[]; effect: CraftEffectV1 }
type Groups = keyof typeof data.groups;
const groupOf = (id: WeaponId) => (Object.keys(data.groups) as Groups[]).find(group => (data.groups[group] as string[]).includes(id));
/** Shields, arms, drones, mines and tethers have no tree. */
export const hasWeaponCraftV1 = (id: WeaponId): boolean => groupOf(id) !== undefined;
export function craftRungV1(id: WeaponId, branch: CraftBranchV1, step: 1 | 2): CraftRungV1 | null {
  const group = groupOf(id);
  return group ? data.tree[group][branch][step - 1] as CraftRungV1 : null;
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
/** Undefined when nothing is forged. Null when the record cannot be read: the caller decides, nothing is invented. */
export function normalizeWeaponCraftV1(raw: unknown): WeaponCraftV1 | undefined | null {
  if (raw === undefined) return undefined;
  if (!record(raw) || Object.keys(raw).length !== 2 || raw.version !== 1 || !record(raw.weapons)) return null;
  const weapons: WeaponCraftV1["weapons"] = {};
  for (const [id, steps] of Object.entries(raw.weapons)) {
    if (!hasWeaponCraftV1(id as WeaponId) || !record(steps) || Object.keys(steps).length !== 3) return null;
    if (CRAFT_BRANCHES_V1.some(branch => ![0, 1, 2].includes(steps[branch] as number))) return null;
    if (CRAFT_BRANCHES_V1.filter(branch => steps[branch] === 2).length > 1 || CRAFT_BRANCHES_V1.every(branch => steps[branch] === 0)) return null;
    weapons[id as WeaponId] = { power: steps.power, stealth: steps.stealth, utility: steps.utility } as NonNullable<WeaponCraftV1["weapons"][WeaponId]>;
  }
  return Object.keys(weapons).length ? { version: 1, weapons } : undefined;
}
export const craftStepsV1 = (inventory: Pick<PlayerInventory, "weaponCraftV1">, id: WeaponId): Readonly<Record<CraftBranchV1, 0 | 1 | 2>> =>
  inventory.weaponCraftV1?.weapons[id] ?? { power: 0, stealth: 0, utility: 0 };
/** Every forged piece of one weapon, folded into one effect. */
export function craftEffectV1(craft: WeaponCraftV1 | undefined, id: WeaponId): CraftEffectV1 | undefined {
  const steps = craft?.weapons[id];
  if (!steps) return undefined;
  const total: CraftEffectV1 = {};
  for (const branch of CRAFT_BRANCHES_V1) for (let step = 1; step <= steps[branch]; step++) {
    for (const [key, value] of Object.entries(craftRungV1(id, branch, step as 1 | 2)?.effect ?? {}) as [keyof CraftEffectV1, number][])
      total[key] = key === "hits" ? (total[key] ?? 0) + value : (total[key] ?? 1) * value;
  }
  return total;
}

const METAL_PREY = /ancient-guardian|automaton|exosuit/, CHITIN_PREY = /xeno|scarab|beetle/;
const BEAST_PARTS = ["bone", "hide", "horn", "claw", "tooth", "tissue", "mandible"];
/** What a deposited part is worth to the forge. Trophies, humans and hunters are never melted down. */
export function craftMaterialOfV1(part: { speciesId: string; partId: string }): CraftMaterialV1 | null {
  if (part.speciesId === "echange-clan-v147") return part.partId === "CL7" || part.partId === "CL15" ? "metal" : null;
  // Only what the anatomy of a beast or a machine really yields: an unknown or human source is worth nothing.
  if (!anatomyPartsV112(part.speciesId).some(({ partId }) => partId === part.partId)) return null;
  if (part.partId === "component") return METAL_PREY.test(part.speciesId) ? "metal" : "component";
  if (!BEAST_PARTS.includes(part.partId)) return null;
  if (CHITIN_PREY.test(part.speciesId)) return "chitin";
  return ["bone", "hide", "horn", "tissue"].includes(part.partId) ? "bone" : null;
}
/** A mounted trophy on display and a part on the workbench stay out of the forge. */
const looseSpecimens = (depot: HarvestInventoryV112) => depot.specimens.filter(item => item.stage !== "mounted" &&
  !depot.jobs.some(job => job.specimenId === item.id && job.status !== "completed"));
export function craftStockV1(inventory: Pick<PlayerInventory, "harvestV112">): Record<CraftMaterialV1, number> {
  const stock = { metal: 0, chitin: 0, bone: 0, component: 0 }, depot = normalizeHarvestInventoryV112(inventory.harvestV112);
  if (!depot) return stock;
  for (const item of looseSpecimens(depot)) { const kind = craftMaterialOfV1(item); if (kind) stock[kind]++; }
  for (const lot of depot.archive) { const kind = craftMaterialOfV1(lot); if (kind) stock[kind] += lot.count; }
  return stock;
}
/** Takes the poorest loose parts first, then the reserve. Null when the depot runs short. */
function takeMaterials(depot: HarvestInventoryV112, costs: Partial<Record<CraftMaterialV1, number>>): HarvestInventoryV112 | null {
  let next = depot;
  for (const [kind, amount] of Object.entries(costs) as [CraftMaterialV1, number][]) {
    const spent = new Set(looseSpecimens(next).filter(item => craftMaterialOfV1(item) === kind)
      .sort((a, b) => a.quality - b.quality || (a.id < b.id ? -1 : 1)).slice(0, amount).map(item => item.id));
    let missing = amount - spent.size;
    const archive = next.archive.flatMap(lot => {
      const used = craftMaterialOfV1(lot) === kind ? Math.min(missing, lot.count) : 0;
      if (!used) return [lot];
      missing -= used;
      return lot.count === used ? [] : [{ ...lot, count: lot.count - used, qualityTotal: lot.qualityTotal - Math.floor(lot.qualityTotal * used / lot.count) }];
    });
    if (missing > 0) return null;
    next = { ...next, archive, specimens: next.specimens.filter(item => !spent.has(item.id)), jobs: next.jobs.filter(job => !spent.has(job.specimenId)) };
  }
  return new Set(next.archive.map(harvestArchiveKeyV285)).size === next.archive.length ? normalizeHarvestInventoryV112(next) : null;
}

/** Honour above the threshold of the rank held: forging never puts a rank in question. */
export const spendableHonorV1 = (profile: { honor: number; rankId: RankId }): number =>
  Math.max(0, Math.floor(profile.honor) - HONOR_RANK_THRESHOLDS_V166[profile.rankId]);
export type CraftRefusalV1 = "no-tree" | "locked" | "done" | "previous" | "level" | "honor" | "materials" | "unreadable";
export interface CraftQuoteV1 {
  weaponId: WeaponId; branch: CraftBranchV1; step: 1 | 2; rung: CraftRungV1 | null;
  honor: number; level: number; materials: Partial<Record<CraftMaterialV1, number>>;
  /** Branch whose mastery is taken off when this one is mounted. */
  replaces: CraftBranchV1 | null; refusal: CraftRefusalV1 | null;
}
export function quoteWeaponCraftV1(save: SaveGame, weaponId: WeaponId, branch: CraftBranchV1, step: 1 | 2): CraftQuoteV1 {
  const rung = craftRungV1(weaponId, branch, step), cost = data.rungs[step - 1], steps = craftStepsV1(save.inventory, weaponId);
  // Two families share the units; one family gives them all.
  const materials = Object.fromEntries((rung?.needs ?? []).map(kind => [kind, cost.units / rung!.needs.length])) as CraftQuoteV1["materials"];
  const replaces = step === 2 ? CRAFT_BRANCHES_V1.find(other => other !== branch && steps[other] === 2) ?? null : null;
  const stock = craftStockV1(save.inventory);
  const refusal: CraftRefusalV1 | null = !rung ? "no-tree"
    : normalizeWeaponCraftV1(save.inventory.weaponCraftV1) === null || !normalizeHarvestInventoryV112(save.inventory.harvestV112) ? "unreadable"
    : !save.inventory.unlockedWeaponIds.includes(weaponId) ? "locked"
    : steps[branch] >= step ? "done"
    : steps[branch] < step - 1 ? "previous"
    : (save.inventory.weaponUpgrades[weaponId] ?? 0) < cost.level ? "level"
    : spendableHonorV1(save.profile) < cost.honor ? "honor"
    : (Object.entries(materials) as [CraftMaterialV1, number][]).some(([kind, amount]) => stock[kind] < amount) ? "materials" : null;
  return { weaponId, branch, step, rung, honor: cost.honor, level: cost.level, materials, replaces, refusal };
}
/** Pays and mounts one piece, or changes nothing. The caller owns the write. */
export function forgeWeaponCraftV1(save: SaveGame, weaponId: WeaponId, branch: CraftBranchV1, step: 1 | 2): { ok: boolean; save: SaveGame; quote: CraftQuoteV1 } {
  const quote = quoteWeaponCraftV1(save, weaponId, branch, step), depot = normalizeHarvestInventoryV112(save.inventory.harvestV112);
  const paid = !quote.refusal && depot ? takeMaterials(depot, quote.materials) : null;
  if (!paid) return { ok: false, save, quote };
  const steps = { ...craftStepsV1(save.inventory, weaponId), [branch]: step, ...(quote.replaces ? { [quote.replaces]: 1 } : {}) } as NonNullable<WeaponCraftV1["weapons"][WeaponId]>;
  return { ok: true, quote, save: { ...save,
    profile: { ...save.profile, honor: save.profile.honor - quote.honor },
    inventory: { ...save.inventory, harvestV112: paid, weaponCraftV1: { version: 1, weapons: { ...save.inventory.weaponCraftV1?.weapons, [weaponId]: steps } } } } };
}
