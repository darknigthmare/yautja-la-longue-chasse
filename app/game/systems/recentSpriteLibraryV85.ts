import source from '../data/recentSpriteLibraryV85.json';
import driveLatest from '../data/driveLatestSpritesV85.json';
import badlandsLatest from '../data/badlandsLatestSpritesV85.json';
import approvedHunters from '../data/recentApprovedHuntersV85.json';
import driveGarrisons from '../data/driveGarrisonsV86.json';
import driveCompletion from '../data/driveCompletionSpritesV87.json';
import driveArchiveAudit from '../data/driveArchiveAuditSpritesV87.json';
import driveNewDeposits from '../data/driveNewDepositsSpritesV87.json';
import driveHistoricalRecoveryV88 from '../data/driveNewDepositsSpritesV88.json';
import driveReferenceRecoveryV89 from '../data/driveNewDepositsSpritesV89.json';
import enforcerProductionV611 from '../data/enforcerProductionV611.json';
import enforcerProductionV612 from '../data/enforcerProductionV612.json';
import enforcerProductionV613 from '../data/enforcerProductionV613.json';
import enforcerProductionV614 from '../data/enforcerProductionV614.json';
import npcProductionV615 from '../data/npcProductionV615.json';
import enforcerAlternativesV107 from '../data/enforcerAlternativesV107.json';
import npcMetadata from '../data/recentNpcSourceMetadataV85.json';
import archiveRecovery20261204 from '../data/archiveRecoveredSprites20261204.json';
import trophyRecovery20261204 from '../data/archiveRecoveredTrophySources20261204.json';
import pitReferenceRecovery20261204 from '../data/archiveRecoveredPitReferences20261204.json';
import customisationGitPr257 from '../data/archiveRecoveredCustomisationPr257.json';
import customisationGitPr257Lot09 from '../data/archiveRecoveredCustomisationPr257Lot09.json';
import customisationGitPr257Lot10 from '../data/archiveRecoveredCustomisationPr257Lot10.json';
import xenoRecoveredStates20261204 from '../data/buriedCradleRecoveredStates20261204.json';
import badlandsRecovery20261204 from '../data/badlandsSourceRecovery20261204.json';
import badlandsNativeV15Sources20261204 from '../data/badlandsNativeV15Sources20261204.json';
import rtsV238Sources20261204 from '../data/rtsV238SourceRecovery20261204.json';
import badlandsLightingStudies20261204 from '../data/badlandsLightingStudies20261204.json';
import badlandsScreenAssets20261209 from '../data/badlandsScreenAssets20261209.json';
import badlandsExpansionAssets20261209 from '../data/badlandsExpansionAssets20261209.json';
import badlandsContinuationAssets20261209 from '../data/badlandsContinuationAssets20261209.json';
import amengiSprites20261209 from '../data/amengiSprites20261209.json';
import homeworldV241Sources20261204 from '../data/homeworldV241SourceRecovery20261204.json';
import homeworldMmkSources20261204 from '../data/homeworldMmkSourceAccessRecovery20261204.json';
import homeworldV236Sources20261204 from '../data/homeworldV236SourceRecovery20261204.json';
import customisationGitPr257Lot12 from '../data/archiveRecoveredCustomisationPr257Lot12.json';
import rtsV239V241Sources20261205 from '../data/rtsV239V241SourceRecovery20261205.json';
import predator2018Sources20261205 from '../data/predator2018SourceRecovery20261205.json';
import kokUrsaPortraitSources20261205 from '../data/kokUrsaPortraitRecovery20261205.json';
import predator2HarriganPortraitSources20261205 from '../data/predator2HarriganPortraitRecovery20261205.json';
import rtsV242Sources20261205 from '../data/rtsV242SourceRecovery20261205.json';
import customisationGitPr257Lot13 from '../data/archiveRecoveredCustomisationPr257Lot13.json';
import phgV182ArchiveSources20261205 from '../data/phgV182ArchiveRecovery20261205.json';

