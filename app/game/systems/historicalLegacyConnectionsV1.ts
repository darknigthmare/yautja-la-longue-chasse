import { ADDITIONAL_HERO_LEGACY_DIALOGUES_V20 } from './additionalCanonicalHeroesV20';
import type { SaveGame } from "../types";
import { galacticChronologyV1, HISTORICAL_FILM_FATES_V1 } from "./galacticChronologyV1";
import { inspectCompanionResidence } from "./companionResidence";
import { companionLoyaltyContractV1 } from "./companionLoyaltyContractsV1";
import { knownYoungBloodProfileV1 } from "./knownYoungBloodCompanionsV1";

/** V19 read-only intergenerational narrative context.
 * A known actor remains a different person from their fan-game successor.
 * Archives are personal player evidence, not a way to rewrite the film,
 * purchase people or grant inherited levels, armor and weapons.
 */
export const HISTORICAL_LEGACY_DIALOGUES_V1 = [
  {
    "id": "pred-jungle-memory",
    "introWitness": "Les notes laissées avant la chasse de 1987 confirment sa discipline, mais aucun serment ne peut modifier son destin.",
    "introNoWitness": "Les traces du Jungle Hunter sont fragmentaires. Tu n’as pas partagé ses dernières conversations : cette mémoire doit être reconstruite avec prudence.",
    "motive": "Vek'Thar souhaite comprendre une disparition et protéger sa propre tribu, pas reprendre le biomask du défunt.",
    "dialogue": "J'ai entendu ses cliquetis dans les récits. Je ne porte ni son nom, ni ses trophées."
  },
  {
    "id": "pred2-city-memory",
    "introWitness": "Les archives du City Hunter évoquent son disque, son code et son dernier appel avant Los Angeles.",
    "introNoWitness": "Le récit de la chasse urbaine est incomplet. Rha'Vek devra comparer les souvenirs des clans avant de proposer un jugement.",
    "motive": "Rha'Vek veut mener une chasse qui prouve son propre honneur sans confisquer le smart-disc historique.",
    "dialogue": "La cité a gardé ses secrets. Mon disque ne sera jamais celui d'un mort."
  },
  {
    "id": "avp-scar-memory",
    "introWitness": "Les adieux consignés avant Bouvetøya rappellent que Scar était encore Young Blood et libre de partir au rite.",
    "introNoWitness": "Le masque de Scar est absent de cette archive personnelle. Kha'Rek devra enquêter sans prétendre avoir rencontré le mort.",
    "motive": "Kha'Rek cherche à honorer une solidarité de clan, sans inventer une descendance officielle.",
    "dialogue": "Que sa marque demeure dans son histoire. Je gagnerai la mienne."
  },
  {
    "id": "avp-celtic-memory",
    "introWitness": "L'archive conserve les avertissements du filet et du duel avant que Celtic ne rejoigne Bouvetøya.",
    "introNoWitness": "L'origine du vieux filet devra être confirmée par des témoins : le joueur n'a pas de témoignage direct enregistré.",
    "motive": "Tor'Kaal doit apprendre quand interrompre un duel et protéger sa propre escouade.",
    "dialogue": "Un filet retient une proie, pas son destin. Je suivrai une autre voie."
  },
  {
    "id": "avp-chopper-memory",
    "introWitness": "Les dernières conversations de Chopper insistaient sur les angles morts et le repli de la triade.",
    "introNoWitness": "Les circonstances des Trois Ombres sont connues du film, mais aucun adieu personnel n'a été consigné par ce joueur.",
    "motive": "Cha'Ruun souhaite former sa propre garde et ne pas devenir un double de Chopper.",
    "dialogue": "Je surveillerai le flanc qui nous appartient aujourd'hui, pas celui d'une image passée."
  },
  ...ADDITIONAL_HERO_LEGACY_DIALOGUES_V20,
] as const;
export type HistoricalLegacySuccessorV1=typeof HISTORICAL_LEGACY_DIALOGUES_V1[number]["id"];
export const historicalLegacyScriptV1=(id:unknown)=>
  HISTORICAL_LEGACY_DIALOGUES_V1.find(script=>script.id===id);
