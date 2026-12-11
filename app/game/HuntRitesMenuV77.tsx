'use client';
import {useId,useState,useSyncExternalStore} from 'react';
import type {HuntRiteMenuSnapshotV77} from './systems/huntRitesRuntimeV77';
import type {HuntRiteActionV77} from './systems/ritesOfHuntV77';
import type {HuntRiteMethodV281} from './systems/huntRiteMethodsV281';
import styles from './HuntRitesMenuV77.module.css';
import { AnatomyTrophyGlyphV282, anatomyMissingPartsLabelV282 } from './AnatomyTrophyGlyphV282';
import { anatomyTrophyGeometryV282 } from './systems/anatomyTrophyGeometryV282';
import {DEFAULT_HUNT_GAMEPAD_V112,HUNT_GAMEPAD_LABELS_V112,type HuntGamepadButtonsV112} from './systems/huntAccessibilityV112';
const quantity=(value:number)=>value.toLocaleString('fr-FR',{maximumFractionDigits:2});
const mobileQuery='(max-width: 600px)';
const mobileSnapshot=()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'&&window.matchMedia(mobileQuery).matches;
const serverMobileSnapshot=()=>false;
const subscribeMobile=(listener:()=>void)=>{
  if(typeof window==='undefined'||typeof window.matchMedia!=='function')return ()=>{};
  const media=window.matchMedia(mobileQuery);media.addEventListener('change',listener);
  return ()=>media.removeEventListener('change',listener);
};
function CompactRiteWorkV77({menu,operation,onClose,descriptionId}:{menu:HuntRiteMenuSnapshotV77;
  operation:NonNullable<HuntRiteMenuSnapshotV77['operation']>;onClose():void;descriptionId:string}){
  const [detailsOpen,setDetailsOpen]=useState(false);
  return <section className={styles.root+' '+styles.workingCompact} data-hunt-rites-v77 data-corpse-id={menu.corpseId}
    data-rite-open-v112="true" data-rite-working-v112="true" data-rite-compact-v112="true" aria-label="Rites sur la proie vaincue">
    <div role="group" aria-label="Geste en cours" data-rite-progress-v112>
      <strong role="status">{operation.label??'Geste en cours'}{operation.methodV281&&<> · {operation.methodV281==='quick'?'rapide':'soigné'}</>}</strong>
      <span aria-live="off">{Math.round(operation.progress*100)} %
        {operation.secondsRemaining!==undefined&&<> · {quantity(operation.secondsRemaining)} s restantes</>}</span>
      <progress aria-live="off" aria-label={operation.label??'Progression du geste'} max={1} value={operation.progress}/>
    </div>
    <button type="button" className={styles.workInfo} aria-expanded={detailsOpen} aria-controls={descriptionId+'-work-details'}
      onClick={()=>setDetailsOpen(open=>!open)}>Infos</button>
    <button type="button" className={styles.workInterrupt} aria-label="Interrompre le geste" data-rite-action-v112="interrupt" onClick={onClose}>Interrompre</button>
    <div className={styles.workDetails} id={descriptionId+'-work-details'} hidden={!detailsOpen} data-rite-work-details-v112>
      <strong>{menu.label} · intégrité {menu.integrity}/100</strong>
      <p>La chasse continue. Dégâts, action ou éloignement interrompent le geste. Interrompre laisse la partie sur le corps, sans usure de l’outil.</p>
      {operation.secondsTotal!==undefined&&<p>Durée totale : {quantity(operation.secondsTotal)} s.
        {' '}{operation.toolWear?`Usure de ${operation.toolWear} points seulement à la fin.`:'Ce geste n’use pas le Flaying Tool.'}</p>}
      {operation.quality!==undefined&&<p>Qualité prévue : {operation.quality}/100 · pièce brute à nettoyer au poste.</p>}
      {menu.tool&&<p data-rite-tool-preview-v112>Flaying Tool : {menu.tool.owned?'acquis':'à acquérir'}.
        {menu.tool.condition!==null&&<> État : {quantity(menu.tool.condition)}/100 ; après confirmation : {quantity(operation.toolWear?menu.tool.conditionAfterCompletion??0:menu.tool.condition)}/100.</>}</p>}
      {menu.stock&&<p data-rite-stock-v112>Choix de prélèvement restants : {menu.stock.remaining} / {menu.stock.total}. Les options combinées utilisent les mêmes parties.</p>}
      {menu.fieldLoad&&<p data-harvest-capacity-v112>Sac : {quantity(menu.fieldLoad.massKg)} / {quantity(menu.fieldLoad.capacityMassKg)} kg
        {' · '}{quantity(menu.fieldLoad.volumeUnits)} / {quantity(menu.fieldLoad.capacityVolumeUnits)} volumes.</p>}
      <p>{menu.witnessCount} témoin{menu.witnessCount===1?'':'s'}. Le dépeçage prépare la peau ; le prélèvement et le trophée principal restent distincts.</p>
    </div>
  </section>;
}
export default function HuntRitesMenuV77({menu,onOpen,onClose,onAction,onNextCorpse,gamepadButtons=DEFAULT_HUNT_GAMEPAD_V112}:{menu:HuntRiteMenuSnapshotV77|null;gamepadButtons?:HuntGamepadButtonsV112;
  onOpen():void;onClose():void;onAction(action:HuntRiteActionV77,method?:HuntRiteMethodV281):void;onNextCorpse?():void}){
  const descriptionId=useId();
  const [method,setMethod]=useState<HuntRiteMethodV281>('quick');
  const mobile=useSyncExternalStore(subscribeMobile,mobileSnapshot,serverMobileSnapshot);
  if(!menu)return null;
  const analysisReason=!menu.analyzed?menu.analysisLockedReason:null;
  const carryReason=!menu.carrying?menu.carryLockedReason:null;
  const markReason=menu.markLockedReason??menu.claimLockedReason;
  const eraseReason=menu.eraseLockedReason??menu.claimLockedReason;
  const contactDescription=menu.claimLockedReason?descriptionId+'-claim':menu.worksiteLockedReason?descriptionId+'-worksite':undefined;
  const operation=menu.operation;
  const flayMethod=menu.flayMethodsV281?.find(entry=>entry.method===method);
  const methodChoices=!!menu.flayMethodsV281?.length||menu.parts.some(part=>!!part.methodsV281?.length);
  if(mobile&&menu.open&&operation)return <CompactRiteWorkV77 key={menu.corpseId+':'+operation.action} menu={menu}
    operation={operation} onClose={onClose} descriptionId={descriptionId}/>;
  return <section className={styles.root} data-hunt-rites-v77 data-corpse-id={menu.corpseId} data-rite-open-v112={menu.open?"true":"false"} data-rite-working-v112={operation?'true':'false'} aria-label="Rites sur la proie vaincue">
    <small>Manette : Bas + {HUNT_GAMEPAD_LABELS_V112[gamepadButtons.interact]} pour examiner. Haut/Bas pour choisir, {HUNT_GAMEPAD_LABELS_V112[gamepadButtons.jump]} pour activer, {HUNT_GAMEPAD_LABELS_V112[gamepadButtons.interact]} pour fermer. La chasse continue.</small>
    {!menu.open?<button type="button" onClick={onOpen}>Examiner la proie vaincue</button>:<>
      <header><strong>{menu.label}</strong><button type="button" onClick={onClose} aria-label="Fermer le menu rituel">×</button></header>
      {menu.claimLockedReason&&<p className={styles.warning} id={descriptionId+'-claim'} data-rite-claim-v18>{menu.claimLockedReason} L’analyse ne transfère pas la prise.</p>}
      {menu.nextCorpseId&&onNextCorpse&&<button type="button" data-rite-next-corpse-v112 onClick={onNextCorpse}>Proie suivante</button>}
      <p className={styles.warning}>La chasse continue. Dégâts, action ou éloignement interrompent le geste. Intégrité : {menu.integrity}/100. Analyse avant le premier prélèvement pour mieux préserver sa qualité. Chaque partie est unique.</p>
      {menu.worksiteLockedReason&&<p className={styles.warning} id={descriptionId+'-worksite'} data-rite-worksite-v112>{menu.worksiteLockedReason}</p>}
      {menu.tool&&<p className={styles.facts} id={descriptionId+'-tool'} data-rite-tool-preview-v112>
        Flaying Tool : {menu.tool.owned?'acquis':'à acquérir à l’armurerie'}.
        {menu.tool.owned&&menu.tool.condition!==null&&<> État : {quantity(menu.tool.condition)}/100.
          {' '}Après un dépeçage ou prélèvement confirmé : {quantity(menu.tool.conditionAfterCompletion??0)}/100.</>}
        {' '}Usure par geste terminé : {menu.tool.wearPerCompletion} points. Une interruption n’use pas l’outil.
        {menu.tool.owned&&menu.tool.condition===0&&<> Outil émoussé : il reste utilisable, avec un travail plus lent. Affûtage gratuit au poste.</>}
      </p>}
      {menu.stock&&<p className={styles.facts} data-rite-stock-v112>{menu.stock.total>0
        ?`Choix de prélèvement restants : ${menu.stock.remaining} / ${menu.stock.total}. Les prises retirées ne repoussent pas.`
        :'Aucune partie anatomique répertoriée pour cette proie. Le trophée principal suit son propre rite.'}</p>}
      {menu.fieldLoad&&<p data-harvest-capacity-v112>
        Sac : {quantity(menu.fieldLoad.massKg)} / {quantity(menu.fieldLoad.capacityMassKg)} kg
        {' · '}{quantity(menu.fieldLoad.volumeUnits)} / {quantity(menu.fieldLoad.capacityVolumeUnits)} volumes.
        {' '}Disponibles : {quantity(Math.max(0,menu.fieldLoad.capacityMassKg-menu.fieldLoad.massKg))} kg
        {' · '}{quantity(Math.max(0,menu.fieldLoad.capacityVolumeUnits-menu.fieldLoad.volumeUnits))} volumes.
      </p>}
      {analysisReason&&<p id={descriptionId+'-analysis'} data-rite-analysis-reason-v112>Analyse indisponible : {analysisReason}</p>}
      {operation?<div role="group" aria-label="Geste en cours" data-rite-progress-v112>
        <strong role="status">{operation.label??'Geste en cours'}{operation.methodV281&&<> · {operation.methodV281==='quick'?'rapide':'soigné'}</>}</strong>
        <span aria-live="off">{Math.round(operation.progress*100)} %
          {operation.secondsRemaining!==undefined&&operation.secondsTotal!==undefined&&<> · {quantity(operation.secondsRemaining)} s restantes / {quantity(operation.secondsTotal)} s</>}</span>
        <progress aria-live="off" aria-label={operation.label??'Progression du geste'} max={1} value={operation.progress}/>
        {operation.quality!==undefined&&<small>Qualité prévue : {operation.quality}/100 · pièce brute à nettoyer au poste.</small>}
        {operation.toolWear!==undefined&&<small>{operation.toolWear>0?`Usure de ${operation.toolWear} points seulement à la fin du geste.`:'Ce geste n’use pas le Flaying Tool.'} Interrompre laisse la partie sur le corps.</small>}
        <button type="button" data-rite-action-v112="interrupt" onClick={onClose}>Interrompre le geste</button>
      </div>:<div className={styles.actions}>
        <button type="button" disabled={!menu.canAnalyze} aria-describedby={analysisReason?descriptionId+'-analysis':undefined} data-rite-action-v112="analyze" onClick={()=>onAction('analyze')}>Analyser · 1,4 s{menu.analyzed?' · fait':''}</button>
        <button type="button" disabled={menu.marked||!!markReason} aria-describedby={markReason?contactDescription:undefined} title={markReason??undefined} data-rite-action-v112="mark" onClick={()=>onAction('mark')}>Marquer · 1 s{menu.marked?' · fait':''}</button>
        <button type="button" data-rite-action-v112="leave" onClick={()=>onAction('leave')}>Laisser sur place</button>
        <button type="button" disabled={!!eraseReason} aria-describedby={eraseReason?contactDescription:undefined} title={eraseReason??undefined} data-rite-action-v112="erase" onClick={()=>onAction('erase')}>Effacer la trace · 1,8 s</button>
        {methodChoices&&<div className={styles.methods} role="group" aria-label="Méthode de prélèvement" aria-describedby={descriptionId+'-method'}>
          <strong>Temps disponible</strong>
          <div>
            <button type="button" aria-pressed={method==='quick'} data-rite-method-v281="quick" onClick={()=>setMethod('quick')}>Rapide</button>
            <button type="button" aria-pressed={method==='careful'} data-rite-method-v281="careful" onClick={()=>setMethod('careful')}>Soigné</button>
          </div>
          <small id={descriptionId+'-method'}>{method==='quick'
            ?'Prise courte, conservation moindre. Emporte la pièce brute et nettoie-la au poste.'
            :'Geste plus long, meilleure préservation dans la limite de l’intégrité. Le nettoyage reste disponible au poste.'}</small>
          {menu.parts.some(part=>part.action==='harvest-head')&&<small>Tête et colonne séparées, ou ensemble complet : ces choix utilisent les mêmes parties.</small>}
        </div>}
        <div className={styles.action}>
          <button type="button" disabled={flayMethod?!flayMethod.available:!menu.canFlay} aria-describedby={descriptionId+'-flay'+(menu.tool?' '+descriptionId+'-tool':'')} title={flayMethod?.reason||menu.flayLockedReason||"La chasse continue pendant le dépeçage."} data-rite-action-v112="flay" onClick={()=>onAction('flay',flayMethod?method:undefined)}>Dépecer · {(flayMethod?.seconds??menu.flaySeconds??3.2).toFixed(1).replace(".",",")} s{menu.flayed?' · fait':''}</button>
          <small id={descriptionId+'-flay'} data-rite-flay-reason-v112>{(flayMethod?flayMethod.reason:menu.flayLockedReason)||'Prépare la peau ; prélever la partie reste un geste distinct.'}</small>
        </div>
        <div className={styles.action}>
          <button type="button" disabled={!menu.canCarry&&!menu.carrying} aria-describedby={descriptionId+'-carry'} title={menu.carrying?'Dépose le corps sans perte.':carryReason??'Corps de 170 kg maximum ; transport au sol.'} data-rite-action-v112={menu.carrying?'drop':'carry'} onClick={()=>onAction(menu.carrying?'drop':'carry')}>{menu.carrying?'Déposer la carcasse':'Porter la carcasse'} · {menu.massKg} kg</button>
          <small id={descriptionId+'-carry'}>{menu.carrying?'Déposer conserve le corps original et les parties encore présentes.':carryReason??'Transport au sol ; dépose avant saut, escalade ou combat.'}</small>
        </div>
        <div className={styles.action}>
          <button type="button" disabled={!menu.canHang} aria-describedby={descriptionId+'-hang'} title={menu.hangReason||'Attacher au crochet réel libre à portée.'} data-rite-action-v112="hang" onClick={()=>onAction('hang')}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><use href="/game/ui/v112/field-harvest-symbols.svg#hook"/></svg>Suspendre · 2,5 s</button>
          <small id={descriptionId+'-hang'}>{menu.hangReason||'Crochet libre à portée, assez solide pour le corps porté.'}</small>
        </div>
        {menu.parts.map(part=>{
          const choice=part.methodsV281?.find(entry=>entry.method===method);
          const preview=choice??part;
          const geometry=menu.sourceEnemyId&&part.partId&&anatomyTrophyGeometryV282(menu.sourceEnemyId,part.partId,{reducedGore:true,excludedPartIds:part.anatomyV282?.excludedPartIds});
          return <div key={part.action}>
          <button type="button" style={{width:'100%'}} disabled={!preview.available} aria-describedby={descriptionId+'-'+part.action} title={preview.reason||'Prélèvement définitif. La partie ne repousse pas.'} data-rite-action-v112={part.action} onClick={()=>onAction(part.action,choice?method:undefined)}>
            {geometry&&menu.sourceEnemyId&&part.partId?<AnatomyTrophyGlyphV282 width="20" height="22"
              speciesId={menu.sourceEnemyId} partId={part.partId} options={{reducedGore:true,excludedPartIds:part.anatomyV282?.excludedPartIds}}/>
              :<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">{part.action==='harvest-skull'||part.action==='harvest-head'
              ?<><path d="M12 2c-4 0-7 3-7 6 0 3 2 4 4 5v3h6v-3c2-1 4-2 4-5 0-3-3-6-7-6Z" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M8 8h2m4 0h2m-5 4h2m-1 4v6m-2-3h4m-4 3h4" stroke="currentColor" strokeWidth="1.5"/></>
              :part.action==='harvest-spine'?<path d="M12 2v20M8 4h8M7 8h10M7 12h10M8 16h8M9 20h6" fill="none" stroke="currentColor" strokeWidth="1.5"/>
              :part.action==='harvest-limb'?<path d="m7 3 3 6-1 5 5 7m-3-18 3 6-1 4 5 6M9 14l4-1" fill="none" stroke="currentColor" strokeWidth="2"/>
              :<use href={'/game/ui/v112/field-harvest-symbols.svg#'+part.action.slice(8)}/>}</svg>}{part.label} · {preview.seconds.toFixed(1).replace('.',',')} s · qualité {preview.quality??part.quality}/100
          </button>
          <small id={descriptionId+'-'+part.action} data-harvest-preview-v112>
            {quantity(part.massKg)} kg · {quantity(part.volumeUnits)} volumes.
            {part.projectedLoad&&<> Après la prise : {quantity(part.projectedLoad.massKg)} / {quantity(part.projectedLoad.capacityMassKg)} kg
              {' · '}{quantity(part.projectedLoad.volumeUnits)} / {quantity(part.projectedLoad.capacityVolumeUnits)} volumes.</>}
            {choice&&<> Pièce brute · nettoyage au poste.</>}
            {!!part.anatomyV282?.excludedPartIds.length&&<> Pièces déjà absentes : {anatomyMissingPartsLabelV282(part.anatomyV282.excludedPartIds)}.</>}
            {preview.reason&&<> {preview.reason}</>}
          </small>
        </div>})}
      </div>}
      <small>{menu.witnessCount} témoin{menu.witnessCount===1?'':'s'} de la mise en scène. Le dépeçage prépare la peau ; le trophée principal et les prélèvements secondaires sont distincts. Saut, escalade ou combat déposent le corps ; le sac conserve ses prises.</small>
    </>}
  </section>;
}
