import {LEGACY_ANATOMY_CATALOGUE_V112, HUMAN_SKULL_PREY_IDS_V270} from "./anatomyCatalogueDataV282.ts";
export {HUMAN_SKULL_PREY_IDS_V270} from "./anatomyCatalogueDataV282.ts";
/** Closed anatomy descriptions, not an inference from names or runtime skins.
 * Identity is sourced to the existing authored rosters. Selected small parts,
 * masses, resource accounting and these gestures are local gameplay adaptations,
 * not a universal Yautja custom. Equipment trophies keep their own receipts. */
export const ANATOMY_ADDED_PART_IDS_V282 = ['finger','ear','eye','tooth','hand','mandible','claw','horn','jaw','component'] as const;
export type AnatomyAddedPartIdV282 = typeof ANATOMY_ADDED_PART_IDS_V282[number];
export type AnatomyRegionIdV282 = 'head'|'face'|'neck'|'torso'|'spine'|'left-forearm'|'left-hand'|'left-finger'|'left-eye'|'left-ear'|'jaw'|'tooth'|'mandible'|'claw'|'horn'|'tail'|'core';
export type AnatomyFamilyV282 = 'human'|'synthetic'|'xenomorph'|'yautja'|'fauna';
export type AnatomyBodyPlanV282 = 'humanoid'|'quadruped'|'serpentine'|'arthropod'|'amphibian'|'winged'|'aquatic'|'mechanical';
export type AnatomyMaterialV282 = 'flesh'|'bone'|'keratin'|'exoskeleton'|'synthetic';
export interface AnatomyRegionV282 {id:AnatomyRegionIdV282;label:string;side:'left'|'central'|'selected'}
export interface AnatomyHarvestDefinitionV282 {
  label:string;massKg:number;volumeUnits:number;seconds:number;fragility:number;requiresFlay:false;
}
export interface AnatomyPartDescriptorV282 {
  anatomyId:string;partId:string;action:`harvest-${string}`;regionId:AnatomyRegionIdV282;slotId:string;
  shape:'small'|'elongated'|'head'|'heavy';material:AnatomyMaterialV282;
  /** Full physical footprint. Required roots must remain; children may be absent. */
  resourceIds:readonly string[];requiredResourceIds:readonly string[];
  /** Absent for an existing V112 definition, whose original measures stay authoritative. */
  harvest?:Readonly<AnatomyHarvestDefinitionV282>;
}
export interface AnatomyProfileV282 {
  id:string;label:string;family:AnatomyFamilyV282;bodyPlan:AnatomyBodyPlanV282;
  fluid:'red'|'green'|'acid'|'white'|'none'|'unknown';material:AnatomyMaterialV282;
  kind:'human'|'beast'|'yautja';regions:readonly AnatomyRegionV282[];
  speciesIds:readonly string[];parts:readonly AnatomyPartDescriptorV282[];
  references:readonly string[];adaptation:'gameplay-adaptation';
}
export interface AnatomyClaimV282 {
  version:1;anatomyId:string;regionId:AnatomyRegionIdV282;slotId:string;
  resourceIds:string[];excludedPartIds:string[];
}
export interface AnatomyClaimItemV282 {speciesId:string;partId:string;sourceId?:string;anatomyV282?:AnatomyClaimV282}

const regionLabels:Record<AnatomyRegionIdV282,string>={head:'Tête',face:'Face',neck:'Cou',torso:'Tronc',spine:'Colonne',
  'left-forearm':'Avant-bras gauche','left-hand':'Main gauche','left-finger':'Index gauche','left-eye':'Œil gauche','left-ear':'Oreille gauche',
  jaw:'Mâchoire sélectionnée',tooth:'Dent sélectionnée',mandible:'Mandibule inférieure gauche',claw:'Griffe sélectionnée',horn:'Corne sélectionnée',tail:'Queue',core:'Module central'};
type PartSeed = Omit<AnatomyPartDescriptorV282,'anatomyId'|'action'>;
const part=(partId:string,regionId:AnatomyRegionIdV282,slotId:string,shape:PartSeed['shape'],material:AnatomyMaterialV282,
  resourceIds:readonly string[]=[slotId],requiredResourceIds:readonly string[]=[slotId]):PartSeed=>({partId,regionId,slotId,shape,material,resourceIds,requiredResourceIds});
