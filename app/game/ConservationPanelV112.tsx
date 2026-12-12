"use client";
import type { FieldToolPostV2 } from "./systems/fieldToolPostV2";
import {useEffect,useState} from "react";
import type {PlayerInventory} from "./types";
import FieldToolServicePanelV1 from "./FieldToolServicePanelV1";
import type { FieldToolServiceActionV1 } from "./systems/fieldToolServiceV1";
import { fieldToolAvailableV111 } from "./systems/fieldToolsV111";
import {enemyV7ForId} from "./enemyRosterV7";
import {ecologyV8EnemyForId} from "./ecologyV8";
import {CONSERVATION_STEPS_V112,HARVEST_DEPOT_LIMIT_V112,SPECIMEN_STAGE_LABELS_V112,
  harvestInventoryForV112,harvestArchiveKeyV285,flayingToolWorkMultiplierV112,fieldToolWearPerUseV112} from "./systems/harvestInventoryV112";
import { anatomyPartDescriptorV282 } from "./systems/anatomyProfilesV282";
import { anatomyMissingPartsLabelV282 } from "./AnatomyTrophyGlyphV282";
import { FIELD_TOOL_FORGE_V1, fieldToolForgeQuoteV1 } from "./systems/fieldToolForgeV1";
import { TROPHY_EXCHANGE_CLANS_V147 } from "./systems/trophyUsagesV147";
import styles from "./ConservationPanelV112.module.css";
import {DEFAULT_HUNT_GAMEPAD_V112,HUNT_GAMEPAD_LABELS_V112,type HuntGamepadButtonsV112} from "./systems/huntAccessibilityV112";
import {ConservationSpecimenV271,ConservationStagesV271,type ConservationGestureV271} from "./ConservationSpecimenV271";

