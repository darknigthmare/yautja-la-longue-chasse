import type { FieldSpecimenV112 } from "./harvestInventoryV112";
import { defaultHuntRiteMethodV281, selectHuntRiteTechniqueV281, type HuntRiteMethodV281 } from "./huntRiteMethodsV281.ts";

/** Original project balancing. Parts are explicit per species; there is no
 * universal human, synthetic, plant or unknown-actor anatomy fallback. */
export type AnatomyActionV112 = "harvest-hide" | "harvest-tissue" | "harvest-bone" | "harvest-skull" | "harvest-head" | "harvest-spine" | "harvest-limb";
export interface AnatomyPartV112 {
  action: AnatomyActionV112; partId: string; label: string; massKg: number;
  volumeUnits: number; seconds: number; requiresFlay: boolean; fragility: number;
  requiresWorthyHuman?: true;
}
const hide = (label:string, massKg=2.4):AnatomyPartV112 => ({action:"harvest-hide",partId:"hide",label,massKg,volumeUnits:3,seconds:3.8,requiresFlay:true,fragility:1});
const tissue = (label:string):AnatomyPartV112 => ({action:"harvest-tissue",partId:"tissue",label,massKg:.4,volumeUnits:1,seconds:2.6,requiresFlay:false,fragility:1.3});
const bone = (label:string):AnatomyPartV112 => ({action:"harvest-bone",partId:"bone",label,massKg:1.2,volumeUnits:2,seconds:3.4,requiresFlay:false,fragility:.55});
/** Known armed campaign humans only. A display label, humanoid category or a
 * V18 equipment partId is never anatomical proof. This new field specimen does
 * not rename or consume the source's existing equipment trophy. */
export const HUMAN_SKULL_PREY_IDS_V270 = Object.freeze([
  // Armed legacy encounter waves in data.ts.
  "rifle-soldier", "scout", "heavy",
  // Explicit human combatants in enemyRosterV7.ts (not the synthetic/automaton entries).
  "colonial-marine", "owlf-commando", "colonial-sniper", "frontier-raider", "corporate-heavy",
  // ecologyV8.ts describes these opponents' weapons, attacks or combat roles.
  // Support personnel, the infected colonist and unknown humanoids stay excluded.
  "oseris-iv--vey-jungle-marine", "oseris-iv--owlf-counterhunter", "oseris-iv--canopy-sniper",
  "oseris-iv--frontier-poacher", "oseris-iv--corporate-juggernaut",
  "nivalis-k--ice-salvager", "nivalis-k--cryo-prospector", "nivalis-k--refinery-trooper",
  "naraka-delta--marsh-poacher", "naraka-delta--mud-sniper",
  "serekh-9--dune-raider", "serekh-9--silica-miner", "serekh-9--caravan-guard",
  "serekh-9--corporate-desert-ranger", "serekh-9--fossil-archaeologist",
  "pelagos-m--pelagic-diver", "pelagos-m--rig-security", "pelagos-m--abyss-harpooner", "pelagos-m--tide-smuggler",
  "mycora-v--spore-cultist", "mycora-v--quarantine-trooper",
  "acheron-sigma--relic-raider", "acheron-sigma--mercenary-guardian", "acheron-sigma--ruin-zealot", "acheron-sigma--combat-engineer",
  "common--colonial-patrol",
] as const);
const humanSkull:AnatomyPartV112 = {action:"harvest-skull",partId:"skull",label:"Crâne et colonne",
  massKg:2.4,volumeUnits:3,seconds:4.2,requiresFlay:false,fragility:.55,requiresWorthyHuman:true};
/** Local gameplay adaptations: a whole head is a heavier unfinished take, a
 * separate spine shares the existing skull claim's anatomy, and one selected
 * forearm can become a trophy. Explicit combatant entries only; these choices do
 * not claim a universal clan custom or give unknown species human skeletons. */
const humanHead:AnatomyPartV112 = {action:"harvest-head",partId:"head",label:"Tête brute",
  massKg:4.8,volumeUnits:4.5,seconds:3.2,requiresFlay:false,fragility:.65,requiresWorthyHuman:true};
const humanSpine:AnatomyPartV112 = {action:"harvest-spine",partId:"spine",label:"Colonne vertébrale",
  massKg:1.2,volumeUnits:2.2,seconds:4.6,requiresFlay:false,fragility:.7,requiresWorthyHuman:true};