export type RecentSpriteKindV85='npc'|'fauna'|'flora'|'synthetic'|'texture'|'ship'|'equipment'|'reference'|'decor';
export interface RecentSpriteReferenceV85 {
 readonly id:string;readonly label:string;readonly src:string;readonly sourcePath:string;
 readonly sha256:string;readonly width:number;readonly height:number;
 readonly publicationUrl?:string;readonly publicationLabel?:string;
}
export interface RecentSpriteSourceV85 {
 readonly id:string;readonly identityId:string;readonly label:string;readonly packId:string;readonly packLabel:string;
 readonly version:string;readonly priority:number;readonly preferredVersion:boolean;readonly kind:RecentSpriteKindV85;
 readonly groupId:string;readonly groupLabel:string;readonly role:string;readonly roleLabel:string;readonly lifeStage:string;
 readonly regionId:string;readonly morphotypeId:string;readonly masked:string;readonly src:string;
 readonly width:number;readonly height:number;readonly bytes:number;readonly sha256:string;readonly sourceArchive:string;
 readonly insideArchive:string|null;readonly sourcePath:string;readonly sourceStatus:string;readonly producerStatus:string;
 readonly pose:string;readonly motionStatus:'single-pose-static';readonly canonicalFidelity:'not-certified-1-to-1';readonly sourceNote:string;
 readonly supersedesIdentityId:string;readonly supersededByIdentityId:string;
 readonly canonicalSubject?:string|null;readonly canonicalState?:string|null;readonly fullBody?:boolean|null;
 readonly bodyComposition?:'single-individual'|'rider-and-mount'|'reference-image';
 readonly sourceLimits?:readonly string[];
 readonly nativeNature?:string;
 readonly selectionPolicy?:'latest-selected-only'|'exact-current-selection-from-producer-manifest'|'historical-draft-review-only'|'provisional-gameplay-art';
 readonly runtimeUse?:'source-library-review'|'post-boss-scenery'|'base-game-provisional-art';
 readonly sourceDelivery?:{readonly kind:'git-commit'|'published-git-baseline';readonly repository:string;readonly commit:string;readonly pullRequest:number;readonly url:string};
 // Earlier Badlands imports retain URL-only references. New deliveries can
 // also expose a local native copy with dimensions and source provenance.
 readonly sourceReferences?:readonly (string|RecentSpriteReferenceV85)[];
 readonly sourceReferenceBasis?:string;
 readonly archiveSelectionReason?:string;
 readonly archiveSelectionCommit?:string;
}
/** Original imported pixels and their historical versions. This registry never
 * starts a pack script, grants a reward, swaps a costume or synthesizes frames. */
