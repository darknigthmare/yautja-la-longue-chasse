import type { SaveGame, MissionId } from "../types";
import { galacticChronologyV1 } from "./galacticChronologyV1";

/**
 * Dek, Thia and Bud remain an independent clan in the future of Badlands.
 * The 2400 gate is a local FAN-GAME epoch (no exact canon Badlands year).
 * These are real field-proof and council negotiations, NOT a DLC cinematic,
 * not automatic recruitment of Dek and not a free vehicle/weapon.
 */
export const DEK_ALLIANCE_V1 = {
  minimumProposedYear:2400,
  firstMissionId:"fungal-hivemind",
  secondMissionId:"ocean-leviathan",
  actorIds:["dek","thia","bud"] as const,
  faction:"independent-dek-clan",
  source:"Predator: Badlands, far future; exact year unresolved",
} as const;

export interface DekClanAllianceRecordV1 {
  ownerCreatedAt:string;
  stage:"contacted"|"first-proof"|"pledged"|"independent";
  yearAtContact:number;
  baselineA:{attempts:number;completions:number};
  baselineB:{attempts:number;completions:number};
  firstEncounterRun:number|null;
  secondEncounterRun:number|null;
}
export type DekClanAllianceActionV1 = "contact"|"first-proof"|"pledge"|"independent";

type Mission= {status:string;attempts:number;completions:number};
type DekCampaign=Pick<SaveGame,"createdAt"|"spaceRoutesV159"|"justice"> & {
  missionProgress:Partial<Record<MissionId,{status:string;attempts:number;completions:number}>>;
};
const nonnegative=(v:unknown)=>Number.isSafeInteger(v)&&Number(v)>=0;
const validProof=(v:unknown):v is {attempts:number;completions:number}=>
  !!v&&typeof v==="object"&&!Array.isArray(v)&&
  Reflect.ownKeys(v).length===2&&
  nonnegative((v as {attempts:unknown}).attempts)&&
  nonnegative((v as {completions:unknown}).completions);
export function inspectDekClanAllianceV1(raw:unknown,owner:string):DekClanAllianceRecordV1|null {
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
  const value=raw as Record<string,unknown>;
  const expected=["ownerCreatedAt","stage","yearAtContact","baselineA","baselineB",
    "firstEncounterRun","secondEncounterRun"];
  if(Reflect.ownKeys(value).length!==expected.length||
     !expected.every(key=>Object.hasOwn(value,key))||value.ownerCreatedAt!==owner||
     !["contacted","first-proof","pledged","independent"].includes(String(value.stage))||
     !nonnegative(value.yearAtContact)||Number(value.yearAtContact)<DEK_ALLIANCE_V1.minimumProposedYear||
     !validProof(value.baselineA)||!validProof(value.baselineB)||
     !(value.firstEncounterRun===null||nonnegative(value.firstEncounterRun))||
     !(value.secondEncounterRun===null||nonnegative(value.secondEncounterRun)))
    return null;
  const stage=value.stage as DekClanAllianceRecordV1["stage"];
  if(stage==="contacted"&&(value.firstEncounterRun!==null||value.secondEncounterRun!==null)||
     stage==="first-proof"&&(value.firstEncounterRun===null||value.secondEncounterRun!==null)||
     (stage==="pledged"||stage==="independent")&&
       (value.firstEncounterRun===null||value.secondEncounterRun===null))
    return null;
  return structuredClone(value) as unknown as DekClanAllianceRecordV1;
}

function freshVisit(save:DekCampaign,missionId:keyof DekCampaign["missionProgress"]):Mission|null {
  const p=save.missionProgress[missionId];
  if(!p||!nonnegative(p.attempts)||!nonnegative(p.completions))return null;
  return {status:p.status,attempts:p.attempts,completions:p.completions};
}
const evidence=(p:Mission|null,baseline:DekClanAllianceRecordV1["baselineA"]):boolean=>
  !!p&&p.status==="completed"&&p.completions>baseline.completions&&p.attempts>baseline.attempts;
export const dekClanAllianceStageV1=(r:DekClanAllianceRecordV1|null)=>r?.stage??"not-met";