const humanLimb:AnatomyPartV112 = {action:"harvest-limb",partId:"limb",label:"Avant-bras de trophée",
  massKg:1.6,volumeUnits:2.2,seconds:3.8,requiresFlay:false,fragility:.75,requiresWorthyHuman:true};
const entries:readonly [readonly string[], readonly AnatomyPartV112[]][] = [
  [HUMAN_SKULL_PREY_IDS_V270,[humanSkull,humanHead,humanSpine,humanLimb]],
  [["hell-hound-stalker","cinder-12--hell-hound-stalker"],[hide("Cuir de chien de chasse"),tissue("Tendon de poursuite")]],
  [["razorback-grazer","nivalis-k--razorback-grazer"],[hide("Peau de brouteur",3.8),bone("Côte dorsale")]],
  [["oseris-iv--vineback-grazer"],[hide("Peau à fibres végétales",3.2),tissue("Ligament dorsal")]],
  [["oseris-iv--mist-pouncer"],[hide("Pelage de bondisseur"),tissue("Tendon de bond")]],
  [["oseris-iv--mirror-chameleon"],[hide("Peau chromatophore",1.6),tissue("Échantillon pigmentaire")]],
  [["naraka-delta--reed-cat"],[hide("Pelage palustre",1.8),tissue("Tendon félin")]],
  [["serekh-9--dust-jackal"],[hide("Pelage filtrant",1.8),bone("Os nasal secondaire")]],
  [["nivalis-k--snow-prowler"],[hide("Fourrure isolante",2.8),tissue("Tissu thermorégulateur")]],
  [["nivalis-k--glacier-ram","cinder-12--basalt-ram","serekh-9--salt-ram"],[hide("Cuir de bélier",4),bone("Côte renforcée")]],
  [["xeno-drone","common--wandering-xeno-drone","oseris-iv--jungle-xeno-scout","nivalis-k--frost-xeno","cinder-12--scorch-xeno","acheron-sigma--temple-xeno","pelagos-m--swimmer-xeno"],[bone("Segment caudal de xénomorphe")]],
  [["xeno-praetorian"],[bone("Éperon thoracique")]],
  [["oseris-iv--needle-frog"],[tissue("Tissu glandulaire d'aiguillon")]],
  [["naraka-delta--lantern-toad"],[tissue("Tissu photophore")]],
  [["pelagos-m--storm-eel","naraka-delta--sludge-eel"],[tissue("Tissu électrocyte")]],
  [["bonecrest-ravager"],[hide("Cuir du ravageur",4.2),bone("Phalange de soutien")]],
  [["amber-mire-lurker","naraka-delta--bog-stalker"],[hide("Peau du guetteur palustre",3.6)]],
  [["naraka-delta--iron-croc"],[hide("Cuir à plaques ferriques",4.4),bone("Vertèbre terminale")]],
  [["naraka-delta--fen-leaper"],[hide("Peau du sauteur",1.5)]],
  [["serekh-9--quill-lizard"],[hide("Peau du lézard",1.4)]],
  [["serekh-9--dune-strider"],[tissue("Tendon d'échassier")]],
  [["cinder-12--smoke-wyvern"],[hide("Membrane de vol",3.8)]],
  [["pelagos-m--razor-shark"],[hide("Peau denticulée",3),tissue("Tissu sensoriel")]],
  [["oseris-iv--thunder-macaque"],[hide("Pelage du dominant",2.6),bone("Phalange du dominant")]],
  [["mycora-v--spore-hound"],[tissue("Culture mycélienne canine")]],
  [["mycora-v--glow-moth"],[tissue("Poudre phosphorescente")]],
  [["pelagos-m--hunter-manta","nivalis-k--frost-manta"],[hide("Membrane alaire",1.2)]],
  // The Isles' existing species have explicit secondary parts. These are game
  // balancing entries, not an automatic mammal/human/unknown-animal fallback.
  [["isles:sanglier"],[hide("Peau de sanglier",3.8),bone("Côte de sanglier")]],
  [["isles:jaguar"],[hide("Pelage de jaguar",2.4),tissue("Tendon de jaguar")]],
  [["isles:puma"],[hide("Pelage de puma",2.2),tissue("Tendon de puma")]],
  [["isles:panthere"],[hide("Pelage de panthère",2.2),tissue("Tendon de panthère")]],
  [["isles:lion"],[hide("Peau de lion",3.2),tissue("Tendon de lion")]],
  [["isles:guepard"],[hide("Pelage de guépard",1.9),tissue("Tendon de guépard")]],
  [["isles:fauve-du-zoo"],[hide("Pelage du fauve",2.8),tissue("Tendon du fauve")]],
  [["isles:loup","isles:loup-arctique"],[hide("Pelage de loup",1.8),tissue("Tendon de loup")]],
  [["isles:coyote"],[hide("Pelage de coyote",1.2),tissue("Tendon de coyote")]],
  [["isles:hyene"],[hide("Pelage de hyène",1.8),bone("Côte de hyène")]],
  [["isles:chien","isles:chien-errant","isles:chien-de-garde"],[hide("Peau de chien",1.4),tissue("Tendon canin")]],
  [["isles:ours-brun","isles:ours-polaire"],[hide("Peau d’ours",4.4),bone("Côte d’ours")]],
  [["isles:cerf","isles:cerf-des-landes"],[hide("Peau de cerf",3.2),bone("Côte de cerf")]],
  [["isles:elan"],[hide("Peau d’élan",4.2),bone("Côte d’élan")]],
  [["isles:antilope"],[hide("Peau d’antilope",2.2),bone("Côte d’antilope")]],
  [["isles:mouflon"],[hide("Peau de mouflon",3),bone("Côte de mouflon")]],
  [["isles:buffle"],[hide("Peau de buffle",5.2),bone("Côte de buffle")]],
  [["isles:rhinoceros"],[hide("Peau de rhinocéros",6),bone("Côte de rhinocéros")]],
  [["isles:chevre","isles:chevre-sauvage"],[hide("Peau de chèvre",1.8),bone("Côte de chèvre")]],
  [["isles:mouton"],[hide("Toison de mouton",2.2),bone("Côte de mouton")]],
  [["isles:cheval-sauvage"],[hide("Peau de cheval",4),bone("Côte de cheval")]],
  [["isles:crocodile","isles:crocodile-marin"],[hide("Peau de crocodile",4.4),bone("Vertèbre de crocodile")]],
  [["isles:alligator"],[hide("Peau d’alligator",4.2),bone("Vertèbre d’alligator")]],
  [["isles:anaconda","isles:python"],[hide("Peau de grand serpent",1.6),{...bone("Vertèbre de serpent"),massKg:.08,volumeUnits:.2}]],
  [["isles:serpent-a-sonnette","isles:vipere"],[{...tissue("Tissu glandulaire de serpent"),massKg:.05,volumeUnits:.2}]],
  [["isles:requin"],[hide("Peau de requin",3),tissue("Tissu sensoriel de requin")]],
  [["isles:raie"],[{...tissue("Tissu sensoriel de raie"),massKg:.15,volumeUnits:.5}]],
  [["isles:barracuda"],[{...tissue("Tissu musculaire de barracuda"),massKg:.2,volumeUnits:.5}]],
  [["isles:morse"],[hide("Peau de morse",4.6),tissue("Tissu isolant de morse")]],
  [["isles:phoque"],[hide("Peau de phoque",2.4),tissue("Tissu isolant de phoque")]],
  [["isles:renard"],[hide("Pelage de renard",.7)]],
];
export const ANATOMY_CATALOGUE_V112:Readonly<Record<string,readonly AnatomyPartV112[]>> =
  Object.freeze(Object.fromEntries(entries.flatMap(([species,parts]) => species.map(id => [id,Object.freeze(parts.map(p=>Object.freeze({...p})))]))));
