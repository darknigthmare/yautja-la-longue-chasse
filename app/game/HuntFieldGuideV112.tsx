"use client";
import type {ControlBindings} from "./systems/controlBindings";
import type {CanopyNavigationV112} from "./systems/canopyNavigationV112";
import type {HuntRiteMenuSnapshotV77} from "./systems/huntRitesRuntimeV77";
import {controlActionShortcut} from "./controlBindingLabels";
import {DEFAULT_HUNT_GAMEPAD_V112,HUNT_GAMEPAD_LABELS_V112,type HuntGamepadButtonsV112} from "./systems/huntAccessibilityV112";
import {flayingToolWorkMultiplierV112,type fieldLoadV112} from "./systems/harvestInventoryV112";
import styles from "./HuntAccessibilityV112.module.css";

type GuideFieldLoadV112=Pick<ReturnType<typeof fieldLoadV112>,"massKg"|"volumeUnits"|"capacityMassKg"|"capacityVolumeUnits">;
export default function HuntFieldGuideV112({bindings,gamepadButtons=DEFAULT_HUNT_GAMEPAD_V112,phase,climbing,grounded,stamina,corpseNearby,gripExhausted=false,toolOwned,toolDeposited=false,toolCondition,fieldLoad,navigation,gripInput="hold",rite}:{
  bindings:ControlBindings;gamepadButtons?:HuntGamepadButtonsV112;phase:string;climbing:boolean;grounded:boolean;stamina:number;corpseNearby:boolean;gripExhausted?:boolean;
  toolOwned?:boolean;toolDeposited?:boolean;toolCondition?:number;fieldLoad?:GuideFieldLoadV112;
  navigation?:CanopyNavigationV112|null;gripInput?:"hold"|"toggle";
  rite?:Pick<HuntRiteMenuSnapshotV77,"open"|"operation"|"canAnalyze"|"canFlay"|"parts"|"worksiteLockedReason">|null;
}){
  const jump=controlActionShortcut("hunt.jump",bindings),up=controlActionShortcut("hunt.moveUp",bindings),down=controlActionShortcut("hunt.moveDown",bindings),interact=controlActionShortcut("hunt.interact",bindings);
  const pause=controlActionShortcut("hunt.pause",bindings),left=controlActionShortcut("hunt.moveLeft",bindings),right=controlActionShortcut("hunt.moveRight",bindings);
  const padPause=HUNT_GAMEPAD_LABELS_V112[gamepadButtons.pause];
  const padJump=HUNT_GAMEPAD_LABELS_V112[gamepadButtons.jump],padInteract=HUNT_GAMEPAD_LABELS_V112[gamepadButtons.interact];
  const bodyAccess=`Corps réel : active « Examiner la proie vaincue » au clavier ou au toucher ; à la manette, Bas + ${padInteract}. Interagir seul (${interact}) conserve le prélèvement de la prise.`;
  const availableGrip=navigation?.availableGrip;
  const heldGrip=navigation?.heldGrip;
  const rest=navigation?.rest;
  const takeGrip=availableGrip
    ? `${availableGrip.label} à portée : ${gripInput==="toggle"?"presse":"maintiens"} Haut (${up}).`
    : null;
  let cue:string;
  if(gripExhausted&&!grounded){
    cue="■ Prise épuisée : atterris au sol ou sur une plateforme.";
  }else if(!grounded&&!climbing){
    cue=takeGrip ? `↓ En vol : ${takeGrip}` : navigation
      ? "↓ En vol : vise une réception au sol ou sur une plateforme."
      : `↓ En vol : Haut (${up}) vers une vraie prise ; vise une réception.`;
  }else if(phase==="extraction"){
    cue=`▲ Extraction : rejoins la balise, interagis (${interact} / ${padInteract}) puis embarque.`;
  }else if(phase==="trophy"){
    cue=`◆ Trophée Apex : appui dégagé, puis interagis (${interact} / ${padInteract}).`;
  }else if(climbing){
    cue=heldGrip&&!heldGrip.flexible
      ? `↔ ${heldGrip.label} : direction + Saut (${jump} / ${padJump}) pour changer de prise. Vise une réception.`
      : `↔ ${heldGrip?.label??"Canopée"} : direction pour pomper, Haut/Bas (${up} / ${down}) pour la longueur, Saut (${jump} / ${padJump}) pour lâcher.`;
  }else if(corpseNearby){
    if(rite?.operation)cue=`◇ ${rite.operation.label??"Geste rituel"} en cours. Reste sur l’appui jusqu’à la fin du geste.`;
    else if(!rite?.open)cue="◇ Corps réel : « Examiner la proie vaincue ».";
    else if(rite.worksiteLockedReason)cue=`◇ ${rite.worksiteLockedReason}`;
    else if(rite.canAnalyze)cue="◇ Analyse la proie avant le premier prélèvement pour préserver la qualité.";
    else if(rite.parts.some(part=>part.available))cue="◇ Choisis une partie disponible et vérifie l’emport prévu.";
    else if(rite.canFlay)cue="◇ Dépèce la carcasse pour accéder aux parties qui le demandent.";
    else if(rite.parts.some(part=>!part.harvested))cue="◇ Vérifie le motif de refus indiqué sous la partie voulue.";
    else cue="◇ Consulte les gestes disponibles sur cette carcasse.";
  }else if(rest?.state==="resting"&&stamina<(navigation?.minimumGripStamina??15)){
    cue=`■ Appui atteint : ${rest.label}. Récupère avant de reprendre une prise.`;
  }else if(stamina<15){
    cue="■ Endurance basse : repose-toi au sol ou sur une plateforme avant une traversée.";
  }else{
    cue=takeGrip ? `↟ ${takeGrip} La route au sol reste possible.`
      : navigation ? "↟ Approche un support réel et repère une réception. La route au sol reste possible."
      : `↟ Choisis une prise et un point de repos, puis Haut (${up}) pour monter. La route au sol reste possible.`;
  }
  const condition=toolCondition===undefined?undefined:Math.round(Math.min(100,Math.max(0,Number.isFinite(toolCondition)?toolCondition:100)));
  const full=fieldLoad&&(fieldLoad.massKg>=fieldLoad.capacityMassKg||fieldLoad.volumeUnits>=fieldLoad.capacityVolumeUnits);
  const toolSummary=toolDeposited?"Outil déposé à la forge":toolOwned===false?"Flaying Tool absent":toolOwned===true?`Outil${condition===undefined?" possédé":` ${condition}/100`}`:"Outil à vérifier";
  const packSummary=full?"Sac plein":fieldLoad?"Sac non plein":"Sac à vérifier";
  return <aside className={styles.guide} data-field-guide-v112 aria-label="Guide de terrain">
    <p data-guide-cue-v112 aria-live="polite" aria-atomic="true">{cue}</p>
    {corpseNearby&&<details data-guide-preparation-details-v112 className={styles.preparationDetails}>
      <summary data-guide-preparation-summary-v112 className={styles.preparationSummary}>Préparer · {toolSummary} · {packSummary}</summary>
      <div data-guide-preparation-v112 className={styles.preparation}>
      <p data-guide-body-access-v112>{bodyAccess}</p>
      <p>{toolDeposited?"Ton Flaying Tool est déposé à la forge. Termine le travail et reprends le même original avant les prélèvements ; aucun nouvel achat requis.":toolOwned===false?"Flaying Tool absent : acquiers-le une seule fois à l’armurerie avant de dépecer ou de prélever une partie anatomique.":
        toolOwned===true?`Flaying Tool possédé${condition===undefined?"":` · état ${condition}/100 · durée de travail ×${flayingToolWorkMultiplierV112(condition).toFixed(2)}`}. Un outil émoussé reste utilisable ; l’affûtage au poste est gratuit.`:
        "Vérifie la possession du Flaying Tool à l’armurerie et son état dans Emport avant le geste."}</p>
      {fieldLoad&&<p>Emport : {fieldLoad.massKg.toFixed(1)} / {fieldLoad.capacityMassKg} kg · {fieldLoad.volumeUnits.toFixed(1)} / {fieldLoad.capacityVolumeUnits} volumes. {full?"Sac plein : dépose une prise dans le sac de terrain avant de réessayer ; une partie refusée reste sur le corps.":"Vérifie le poids et le volume de la partie avant de confirmer ; elle doit tenir dans les deux limites."}</p>}
      <p>Analyse avant le premier prélèvement pour préserver la qualité. Les parties dépendent de l’espèce et ne repoussent pas. Une place doit aussi rester au dépôt de campagne.</p>
      </div>
    </details>}
    <details><summary>Apprendre les gestes et annulations</summary>
      <p data-guide-touch-v112>Au toucher, utilise ◀ et ▶ pour la direction, ⇧ pour grimper, ⇩ pour descendre et ⤒ pour sauter.
        « Examiner la proie vaincue » ouvre les gestes sur le corps. À la balise, touche « Interagir ».</p>
      <ol data-guide-checklist-v112>
        <li><strong>Prendre appui.</strong> Haut ({up}) près d’un arbre, d’une liane, d’une corde ou d’une chaîne. Une décoration sans prise ne permet pas de grimper. Le mode bascule se règle dans Options.</li>
        <li><strong>Traverser.</strong> Sur arbre, direction + saut ({jump}). Sur support souple, direction pompe le balancement ; Haut/Bas ({up} / {down}) règlent la longueur, saut lâche avec l’élan. Manette : {padJump} ; tactile : mêmes directions et Saut.</li>
        <li><strong>Récupérer.</strong> Vise un vrai support suivant ; évite de vider l’endurance. Après épuisement, une réception réelle est nécessaire. Les plateformes de repos et la route au sol permettent un repli.</li>
        <li><strong>Ouvrir les rites.</strong> Près d’une proie vaincue, active « Examiner la proie vaincue » avec Tab puis Entrée au clavier, ou touche le bouton. À la manette : Bas + {padInteract}, Haut/Bas pour choisir, {padJump} pour activer, {padInteract} pour fermer. Relâche les commandes après fermeture. Le temps et les ennemis continuent pendant la préparation.</li>
        <li><strong>Préparer une partie.</strong> Analyse d’abord, puis dépeçage avec le Flaying Tool si la partie le demande. L’absence d’outil, son état et les limites du sac apparaissent avant le geste. Une analyse tardive ne répare pas la qualité d’une partie déjà prise.</li>
        <li><strong>Reconnaître la prise.</strong> Le corps est la proie vaincue, le trophée est une partie prélevable, l’extraction est le trajet pour la rapporter. Préparer ou suspendre le corps ne crée pas un trophée. Un prélèvement demande une source réelle, de la place et un appui accessible. Chaque partie est unique ; une partie incompatible ou déjà prise reste indisponible.</li>
        <li><strong>Porter ou suspendre.</strong> Dépèce avant de porter le corps au sol ; un saut, une prise ou le combat le déposent. Pour suspendre, approche un vrai support compatible et libre. La suspension déplace le même corps et ne le rapporte pas au vaisseau.</li>
        <li><strong data-guide-ground-fallback-v112>Alléger le sac et se replier au sol.</strong> Gauche ({left}) / Droite ({right}) permettent de suivre le passage bas ; repère les obstacles et les vrais appuis. Pause ({pause} / {padPause}) ouvre le sac de terrain pour déposer ou reprendre une partie à portée, sur un vrai appui dégagé. La charge réduit aussi le déplacement et le saut au sol : vérifie Emport avant un obstacle. Déposer allège le chasseur, sans déplacer la prise vers l’extraction. Les prises déposées restent sur place : reprends celles que tu veux rapporter avant l’extraction. Les trophées principaux restent distincts de ce sac.</li>
        <li><strong>Annuler.</strong> Fermer le menu interrompt un geste sur le corps. Se déplacer, sauter, agir ou subir un dégât interrompt le dépeçage. Pendant les glyphes du trophée, utilise « Annuler le prélèvement » ; rien n’est consommé par une confirmation inachevée.</li>
        <li><strong>Rapporter.</strong> Interagir ({interact} / {padInteract}) à la balise après sécurisation. Attends le transport puis embarque : un abandon ne rapporte pas les prises de cette chasse.</li>
        <li><strong>Conserver au retour.</strong> Dans « Préserver les prises », nettoie, traite, sèche puis monte la partie avec les gestes manuels proposés. Le travail avance après confirmation de sauvegarde, jamais pendant l’absence. Une pièce montée peut être rangée en réserve pour libérer une place au dépôt ; l’affûtage du Flaying Tool est gratuit.</li>
      </ol>
    </details>
  </aside>;
}