export function dekClanAllianceAccessV1(save:DekCampaign,r:DekClanAllianceRecordV1|null,
  action:DekClanAllianceActionV1):{allowed:boolean;reason:string} {
  const deny=(reason:string)=>({allowed:false,reason});
  const year=galacticChronologyV1(save).year;
  if(year===null||year<DEK_ALLIANCE_V1.minimumProposedYear)
    return deny("L'époque lointaine de Genna n'est pas atteinte. Les Badlands n'ont pas d'année canonique précise : seuil 2400 proposé dans le jeu.");
  if(!["recognized","conditional"].includes(save.justice.declaration))
    return deny("Le conseil doit connaître ton statut de chasseur pour ouvrir un pacte avec un autre clan indépendant.");
  if(!r&&action!=="contact")return deny("Consulte d'abord la proposition de contact au conseil.");
  if(r?.ownerCreatedAt!==undefined&&r.ownerCreatedAt!==save.createdAt)return deny("Pacte d'une autre campagne.");
  if(!r)return {allowed:true,reason:"Le conseil peut accepter une prise de contact, sans posséder Dek ni ses partenaires."};
  if(r.stage==="pledged"||r.stage==="independent")return deny("La conclusion diplomatique de ce clan est déjà inscrite.");
  if(action==="contact")return deny("Une invitation existe déjà et ne peut être réinitialisée.");
  if(r.stage==="contacted"){
    if(action!=="first-proof")return deny("Rapporte d'abord une nouvelle chasse documentée dans une ruche.");
    return evidence(freshVisit(save,DEK_ALLIANCE_V1.firstMissionId),r.baselineA)
      ?{allowed:true,reason:"Première preuve de confiance reconnue."}:
      deny("Une NOUVELLE chasse de ruche réussie après l'accord est nécessaire.");
  }
  if(action==="first-proof")return deny("Cette preuve a déjà été reconnue. Il faut la deuxième.");
  return evidence(freshVisit(save,DEK_ALLIANCE_V1.secondMissionId),r.baselineB)
    ? {allowed:true,reason:"L'épreuve commune est reconnue ; propose une alliance libre ou un accord d'indépendance."}
    : deny("Termine une NOUVELLE chasse du Leviathan après le premier accord.");
}

export function dekClanAllianceAdvanceV1(save:DekCampaign,r:DekClanAllianceRecordV1|null,
  action:DekClanAllianceActionV1):{record:DekClanAllianceRecordV1;message:string}|null {
  if(!dekClanAllianceAccessV1(save,r,action).allowed)return null;
  const nowYear=galacticChronologyV1(save).year!;
  if(action==="contact"){
    const a=freshVisit(save,DEK_ALLIANCE_V1.firstMissionId),b=freshVisit(save,DEK_ALLIANCE_V1.secondMissionId);
    if(!a||!b)return null;
    return {record:{ownerCreatedAt:save.createdAt,stage:"contacted",yearAtContact:nowYear,
      baselineA:{attempts:a.attempts,completions:a.completions},
      baselineB:{attempts:b.attempts,completions:b.completions},
      firstEncounterRun:null,secondEncounterRun:null},
      message:"Le conseil contacte le clan de Dek. Aucune personne, arme ni monture n'est recrutée ou transférée."};
  }
  if(!r)return null;
  if(action==="first-proof"){
    const mission=freshVisit(save,DEK_ALLIANCE_V1.firstMissionId)!;
    return {record:{...r,stage:"first-proof",firstEncounterRun:mission.attempts-1},
      message:"Preuve de la ruche remise. Reviens d'une nouvelle chasse sur la route du Leviathan."};
  }
  const mission=freshVisit(save,DEK_ALLIANCE_V1.secondMissionId)!;
  return {record:{...r,stage:action==="pledge"?"pledged":"independent",
      secondEncounterRun:mission.attempts-1},
    message:action==="pledge"
      ?"Accord libre entre deux clans confirmé. Dek, Thia et Bud restent membres de leur propre clan ; ils ne deviennent pas ta propriété."
      :"Les deux clans reconnaissent leur autonomie mutuelle. Le dossier est clos sans recrutement."};
}

/** Distinct authorization from owning the clan's ship or its members. */
export function dekClanAllianceCampaignMatchesV1(save:DekCampaign,r:DekClanAllianceRecordV1):boolean {
  const a=freshVisit(save,DEK_ALLIANCE_V1.firstMissionId),
    b=freshVisit(save,DEK_ALLIANCE_V1.secondMissionId);
  if(!a||!b||a.attempts<r.baselineA.attempts||b.attempts<r.baselineB.attempts||
     a.completions<r.baselineA.completions||b.completions<r.baselineB.completions)
    return false;
  if(r.firstEncounterRun!==null&&
     (a.status!=="completed"||a.completions<=r.baselineA.completions||
      a.attempts<=r.firstEncounterRun))return false;
  if(r.secondEncounterRun!==null&&
     (b.status!=="completed"||b.completions<=r.baselineB.completions||
      b.attempts<=r.secondEncounterRun))return false;
  return true;
}
