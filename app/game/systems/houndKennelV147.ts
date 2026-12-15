/**
 * V147 Chenil des Pisteurs (CITY-28): adoption, choice of the next hunting
 * hound and care of a wounded hound. Identities come from the companion
 * catalogue and a fallen identity is never offered again (CORE-R17).
 *
 * The campaign caller saves the roster and the clan-mark balance together.
 */
import catalogue from "../data/companionCatalogueV56.json";
import additionsV251 from "../data/houndCatalogueAdditionsV251.json";
import residentArt from "../../../public/game/companions/actors-v1/manifest.json";
import additionalResidentArt from "../data/residentHoundArtV147.json";
import { huntHoundCatalogueAdditionsV1 } from "../huntHoundCatalogueV1";
import type { ShipId } from "../shipCatalogue";
import type { AnimalAppearance } from "./animalAppearance";
import { companionResidencePresence, type CompanionCampaign } from "./companionResidence";
import {
  HOUND_KENNEL_LOCATION_V147, HOUNDS_MAX_V147, activeHoundV147, emptyHuntingHoundsV147,
  customizeHoundV147, healHoundAtKennelV147, recruitHoundV147, selectHoundForHuntV147, isResidentHoundIdV147, RESIDENT_HOUND_IDS_V147,
  type HoundChangeV147, type HoundRefusalV147, type HuntingHoundsV147, type ResidentHoundIdV147,
} from "./huntingHoundsV147";

/** Street contacts (V84 cast) that stand at the kennel. */
export const FIELD_HOUND_SPRITE_V147 = "/game/hounds/v147/field-hound.webp";

export const HOUND_KENNEL_CONTACT_IDS_V147 = Object.freeze(["urban-v84:kennel-return", "urban-v84:kennel-care"] as const);

export function isHoundKennelContactV147(contactId: unknown): boolean {
  return typeof contactId === "string" && (HOUND_KENNEL_CONTACT_IDS_V147 as readonly string[]).includes(contactId);
}

export interface HoundCatalogueEntryV147 {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly imagePath: string;
  readonly facing: "left" | "right";
  readonly width: number;
  readonly height: number;
  /** [left, top, right, bottom] of the opaque drawing inside the image. */
  readonly alphaBounds: readonly [number, number, number, number];
}

// V251 adds editorial labels to the delivered 2010 identity, not another way
// to register it. Its bitmap geometry and admission still come from the
// validated hunt-support manifest, including when that delivery is absent.
const deliveredHoundAdditions = huntHoundCatalogueAdditionsV1().map(entry => {
  const editorial = additionsV251.entries.find(candidate => candidate.id === entry.id);
  return editorial ? { ...entry, name: editorial.name, description: editorial.description } : entry;
}).filter(entry => !catalogue.entries.some(existing => existing.id === entry.id));

export const HOUND_CATALOGUE_V147: readonly HoundCatalogueEntryV147[] = Object.freeze([...catalogue.entries, ...deliveredHoundAdditions].map(entry => Object.freeze({
  id: entry.id, name: entry.name, description: entry.description, imagePath: entry.imagePath,
  facing: entry.facing === "right" ? "right" as const : "left" as const,
  width: entry.width, height: entry.height,
  alphaBounds: [entry.alphaBounds[0], entry.alphaBounds[1], entry.alphaBounds[2], entry.alphaBounds[3]] as const,
})));

export const BRECHE_HOUND_ID_V147 = "breche";

const RESIDENT_HOUND_DESCRIPTIONS: Readonly<Record<ResidentHoundIdV147, string>> = {
  breche: "Hell-Hound recueilli à Oseris-IV, avec sa crête asymétrique et ses pointes dorsales.",
  silex: "Gardien de coursive réhabilité, reconnaissable à son harnais de soin et à son museau robuste.",
  rhazor: "Matriarche Hell-Hound à la crête brisée, rabattant la proie sans éloigner les jeunes du refuge.",
};
const residentEntries: readonly HoundCatalogueEntryV147[] = RESIDENT_HOUND_IDS_V147.map(id => {
  const art = [...residentArt.assets, ...additionalResidentArt.assets].find(asset => asset.key === id)!;
  return Object.freeze({
    id, name: art.label, imagePath: art.src, description: RESIDENT_HOUND_DESCRIPTIONS[id],
    facing: art.nativeFacing === "right" ? "right" as const : "left" as const,
    width: art.sourceWidth, height: art.sourceHeight,
    alphaBounds: [art.alphaBounds.x, art.alphaBounds.y, art.alphaBounds.x + art.alphaBounds.width,
      art.alphaBounds.y + art.alphaBounds.height] as const,
  });
});
const residentRosterId = (id: ResidentHoundIdV147) => `resident-${id}`;