export type ConservationPanelActionV112 = "start" | "work" | "pause" | "resume" | "repair" | "archive" | "forge-tool" | FieldToolServiceActionV1;
export interface ConservationPanelV112Props {
  inventory: PlayerInventory;
  clanMarks: number;
  disabled?: boolean;
  /** True only when this panel is physically opened at the armory. */
  atForge?: boolean;
  fieldToolPost?: FieldToolPostV2|null;
  reducedGore?: boolean;
  reducedMotion?: boolean;
  gamepadButtons?: HuntGamepadButtonsV112;
  onClose?():void;
  onAction(action:ConservationPanelActionV112,id:string):{ok:boolean;message:string};
}
const LEGACY_PREY_LABELS_V112:Readonly<Record<string,string>>=Object.freeze({
  "rifle-soldier":"Garde armé","scout":"Éclaireur","heavy":"Garde lourd",
  "cryostalker-runner":"Cryostalker coureur","cryostalker-brute":"Cryostalker brute",
  "razor-hound":"Limier rasoir","bad-blood-initiate":"Initié Bad Blood",
});
const speciesLabelV112=(id:string)=>ecologyV8EnemyForId(id)?.name??enemyV7ForId(id)?.name??LEGACY_PREY_LABELS_V112[id]??"Proie de terrain";
// Keep fractional specimen quantities visible without changing inventory values.
const specimenQuantityV287=new Intl.NumberFormat("fr-FR",{maximumSignificantDigits:3});
export default function ConservationPanelV112({inventory,clanMarks,disabled=false,atForge=false,fieldToolPost,reducedGore=true,reducedMotion=false,onAction,gamepadButtons=DEFAULT_HUNT_GAMEPAD_V112,onClose}:ConservationPanelV112Props) {
  const [feedback,setFeedback]=useState("");
  const [gesture,setGesture]=useState<(ConservationGestureV271&{specimenId:string})|null>(null);
  const ledger=harvestInventoryForV112(inventory),owned=inventory.fieldToolIds.includes("flaying-tool");
  const toolAvailable=fieldToolAvailableV111(inventory,"flaying-tool");
  useEffect(()=>{
    if(!gesture)return;
    const timer=setTimeout(()=>setGesture(current=>current?.serial===gesture.serial?null:current),720);
    return ()=>clearTimeout(timer);
  },[gesture]);
  const act=(action:ConservationPanelActionV112,id:string)=> {
    if(disabled)return;
    const result=onAction(action,id);setFeedback(result.message);
    const job=action==="work"?ledger.jobs.find(entry=>entry.id===id&&entry.status==="active"):undefined;
    if(result.ok&&job)setGesture(previous=>({specimenId:job.specimenId,stage:job.toStage,serial:(previous?.serial??0)+1}));
  };
  return <section className={styles.panel} aria-labelledby="conservation-v112-title" data-conservation-motion={reducedMotion?"reduced":"full"}>
    <div className={styles.header}><div><p>Atelier de terrain // Conservation</p>
      <h2 id="conservation-v112-title">Préserver les prises</h2>
      <p>Nettoyage, traitement, séchage puis montage. Chaque geste compte seulement après son enregistrement. Aucun travail ne progresse pendant votre absence.</p>
    </div><strong>{ledger.specimens.length}/{HARVEST_DEPOT_LIMIT_V112} prises · {clanMarks} marques</strong></div>
    <div className={styles.tool}><div><h3>Entretien du Flaying Tool</h3>
      <p>{owned?"État "+ledger.toolCondition+"/100 · durée de travail ×"+flayingToolWorkMultiplierV112(ledger.toolCondition).toFixed(2):"Outil non acquis : disponible à l’armurerie."}</p>
      <p>Une opération achevée use de {fieldToolWearPerUseV112(ledger.reinforcedTool)} points{ledger.reinforcedTool?" avec votre outil renforcé":""}. Un geste interrompu ne coûte rien. Un outil émoussé reste utilisable ; l’affûtage au poste est gratuit.</p>
      </div><button type="button" className="button" disabled={disabled||!toolAvailable||ledger.toolCondition===100}
        onClick={()=>act("repair","flaying-tool")}>Affûter gratuitement</button></div>
    <FieldToolServicePanelV1 inventory={inventory} atForge={atForge} post={fieldToolPost} disabled={disabled}
      onAction={(action,request)=>act(action,request)} />
    <section className={styles.tool} data-field-tool-forge-v1 aria-label="Forge du Flaying Tool">
      <div>
        <h3>Renfort du Flaying Tool · matériaux de clan</h3>
        <p>Échange d’abord une prise contre des matériaux de clan, puis rends-toi à l’armurerie
          pour forger l’échangeur du tranchant. Ce travail original consomme {FIELD_TOOL_FORGE_V1.materialUnits}
          unités d’une même provenance au dépôt du Flaying Tool. Trois gestes puis sa remise installent le renfort, sans créer un autre outil ni ajouter de Marques.</p>
        <p>Tier {FIELD_TOOL_FORGE_V1.tier} · {FIELD_TOOL_FORGE_V1.rarity}
          · niveau conseillé {FIELD_TOOL_FORGE_V1.recommendedLevel}/{FIELD_TOOL_FORGE_V1.targetLevelCap}
          (équilibrage original proposé, aucun XP ni rang offert).</p>
        <p>Usure : {FIELD_TOOL_FORGE_V1.baseWear} → {FIELD_TOOL_FORGE_V1.reinforcedWear} points par utilisation.
          {ledger.forgedToolReceiptV1
            ? " Renfort déjà enregistré : " + ledger.forgedToolReceiptV1.materialUnits +
              " unités du clan " + ledger.forgedToolReceiptV1.clanId + "."
            : ledger.reinforcedTool
              ? " Ancien renfort conservé ; le clan d'origine n'était pas inscrit sur cette sauvegarde."
              : ""}</p>
        {!atForge && <p>Forge physique indisponible ici : rejoins l’armurerie du clan.</p>}
        <div className={styles.work}>
          {TROPHY_EXCHANGE_CLANS_V147.filter(clan=>
            (FIELD_TOOL_FORGE_V1.allowedClanIds as readonly string[]).includes(clan.id)
          ).map(clan=>{
            const offer=fieldToolForgeQuoteV1(inventory,clan.id,atForge);
            return <div key={clan.id} data-field-forge-clan={clan.id}>
              <p>{clan.name} · réserve {offer.availableUnits}/{offer.requiredUnits} matériaux</p>
              <p>{offer.reason}</p>
              <button type="button" className="button" disabled={disabled||!offer.ok}
                onClick={()=>act("forge-tool",clan.id)}>
                {ledger.reinforcedTool?"Renfort déjà fabriqué":`Déposer et renforcer avec ${clan.name}`}
              </button>
            </div>;
          })}
        </div>
      </div>
    </section>
    <p className={styles.legend}>Étapes : Nettoyer · 2 marques / 3 gestes → Traiter · 4 / 4 → Sécher · 3 / 5 → Monter · 5 / 3. Le coût est payé une seule fois à l’engagement de chaque étape. Jusqu’à 16 opérations en parallèle. Suspendre libère un poste en conservant la prise, les marques déjà payées et les gestes enregistrés ; reprendre ne coûte rien.</p>
    <p className={styles.legend}>Commandes : Tab puis Entrée au clavier. À la manette, directions pour choisir, {HUNT_GAMEPAD_LABELS_V112[gamepadButtons.jump]} pour confirmer et {HUNT_GAMEPAD_LABELS_V112[gamepadButtons.interact]} pour revenir. Les boutons suivent vos réglages Saut et Interagir.</p>
    {onClose&&<button type="button" className="ghost-button" disabled={disabled} onClick={onClose}>Quitter l’atelier</button>}
    {feedback&&<p role="status" className={styles.feedback}>{feedback}</p>}
    {ledger.specimens.length===0?<p>Aucune prise anatomique rapportée. Prélevez une partie compatible sur une proie vaincue, puis réussissez l’extraction pour la déposer ici.</p>:
      <div className={styles.grid}>{ledger.specimens.map(item=>{
        const job=ledger.jobs.find(j=>j.specimenId===item.id&&j.status!=="completed");
        const next=CONSERVATION_STEPS_V112.find(s=>s.from===item.stage);
        return <article className={styles.card} key={item.id} aria-label={item.label} data-specimen-id-v112={item.id}>
          <ConservationSpecimenV271 item={item} reducedGore={reducedGore} reducedMotion={reducedMotion}
            gesture={!disabled&&gesture?.specimenId===item.id?gesture:undefined}/>
          <div className={styles.specimenIdentity}><h3>{item.label}</h3><p>{speciesLabelV112(item.speciesId)} · qualité {item.quality}/100</p>
            <p data-specimen-quantity-v287>{specimenQuantityV287.format(item.massKg<1?item.massKg*1000:item.massKg)} {item.massKg<1?"g":"kg"}
              {" · "}{specimenQuantityV287.format(item.volumeUnits)} volumes · <strong>{SPECIMEN_STAGE_LABELS_V112[item.stage]}</strong></p>
            {item.methodV281&&<p data-specimen-method-v281={item.methodV281}>Prélèvement {item.methodV281==='quick'?'rapide':'soigné'}.
              {' '}Le nettoyage prépare cette même pièce ; il ne répare pas les dégâts de la prise.</p>}
            </div>
          <ConservationStagesV271 item={item} job={job}/>
          {job?<div className={styles.work}>
            <label htmlFor={"conservation-progress-"+item.id}>{job.status==="paused"?"Suspendu · ":""}{SPECIMEN_STAGE_LABELS_V112[job.toStage]} : {job.unitsDone}/{job.unitsRequired} gestes · {job.costPaid} marques déjà payées</label>
            <progress id={"conservation-progress-"+item.id} max={job.unitsRequired} value={job.unitsDone}/>
            {job.status==="paused"?<button type="button" className="button" disabled={disabled||ledger.jobs.filter(j=>j.status==="active").length>=16}
              onClick={()=>act("resume",job.id)}>Reprendre sans frais · {item.label}</button>:<>
              <button type="button" className="button" disabled={disabled} onClick={()=>act("work",job.id)}>Effectuer un geste · {item.label}</button>
              <button type="button" className="ghost-button" disabled={disabled} onClick={()=>act("pause",job.id)}>Suspendre sans perte · {item.label}</button>
            </>}
            <small>La prise et les gestes sont conservés. Les {job.costPaid} marques de cette étape restent payées et ne sont pas facturées à la reprise.</small>
          </div>:next?<div className={styles.work}><p>{next.units} gestes manuels, sans délai réel.</p>
            <button type="button" className="button" disabled={disabled||clanMarks<next.cost||ledger.jobs.filter(j=>j.status==="active").length>=16}
              onClick={()=>act("start",item.id)}>{next.label} · {next.cost} marques · {item.label}</button></div>:
            <p className={styles.mounted}>Prise montée et exposée dans cet atelier. La collection de trophées et les rangs restent distincts.<br/><button type="button" className="button" disabled={disabled} onClick={()=>act("archive",item.id)}>Ranger en réserve · {item.label}</button><small>Libère un emplacement. La prise reste possédée dans la réserve comptée ci-dessous.</small></p>}
        </article>;
      })}</div>}
    {ledger.archive.length>0&&<div className={styles.reserve}><h3>Réserve permanente</h3><ul>{ledger.archive.map(a=>{
      const key=harvestArchiveKeyV285(a);
      const unrecorded=!!anatomyPartDescriptorV282(a.speciesId,a.partId)&&!a.anatomyV282;
      return <li key={key} data-conservation-reserve-key-v285={key}>
        <ConservationSpecimenV271 item={{...a,stage:"mounted"}} reducedGore={reducedGore} reducedMotion={reducedMotion}
          anatomyUnrecordedV285={unrecorded} compact/>
        <span>{a.count} × {a.label} · {speciesLabelV112(a.speciesId)} · qualité moyenne {Math.round(a.qualityTotal/a.count)}/100
          {!!a.anatomyV282?.excludedPartIds.length&&<small data-reserve-missing-v285> · Pièces déjà absentes : {anatomyMissingPartsLabelV282(a.anatomyV282.excludedPartIds)}.</small>}
          {unrecorded&&<small> · Ancienne prise : détails anatomiques non consignés.</small>}
        </span>
      </li>;
    })}</ul></div>}
  </section>;
}
