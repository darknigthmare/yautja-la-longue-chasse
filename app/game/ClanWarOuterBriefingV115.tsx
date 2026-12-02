import type {OuterFocusV115,WarOperationsStateV115} from "./systems/clanWarOperationsV115";
import type {WarRulesV6} from "./systems/clanWarBibleV6";
import {buildWarOuterBriefingV115} from "./systems/clanWarOuterBriefingV115";
import styles from "./ClanWarOuterBriefingV115.module.css";

interface Props {
  state:WarOperationsStateV115;rules:WarRulesV6;targetId:string;
  teamIds:readonly string[];selectedPassageIds?:readonly string[];
  focus:OuterFocusV115;onFocusChange:(focus:OuterFocusV115)=>void;
  disabled?:boolean;issue?:string|null;
}
const durationLabel=(milliseconds:number)=>Math.ceil(milliseconds/1000)+" s";
export default function ClanWarOuterBriefingV115({
  state,rules,targetId,teamIds,selectedPassageIds,focus,onFocusChange,disabled=false,issue=null,
}:Props){
  const briefing=buildWarOuterBriefingV115(state,rules,targetId,teamIds,selectedPassageIds);
  const selectedFocus=briefing?.focuses.find(option=>option.focus===focus);
  return <section className={styles.briefing} aria-label="Préparation des opérations déléguées" data-war-outer-briefing>
    <h4>Feuille de départ</h4>
    {!briefing?<p>Choisissez un théâtre et de une à quatre équipes pour comparer leurs mandats.</p>:<>
      <dl className={styles.summary}>
        <div><dt>Effectifs aptes</dt><dd>{briefing.fitMembers} / {briefing.fullMembers}</dd></div>
        <div><dt>Préparation relative</dt><dd>{briefing.readinessPercent} %</dd></div>
        <div><dt>Entretien au départ</dt><dd>{briefing.upkeepRav} RAV / {briefing.availableRav} disponibles</dd></div>
        <div><dt>Commandement</dt><dd>{briefing.commandPoints} PC</dd></div>
        <div><dt>Durée prévue</dt><dd>{briefing.durationMs===null?"Aucun trajet autorisé":durationLabel(briefing.durationMs)}</dd></div>
        <div><dt>Mandats en route</dt><dd>{state.outer.length} / 3</dd></div>
      </dl>
      <p className={styles.note}>La préparation tient compte des membres aptes et de leur fatigue. Les capacités ci-dessous décrivent votre détachement ; elles ne prédisent ni l&apos;opposition ni le résultat.</p>
      <div className={styles.focuses} role="group" aria-label="Comparer les consignes">
        {briefing.focuses.map(option=><button type="button" key={option.focus}
          className={styles.focus} aria-pressed={focus===option.focus} disabled={disabled}
          onClick={()=>onFocusChange(option.focus)} data-war-outer-focus={option.focus}>
          <strong>{option.label}</strong><span>Capacité initiale du détachement : {option.capacity}</span>
          <small>{focus===option.focus?"Consigne retenue":"Comparer cette consigne"}</small>
        </button>)}
      </div>
      {selectedFocus&&<div className={styles.focusDetail}><p>{selectedFocus.basis}</p><p>{selectedFocus.effect}</p></div>}
      <details className={styles.dossier}><summary>Effectifs et dossier de préparation</summary>
      <ul className={styles.teams}>{briefing.teamRows.map(team=><li key={team.id}>
        <strong>{team.name}</strong> · {team.fitMembers}/{team.fullMembers} aptes · fatigue {team.fatigue}
        {team.engaged&&<strong> · déjà engagé</strong>}
      </li>)}</ul>
      {briefing.routeNames.length>0&&<p><strong>Itinéraire retenu :</strong> {briefing.routeNames.join(" → ")}.</p>}
      {briefing.routes.length>1&&<p className={styles.note}>Durées des routes proposées : {briefing.routes.map(route=>
        (route.primary?"itinéraire optimal":route.id)+" "+durationLabel(route.durationMs)).join(" · ")}. L&apos;itinéraire choisi reste celui du sélecteur territorial.</p>}
      {briefing.incidents.length>0?<details><summary>{briefing.incidents.length} aléa(s) public(s) sur cet itinéraire</summary>
        <ul>{briefing.incidents.map(incident=><li key={incident.passageId}>
          <strong>{incident.passageName} :</strong> {incident.sourceNote}
        </li>)}</ul>
      </details>:briefing.selectedRouteId&&<p className={styles.note}>Aucun aléa consigné sur cet itinéraire ; cela ne garantit pas la réussite.</p>}
      <p className={styles.note}>Briefing disponible au départ : renseignements {briefing.briefing.intel?"confirmés":"non confirmés"}, relais {briefing.briefing.weakened?"affaibli":"non confirmé"}, escorte {briefing.briefing.escorted?"reconnue":"non reconnue"}, pression {briefing.briefing.pressure}. Ces informations seront figées au départ.</p>
      </details>
      <p className={styles.note}>Les équipes restent engagées jusqu&apos;au retour. Un rappel conserve son délai ; le rapport final est reçu une seule fois dans cette session de guerre.</p>
    </>}
    {issue&&<p className={styles.issue} role="status">{issue}</p>}
  </section>;
}