export function houndCatalogueEntryV147(catalogueId: unknown): HoundCatalogueEntryV147 | null {
  if (typeof catalogueId !== "string") return null;
  const entries = isResidentHoundIdV147(catalogueId) ? residentEntries : HOUND_CATALOGUE_V147;
  return entries.find(entry => entry.id === catalogueId) ?? null;
}

export type KennelAdmissionsV147 = boolean | readonly ResidentHoundIdV147[];

export function residentHoundAdmittedV147(admissions: KennelAdmissionsV147, id: ResidentHoundIdV147): boolean {
  return typeof admissions === "boolean" ? id === BRECHE_HOUND_ID_V147 && admissions : admissions.includes(id);
}

/** The accepted campaign contact and installed habitat authorize the animal on this hull. */
export function residentKennelAdmissionsV147(save: CompanionCampaign, shipId: ShipId): ResidentHoundIdV147[] {
  return companionResidencePresence(save, { kind: "personal", shipId }).flatMap(entry =>
    isResidentHoundIdV147(entry.id) && (entry.serviceAvailable ||
      (entry.location === "medical" && entry.availability === "recovering")) ? [entry.id] : []);
}

export function brecheAdmittedV147(save: CompanionCampaign, shipId: ShipId): boolean {
  return residentHoundAdmittedV147(residentKennelAdmissionsV147(save, shipId), BRECHE_HOUND_ID_V147);
}

export function activeKennelHoundV147(save: CompanionCampaign, shipId: ShipId) {
  const hound = activeHoundV147(save.houndsV147);
  if (!hound || !isResidentHoundIdV147(hound.catalogueId)) return hound;
  return residentKennelAdmissionsV147(save, shipId).includes(hound.catalogueId) ? hound : null;
}

/** A choice survives an injury or hull change. Only the field admission can
 * promise the selected animal for a hunt. Never select a substitute here. */
export function houndKennelDepartureV147(save: CompanionCampaign, shipId: ShipId) {
  const roster = save.houndsV147;
  const selected = roster?.hounds.find(hound => hound.id === roster.activeHoundId && hound.condition !== "dead");
  const wounded = roster?.hounds.filter(hound => hound.condition === "wounded") ?? [];
  const admissions = wounded.some(hound => isResidentHoundIdV147(hound.catalogueId))
    ? residentKennelAdmissionsV147(save, shipId) : [];
  const care = wounded.filter(hound => !isResidentHoundIdV147(hound.catalogueId) ||
    admissions.includes(hound.catalogueId));
  const status = !selected ? "choose" : activeKennelHoundV147(save, shipId)?.id === selected.id
    ? "ready" : care.includes(selected) ? "wounded" : "unavailable";
  const [registerId, careId] = HOUND_KENNEL_CONTACT_IDS_V147;
  return { selected, status, care, destinationId: care.length ? careId : registerId } as const;
}

export type KennelCandidateStatusV147 = "available" | "recruited" | "fallen";

export interface KennelCandidateV147 extends HoundCatalogueEntryV147 {
  readonly status: KennelCandidateStatusV147;
}

/** Every catalogue identity with what the kennel can still do with it. */
export function kennelCandidatesV147(
  state: HuntingHoundsV147 | null | undefined, admissions: KennelAdmissionsV147 = false,
): KennelCandidateV147[] {
  const hounds = state?.hounds ?? [];
  const present = residentEntries.filter(entry => isResidentHoundIdV147(entry.id) &&
    (residentHoundAdmittedV147(admissions, entry.id) || hounds.some(hound => hound.catalogueId === entry.id)));
  return [...HOUND_CATALOGUE_V147, ...present].map(entry => {
    const id = isResidentHoundIdV147(entry.id) ? residentRosterId(entry.id) : entry.id;
    const hound = hounds.find(candidate => candidate.id === id || candidate.catalogueId === entry.id);
    return { ...entry, status: !hound ? "available" : hound.condition === "dead" ? "fallen" : "recruited" };
  });
}