export interface DriveLatestSpriteEntryV85 {
 readonly id:string;readonly label:string;readonly src:string;readonly width:number;readonly height:number;readonly sha256:string;readonly bytes:number;
 readonly kind:RecentSpriteKindV85;readonly groupId:string;readonly groupLabel?:string;readonly role?:string;
 readonly sourceArchive:string;readonly sourcePath:string;readonly sourceStatus:string;readonly producerStatus?:string;
 readonly sourceNote?:string;readonly preferredVersion?:boolean;
 readonly identityId?:string;readonly packId?:string;readonly packLabel?:string;readonly version?:string;readonly priority?:number;
 readonly pose?:string;readonly supersedesIdentityId?:string;readonly supersededByIdentityId?:string;
 readonly canonicalSubject?:string|null;readonly canonicalState?:string|null;readonly fullBody?:boolean|null;
}
const normalizeDriveEntryV85=(asset:DriveLatestSpriteEntryV85):RecentSpriteSourceV85=>({
 ...asset,identityId:asset.identityId??asset.id,packId:asset.packId??'drive-latest',packLabel:asset.packLabel??'Derniers fichiers Drive · 7 octobre',version:asset.version??'2026-10-07',priority:asset.priority??85,
 preferredVersion:!/reject|attempt|provis|pending|essai|brouillon/i.test(`${asset.sourceStatus} ${asset.producerStatus??''}`)&&(asset.preferredVersion??true),
 groupLabel:asset.groupLabel??asset.groupId,role:asset.role??'',roleLabel:asset.role??'',lifeStage:'',regionId:'',morphotypeId:'',masked:'',insideArchive:null,
 producerStatus:asset.producerStatus??'',pose:asset.pose??'Source native statique',motionStatus:'single-pose-static',canonicalFidelity:'not-certified-1-to-1',
 sourceNote:asset.sourceNote??'Fichier fourni récent ; statut de la source conservé et fidélité 1:1 non certifiée.',supersedesIdentityId:asset.supersedesIdentityId??'',supersededByIdentityId:asset.supersededByIdentityId??'',
});
const driveEntriesV85=(driveLatest.assets as readonly DriveLatestSpriteEntryV85[]).map(normalizeDriveEntryV85);
const badlandsEntriesV85=(badlandsLatest.assets as readonly DriveLatestSpriteEntryV85[]).map(normalizeDriveEntryV85);
const approvedHunterEntriesV85=(approvedHunters.assets as readonly DriveLatestSpriteEntryV85[]).map(normalizeDriveEntryV85);
// Complete original records carry documented role, age and morphology fields.
// Do not normalize these away like an unstructured individual Drive image.
const garrisonEntriesV86=driveGarrisons.assets as readonly RecentSpriteSourceV85[];
const completionEntriesV87=driveCompletion.assets as readonly RecentSpriteSourceV85[];
const archiveAuditEntriesV87=driveArchiveAudit.assets as readonly RecentSpriteSourceV85[];
const newDepositsEntriesV87=driveNewDeposits.assets as readonly RecentSpriteSourceV85[];
const historicalRecoveryEntriesV88=driveHistoricalRecoveryV88.assets as readonly RecentSpriteSourceV85[];
const referenceRecoveryEntriesV89=driveReferenceRecoveryV89.assets as readonly RecentSpriteSourceV85[];
const enforcerEntriesV611=enforcerProductionV611.assets as readonly RecentSpriteSourceV85[];
const enforcerEntriesV612=enforcerProductionV612.assets as readonly RecentSpriteSourceV85[];
const enforcerEntriesV613=enforcerProductionV613.assets as readonly RecentSpriteSourceV85[];
const enforcerEntriesV614=enforcerProductionV614.assets as readonly RecentSpriteSourceV85[];
const npcEntriesV615=npcProductionV615.assets as readonly RecentSpriteSourceV85[];
const enforcerAlternativeEntriesV107=enforcerAlternativesV107.assets as readonly RecentSpriteSourceV85[];
// Latest selected originals are available for review. Their equipment/decor/reference
// kinds keep them outside the NPC body consumers and do not imply a fitted rig.
// Add later deliveries through their own manifests so each historical receipt
// keeps its source commit, selection and review status.
const archiveRecoveryEntries20261204=[
 ...archiveRecovery20261204.assets,
 ...trophyRecovery20261204.assets,
 ...pitReferenceRecovery20261204.assets,
 ...customisationGitPr257.assets,
 ...customisationGitPr257Lot09.assets,
 ...xenoRecoveredStates20261204.assets,
 ...badlandsRecovery20261204.assets,
 ...badlandsNativeV15Sources20261204.assets,
 ...rtsV238Sources20261204.assets,
 ...badlandsLightingStudies20261204.assets,
 // New final-screen adaptations remain provisional native review sources.
 // Native gameplay bindings are explicit consumers, separate from artistic review.
 ...badlandsScreenAssets20261209.assets,
 ...badlandsExpansionAssets20261209.assets,
 ...badlandsContinuationAssets20261209.assets,
 ...amengiSprites20261209.assets,
 ...customisationGitPr257Lot10.assets,
 ...homeworldV241Sources20261204.assets,
 ...homeworldMmkSources20261204.assets,
 ...homeworldV236Sources20261204.assets,
 ...customisationGitPr257Lot12.assets,
 ...rtsV239V241Sources20261205.assets,
 ...predator2018Sources20261205.assets,
 ...kokUrsaPortraitSources20261205.assets,
 ...predator2HarriganPortraitSources20261205.assets,
 ...rtsV242Sources20261205.assets,
 ...customisationGitPr257Lot13.assets,
 // V182 is an older draft, exposed only when the user requests provisional
 // sources. Its false preference flags keep the current selection unchanged.
 ...phgV182ArchiveSources20261205.assets,
] as readonly RecentSpriteSourceV85[];
// Current producer decisions apply to the live selection only. Historical
// manifests, source pixels and identities keep their original delivery records.
const archivedCustomisationSelections20261205=new Map(customisationGitPr257Lot12.existingRecordsToArchive.map(record=>[record.id,record]));
const supersededBadlandsV85=new Map<string,string>();
for(const asset of [...badlandsEntriesV85,...completionEntriesV87])if(asset.supersedesIdentityId)supersededBadlandsV85.set(asset.supersedesIdentityId,asset.identityId);
for(const note of [...badlandsLatest.sourceCorrectionNotes,...driveCompletion.sourceCorrectionNotes] as readonly {id:number;fields?:{superseded_by_asset_id?:number;morphology_corrected_by_asset_id?:number}}[]){
 const replacement=note.fields?.superseded_by_asset_id??note.fields?.morphology_corrected_by_asset_id;
 if(replacement)supersededBadlandsV85.set('badlands-'+note.id,'badlands-'+replacement);
}
/** Corrections change only reference preference. Superseded files retain their
 * source ID, pixels and catalogue entry, without a body or animation override. */
