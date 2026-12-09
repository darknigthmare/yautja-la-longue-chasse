/**
 * Social rights of the playable clan, derived from existing proceedings.
 * These are campaign rules: neither species, appearance, prostheses, low honour
 * nor failed hunts create an offence or a Bad Blood declaration.
 * Exile and Bad Blood remain distinct, and old V147 verdicts keep their meaning.
 */
import { defaultJusticeProgress, normalizeJusticeProgress, type JusticeProgress } from "./justice";
import { tribunalExileDeclarationV147, type HonorTribunalV147 } from "./honorTribunalV147";

export interface HunterSocialStandingSourceV1 {
  justice?: JusticeProgress;
  tribunalV147?: HonorTribunalV147 | null;
}

export interface HunterSocialStandingV1 {
  badBlood: boolean;
  exile: "none" | "voluntary" | "sentence";
  accused: boolean;
  conditional: boolean;
  detained: boolean;
  /** Existing honours remain in the chronicle; these gates concern exercising an office. */
  clanOfficeAllowed: boolean;
  clanTrainingAllowed: boolean;
  /** Justice does not bar independent hunting, unless an actual detention is active. */
  personalHuntsAllowed: boolean;
  /** An established contact/narrative avenue, never an automatically granted item or mission reward. */
  clandestineContacts: boolean;
  reasons: string[];
}

export function getHunterSocialStandingV1(source: HunterSocialStandingSourceV1): HunterSocialStandingV1 {
  const justice = source.justice ? normalizeJusticeProgress(source.justice) : defaultJusticeProgress();
  const tribunal = source.tribunalV147;
  const badBlood = justice.declaration === "bad-blood" || tribunalExileDeclarationV147(tribunal) === "bad-blood";
  const exile = tribunal?.exile || (justice.declaration === "exiled" && justice.originChoice !== "rupture")
    ? "sentence" : justice.originChoice === "rupture" ? "voluntary" : "none";
  const accused = justice.declaration === "accused" || justice.warrants.some(w => w.status === "active");
  const conditional = justice.declaration === "conditional";
  const detained = justice.detention !== null;
  const reasons: string[] = [];
  if (badBlood) reasons.push("La déclaration Bad Blood suspend les charges reconnues par ce clan ; les titres déjà acquis restent dans la chronique.");
  if (exile === "sentence") reasons.push("L’exil prononcé ferme les charges, la cité et le navire de ce clan jusqu’à une éventuelle réadmission.");
  else if (exile === "voluntary") reasons.push("Tu as quitté le clan : ses mandats et l’encadrement officiel de ses jeunes exigent d’abord sa reconnaissance.");
  if (accused) reasons.push("Un mandat reste ouvert. Une accusation ne vaut pas culpabilité ; règle le dossier avant de représenter le clan.");
  if (conditional) reasons.push("La libération sous conditions rend la liberté de mouvement, sans rétablir automatiquement une charge officielle.");
  if (tribunal?.freeze && !tribunal.exile) reasons.push("Le jugement maintient le rang gelé jusqu’au retour recevable de l’épreuve de réparation.");
  if (tribunal?.trial) reasons.push("Le procès doit parvenir à un verdict avant une nouvelle nomination.");
  if (detained) reasons.push("La détention active doit être résolue avant de repartir en chasse.");
  const clanOfficeAllowed = !badBlood && exile === "none" && !accused && !conditional && !detained && !tribunal?.freeze && !tribunal?.trial;
  return { badBlood, exile, accused, conditional, detained, clanOfficeAllowed,
    clanTrainingAllowed: clanOfficeAllowed, personalHuntsAllowed: !detained,
    clandestineContacts: badBlood || exile !== "none" || justice.clandestineNotoriety > 0, reasons };
}