export type KennelRefusalV147 = HoundRefusalV147 | "unknown-identity" | "invalid-name" |
  "insufficient-clan-marks" | `${ResidentHoundIdV147}-campaign-required`;

export type HoundKennelActionV147 =
  | { type: "recruit"; catalogueId: string; name: string }
  | { type: "choose"; houndId: string | null }
  | { type: "heal"; houndId: string }
  | { type: "customize"; houndId: string; appearance: AnimalAppearance };

type KennelSaveChangeV147 =
  | { ok: true; houndsV147: HuntingHoundsV147; clanMarks: number; message: string }
  | { ok: false; reason: KennelRefusalV147 };

export const HOUND_KENNEL_ADOPTION_PRICE_V147 = 12;

export type KennelChangeV147 =
  | { readonly ok: true; readonly state: HuntingHoundsV147 }
  | { readonly ok: false; readonly reason: KennelRefusalV147 };

export const HOUND_NAME_MAX_V147 = 40;

/** Trimmed display name, or null when nothing usable was typed. */
export function normalizeHoundNameV147(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const name = raw.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, HOUND_NAME_MAX_V147).trim();
  return name ? name : null;
}

/**
 * Recruits the catalogue identity `catalogueId` at the kennel. The first
 * recruited hound becomes the one chosen for the next hunt when none is.
 */
export function recruitAtKennelV147(
  state: HuntingHoundsV147 | null | undefined,
  input: { catalogueId: string; name?: string | null; locationId: string },
  admissions: KennelAdmissionsV147 = false,
): KennelChangeV147 {
  if (input.locationId !== HOUND_KENNEL_LOCATION_V147) return { ok: false, reason: "not-at-kennel" };
  if (isResidentHoundIdV147(input.catalogueId) && !residentHoundAdmittedV147(admissions, input.catalogueId)) {
    return { ok: false, reason: `${input.catalogueId}-campaign-required` };
  }
  const entry = houndCatalogueEntryV147(input.catalogueId);
  if (!entry) return { ok: false, reason: "unknown-identity" };
  const namedResident = isResidentHoundIdV147(entry.id);
  const name = namedResident || input.name == null || input.name === "" ? entry.name : normalizeHoundNameV147(input.name);
  if (!name) return { ok: false, reason: "invalid-name" };
  const base = state ?? emptyHuntingHoundsV147();
  const id = namedResident ? residentRosterId(entry.id) : entry.id;
  const existing = base.hounds.find(hound => hound.id === id || hound.catalogueId === entry.id);
  if (existing) return { ok: false, reason: existing.condition === "dead" ? "fallen-identity" : "already-recruited" };
  const recruited = recruitHoundV147(base, { id, name, catalogueId: entry.id });
  if (!recruited.ok) return recruited;
  if (recruited.state.activeHoundId !== undefined) return recruited;
  const chosen = selectHoundForHuntV147(recruited.state, id);
  return chosen.ok ? chosen : recruited;
}

/** Chooses the hound of the next hunt (or none) at the kennel. */
export function chooseAtKennelV147(
  state: HuntingHoundsV147 | null | undefined, houndId: string | null, locationId: string,
): KennelChangeV147 {
  if (locationId !== HOUND_KENNEL_LOCATION_V147) return { ok: false, reason: "not-at-kennel" };
  return selectHoundForHuntV147(state ?? emptyHuntingHoundsV147(), houndId);
}

/** Heals a wounded hound; refused anywhere else than the kennel. */
export function healAtKennelV147(
  state: HuntingHoundsV147 | null | undefined, houndId: string, locationId: string,
): HoundChangeV147 {
  return healHoundAtKennelV147(state ?? emptyHuntingHoundsV147(), houndId, locationId);
}

