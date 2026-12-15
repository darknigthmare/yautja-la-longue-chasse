"use client";
import {useState} from "react";
import type {islesFieldcraftViewV268,IslesFieldcraftCommandV268} from "./islesFieldcraftV268";
import {ISLES_HUNTER_TECHNIQUES_V268} from "./islesHunterSupportV268";
import type {HuntMeleeTechniqueKind} from "../systems/huntMeleeCombat";
import type {ExpeditionMemberId} from "../systems/planetInsertion";
import type {IslesCompagnonFonctionV1,IslesCompagnonTypeV1,IslesCompagnonsVueV1} from "./islesCompagnonsV1";
import styles from "../IslesModeV1.module.css";

export type IslesSupportCommandV268 = {type:"hound"}|{type:"companion";id:ExpeditionMemberId;order:"follow"|"hold"|"aid"}|{type:"technique";kind:HuntMeleeTechniqueKind}
  /** ISLES-LOT-K : convoquer selon la fonction (null = fonction contextuelle), ou renvoyer un compagnon convoqué. */
  |{type:"convoquer";fonction:IslesCompagnonFonctionV1|null}|{type:"renvoyer";compagnon:IslesCompagnonTypeV1};
export function islesSupportRefusalV268(reason:string|null):string {
  const messages:Record<string,string>={locked:"Terminez l’action en cours avant de donner cet ordre.","no-hound":"Aucun chien n’est déployé.","not-deployed":"Ce partenaire n’est pas déployé.",
    "aid-unavailable":"Rapprochez-vous du partenaire blessé, au sol et sans obstacle, avec une charge de médicomp.",downed:"Ce partenaire est à terre : portez-lui secours.",
    "not-owned":"Cette technique exige une arme possédée et équipée.",stamina:"Endurance insuffisante.",context:"La portée, l’appui ou l’état de la cible ne permettent pas cette technique.",
    "no-target":"Aucune proie au sol à portée.",dead:"Ce chien est tombé.",wounded:"Ce chien blessé ne répond qu’au rappel.","undefined-order":"Cet ordre n’est pas disponible pour ce chien."};
  return messages[reason??"context"]??"Cette action n’est pas disponible dans la situation actuelle.";
}
export function IslesFieldPanelV268({value,paused,onCommand,onClose,onPointerAction}:{value:ReturnType<typeof islesFieldcraftViewV268>;paused:boolean;onCommand:(command:IslesFieldcraftCommandV268)=>void;onClose:()=>void;onPointerAction?:()=>void}) {
  const [dishonor,setDishonor]=useState<IslesFieldcraftCommandV268|null>(null);
  return <section className={styles.fieldPanel} aria-label="Wristcomp et terrain" data-isles-field-panel
    onClick={event=>{if(event.detail>0&&event.target instanceof Element&&event.target.closest("button"))onPointerAction?.();}}>
    <header><h2>Wristcomp et terrain</h2><button type="button" onClick={onClose}>Fermer · I</button></header>
    <p>Relevés, rites et prises de cette chasse. Les gestes de terrain demandent un appui stable.</p>
    <div className={styles.panelButtons}><button disabled={paused} onClick={()=>onCommand({type:"scan"})}>Relever les signatures</button><button disabled={paused} onClick={()=>onCommand({type:"tracks"})}>Lire une piste</button></div>
    <p>Boue : {Math.round(value.mud.coating*100)} % · signature thermique {Math.round(value.mud.thermalVisibility*100)} %</p>
    <h3>Journal des relevés</h3>
    {!value.wristcomp.journal.length?<p>Aucun relevé. Un scan conserve les contacts visibles ; la lecture de piste étudie les empreintes proches.</p>:<ul>{value.wristcomp.journal.map(entry=><li key={entry.id}>{entry.label} <button disabled={paused} onClick={()=>onCommand({type:"pin",id:entry.id})}>{value.wristcomp.pin?.id===entry.id?"Repère actif":"Marquer"}</button></li>)}</ul>}
    {value.wristcomp.pin&&<button disabled={paused} onClick={()=>onCommand({type:"pin",id:null})}>Effacer le repère</button>}
    <h3>{value.nearest?.label??"Aucune proie abattue à portée"}</h3>
    {value.nearest&&<p>Intégrité {value.nearest.integrity} % · {value.nearest.protectedPrey?"proie protégée":value.nearest.worthy?"proie digne":"sans honneur"}</p>}
    <div className={styles.riteButtons}>{value.actions.map(action=><div key={action.action}><button disabled={paused||!action.enabled} onClick={()=>{
      if(!value.nearest)return;const command:IslesFieldcraftCommandV268={type:"rite",corpseId:value.nearest.id,action:action.action,supportId:action.supportId};
      if(action.needsDishonorConfirmation)setDishonor({...command,confirmDishonor:true});else onCommand(command);
    }}>{action.label}</button>{action.reason&&<small>{action.reason}</small>}</div>)}</div>
    {dishonor&&<div role="alert"><p>Ce geste envers une proie protégée ou indigne entraîne le déshonneur.</p><button disabled={paused} onClick={()=>{onCommand(dishonor);setDishonor(null);}}>Confirmer le déshonneur</button><button onClick={()=>setDishonor(null)}>Renoncer</button></div>}
    {value.operation&&<p>{value.operation.label} <meter min={0} max={1} value={value.operation.progress}/><button disabled={paused} onClick={()=>onCommand({type:"cancel"})}>Interrompre</button></p>}
    <h3>Emport et outil</h3><p>{value.load.massKg.toFixed(1)} / {value.load.capacityMassKg} kg · {value.load.volumeUnits.toFixed(1)} / {value.load.capacityVolumeUnits} volume{value.load.overloaded?" · surchargé":""}</p>
    <p>{value.toolOwned?"Outil de dépeçage · état "+value.toolCondition+" %":"Outil de dépeçage non acquis"}</p>
    <ul>{value.items.map(item=><li key={item.id}>{item.label} · qualité {item.quality} % <button disabled={paused} onClick={()=>onCommand({type:"drop",specimenId:item.id})}>Déposer</button></li>)}</ul>
    {value.stashes.length>0&&<><h3>Prises au sol</h3><ul>{value.stashes.map(item=><li key={item.specimenId}>{item.label} <button disabled={paused} onClick={()=>onCommand({type:"take",specimenId:item.specimenId})}>Reprendre à portée</button></li>)}</ul></>}
    <div className={styles.panelButtons}><button disabled={paused||!value.canDeliver} onClick={()=>onCommand({type:"deliver"})}>Ranger au dépôt du repaire</button><button disabled={paused||!value.canRepair} onClick={()=>onCommand({type:"repair"})}>Affûter au repaire</button></div>
    <details><summary>Dépôt des Îles · {value.depot.length} prise(s)</summary><ul>{value.depot.map(item=><li key={item.id}>{item.label} · qualité {item.quality} %</li>)}</ul></details>
    <p className={styles.motion}>{value.persistence}</p>
    {value.message&&<p role="status">{value.message}</p>}
  </section>;
}
export function IslesSupportPanelV268({value,paused,onCommand,onClose,onPointerAction}:{value:{hound:{id:string;name:string;health:number;maxHealth:number;order:string;dead:boolean;wounded:boolean}|null;companions:{id:string;name:string;health:number;maxHealth:number;order:string;status:string}[];message:string;compagnons?:IslesCompagnonsVueV1};paused:boolean;onCommand:(command:IslesSupportCommandV268)=>void;onClose:()=>void;onPointerAction?:()=>void}){
  return <section className={styles.fieldPanel} aria-label="Escouade et techniques" data-isles-support-panel
    onClick={event=>{if(event.detail>0&&event.target instanceof Element&&event.target.closest("button"))onPointerAction?.();}}>
    <header><h2>Escouade et techniques</h2><button type="button" onClick={onClose}>Fermer · Q</button></header>
    <h3>Chien de chasse</h3>{value.hound?<><p>{value.hound.name} · {Math.ceil(value.hound.health)} / {value.hound.maxHealth}{value.hound.dead?" · tombé":value.hound.wounded?" · blessé":""} · {value.hound.order}</p><button disabled={paused||value.hound.dead} onClick={()=>onCommand({type:"hound"})}>Ordre suivant</button></>:<p>Aucun chien apte et sélectionné pour cette sortie.</p>}
    <h3>Partenaires</h3>{!value.companions.length?<p>Aucun partenaire prêt et admis sur le vaisseau sélectionné.</p>:value.companions.map(member=><div key={member.id}><p>{member.name} · {Math.ceil(member.health)} / {member.maxHealth} · {member.status==="downed"?"à terre":member.order==="hold"?"tient la position":"suit le chasseur"}</p><div className={styles.panelButtons}>{([ ["follow","Suivre"],["hold","Tenir"],["aid","Aider · 1 médicomp"]] as const).map(([order,label])=><button key={order} disabled={paused||member.status==="downed"&&order!=="aid"} onClick={()=>onCommand({type:"companion",id:member.id as ExpeditionMemberId,order})}>{label}</button>)}</div></div>)}
    {value.compagnons&&<IslesCompagnonsSectionV1 value={value.compagnons} paused={paused} onCommand={onCommand}/>}
    <h3>Techniques de chasse</h3><p>L’arme équipée, l’endurance, la portée et l’état de la cible déterminent le geste possible. Z engage une attaque lourde.</p>
    <div className={styles.panelButtons}>{ISLES_HUNTER_TECHNIQUES_V268.map(technique=><button disabled={paused} key={technique.id} onClick={()=>onCommand({type:"technique",kind:technique.id})}>{technique.label}</button>)}</div>
    {value.message&&<p role="status">{value.message}</p>}
  </section>;
}