const take=(seed:PartSeed,label:string,massKg:number,volumeUnits:number,seconds:number,fragility=.8):PartSeed=>
  ({...seed,harvest:{label,massKg,volumeUnits,seconds,fragility,requiresFlay:false}});
const finger=()=>take(part('finger','left-finger','left-index','small','flesh'),'Index gauche',.025,.04,2.1,1.15);
const hand=()=>take(part('hand','left-hand','left-hand','heavy','flesh',['left-hand','left-index']),'Main gauche',.45,.65,3.3,.85);
const tooth=(label='Dent sélectionnée',material:AnatomyMaterialV282='bone')=>take(part('tooth','tooth','selected-tooth','small',material),label,.02,.025,1.9,.45);
const eye=()=>take(part('eye','left-eye','left-eye','small','flesh'),'Œil gauche',.025,.04,2.4,1.4);
const ear=()=>take(part('ear','left-ear','left-ear','small','flesh'),'Oreille gauche',.015,.035,2.1,1.1);
const jaw=(label='Mâchoire inférieure',material:AnatomyMaterialV282='bone')=>take(part('jaw','jaw','jaw-core','elongated',material,['jaw-core','selected-tooth']),label,.38,.55,3.4,.65);
const claw=(label='Griffe antérieure gauche',material:AnatomyMaterialV282='keratin')=>take(part('claw','claw','left-selected-claw','small',material),label,.07,.08,2.3,.5);
const horn=()=>take(part('horn','horn','left-horn-fragment','elongated','keratin'),'Éclat de corne gauche',.28,.45,3.2,.55);
const legacyFauna=[part('hide','torso','body-hide','heavy','flesh'),part('tissue','torso','selected-tissue','small','flesh'),part('bone','torso','secondary-bone','elongated','bone')];
const humanHeadResources=['head-core','left-eye','left-ear','jaw-core','selected-tooth'];
const humanParts:PartSeed[]=[
  part('skull','head','skull-and-spine','head','bone',[...humanHeadResources,'spine-core'],['head-core','spine-core']),
  part('head','head','head-core','head','flesh',humanHeadResources),part('spine','spine','spine-core','elongated','bone'),
  part('limb','left-forearm','left-forearm','elongated','flesh',['left-forearm','left-hand','left-index']),
  finger(),ear(),eye(),tooth(),hand(),jaw(),
];
const yautjaMandible=take(part('mandible','mandible','left-lower-mandible','elongated','bone',['left-lower-mandible','selected-tooth']),
  'Mandibule inférieure gauche yautja',.34,.5,3.7,.7);
const primaryReferences={human:'https://predator.illfonic.com/about/',
  yautja:'https://www.stanwinstonschool.com/blog/predator-movie-making-the-predator',
  xeno:'https://www.sideshow.com/blog/game-over-man-new-photos-of-the-alien-warrior-are-here/'};
