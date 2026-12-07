import data from "../data/loreCoverageCandidatesV5.json";
import { CATALOGUE_ROSTER } from "../catalogueRoster";
import { HUNTER_PRESETS } from "../hunterLore";
import { MOBILITY_CATALOGUE } from "./mobility/catalogue";
import { SHIP_IDS } from "../shipCatalogue";
import { ENEMY_V7_DEFINITIONS } from "../enemyRosterV7";

/** Audit source-aware only. Never creates an asset, level, character or grant. */
export type LoreGapCandidateV5 = (typeof data.entries)[number];
export type LoreGapCategoryV5 = LoreGapCandidateV5["category"];
export type LoreGapSourceTrustV5 = LoreGapCandidateV5["sourceTrust"];

export interface LoreGapInspectionV5 {
  entry: LoreGapCandidateV5;
  inMasterRoster: boolean;
  inHunterPresets: boolean;
  inMobilityCatalogue: boolean;
  inShipCatalogue: boolean;
  inEnemyRoster: boolean;
  /** A source entry is NOT equivalent to a playable and 1:1 certified character. */
  hasAnyCatalogueAnchor: boolean;
  /** If the source ID is listed in the audit, verify it in the runtime now. */
  sourceAnchorDrift: boolean;
  visualCertification: "unverified";
  runtimeCertification: "unverified";
}

const master = new Set<string>(CATALOGUE_ROSTER.map(item => item.id));
const presets = new Set<string>(HUNTER_PRESETS.map(item => item.id));
const vehicles = new Set<string>(MOBILITY_CATALOGUE.map(item => item.id));
const ships = new Set<string>(SHIP_IDS);
const enemies = new Set<string>(ENEMY_V7_DEFINITIONS.map(item => item.id));

export const LORE_COVERAGE_SCOPE_V5 = {
  sourceRows: CATALOGUE_ROSTER.length,
  hunterPresets: HUNTER_PRESETS.length,
  mobilityModels: MOBILITY_CATALOGUE.length,
  enemyRoster: ENEMY_V7_DEFINITIONS.length,
  shipModels: SHIP_IDS.length,
  auditCandidates: data.entries.length,
  generatedSpritesByThisAudit: 0,
  newlyRecruitableByThisAudit: 0,
} as const;

export const LORE_COVERAGE_CANDIDATES_V5: readonly LoreGapCandidateV5[] = data.entries;

export const inspectLoreCandidateV5 = (entry: LoreGapCandidateV5): LoreGapInspectionV5 => {
  const anchors = entry.existing;
  const found = {
    inMasterRoster: !!anchors.masterRosterId && master.has(anchors.masterRosterId),
    inHunterPresets: !!anchors.hunterPresetId && presets.has(anchors.hunterPresetId),
    inMobilityCatalogue: !!anchors.mobilityModelId && vehicles.has(anchors.mobilityModelId),
    inShipCatalogue: !!anchors.shipId && ships.has(anchors.shipId),
    inEnemyRoster: !!anchors.enemyId && enemies.has(anchors.enemyId),
  };
  const expected = [
    [anchors.masterRosterId, found.inMasterRoster],
    [anchors.hunterPresetId, found.inHunterPresets],
    [anchors.mobilityModelId, found.inMobilityCatalogue],
    [anchors.shipId, found.inShipCatalogue],
    [anchors.enemyId, found.inEnemyRoster],
  ] as const;
  return {
    entry, ...found,
    hasAnyCatalogueAnchor: Object.values(found).some(Boolean),
    sourceAnchorDrift: expected.some(([id, exists]) => !!id && !exists),
    visualCertification: "unverified",
    runtimeCertification: "unverified",
  };
};

export const LORE_COVERAGE_INSPECTIONS_V5: readonly LoreGapInspectionV5[] =
  LORE_COVERAGE_CANDIDATES_V5.map(inspectLoreCandidateV5);

export function loreCoverageSummaryV5(views: readonly LoreGapInspectionV5[] = LORE_COVERAGE_INSPECTIONS_V5) {
  const groups = [...new Set(views.map(view => view.entry.category))];
  return {
    candidates: views.length,
    byCategory: Object.fromEntries(groups.map(category =>
      [category, views.filter(view => view.entry.category === category).length])),
    linkedToMaster: views.filter(view => view.inMasterRoster).length,
    withPlayablePresetRef: views.filter(view => view.inHunterPresets).length,
    linkedToMobility: views.filter(view => view.inMobilityCatalogue).length,
    linkedToShips: views.filter(view => view.inShipCatalogue).length,
    linkedToEnemies: views.filter(view => view.inEnemyRoster).length,
    unlinked: views.filter(view => !view.hasAnyCatalogueAnchor).length,
    sourceAnchorDrift: views.filter(view => view.sourceAnchorDrift).map(view => view.entry.id),
    certified1to1: 0,
    newSpeciesValidated: 0,
    newPlayableContent: 0,
  } as const;
}

export function findLoreCoverageV5(options: {
  query?: string; category?: string; status?: string; priority?: string;
  unlinkedOnly?: boolean;
} = {}): LoreGapInspectionV5[] {
  const term = (options.query ?? "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const normalized = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return LORE_COVERAGE_INSPECTIONS_V5.filter(view => {
    const e = view.entry;
    return (!options.category || e.category === options.category) &&
      (!options.status || e.status === options.status) &&
      (!options.priority || e.priority === options.priority) &&
      (!options.unlinkedOnly || !view.hasAnyCatalogueAnchor) &&
      (!term || normalized([e.name,e.id,e.source,e.status,e.notes,...e.roles].join(" ")).includes(term));
  });
}