export const RECENT_SPRITE_ASSETS_V85:readonly RecentSpriteSourceV85[]=[...archiveRecoveryEntries20261204,...source.assets as readonly RecentSpriteSourceV85[],...driveEntriesV85,...badlandsEntriesV85,...approvedHunterEntriesV85,...garrisonEntriesV86,...completionEntriesV87,...archiveAuditEntriesV87,...newDepositsEntriesV87,...historicalRecoveryEntriesV88,...referenceRecoveryEntriesV89,...enforcerEntriesV611,...enforcerEntriesV612,...enforcerEntriesV613,...enforcerEntriesV614,...npcEntriesV615,...enforcerAlternativeEntriesV107].map(asset=>{
 const archived=archivedCustomisationSelections20261205.get(asset.id);
 if(archived)return{...asset,preferredVersion:false,archiveSelectionReason:archived.reason,archiveSelectionCommit:archived.sourceCommit};
 const replacement=supersededBadlandsV85.get(asset.identityId);return replacement?{...asset,preferredVersion:false,supersededByIdentityId:replacement}:asset;
});
export const RECENT_SPRITE_LIBRARY_V85={...source,assets:RECENT_SPRITE_ASSETS_V85,
 nativeArchiveCustomisationFiles20261204:archiveRecovery20261204.summary.customisationSelected,
 nativeArchiveHomeworldFiles20261204:archiveRecovery20261204.summary.homeworldSelected,
 nativeArchiveTrophyGalleryFiles20261204:trophyRecovery20261204.summary.selectedPngs,
 nativeArchivePitReferenceFiles20261204:pitReferenceRecovery20261204.summary.selectedPngs,
 nativeCustomisationPr257Sources:customisationGitPr257.summary.selectedPngs,
 nativeCustomisationPr257Lot09Sources:customisationGitPr257Lot09.summary.selectedPngs,
 nativeCustomisationPr257Lot10Sources:customisationGitPr257Lot10.summary.selectedPngs,
 nativeCustomisationPr257Lot10BodyViews:customisationGitPr257Lot10.summary.bodyViewSources,
 nativeCustomisationPr257Lot10EquipmentSources:customisationGitPr257Lot10.summary.equipmentSources,
 nativeCustomisationPr257Lot12Sources:customisationGitPr257Lot12.summary.selectedPngs,
 archivedCustomisationSources20261205:customisationGitPr257Lot12.summary.existingSelectionsNowArchived,
 rtsV239V241Recovery20261205:rtsV239V241Sources20261205.summary,
 rtsV242Recovery20261205:rtsV242Sources20261205.summary,
 nativeCustomisationPr257Lot13Sources:customisationGitPr257Lot13.summary.selectedPngs,
 nativePredator2018ReconstructedSources20261205:predator2018Sources20261205.assets.length,
 nativeKokUrsaPortraitSources20261205:kokUrsaPortraitSources20261205.assets.length,
 nativePredator2HarriganPortraitSources20261205:predator2HarriganPortraitSources20261205.assets.length,
 phgV182ArchiveRecovery20261205:phgV182ArchiveSources20261205.summary,
 nativeXenoReconstructedStates20261204:xenoRecoveredStates20261204.summary.selectedPngs,
 nativeBadlandsReconstructedSources20261204:badlandsRecovery20261204.summary.selectedPngs,
 nativeBadlandsV15Sources20261204:badlandsNativeV15Sources20261204.summary.selectedPngs,
 nativeRtsV238Sources20261204:rtsV238Sources20261204.summary.originalSources,
 nativeRtsV238RuntimeImages20261204:rtsV238Sources20261204.summary.runtimeImages,
 nativeBadlandsLightingStudies20261204:badlandsLightingStudies20261204.summary.selectedPngs,
 nativeBadlandsScreenAssets20261209:badlandsScreenAssets20261209.summary,
 nativeBadlandsExpansionAssets20261209:badlandsExpansionAssets20261209.summary,
 nativeBadlandsContinuationAssets20261209:badlandsContinuationAssets20261209.summary,
 nativeAmengiSprites20261209:amengiSprites20261209.summary,
 nativeHomeworldV241Sources20261204:homeworldV241Sources20261204.summary.selectedImages,
 nativeHomeworldV241Webps20261204:homeworldV241Sources20261204.summary.selectedWebps,
 nativeHomeworldV241Pngs20261204:homeworldV241Sources20261204.summary.selectedPngs,
 nativeHomeworldV241ComponentSheets20261204:homeworldV241Sources20261204.summary.componentSheets,
 nativeHomeworldV241Compositions20261204:homeworldV241Sources20261204.summary.compositionReferences,
 nativeHomeworldMmkSources20261204:homeworldMmkSources20261204.summary.selectedPngs,
 nativeHomeworldMmkMarketSources20261204:homeworldMmkSources20261204.summary.marketSources,
 nativeHomeworldMmkMountSources20261204:homeworldMmkSources20261204.summary.mountSources,
 nativeHomeworldMmkKennelSources20261204:homeworldMmkSources20261204.summary.kennelSources,
 nativeHomeworldV236Originals20261204:homeworldV236Sources20261204.summary.originalSources,
 nativeHomeworldV236Derivatives20261204:homeworldV236Sources20261204.summary.runtimeImages,
 nativeHomeworldV236Objects20261204:homeworldV236Sources20261204.summary.distinctObjects,
 nativeGarrisonFilesV86:driveGarrisons.summary.nativePngFiles,
 nativeRecoveredFilesV87:driveCompletion.summary.newDistinctPngFiles+driveArchiveAudit.summary.newDistinctPngFiles+driveNewDeposits.summary.newDistinctPngFiles,
 nativeRecoveredFilesV88:driveHistoricalRecoveryV88.summary.newDistinctPngFiles,
 nativeReferenceFilesV89:driveReferenceRecoveryV89.summary.newReferencePngFiles,
 nativeEnforcerFilesV611:enforcerProductionV611.summary.nativePngFiles,
 nativeEnforcerFilesV612:enforcerProductionV612.summary.nativePngFiles,
 nativeEnforcerFilesV613:enforcerProductionV613.summary.nativePngFiles,
 nativeEnforcerFilesV614:enforcerProductionV614.summary.nativePngFiles,
 nativeNpcFilesV615:npcProductionV615.summary.nativePngFiles,
 nativeEnforcerAlternativeFilesV107:enforcerAlternativesV107.summary.nativePngFiles,
 uniqueReferencedHashes:new Set(RECENT_SPRITE_ASSETS_V85.map(asset=>asset.sha256)).size,
 packs:[...archiveRecovery20261204.packs,...trophyRecovery20261204.packs,...pitReferenceRecovery20261204.packs,...customisationGitPr257.packs,...customisationGitPr257Lot09.packs,...xenoRecoveredStates20261204.packs,...badlandsRecovery20261204.packs,...badlandsNativeV15Sources20261204.packs,...rtsV238Sources20261204.packs,...badlandsLightingStudies20261204.packs,...badlandsScreenAssets20261209.packs,...badlandsExpansionAssets20261209.packs,...badlandsContinuationAssets20261209.packs,...amengiSprites20261209.packs,...customisationGitPr257Lot10.packs,...homeworldV241Sources20261204.packs,...homeworldMmkSources20261204.packs,...homeworldV236Sources20261204.packs,...customisationGitPr257Lot12.packs,...rtsV239V241Sources20261205.packs,...predator2018Sources20261205.packs,...kokUrsaPortraitSources20261205.packs,...predator2HarriganPortraitSources20261205.packs,...rtsV242Sources20261205.packs,...customisationGitPr257Lot13.packs,...phgV182ArchiveSources20261205.packs,...source.packs,{id:'drive-latest',label:'Derniers fichiers Drive · 7 octobre',version:'2026-10-07',priority:85,archive:'Fichiers Drive reçus individuellement',insideArchive:null,sha256:'',pngEntriesImported:driveEntriesV85.length,recordEntries:0,status:'source-import-authored-no-qa'},
  {id:'badlands-latest',label:'Badlands · ajouts V8 à V13',version:'V8–V13',priority:93,archive:'Six lots d’ajouts Drive',insideArchive:null,sha256:'',pngEntriesImported:badlandsEntriesV85.length,recordEntries:6,status:'source-import-authored-no-qa'},
  {id:'approved-hunters',label:'Portraits et créatures · sources récentes',version:'V14 / Wolf V1 profil V2',priority:94,archive:'Drive · dossier images validées PHG',insideArchive:null,sha256:'',pngEntriesImported:approvedHunterEntriesV85.length,recordEntries:7,status:'source-import-authored-no-qa'},...driveGarrisons.packs,...driveCompletion.packs,...driveArchiveAudit.packs,...driveNewDeposits.packs,...driveHistoricalRecoveryV88.packs,...driveReferenceRecoveryV89.packs,...enforcerProductionV611.packs,...enforcerProductionV612.packs,...enforcerProductionV613.packs,...enforcerProductionV614.packs,...npcProductionV615.packs,...enforcerAlternativesV107.packs]};