function profile(id:string,label:string,family:AnatomyFamilyV282,bodyPlan:AnatomyBodyPlanV282,fluid:AnatomyProfileV282['fluid'],
  material:AnatomyMaterialV282,kind:AnatomyProfileV282['kind'],speciesIds:readonly string[],seeds:readonly PartSeed[],references:readonly string[]=[]):AnatomyProfileV282 {
  const parts=seeds.map(seed=>Object.freeze({...seed,anatomyId:id,action:`harvest-${seed.partId}` as const,
    resourceIds:Object.freeze([...seed.resourceIds].sort()),requiredResourceIds:Object.freeze([...seed.requiredResourceIds].sort()),
    ...(seed.harvest?{harvest:Object.freeze({...seed.harvest})}:{})}));
  const ids=new Set<AnatomyRegionIdV282>(['torso',...parts.map(p=>p.regionId)]);
  const regions=[...ids].map(regionId=>Object.freeze({id:regionId,label:regionLabels[regionId],
    side:regionId.startsWith('left-')?'left' as const:['claw','horn','tooth','mandible'].includes(regionId)?'selected' as const:'central' as const}));
  return Object.freeze({id,label,family,bodyPlan,fluid,material,kind,speciesIds:Object.freeze([...speciesIds]),parts:Object.freeze(parts),regions:Object.freeze(regions),
    references:Object.freeze(['app/game/enemyRosterV7.ts','app/game/ecologyV8.ts',...references]),adaptation:'gameplay-adaptation' as const});
}
const synthPart=(label:string,region:AnatomyRegionIdV282,slot:string)=>take(part('component',region,slot,'small','synthetic'),label,.28,.35,3.1,.5);
const syntheticHumanoidParts:PartSeed[]=[
  take(part('head','head','head-chassis','head','synthetic',['head-chassis','left-optic-module']),'Tête synthétique avec connexions',3.6,4.2,3.8,.5),
  take(part('hand','left-hand','left-hand-chassis','heavy','synthetic',['left-hand-chassis','left-index-actuator']),'Main mécanique gauche',.55,.65,3.2,.5),
  take(part('finger','left-finger','left-index-actuator','small','synthetic'),'Index mécanique gauche',.05,.05,2,.45),
  take(part('eye','left-eye','left-optic-module','small','synthetic'),'Optique gauche',.04,.05,2.4,.8),
  synthPart('Coupleur secondaire du tronc','torso','secondary-torso-coupler'),
];
const xenoHead=take(part('head','head','xeno-head-shell','head','exoskeleton',['xeno-head-shell','jaw-core','selected-tooth']),
  'Tête à dôme de xénomorphe',4.2,5.6,4.1,.65);
