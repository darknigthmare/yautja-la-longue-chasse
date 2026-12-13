import { ADDITIONAL_HISTORICAL_FILM_FATES_V20 } from './additionalCanonicalHeroesV20';
import type { SaveGame } from "../types";
import { inspectSpaceRoutesV159 } from "./spaceRoutesV159";
import { chronologyArrivalSequenceV8 } from './chronologyArrivalClockV8';

/**
 * Proposed calendar for the fan-game's main branch, NOT a claim that the
 * bible specifies exactly these voyage-to-year thresholds. It only starts
 * after a real interstellar journal has been established; each transition
 * requires a COMPLETED space arrival, never a wall-clock or Warp visit.
 *
 * Film years 1987/1997/2004/2018 are contextual events. Badlands is
 * far-future with no precise onscreen year; the 2400 marker is a PROPOSED
 * gameplay era, not a canonical film date.
 */
export const GALACTIC_CHRONOLOGY_STAGES_V1 = [
  { minArrivalSequence:0, year:1986, label:"Premières routes avant la chasse de 1987", source:"fan-game-proposed" },
  { minArrivalSequence:4, year:1987, label:"Année de la jungle", source:"film-event" },
  { minArrivalSequence:8, year:1997, label:"Année de la chasse urbaine", source:"film-event" },
  { minArrivalSequence:12, year:2000, label:"Préparation de la pyramide", source:"fan-game-proposed" },
  { minArrivalSequence:16, year:2003, label:"Dernières chasses avant Bouvetøya", source:"fan-game-proposed" },
  { minArrivalSequence:20, year:2004, label:"Départ du rite de Bouvetøya / événement AVP", source:"film-event" },
  { minArrivalSequence:28, year:2007, label:"Mémoire des jeunes morts", source:"fan-game-proposed" },
  { minArrivalSequence:36, year:2010, label:"Chroniques de la décennie suivante", source:"fan-game-proposed" },
  { minArrivalSequence:44, year:2018, label:"Cycle contemporain", source:"film-event" },
  { minArrivalSequence:52, year:2025, label:"Archives des chasses modernes", source:"fan-game-proposed" },
  { minArrivalSequence:78, year:2104, label:"Ère des avant-postes humains", source:"fan-game-proposed" },
  { minArrivalSequence:120, year:2204, label:"Ère de Tantalus dans la branche principale", source:"fan-game-proposed" },
  { minArrivalSequence:180, year:2382, label:"Après Resurrection, seuil futur préliminaire", source:"fan-game-proposed" },
  { minArrivalSequence:220, year:2400, label:"Âge lointain proposé des chasses de Genna", source:"fan-game-proposed" },
] as const;

export type GalacticChronologyStageV1 = typeof GALACTIC_CHRONOLOGY_STAGES_V1[number];
export type GalacticChronologySnapshotV1 = {
  status:"pre-space"|"mainline"|"invalid-route";
  year:number|null;
  era:string;
  source:"travel-arrivals"|"none";
  /** Historical calendar position plus V8 real arrivals; not a departure ID. */
  completedVoyageSequence:number;
  nextYear:number|null;
  nextVoyages:number|null;
};

/** Old archives retain the calendar already reached by their last receipt.
 * After the V8 migration, a durable counter advances once per real arrival,
 * independently of departure IDs and the rotating window of 64 receipts.
 */
export function galacticChronologyFromRoutesV1(raw:unknown, owner:string):GalacticChronologySnapshotV1 {
  const checked=inspectSpaceRoutesV159(raw,owner);
  const empty:GalacticChronologySnapshotV1={status:checked.status==="invalid-save"||
    checked.status==="future-version"?"invalid-route":"pre-space",year:null,era:"Avant le premier voyage",
    source:"none",completedVoyageSequence:0,nextYear:null,nextVoyages:null};
  if(checked.status!=="valid"||!checked.state)return empty;
  const completed=chronologyArrivalSequenceV8(checked.state,owner);
  if(completed===null)return {...empty,status:'invalid-route'};
  let active:GalacticChronologyStageV1=GALACTIC_CHRONOLOGY_STAGES_V1[0];
  let next:GalacticChronologyStageV1|undefined;
  for(const stage of GALACTIC_CHRONOLOGY_STAGES_V1){
    if(completed>=stage.minArrivalSequence)active=stage;
    else {next=stage;break;}
  }
  return {status:"mainline",year:active.year,era:active.label,
    source:"travel-arrivals",completedVoyageSequence:completed,
    nextYear:next?.year??null,nextVoyages:next?next.minArrivalSequence-completed:null};
}

export function galacticChronologyV1(save:Pick<SaveGame,"createdAt"|"spaceRoutesV159">):GalacticChronologySnapshotV1 {
  return galacticChronologyFromRoutesV1(save.spaceRoutesV159,save.createdAt);
}

export const HISTORICAL_AVP_EVENT_YEAR_V1=2004;
export const HISTORICAL_FILM_FATES_V1 = [
  { id:"pred-jungle-pre1987",sourceCharacter:"Jungle Hunter",fateYear:1987,successorId:"pred-jungle-memory",
    film:"Predator (1987)",event:"Départ pour la jungle d'Amérique centrale" },
  { id:"pred2-city-pre1997",sourceCharacter:"City Hunter",fateYear:1997,successorId:"pred2-city-memory",
    film:"Predator 2 (1997)",event:"Départ pour la chasse de Los Angeles" },
  { id:"avp-scar-pre2004",sourceCharacter:"Scar",fateYear:2004,successorId:"avp-scar-memory",
    film:"Alien vs. Predator (2004)",event:"Départ pour le rite de Bouvetøya" },
  { id:"avp-celtic-pre2004",sourceCharacter:"Celtic",fateYear:2004,successorId:"avp-celtic-memory",
    film:"Alien vs. Predator (2004)",event:"Départ pour le rite de Bouvetøya" },
  { id:"avp-chopper-pre2004",sourceCharacter:"Chopper",fateYear:2004,successorId:"avp-chopper-memory",
    film:"Alien vs. Predator (2004)",event:"Départ pour le rite de Bouvetøya" },
  ...ADDITIONAL_HISTORICAL_FILM_FATES_V20,
] as const;
export const HISTORICAL_FILM_DEPARTURE_IDS_V1 = HISTORICAL_FILM_FATES_V1.map(x=>x.id);
export const HISTORICAL_AVP_DEPARTURE_IDS_V1 = [
  "avp-scar-pre2004","avp-celtic-pre2004","avp-chopper-pre2004",
] as const;
export const historicalFilmFateV1=(id:unknown)=>HISTORICAL_FILM_FATES_V1.find(x=>x.id===id);
export const historicalFilmFateForSourceV1=(source:unknown)=>HISTORICAL_FILM_FATES_V1.find(x=>x.sourceCharacter===source);
export type HistoricalAvpIdV1=typeof HISTORICAL_AVP_DEPARTURE_IDS_V1[number];

export function historicalAvpPhaseV1(save:Pick<SaveGame,"createdAt"|"spaceRoutesV159">):
  "not-in-space"|"before-ritual"|"canon-event-passed" {
  const t=galacticChronologyV1(save);
  return t.year===null?"not-in-space":t.year<HISTORICAL_AVP_EVENT_YEAR_V1?
    "before-ritual":"canon-event-passed";
}

/** This never rewinds the primary line for a Warp trip to 1629 or 2204. */
export function confirmedMainlineYearV1(save:Pick<SaveGame,"createdAt"|"spaceRoutesV159">):number|null {
  return galacticChronologyV1(save).year;
}
