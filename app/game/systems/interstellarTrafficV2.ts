import { GALAXY_SYSTEM_REGISTRY } from "../galaxyRegistry";
/** Same FNV-1a basis as V159, kept local to avoid a save/parser import cycle. */
function trafficHashV2(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}
import type { ShipId } from "../shipCatalogue";

/**
 * Scene traffic is explicitly *not* an independent encounter or economy.
 * Existing travel/boarding remains owned by spaceTravelBoardingV1 and V159.
 *
 * The named hulls are fictional anonymous patrols using established Yautja
 * hull classes from shipCatalogue; none is a dead franchise character's ship.
 * Non-Yautja eras are gated by a confirmed temporal context, never by device
 * date, a selected display filter, or the owner's computer clock.
 */
export type InterstellarTrafficFactionV2 =
  | "yautja" | "clan-ship" | "renegade" | "human-civilian" | "uscm" | "engineer";
export type InterstellarTrafficRoleV2 =
  | "patrol" | "carrier" | "raider" | "freighter" | "military" | "unknown";

export interface InterstellarTrafficV2 {
  id: string;
  systemId: string;
  label: string;
  faction: InterstellarTrafficFactionV2;
  role: InterstellarTrafficRoleV2;
  description: string;
  x: number;
  y: number;
  /** Null means an unlicensed/unfinished model: use a neutral sensor glyph. */
  shipId: ShipId | null;
  /** Existing or projected contact: no encounter created here. */
  interactable: boolean;
  rare: boolean;
  provenance: "catalogue-vaisseaux" | "creation-originale" | "hypothese-chronologique";
}

export interface InterstellarTrafficContextV2 {
  systemId: string;
  campaignOwner: string;
  /** Year of the actual active route/epoch, not a browsing-only year. */
  confirmedYear?: number | null;
  /** Changing display filters never changes the real encounter table. */
  voyageSequence?: number;
}

const KNOWN_SYSTEMS = new Set(GALAXY_SYSTEM_REGISTRY.map(system => system.id));
/**
 * Ambient NPCs must NEVER be the actual craft of Wolf, Prince, Dek or a
 * film's named clan. These are the project's expressly non-canonical V12/V13
 * adaptations: only the silhouette is used for anonymous traffic. The screen
 * identities remain in the read-only fleet museum.
 */
const patrolHulls: readonly ShipId[] = [
  "project-original-avpr-scout-ship",
  "project-original-wolf-ship",
  "project-original-feral-spaceship",
  "project-original-fugitive-spaceship",
];
const clanHulls: readonly ShipId[] = [
  "project-original-avp-predator-mothership",
];
const rogueHulls: readonly ShipId[] = [
  "project-original-upgrade-spaceship",
  "project-original-fugitive-spaceship",
];
const anchors = [
  { x: 14, y: 22 }, { x: 68, y: 22 }, { x: 22, y: 76 }, { x: 73, y: 73 },
  { x: 10, y: 57 }, { x: 59, y: 79 },
] as const;

export const INTERSTELLAR_TEMPORAL_RULES_V2 = Object.freeze({
  civilianHuman: { min: 2090, max: 2385, title: "Trafic humain interstellaire" },
  uscm: { min: 2170, max: 2204, title: "USCM, période coloniale tardive" },
  engineer: { min: 2093, max: 2104, title: "Échos Engineer, période Prometheus/Covenant" },
} as const);

export function interstellarEraMatchesV2(
  year: unknown,
  era: keyof typeof INTERSTELLAR_TEMPORAL_RULES_V2,
): boolean {
  const rule = INTERSTELLAR_TEMPORAL_RULES_V2[era];
  return typeof year === "number" && Number.isSafeInteger(year) && year >= rule.min && year <= rule.max;
}

export function interstellarTrafficForV2(context: InterstellarTrafficContextV2): readonly InterstellarTrafficV2[] {
  if (!KNOWN_SYSTEMS.has(context.systemId) ||
      typeof context.campaignOwner !== "string" || !context.campaignOwner.trim()) return [];
  const seed = context.campaignOwner + "|" + context.systemId;
  const roll = (key: string) => trafficHashV2(seed + "|" + key);
  const position = (i: number) => anchors[i % anchors.length];
  const contacts: InterstellarTrafficV2[] = [];
  const add = (
    id: string, label: string, faction: InterstellarTrafficFactionV2,
    role: InterstellarTrafficRoleV2, description: string,
    hull: ShipId | null, i: number, rare = false,
    provenance: InterstellarTrafficV2["provenance"] = "creation-originale",
  ) => {
    const p = position(i);
    contacts.push({
      id, systemId: context.systemId, label, faction, role, description,
      x: p.x, y: p.y, shipId: hull, interactable: true, rare, provenance,
    });
  };

  const patrol = patrolHulls[roll("patrol") % patrolHulls.length];
  add("patrouille-" + context.systemId, "Chasseur de passage", "yautja", "patrol",
    "Patrouille de chasse indépendante. Sa présence est une observation locale, pas un droit de commandement.",
    patrol, 0, false, "catalogue-vaisseaux");
  if (roll("clan") % 3 === 0) {
    add("clan-" + context.systemId, "Clan Ship en transit", "clan-ship", "carrier",
      "Bâtiment de clan en transit. Aucun embarquement ou recrutement n'est accordé sans protocole réel du clan.",
      clanHulls[roll("hull-clan") % clanHulls.length], 1, false, "catalogue-vaisseaux");
  }
  if (roll("rogue") % 4 === 0) {
    add("renegat-" + context.systemId, "Écho d'une coque renégate", "renegade", "raider",
      "Source de chaleur suspecte. Un écho ne prouve pas une déclaration judiciaire Bad Blood.",
      rogueHulls[roll("hull-rogue") % rogueHulls.length], 2, false, "catalogue-vaisseaux");
  }
  if (interstellarEraMatchesV2(context.confirmedYear, "civilianHuman") &&
      roll("cargo") % 2 === 0) {
    add("cargo-" + context.systemId, "Cargo civil humain", "human-civilian", "freighter",
      "Transpondeur civil compatible avec l'époque. Silhouette capteur provisoire ; aucun abordage fictif.",
      null, 3, false, "hypothese-chronologique");
  }
  if (interstellarEraMatchesV2(context.confirmedYear, "uscm") &&
      roll("uscm") % 3 === 0) {
    add("uscm-" + context.systemId, "Patrouille USCM", "uscm", "military",
      "Contact militaire de l'époque coloniale. L'abordage n'est autorisé que par une véritable rencontre scriptée.",
      null, 4, false, "hypothese-chronologique");
  }
  // An Engineer encounter is never a common random spawn. It is not a
  // Juggernaut canonically present in this made-up location.
  if (interstellarEraMatchesV2(context.confirmedYear, "engineer") &&
      roll("engineer") % 64 === 0) {
    add("anomalie-" + context.systemId, "Signature inconnue", "engineer", "unknown",
      "Géométrie rappelant de très anciennes coques. Identification Engineer non prouvée, pas de capture ni de loot.",
      null, 5, true, "hypothese-chronologique");
  }
  return contacts;
}