export const ANATOMY_PROFILES_V282:readonly AnatomyProfileV282[]=Object.freeze([
  profile('human-combatant','Humain combattant','human','humanoid','red','flesh','human',HUMAN_SKULL_PREY_IDS_V270,humanParts,[primaryReferences.human]),
  profile('synthetic-humanoid','Synthétique humanoïde','synthetic','humanoid','white','synthetic','human',
    ['weyland-synth','cinder-12--ash-recovery-synth','naraka-delta--drowned-synth','pelagos-m--salvage-synth','common--weyland-security-synth'],
    syntheticHumanoidParts),
  profile('synthetic-assimilated','Synthétique assimilé','synthetic','humanoid','unknown','synthetic','human',['mycora-v--assimilated-synth'],
    [...syntheticHumanoidParts.filter(p=>p.partId!=='component'),synthPart('Coupleur bioélectronique secondaire','torso','secondary-bio-coupler')]),
  profile('machine-automaton','Automate de sanctuaire','synthetic','mechanical','none','synthetic','human',
    ['ancient-guardian','nivalis-k--rime-automaton'],[synthPart('Coupleur de maintenance','core','maintenance-coupler')]),
  profile('machine-drone','Drone mécanique','synthetic','mechanical','none','synthetic','human',
    ['oseris-iv--jungle-smuggler-drone','serekh-9--excavation-drone','acheron-sigma--sentinel-drone'],[synthPart('Relais secondaire de drone','core','secondary-drone-relay')]),
  profile('machine-exosuit','Exosquelette minier autonome','synthetic','mechanical','none','synthetic','human',
    ['nivalis-k--mining-exosuit'],[synthPart('Raccord de vérin secondaire','torso','secondary-piston-connector')]),
  profile('xenomorph','Xénomorphe','xenomorph','humanoid','acid','exoskeleton','beast',
    ['xeno-drone','xeno-praetorian','oseris-iv--jungle-xeno-scout','nivalis-k--frost-xeno','cinder-12--scorch-xeno','naraka-delta--swamp-xeno-spitter',
      'pelagos-m--swimmer-xeno','mycora-v--fungal-xeno','acheron-sigma--temple-xeno','common--wandering-xeno-drone'],
    [part('bone','tail','legacy-secondary-exoskeleton','elongated','exoskeleton'),xenoHead,jaw('Mâchoire interne de xénomorphe','exoskeleton'),
      tooth('Dent de mâchoire interne','exoskeleton'),claw('Griffe antérieure de xénomorphe','exoskeleton')],[primaryReferences.xeno]),
  profile('yautja-adversary','Yautja adversaire répertorié','yautja','humanoid','green','flesh','yautja',
    ['bad-blood-duelist','bad-blood-plasma-gunner','bad-blood-netmaster','bad-blood-cloaked-stalker','bad-blood-trophy-butcher',
      'cinder-12--bad-blood-duelist','cinder-12--bad-blood-plasma-gunner','cinder-12--bad-blood-netmaster','cinder-12--bad-blood-cloaked-stalker',
      'cinder-12--bad-blood-trophy-butcher','cinder-12--bad-blood-initiate','cinder-12--bad-blood-trapper','acheron-sigma--relic-thief-bad-blood',
      'acheron-sigma--clan-deserter','acheron-sigma--trophy-seeker','common--bad-blood-scout'],
    [take(part('head','head','head-core','head','flesh',['head-core','left-lower-mandible','selected-tooth']), 'Tête yautja brute',6.4,6,4.2,.7),
      yautjaMandible,tooth('Défense de mandibule'),hand(),finger()],[primaryReferences.yautja]),
  profile('fauna-fanged-quadruped','Quadrupède à crocs','fauna','quadruped','unknown','flesh','beast',
    ['hell-hound-stalker','cinder-12--hell-hound-stalker','oseris-iv--mist-pouncer','naraka-delta--reed-cat','serekh-9--dust-jackal','nivalis-k--snow-prowler'],
    [...legacyFauna,tooth('Croc sélectionné'),jaw('Segment mandibulaire inférieur'),claw()]),
  profile('fauna-horned','Faune cornue','fauna','quadruped','unknown','flesh','beast',
    ['nivalis-k--glacier-ram','cinder-12--basalt-ram','serekh-9--salt-ram'],[...legacyFauna,horn()]),
  profile('fauna-grazer','Brouteur extraterrestre','fauna','quadruped','unknown','flesh','beast',
    ['razorback-grazer','nivalis-k--razorback-grazer','oseris-iv--vineback-grazer'],legacyFauna),
  profile('fauna-heavy','Faune massive répertoriée','fauna','quadruped','unknown','flesh','beast',
    ['bonecrest-ravager','amber-mire-lurker','naraka-delta--bog-stalker'],legacyFauna),
  profile('fauna-reptile','Reptile extraterrestre','fauna','quadruped','unknown','flesh','beast',
    ['oseris-iv--mirror-chameleon','naraka-delta--iron-croc','serekh-9--quill-lizard'],[...legacyFauna,tooth('Dent de reptile')]),
  profile('fauna-amphibian','Amphibien extraterrestre','fauna','amphibian','unknown','flesh','beast',
    ['oseris-iv--needle-frog','naraka-delta--lantern-toad','naraka-delta--fen-leaper'],[...legacyFauna,eye()]),
  profile('fauna-serpentine','Faune serpentiforme','fauna','serpentine','unknown','flesh','beast',
    ['pelagos-m--storm-eel','naraka-delta--sludge-eel'],legacyFauna),
  profile('fauna-winged','Faune ailée à membranes','fauna','winged','unknown','flesh','beast',
    ['canopy-razorwing','oseris-iv--canopy-razorwing','cinder-12--smoke-wyvern'],[...legacyFauna,claw('Griffe alaire sélectionnée')]),
  profile('fauna-arthropod','Arthropode à carapace','fauna','arthropod','unknown','exoskeleton','beast',
    ['serekh-9--armored-scarab','cinder-12--slag-beetle'],[take(part('mandible','mandible','left-mandible','small','exoskeleton'),'Mandibule gauche de carapace',.09,.12,2.8,.65)]),
  profile('fauna-primate','Primate extraterrestre','fauna','humanoid','unknown','flesh','beast',
    ['oseris-iv--thunder-macaque'],[...legacyFauna,hand(),finger(),tooth('Canine sélectionnée')]),
  profile('fauna-aquatic-predator','Prédateur aquatique','fauna','aquatic','unknown','flesh','beast',
    ['pelagos-m--razor-shark'],[...legacyFauna,tooth('Dent de requin sélectionnée'),jaw('Segment mandibulaire de requin')]),
  profile('fauna-manta','Faune planeuse à membrane','fauna','aquatic','unknown','flesh','beast',
    ['pelagos-m--hunter-manta','nivalis-k--frost-manta'],[...legacyFauna,eye()]),
  profile('fauna-mycotic','Faune mycélienne','fauna','quadruped','unknown','flesh','beast',['mycora-v--spore-hound'],legacyFauna),
  profile('fauna-moth','Faune ailée à poudre','fauna','winged','unknown','exoskeleton','beast',['mycora-v--glow-moth'],legacyFauna),
  profile('fauna-strider','Faune échassière','fauna','winged','unknown','flesh','beast',['serekh-9--dune-strider'],legacyFauna),
  // Existing Isles secondary parts keep their prior definitions and stock.
  profile('earth-mammal','Mammifère terrestre répertorié','fauna','quadruped','red','flesh','beast',
    ['isles:sanglier','isles:jaguar','isles:puma','isles:panthere','isles:lion','isles:guepard','isles:fauve-du-zoo','isles:loup','isles:loup-arctique',
      'isles:coyote','isles:hyene','isles:chien','isles:chien-errant','isles:chien-de-garde','isles:ours-brun','isles:ours-polaire','isles:cerf','isles:cerf-des-landes',
      'isles:elan','isles:antilope','isles:mouflon','isles:buffle','isles:rhinoceros','isles:chevre','isles:chevre-sauvage','isles:mouton','isles:cheval-sauvage','isles:renard'],legacyFauna,['app/game/systems/anatomyHarvestV112.ts']),
  profile('earth-reptile','Reptile terrestre répertorié','fauna','quadruped','red','flesh','beast',
    ['isles:crocodile','isles:crocodile-marin','isles:alligator'],legacyFauna),
  profile('earth-serpent','Serpent terrestre répertorié','fauna','serpentine','red','flesh','beast',
    ['isles:anaconda','isles:python','isles:serpent-a-sonnette','isles:vipere'],legacyFauna),
  profile('earth-aquatic','Faune aquatique terrestre répertoriée','fauna','aquatic','red','flesh','beast',
    ['isles:requin','isles:raie','isles:barracuda','isles:morse','isles:phoque'],legacyFauna),
]);
const bySpecies:Readonly<Record<string,AnatomyProfileV282>>=Object.freeze(Object.fromEntries(ANATOMY_PROFILES_V282.flatMap(p=>p.speciesIds.map(id=>[id,
  Object.freeze({...p,parts:Object.freeze(p.parts.filter(part=>part.harvest||LEGACY_ANATOMY_CATALOGUE_V112[id]?.some(old=>old.partId===part.partId)).map(part=>
    id==='xeno-praetorian'&&part.partId==='bone'?Object.freeze({...part,regionId:'torso' as const,slotId:'thoracic-spur',resourceIds:Object.freeze(['thoracic-spur']),requiredResourceIds:Object.freeze(['thoracic-spur'])}):part))})]))));