export type HistoricalLegacyConnectionV1={
  successorId:HistoricalLegacySuccessorV1;
  successorName:string;
  sourceId:string;
  sourceName:string;
  sourceFilm:string;
  fateYear:number;
  state:"not-yet"|"unrecorded"|"known-source"|"farewell-partial"|"farewell-complete";
  historyKnownToPlayer:boolean;
  playerMetSource:boolean;
  farewellChoicesRecorded:number;
  farewellChoicesTotal:3;
  originalLoyaltyChapters:number;
  heirLoyaltyChapters:number;
  heirLoyaltyStatus:"not-started"|"active"|"awaiting-debrief"|"pledged"|"independent";
  nextHeirHunt:string|null;
  intro:string;
  motivation:string;
  voiceLine:string;
  /** A memorial never affects the actual consent or heir loyalty ledger. */
  inheritsItems:false;
  inheritsXp:false;
  autoRecruited:false;
};
type LegacySaveV1=Pick<SaveGame,"createdAt"|"spaceRoutesV159"|"companionResidence">;
export function historicalLegacyConnectionV1(save:LegacySaveV1,successorId:unknown):
  HistoricalLegacyConnectionV1|null {
  const script=historicalLegacyScriptV1(successorId);
  if(!script)return null;
  const source=HISTORICAL_FILM_FATES_V1.find(entry=>entry.successorId===script.id);
  const heir=knownYoungBloodProfileV1(script.id);
  if(!source || !heir || !heir.sourceStatus.startsWith("original-memorial"))return null;
  const clock=galacticChronologyV1(save);
  const inspected=inspectCompanionResidence(save.companionResidence,save.createdAt);
  if(clock.status!=="mainline" || clock.year===null ||
     inspected.status==="invalid-save"||inspected.status==="future-version")return null;
  const firstContact=inspected.state?.contacts.find(c=>c.id===source.id);
  const sourceMember=inspected.state?.members.find(m=>m.id===source.id);
  const playerMetSource=!!sourceMember || !!firstContact &&
    (firstContact.stage!=="discovered" || firstContact.baselineAttempts>0 ||
      firstContact.baselineCompletions>0);
  const farewell=inspected.state?.historicalFarewellsV1?.find(record=>record.id===source.id);
  const progress=farewell?.choiceIds.length??0;
  const oldArc=inspected.state?.loyalty?.find(record=>record.id===source.id);
  const heirArc=inspected.state?.loyalty?.find(record=>record.id===script.id);
  const next=companionLoyaltyContractV1(script.id)?.chapters[heirArc?.chapterIndex??0];
  const passed=clock.year>=source.fateYear;
  const state:HistoricalLegacyConnectionV1["state"]=!passed?"not-yet":
    progress>=3?"farewell-complete":progress>0?"farewell-partial":
    playerMetSource?"known-source":"unrecorded";
  const defaultIntro=passed
    ? playerMetSource
      ? "Tu as rencontré ce chasseur avant sa mission historique. Son départ est consigné, mais tu n'as pas de dernier entretien complet."
      : script.introNoWitness
    : "Le chasseur historique est encore vivant dans cette époque : aucune mémoire posthume ne peut être réclamée.";
  const intro=!passed?defaultIntro:
    progress===3?script.introWitness:
    progress>0?script.introWitness+" Des témoignages sont incomplets ("+progress+"/3).":defaultIntro;
  return {successorId:script.id,successorName:heir.name,
    sourceId:source.id,sourceName:source.sourceCharacter,sourceFilm:source.film,
    fateYear:source.fateYear,state,historyKnownToPlayer:passed,playerMetSource,
    farewellChoicesRecorded:progress,farewellChoicesTotal:3,
    originalLoyaltyChapters:oldArc?.chapterIndex??0,
    heirLoyaltyChapters:heirArc?.chapterIndex??0,
    heirLoyaltyStatus:heirArc?.status??"not-started",
    nextHeirHunt:next?.questId??null,
    intro,motivation:script.motive,voiceLine:script.dialogue,
    inheritsItems:false,inheritsXp:false,autoRecruited:false};
}
export function historicalLegacyConnectionsV1(save:LegacySaveV1) {
  return HISTORICAL_LEGACY_DIALOGUES_V1.map(script=>
    historicalLegacyConnectionV1(save,script.id)).filter((entry):entry is HistoricalLegacyConnectionV1=>!!entry);
}