/** ISLES-LOT-K (IA10) : convocation selon la fonction, avec recharges et refus lisibles. */
function IslesCompagnonsSectionV1({value,paused,onCommand}:{value:IslesCompagnonsVueV1;paused:boolean;onCommand:(command:IslesSupportCommandV268)=>void}){
  return <div data-isles-compagnons>
    <h3>Convoquer selon la fonction</h3>
    <p>Maj+Q convoque la fonction utile du moment. Aucun compagnon ne vise un enfant, un non-armé ni un désarmé.</p>
    {value.chien&&<p data-isles-compagnon="chien">{value.chien.nom} ({value.chien.marque}) · {Math.ceil(value.chien.pv)} / {value.chien.pvMax} · {value.chien.fonction} <button type="button" disabled={paused} onClick={()=>onCommand({type:"renvoyer",compagnon:"chien"})}>Renvoyer au chenil</button></p>}
    {value.clan&&<p data-isles-compagnon="clan">{value.clan.nom}, {value.clan.rang} · {Math.ceil(value.clan.pv)} / {value.clan.pvMax} · {value.clan.camoufle?"camouflé":"à découvert"} · encore {value.clan.reste} s <button type="button" disabled={paused} onClick={()=>onCommand({type:"renvoyer",compagnon:"clan"})}>Libérer</button></p>}
    <div className={styles.panelButtons}>{value.fonctions.map(item=><button type="button" key={item.id} data-isles-compagnon-fonction={item.id} disabled={paused||!item.disponible} title={item.message||undefined}
      onClick={()=>onCommand({type:"convoquer",fonction:item.id})}>{item.label}</button>)}</div>
    {value.fonctions.filter(item=>!item.disponible).map(item=><small key={item.id}>{item.label} : {item.message} </small>)}
  </div>;
}