export function anatomyProfileForSpeciesV282(speciesId:string):AnatomyProfileV282|null {
  return Object.prototype.hasOwnProperty.call(bySpecies,speciesId)?bySpecies[speciesId]:null;
}
export function anatomyPartDescriptorV282(speciesId:string,partId:string):AnatomyPartDescriptorV282|null {
  return anatomyProfileForSpeciesV282(speciesId)?.parts.find(part=>part.partId===partId)??null;
}
export function anatomyRegionForPartV282(speciesId:string,partId:string):AnatomyRegionV282|null {
  const profile=anatomyProfileForSpeciesV282(speciesId),part=anatomyPartDescriptorV282(speciesId,partId);
  return profile?.regions.find(region=>region.id===part?.regionId)??null;
}
const descendants=(profile:AnatomyProfileV282,part:AnatomyPartDescriptorV282)=>profile.parts.filter(other=>other.partId!==part.partId&&
  other.resourceIds.every(id=>part.resourceIds.includes(id))&&!other.resourceIds.some(id=>part.requiredResourceIds.includes(id)));
/** Reads the one existing resource ledger; callers select items of this corpse.
 * A parent can follow children, retaining their holes, but cannot regrow roots. */
export function anatomyFootprintV282(speciesId:string,partId:string,previous:readonly AnatomyClaimItemV282[]=[]):AnatomyClaimV282|null {
  const profile=anatomyProfileForSpeciesV282(speciesId),part=anatomyPartDescriptorV282(speciesId,partId);if(!profile||!part)return null;
  const used=new Set(previous.flatMap(item=>item.anatomyV282?.resourceIds??anatomyPartDescriptorV282(item.speciesId,item.partId)?.resourceIds??[]));
  if(part.requiredResourceIds.some(id=>used.has(id)))return null;
  return {version:1,anatomyId:profile.id,regionId:part.regionId,slotId:part.slotId,
    resourceIds:part.resourceIds.filter(id=>!used.has(id)),
    excludedPartIds:descendants(profile,part).filter(child=>child.requiredResourceIds.some(id=>used.has(id))).map(p=>p.partId).sort()};
}
const stringArray=(value:unknown):value is string[]=>Array.isArray(value)&&value.length<=32&&value.every(id=>typeof id==='string')&&new Set(value).size===value.length;
export function normalizeAnatomyClaimV282(speciesId:string,partId:string,raw:unknown):AnatomyClaimV282|null {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const v=raw as Record<string,unknown>,profile=anatomyProfileForSpeciesV282(speciesId),part=anatomyPartDescriptorV282(speciesId,partId);
  if(!profile||!part||v.version!==1||v.anatomyId!==profile.id||v.regionId!==part.regionId||v.slotId!==part.slotId||
    !stringArray(v.resourceIds)||!stringArray(v.excludedPartIds)||Object.keys(v).some(k=>!['version','anatomyId','regionId','slotId','resourceIds','excludedPartIds'].includes(k)))return null;
  const allowed=descendants(profile,part);
  if(v.excludedPartIds.some(id=>!allowed.some(p=>p.partId===id)))return null;
  const expected=anatomyFootprintV282(speciesId,partId,v.excludedPartIds.map(id=>({speciesId,partId:id})));
  if(!expected||JSON.stringify([...v.resourceIds].sort())!==JSON.stringify(expected.resourceIds)||
    JSON.stringify([...v.excludedPartIds].sort())!==JSON.stringify(expected.excludedPartIds))return null;
  return expected;
}
/** Source compatibility is checked by the owner; once related, even a legacy
 * item without optional metadata occupies its whole historical footprint. */