export function anatomyPartsV112(speciesId:string):readonly AnatomyPartV112[] {
  return Object.prototype.hasOwnProperty.call(ANATOMY_CATALOGUE_V112, speciesId) ? ANATOMY_CATALOGUE_V112[speciesId] : [];
}
export function anatomyPartV112(speciesId:string, action:string):AnatomyPartV112|null {
  return anatomyPartsV112(speciesId).find(part=>part.action===action) ?? null;
}
/** All historical fauna parts keep their existing contract. Human trophy
 * anatomy also requires the real, worthy and unprotected combatant proof. */
export function anatomyPartEligibleV112(part:AnatomyPartV112,
  prey:{kind:string;worthy:boolean;protectedPrey:boolean}):boolean {
  return !part.requiresWorthyHuman || prey.kind==="human"&&prey.worthy===true&&prey.protectedPrey===false;
}
export function isStrictAnatomyPartV281(partId:string):boolean {
  return ['skull','head','spine','limb'].includes(partId);
}
/** The historical "skull" receipt already represents head AND spine. Separate
 * head and spine remain possible, but neither can coexist with that combined
 * take. This resource relation survives deposits, delivery and save reloads. */
export function anatomyPartsConflictV281(firstPartId:string,secondPartId:string):boolean {
  return firstPartId===secondPartId || firstPartId==='skull'&&['head','spine'].includes(secondPartId)
    || secondPartId==='skull'&&['head','spine'].includes(firstPartId);
}
export function anatomyIntegrityV112(loss:unknown):number {
  return typeof loss==="number" && Number.isFinite(loss) ? Math.round(Math.max(0,Math.min(100,100-loss))) : 100;
}
/** Every real hit contributes: ranged damage is less precise, and excessive
 * finishing damage destroys tissue. No random roll or last-hit-only rule. */