export const RECENT_SPRITE_PREFERRED_V85=RECENT_SPRITE_ASSETS_V85.filter(asset=>asset.preferredVersion);
export const recentSpritePreferredCountV85=(packId:string)=>RECENT_SPRITE_PREFERRED_V85.filter(asset=>asset.packId===packId).length;
export const RECENT_SPRITE_GROUPS_V85=source.groups;
export const RECENT_NPC_SOURCE_METADATA_V85=npcMetadata;
export const RECENT_NPC_SOURCE_ROLES_V85=npcMetadata.sourceRoles;
/** A producer metadata record does not prove its referenced PNG is installed.
 * The missing V84 pixels stay distinct from the imported native asset registry. */
export function documentedRecentNpcVariantV85(role:string,slot:number){
 const variant=npcMetadata.sourceVariants.find(item=>item.role===role&&item.slot===slot);
 return variant?{variant,sourceArchive:npcMetadata.sourceArchive,status:'metadata-only-pixels-not-in-archive' as const,availableForRender:false as const}:null;
}
export const RECENT_SPRITE_KINDS_V85:readonly {id:RecentSpriteKindV85;label:string}[]=[
 {id:'npc',label:'Personnages et cavaliers'},{id:'fauna',label:'Faune'},{id:'flora',label:'Flore'},
 {id:'synthetic',label:'Synthétiques'},{id:'texture',label:'Matériaux Hunting Grounds'},
 {id:'ship',label:'Coques et vaisseaux'},
 {id:'equipment',label:'Équipements et portions isolées'},
 {id:'decor',label:'Décors, architecture et supports'},
 {id:'reference',label:'Illustrations et références historiques'},
];
export const recentSpriteByIdV85=(id:string)=>RECENT_SPRITE_ASSETS_V85.find(asset=>asset.id===id)??null;
export const recentSpriteVariantsV85=(identityId:string)=>RECENT_SPRITE_ASSETS_V85.filter(asset=>asset.identityId===identityId);
export const normalizeRecentSpriteTextV85=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').replace(/[^a-z0-9]+/g,' ').trim();