export function anatomyItemsConflictV282(first:AnatomyClaimItemV282,second:AnatomyClaimItemV282):boolean {
  if(first.speciesId!==second.speciesId)return !!first.anatomyV282||!!second.anatomyV282;
  const a=first.anatomyV282?.resourceIds??anatomyPartDescriptorV282(first.speciesId,first.partId)?.resourceIds;
  const b=second.anatomyV282?.resourceIds??anatomyPartDescriptorV282(second.speciesId,second.partId)?.resourceIds;
  return a&&b?a.some(id=>b.includes(id)):first.partId===second.partId||first.partId==='skull'&&['head','spine'].includes(second.partId)||second.partId==='skull'&&['head','spine'].includes(first.partId);
}
/** Deduct maximal absent sub-parts once (jaw already contains its tooth). */
export function anatomyPartialMeasuresV282(speciesId:string,partId:string,base:{massKg:number;volumeUnits:number},claim?:AnatomyClaimV282):{massKg:number;volumeUnits:number} {
  const profile=anatomyProfileForSpeciesV282(speciesId);if(!claim||!profile||claim.excludedPartIds.length===0)return {massKg:base.massKg,volumeUnits:base.volumeUnits};
  const missing=profile.parts.filter(p=>claim.excludedPartIds.includes(p.partId)&&p.harvest);
  const top=missing.filter(p=>!missing.some(other=>other!==p&&p.resourceIds.every(id=>other.resourceIds.includes(id))));
  const round=(n:number)=>Math.round(Math.max(.01,n)*10000)/10000;
  return {massKg:round(base.massKg-top.reduce((sum,p)=>sum+p.harvest!.massKg,0)),
    volumeUnits:round(base.volumeUnits-top.reduce((sum,p)=>sum+p.harvest!.volumeUnits,0))};
}