export function applyAnatomyDamageV112(loss:number|undefined,damage:number,remainingHealth:number,maxHealth:number,source:"melee"|"weapon"):number {
  if(!Number.isFinite(damage)||damage<=0||!Number.isFinite(maxHealth)||maxHealth<=0)return loss ?? 0;
  const ratio=damage/maxHealth,overkill=Math.max(0,damage-Math.max(0,remainingHealth))/maxHealth;
  return Math.min(100,Math.max(0,loss??0)+ratio*(source==="weapon"?28:9)+overkill*45);
}
export function specimenQualityV112(integrity:number,part:AnatomyPartV112,analyzed:boolean,
  methodV281?:HuntRiteMethodV281,flayMethodV281?:HuntRiteMethodV281):number {
  const intact=Number.isFinite(integrity)?Math.max(0,Math.min(100,integrity)):0;
  const ceiling=Math.max(0,Math.min(100,100-(100-intact)*part.fragility-(part.requiresFlay&&flayMethodV281==='quick'?10:0)));
  const baseline=ceiling-(analyzed?0:12);
  // Extra care reduces avoidable handling loss. It never restores damage from
  // the fight or from a prior quick flay; later conservation preserves quality.
  const quality=methodV281==='quick'?baseline-16:methodV281==='careful'?Math.min(ceiling,baseline+8):baseline;
  return Math.round(Math.max(0,Math.min(100,quality)));
}
export function makeAnatomySpecimenV112(runId:string,corpseId:string,speciesId:string,action:string,integrity:number,analyzed:boolean,
  methodV281?:HuntRiteMethodV281,flayMethodV281?:HuntRiteMethodV281):FieldSpecimenV112|null {
  const part=anatomyPartV112(speciesId,action); if(!part)return null;
  const sourceId=runId+":"+corpseId,method=methodV281??defaultHuntRiteMethodV281(action);
  const technique=method?selectHuntRiteTechniqueV281(sourceId,action,method):null;
  return {id:sourceId+":"+part.partId,sourceId,speciesId,partId:part.partId,label:part.label,
    quality:specimenQualityV112(integrity,part,analyzed,method,flayMethodV281),massKg:part.massKg,volumeUnits:part.volumeUnits,stage:"raw",
    ...(method&&technique?{methodV281:method,techniqueV281:technique}:{}),
    ...(part.requiresFlay&&flayMethodV281?{flayMethodV281}:{}),
  };
}
export function anatomyBodyMassV112(_speciesId:string,width:number,height:number):number {
  return Math.round(Math.max(12,Math.min(300,width*height/60)));
}
export const ANATOMY_ACTION_LABELS_V112 = Object.freeze({
  "harvest-hide":"Prélever la peau","harvest-tissue":"Prélever le tissu","harvest-bone":"Prélever l'os secondaire",
  "harvest-skull":"Prélever le crâne et la colonne",
  "harvest-head":"Séparer la tête pour préparation ultérieure",
  "harvest-spine":"Prélever la colonne seule",
  "harvest-limb":"Prélever un avant-bras de trophée",
});
