import type { PitFirstEditionArenaDefinition, PitFirstEditionArenaId } from "./pitFirstEdition";
import compositionDefinitions from "./pitArenaCompositionsV42.generated.json";
import { PIT_SCREEN_ARENA_DEFINITIONS, getPitScreenArenaMetadata } from "./pitScreenArenas";
import { PIT_ALL_LORE_STAGE_DEFINITIONS } from "./pitLoreStages";
import productionData from "../pitArenaProductionData.generated.json";
import { PIT_BADLANDS_AMBER_CAVE_V1 } from './pitBadlandsArenaV1';

/** Explicitly authored neutral-duel extensions. Art review alone never adds an ID here.
 * The first-edition registry and its campaign/chronicle routes remain unchanged.
 */
const HISTORICAL_EXTENSION_IDS = [
  "arena-009-quais-du-premier-sang",
  "arena-010-forge-des-lames-muettes",
  "arena-011-reserve-des-crocs",
  "arena-012-balcon-du-roi-de-la-chasse",
  "arena-013-mausolee-des-marques",
  "arena-014-cour-des-navigateurs",
  "arena-015-bastion-des-enforcers",
  "arena-016-terrasse-des-jeunes-sangs",
  "arena-017-puits-des-bannis",
  "arena-018-observatoire-des-lunes",
  "arena-019-porte-des-reserves",
  "arena-020-trone-fracture",
] as const;

export type PitExtensionArenaId = (typeof HISTORICAL_EXTENSION_IDS)[number] | `arena-${string}`;
// Independent six-plane compositions require their recorded renderer evidence.
// The explicit panorama below has its own image loader and keeps its pending
// artistic-review status; it is never promoted into this historical kit list.
const approvedCompositions = [...compositionDefinitions, ...PIT_SCREEN_ARENA_DEFINITIONS, ...PIT_ALL_LORE_STAGE_DEFINITIONS].filter(definition => productionData.stages.some(stage =>
  stage.catalogueId === definition.id && stage.number === definition.catalogueNumber && stage.runtimeEnabled
  && "runtimeExtension" in stage && stage.runtimeExtension?.arenaId === definition.id
  && stage.runtimeExtension.gameplayProfile === "neutral-duel-v1" && stage.runtimeExtension.rendererEvidenceRecorded));
export const PIT_EXTENSION_ARENA_IDS: readonly PitExtensionArenaId[] = [
  ...HISTORICAL_EXTENSION_IDS, ...approvedCompositions.map(definition => definition.id as PitExtensionArenaId),
  // Authored panorama arena. It does not claim independent-kit approval.
  PIT_BADLANDS_AMBER_CAVE_V1.id,
];
export type PitRuntimeArenaId = PitFirstEditionArenaId | PitExtensionArenaId;
export interface PitExtensionArenaDefinition extends Omit<PitFirstEditionArenaDefinition, "id"> {
  readonly id: PitExtensionArenaId;
  readonly catalogueNumber: number;
  readonly gameplayProfile: "neutral-duel-v1";
  readonly implementedSectors: 1;
  readonly interactivePropsImplemented: boolean;
  readonly transitionsImplemented: false;
  readonly sourceInterpretation: "original-project-proposal" | "screen-reference-2d-adaptation";
}

const metadata = [
  ["Quais du Premier Sang", "Anneau d'amarrage entre navettes de chasse", "#101924", "#2a3038", "#a7c7cd"],
  ["Forge des Lames Muettes", "Atelier rituel où les marteaux scandent les manches", "#24120e", "#34261f", "#da8e43"],
  ["Réserve des Crocs", "Enclos d'observation sécurisé, sans créature lâchée en classé", "#10221c", "#2a3327", "#a2be76"],
  ["Balcon du Roi de la Chasse", "Esplanade civique dominée par une loge de clan", "#1c1b26", "#352e2e", "#c4ad72"],
  ["Mausolée des Marques", "Crypte d'archives où chaque prise conserve son origine", "#101321", "#292937", "#a1b4ce"],
  ["Cour des Navigateurs", "Place stellaire entourée de balises et cartes holographiques", "#0c1725", "#26303b", "#70c7d8"],
  ["Bastion des Enforcers", "Salle de preuves blindée aux accès symétriques", "#111b26", "#293039", "#c76b59"],
  ["Terrasse des Jeunes Sangs", "Cour d'apprentissage avec obstacles neutralisés", "#282b20", "#403a2b", "#c5b889"],
  ["Puits des Bannis", "Citerne abandonnée devenue cercle clandestin", "#101e1b", "#293a32", "#91b298"],
  ["Observatoire des Lunes", "Dôme ouvert sur trois satellites du monde natal", "#151529", "#2b2e3c", "#a9bfd8"],
  ["Porte des Réserves", "Sas monumental entre cité et terrains de chasse", "#202a21", "#3a3527", "#c7aa68"],
  ["Trône Fracturé", "Salle cérémonielle endommagée par une crise de clan", "#1b141b", "#37242b", "#c29e61"],
] as const;

export const PIT_EXTENSION_ARENAS: Readonly<Record<PitExtensionArenaId, PitExtensionArenaDefinition>> = Object.fromEntries([
  [PIT_BADLANDS_AMBER_CAVE_V1.id, PIT_BADLANDS_AMBER_CAVE_V1],
  ...HISTORICAL_EXTENSION_IDS.map((id, index) => {
    const [name, setting, sky, ground, accent] = metadata[index];
    return [id, {
      id, name, setting, width: 960, height: 540, groundY: 430,
      leftWall: 54, rightWall: 906, spawnX: [300, 660], competitiveHazards: false,
      palette: { sky, ground, accent }, layers: [], catalogueNumber: index + 9,
      gameplayProfile: "neutral-duel-v1", implementedSectors: 1,
      interactivePropsImplemented: false, transitionsImplemented: false,
      sourceInterpretation: "original-project-proposal",
    }];
  }),
  ...approvedCompositions.map(definition => [definition.id, {
    id: definition.id, name: definition.name, setting: definition.setting, palette: definition.palette, catalogueNumber: definition.catalogueNumber, width: 960, height: 540, groundY: 430,
    leftWall: 54, rightWall: 906, spawnX: [300, 660], competitiveHazards: false,
    layers: [], gameplayProfile: "neutral-duel-v1", implementedSectors: 1,
    interactivePropsImplemented: false, transitionsImplemented: false,
    sourceInterpretation: getPitScreenArenaMetadata(definition.id) ? "screen-reference-2d-adaptation" : "original-project-proposal",
  }]),
]) as unknown as Readonly<Record<PitExtensionArenaId, PitExtensionArenaDefinition>>;

export function isPitExtensionArenaId(value: unknown): value is PitExtensionArenaId {
  return typeof value === "string" && Object.hasOwn(PIT_EXTENSION_ARENAS, value);
}

/** Both the immutable catalogue number and exact ID must match the authored extension. */
export function getPitArenaExtension(catalogueId: string, number: number): PitExtensionArenaDefinition | null {
  if (!isPitExtensionArenaId(catalogueId)) return null;
  const arena = PIT_EXTENSION_ARENAS[catalogueId];
  return arena.catalogueNumber === number ? arena : null;
}
