import type { YouthMedicomp } from "./systems/youthMedicompV172";
import type { YouthWorkshop } from "./systems/youthWorkshopV174";

const root = "/game/interface/v210/campaign-instruments/";
export const campaignInstrument = {
  water: root + "trace-eau.webp",
  stones: root + "trace-pierres.webp",
  leaves: root + "trace-feuilles.webp",
  screen: root + "ecran-abri.webp",
  alert: root + "alerte-abri.webp",
  resume: root + "soin-reprise.webp",
  risks: root + "risque-ruche.webp",
  open: root + "contenant-ouvert.webp",
  sealed: root + "contenant-scelle.webp",
  beacon: root + "balise-active.webp",
  window: root + "fenetre-reservee.webp",
  cover: root + "ordre-couverture.webp",
  move: root + "ordre-progression.webp",
  retreat: root + "ordre-repli.webp",
} as const;

export function cloakTraceInstrument(attempt: NonNullable<YouthWorkshop["active"]>) {
  if (attempt.lesson !== 2 || attempt.stage === 0) return undefined;
  if (attempt.notice === "stones" || attempt.notice === "leaves") return attempt.notice;
  return "water";
}

export const medicompPhase = {
  cover: ["Écran de l’abri ouvert", campaignInstrument.screen],
  ready: ["Abri fermé · dose prête", "/game/hud/field/medicomp.webp"],
  treating: ["Soin en cours", "/game/hud/field/medicomp.webp"],
  alert: ["Alerte extérieure", campaignInstrument.alert],
  resume: ["Soin interrompu · reprise possible", campaignInstrument.resume],
  complete: ["Soin terminé", "/game/interface/v208/campaign-signals/test-ok.webp"],
} as const satisfies Record<YouthMedicomp["stage"], readonly [string, string]>;