/** Calculate the complete change before the caller attempts a campaign write. */
export function applyKennelActionV147(
  save: { houndsV147?: HuntingHoundsV147 | null; profile: { clanMarks: number } },
  action: HoundKennelActionV147,
  locationId: string,
  admissions: KennelAdmissionsV147 = false,
): KennelSaveChangeV147 {
  if (locationId !== HOUND_KENNEL_LOCATION_V147) return { ok: false, reason: "not-at-kennel" };
  const current = save.houndsV147;
  const balance = save.profile.clanMarks;
  const id = action.type === "recruit" ? action.catalogueId : action.houndId;
  const catalogueId = action.type === "recruit" ? action.catalogueId : current?.hounds.find(hound => hound.id === id)?.catalogueId;
  const namedResident = isResidentHoundIdV147(catalogueId);
  if (namedResident && !residentHoundAdmittedV147(admissions, catalogueId))
    return { ok: false, reason: `${catalogueId}-campaign-required` };
  let change: KennelChangeV147;
  switch (action.type) {
    case "recruit":
      change = recruitAtKennelV147(current, { ...action, locationId }, admissions);
      break;
    case "choose":
      change = chooseAtKennelV147(current, action.houndId, locationId);
      break;
    case "heal":
      change = healAtKennelV147(current, action.houndId, locationId);
      break;
    case "customize":
      change = customizeHoundV147(current ?? emptyHuntingHoundsV147(), action.houndId, action.appearance);
      break;
  }
  if (!change.ok) return change;

  const price = action.type === "recruit" && !namedResident ? HOUND_KENNEL_ADOPTION_PRICE_V147 : 0;
  if (price > 0 && (!Number.isSafeInteger(balance) || balance < price))
    return { ok: false, reason: "insufficient-clan-marks" };

  const houndsV147 = change.state;
  const recruitId = action.type === "recruit" && namedResident ? residentRosterId(catalogueId) : id;
  const hound = houndsV147.hounds.find(entry => entry.id === recruitId);
  if (action.type === "recruit") return {
    ok: true, houndsV147, clanMarks: balance - price,
    message: price ? `Adoption de ${hound!.name} confirmée. ${price} Marques de clan versées.`
      : `L’accord de ${hound!.name} est inscrit au registre de chasse.`,
  };

  if (action.type === "customize") {
    return { ok: true, houndsV147, clanMarks: balance, message: `Apparence de ${hound!.name} enregistrée.` };
  }
  const message = action.type === "heal" ? `${hound!.name} est rétabli.`
    : hound ? `${hound.name} t’accompagnera à la prochaine chasse.` : "Aucun chien choisi pour la prochaine chasse.";
  return { ok: true, houndsV147, clanMarks: balance, message };
}

export function kennelRefusalTextV147(reason: KennelRefusalV147): string {
  switch (reason) {
    case "not-at-kennel": return "Rejoins le Chenil des Pisteurs pour cette demande.";
    case "unknown-identity": return "Cette créature ne figure pas au registre du chenil.";
    case "breche-campaign-required": return "Brèche doit avoir été recueilli et disposer de son habitat sur le vaisseau engagé.";
    case "silex-campaign-required": return "Silex attend la fin de sa réhabilitation et un habitat installé sur le vaisseau engagé.";
    case "rhazor-campaign-required": return "Rhazor demande l’accord de sa meute et un grand habitat sur la coque engagée.";
    case "invalid-name": return "Donne un nom lisible à ton chien.";
    case "insufficient-clan-marks": return `Cette adoption demande ${HOUND_KENNEL_ADOPTION_PRICE_V147} Marques de clan.`;
    case "already-recruited": return "Ce chien marche déjà avec toi.";
    case "fallen-identity": return "Ce chien est mort. Il ne revient pas.";
    case "roster-full": return `Le chenil ne te confie pas plus de ${HOUNDS_MAX_V147} chiens.`;
    case "dead": return "Ce chien est mort. Il ne revient pas.";
    case "wounded": return "Ce chien est blessé : fais-le soigner avant de l’emmener.";
    case "not-wounded": return "Ce chien n’a pas besoin de soins.";
    case "unknown-hound": return "Ce chien n’est pas des tiens.";
    case "invalid-id": return "Identité de chien invalide.";
    case "invalid-appearance": return "Les réglages d’apparence du chien sont invalides.";
  }
}