const aliases:Readonly<Record<string,readonly string[]>>={
 patrouille:['patrouille','patrouilleur'],
 pisteur:['pisteur','traqueur','tracker'],
 tireur:['tireur','sniper','gunner','artilleur'],
 sapeur:['sapeur','sapper','demolisseur','demolition'],
 soigneur:['soigneur','soigneuse','soin','soins','healer','medic'],
 porteur:['porteur','porteuse','porter','convoyeur','convoyeuse','ravitailleur','ravitaillement','transport'],
};
export interface ImportedYautjaArtV85 {
 readonly portraitUrl:string;readonly spriteUrl:string;readonly assetId:string;readonly source:string;
 readonly label:string;readonly groupId:string;readonly role:string;readonly match:'documented-name'|'documented-role'|'documented-clan';
 readonly motionStatus:'single-pose-static';
}

/** Match only catalogue identities. A named person needs their documented name;
 * a requested role needs a documented role/occupation in the same exact clan.
 * If absent, return null rather than assign an unrelated portrait or lineage. */
export interface ImportedYautjaArtQueryV85 {readonly clanName?:string;readonly role?:string;readonly name?:string;readonly identityId?:string;readonly assetId?:string;readonly includeHistorical?:boolean}
/** Historical choices remain explicit: no older PNG is deleted and a chosen
 * identity can never fall back to another costume, clan or named person. */
export function importedYautjaArtVariantsV85({clanName,role,name,identityId,assetId,includeHistorical=false}:ImportedYautjaArtQueryV85):readonly RecentSpriteSourceV85[]{
 const clan=clanName?normalizeRecentSpriteTextV85(clanName):'',person=name?normalizeRecentSpriteTextV85(name):'',requested=role?normalizeRecentSpriteTextV85(role):'';
 if(!clan&&!person&&!requested&&!identityId&&!assetId)return[];
 const roleTerms=aliases[requested]??(requested?[requested]:[]);
 // Human and Amengi bodies remain searchable archive NPCs. Neither can
 // become the body of a Yautja-only runtime consumer, even by exact source ID.
 const nonIndividualRoles=new Set(['monture','montures','monture seule','chevaucheur','chevaucheurs']);
 // A composed rider needs a dedicated mounted renderer and footprint. It
 // cannot supply a walking individual's body, even by explicit source ID.
 const candidates=RECENT_SPRITE_ASSETS_V85.filter(asset=>asset.kind==='npc'&&asset.groupId!=='human-accepted'&&asset.groupId!=='amengi-paria'&&asset.groupId!=='amengi-regime'&&asset.bodyComposition!=='rider-and-mount'
  &&!nonIndividualRoles.has(normalizeRecentSpriteTextV85(asset.role))&&!/--monture-seule-/.test(asset.identityId)&&(includeHistorical||asset.preferredVersion)
  &&(!identityId||asset.identityId===identityId)&&(!assetId||asset.id===assetId)
  &&(!clan||normalizeRecentSpriteTextV85(asset.groupLabel)===clan||normalizeRecentSpriteTextV85(asset.groupId)===clan)
  &&(!person||normalizeRecentSpriteTextV85(asset.label)===person));
 const scored=candidates.map(asset=>{
  // A clan's name or a display label never establishes a person's job.
  // Whole normalized words also prevent a partial term borrowing another role.
  const text=` ${normalizeRecentSpriteTextV85(`${asset.role} ${asset.roleLabel}`)} `,score=roleTerms.reduce((best,term)=>Math.max(best,text.includes(` ${normalizeRecentSpriteTextV85(term)} `)?term===requested?3:2:0),0);
  return{asset,score};
 }).filter(row=>!requested||row.score>0).sort((a,b)=>b.score-a.score||b.asset.priority-a.asset.priority||a.asset.id.localeCompare(b.asset.id));
 return scored.map(row=>row.asset);
}
export function findImportedYautjaArtV85(query:ImportedYautjaArtQueryV85):ImportedYautjaArtV85|null{
 const asset=importedYautjaArtVariantsV85(query)[0];if(!asset)return null;
 return{portraitUrl:asset.src,spriteUrl:asset.src,assetId:asset.id,source:`${asset.sourceArchive}${asset.insideArchive?' → '+asset.insideArchive:''} · ${asset.sourcePath}`,
  label:asset.label,groupId:asset.groupId,role:asset.role,match:query.name||query.identityId||query.assetId?'documented-name':query.role?'documented-role':'documented-clan',motionStatus:'single-pose-static'};
}

/** Exact known Badlands catalogue labels provide additional static references.
 * An adult, juvenile and a different costume stay separate source identities.
 * No combat collider, spawn, companion ability or animation is changed here. */
const faunaNames:Readonly<Record<string,readonly string[]>>={
 kalisk:['kalisk adulte'],bud:['bud juvenile'], 'bone-bison':['bone bison'],vulture:['vulture'],
 'luna-bug':['luna bug'], 'spray-snake':['spray snake'],'exploding-worm':['exploding worm','ver explosif'],squirt:['squirt'],
};
export function recentFaunaVariantsV85(speciesId:string):readonly RecentSpriteSourceV85[]{
 const names=faunaNames[speciesId];if(!names)return[];
 return RECENT_SPRITE_ASSETS_V85.filter(asset=>asset.packId.startsWith('badlands')&&asset.kind==='fauna'
  &&(names.some(name=>normalizeRecentSpriteTextV85(asset.label).startsWith(name))
   // V14 labels distinguish folded wings and frontal attack, while the
   // source manifest names the same species exactly. Do not broaden other
   // species: Kalisk adult and Bud juvenile still need their own age binding.
   ||(speciesId==='vulture'&&normalizeRecentSpriteTextV85(asset.canonicalSubject??'')==='vulture')));
}
