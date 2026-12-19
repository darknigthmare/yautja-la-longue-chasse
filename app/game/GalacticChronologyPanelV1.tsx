"use client";

import type { SaveGame } from "./types";
import { galacticChronologyV1, HISTORICAL_AVP_EVENT_YEAR_V1,
  HISTORICAL_FILM_FATES_V1 } from "./systems/galacticChronologyV1";

import { KNOWN_YOUNG_BLOOD_COMPANIONS_V1 } from "./systems/knownYoungBloodCompanionsV1";
import { historicalDeparturePendingV1 } from "./systems/historicalDepartureV1";
import { historicalCompanionDeadlinesV13 } from "./systems/historicalCompanionDeadlinesV13";
import { inspectExpeditionRoster } from "./systems/planetInsertion";
import { infestationCampaignEntryV1, infestationCampaignFlagsOfV1, ISLES_INFESTATION_CHRONOLOGY_RULES_V1 } from "./isles/islesInfestationKitChronologyV1";
import { ISLES_PROFILE_KEY_V1 } from "./isles/islesSaveV1";
import { useMemo, useSyncExternalStore } from "react";

/** The raw Isles profile of this device (yautja.isles.profile.v1): empty on the server and when storage is unavailable. */
const readIslesProfileRawV1 = () => { try { return window.localStorage.getItem(ISLES_PROFILE_KEY_V1) ?? ""; } catch { return ""; } };
const watchIslesProfileV1 = (changed: () => void) => { window.addEventListener("storage", changed); return () => window.removeEventListener("storage", changed); };


/** Read-only clock derived from real completed routes, not the browser time.
 * No date buttons or fake "jump to film" purchases. */
export default function GalacticChronologyPanelV1({ save }: { save: SaveGame }) {
  const t=galacticChronologyV1(save);
  const threatened=historicalCompanionDeadlinesV13(save).entries.filter(entry=>
    entry.state==="active"||entry.state==="contact"||entry.state==="pending-reconciliation");
  const urgent=threatened.filter(entry=>entry.priority!=="later");
  const before=t.year!==null&&t.year<HISTORICAL_AVP_EVENT_YEAR_V1;
  const after=t.year!==null&&t.year>=HISTORICAL_AVP_EVENT_YEAR_V1;
  const roster=inspectExpeditionRoster(save.expeditionRoster,save.createdAt);
  const deceasedIds=new Set<string>(roster.state?.members.filter(member=>member.availability==="dead")
    .map(member=>member.id)??[]);
  const deceased=HISTORICAL_FILM_FATES_V1.filter(person=>deceasedIds.has(person.id));
  const living=HISTORICAL_FILM_FATES_V1.filter(person=>
    !deceasedIds.has(person.id)&&t.year!==null&&t.year<person.fateYear);
  const departed=HISTORICAL_FILM_FATES_V1.filter(person=>
    !deceasedIds.has(person.id)&&t.year!==null&&t.year>=person.fateYear);
  const historicalSuccessors=KNOWN_YOUNG_BLOOD_COMPANIONS_V1.filter(heir=>
    heir.sourceStatus.startsWith("original-memorial") &&
    HISTORICAL_FILM_FATES_V1.some(person=>person.successorId===heir.id&&t.year!==null&&t.year>=person.fateYear));
  // The rite of the Seeding (The Isles · Infestation): a chronology note only, from its rank; it changes nothing in the campaign.
  const islesRaw=useSyncExternalStore(watchIslesProfileV1,readIslesProfileRawV1,()=>"");
  const islesFlags=useMemo(()=>infestationCampaignFlagsOfV1(islesRaw),[islesRaw]);
  const semis=infestationCampaignEntryV1(ISLES_INFESTATION_CHRONOLOGY_RULES_V1,{flags:islesFlags,rank:save.profile?.rankId??""});
  return <details data-galactic-chronology-v1
    style={{padding:12,margin:"9px 0",border:"1px solid #56706a",borderRadius:6,
      background:"#14252a",color:"#e4eadc"}}>
    <summary style={{cursor:"pointer",fontWeight:700,color:"#d9cfaa"}}>
      Chronologie galactique · {t.year===null?"non établie":t.year} · {t.era}
    </summary>
    <p>Année de la ligne principale calculée depuis les arrivées spatiales enregistrées.
      Les seuils voyages/années sont des paramètres proposés pour la campagne, pas des dates de la bible validées.
      Les voyages Warp historiques sont des branches séparées et ne font pas reculer cette année.</p>
    <p data-chronology-completed-trips={t.completedVoyageSequence}>
      L’époque déjà vécue est conservée. Seule une nouvelle arrivée confirmée peut faire avancer cette chronologie.
      {t.nextYear!==null?" Prochain cycle : "+t.nextYear+" dans "+t.nextVoyages+" arrivée(s) validée(s).":
        "Dernier cycle de l'échelle actuellement disponible."}
    </p>
    {t.status!=="mainline" && <p>Termine un accès au voyage spatial et un journal de route valide avant de rencontrer les chasseurs de l’histoire principale.</p>}
    {!!threatened.length && <section data-personal-quest-deadlines-v1 style={{padding:"12px",
      border:"1px solid #806d47",borderRadius:6,background:"#1e2728"}}>
      <strong>Préparer les départs de tes compagnons · {threatened.length} dossier(s)</strong>
      {!!urgent.length && <p role="status">Attention : {urgent.length} compagnon(s) ou reconnaissance(s) doivent être
        terminés avant un prochain seuil historique. Tu peux retarder le voyage pour finir leurs missions
        de loyauté. Un rang qui ne change pas l’année ne déclenche aucune disparition.</p>}
      <ul>{threatened.map(entry=><li key={entry.id} data-personal-quest-deadline={entry.id}
        data-departure-priority={entry.priority}
        style={{padding:"7px 0",borderBottom:"1px solid #42544a"}}>
        <strong>{entry.name}</strong> — {entry.film}, départ {entry.fateYear}.
        {" "}{entry.arrivalsRemaining===0
          ?"Échéance déjà atteinte : départ en attente de réconciliation."
          : entry.arrivalsRemaining===1
            ?"Dernier voyage possible : la prochaine arrivée interstellaire confirmée déclenchera sa sortie."
            : entry.arrivalsRemaining+" arrivées spatiales restent avant le seuil."}
        <div style={{fontSize:12,opacity:.9,marginTop:4}}>
          {entry.state==="contact"?"Contact personnel en cours. ":
            "Loyauté "+entry.loyaltyCompleted+"/"+entry.loyaltyTotal+" chapitre(s) terminé(s). "}
          {entry.loyaltyPendingDebrief?"Débrief en attente aux archives. ":""}
          {entry.farewellTotal>0
            ?"Adieux : "+entry.farewellCompleted+"/"+entry.farewellTotal+" échanges conservés. ":""}
          {entry.farewellAvailable&&entry.farewellCompleted<entry.farewellTotal
            ?"Les adieux sont ouverts aux archives avant le prochain seuil. ":""}
          {entry.paidBerth?"Alcôve installée ou chantier réservé. ":""}
          {entry.inFieldRoster?"Présent au roster de chasse. ":""}
        </div>
        <div style={{fontSize:12,marginTop:4,color:"#ead9ae"}}>{entry.nextAction}</div>
        <div style={{fontSize:11,marginTop:4}}>
          Après son départ, un porteur original de mémoire ({entry.successorId})
          pourra être rencontré sous conditions, sans copie de l’acteur historique.
        </div>
      </li>)}</ul>
    </section>}
    <div data-historical-yautja-phase={t.year===null?"unreached":after?"avp-fate":departed.length?"early-film-events":"alive"}>
      <strong>{t.year===null?"Aucun ancrage galactique attesté":
        before?"Le monde évolue avant le rite AVP de 2004":
          "Le rite AVP appartient au passé, les chasseurs survivants conservent leurs propres chroniques"}</strong>
      {!!living.length && <ul>{living.map(person=><li key={person.id}>
        {person.sourceCharacter} — rencontre historique possible avant {person.film} en {person.fateYear},
        selon son dossier de campagne, son contrat et son alcôve
      </li>)}</ul>}
      {!!departed.length && <ul>{departed.map(person=><li key={person.id}>
        {person.sourceCharacter} — départ historique de {person.film} ({person.fateYear}) déjà passé.
        Aucun contrat n’annule sa destinée, aucune arme n’est transférée
      </li>)}</ul>}
      {!!deceased.length && <section data-historical-deaths-v9>
        <strong>Morts consignées dans cette campagne</strong>
        <ul>{deceased.map(person=><li key={person.id} data-historical-death-v9={person.id}>
          {person.sourceCharacter} — sa mort est déjà inscrite dans le registre de chasse.
          Ses rapports restent conservés ; aucune arrivée ultérieure ne lui attribue un nouveau départ.
        </li>)}</ul>
      </section>}
      {!!historicalSuccessors.length && <p>Représentants mémoriels originaux ouverts après leur époque :
        {" "}{historicalSuccessors.map(x=>x.name).join(", ")}.
        Ils conservent des identités séparées, sans relation familiale canonique supposée.</p>}
      {historicalDeparturePendingV1(save) && <p role="status">
        Un ancien équipage doit encore être réconcilié : le prochain voyage validé libérera son quartier.
        Il est déjà indisponible en chasse et invisible à bord après l’événement.
      </p>}
    </div>
    {semis.reason!=="rank" && <p data-isles-infestation-chronology-v1={semis.flag} data-isles-infestation-rite-done={semis.done?"yes":"no"}>
      <strong>{semis.dateLabel}</strong> — {semis.summary} {semis.done?"Le rite a été tenu : l’entrée est close.":"Le rite se joue dans le mode Infestation des Îles ; il ne change rien à cette campagne."}
    </p>}
    <p><small>Les autres personnages ont leurs propres continuités : Exalted et Dark sont des invités de fan-game,
      Dek/Thia/Bud appartiennent au futur lointain de Badlands sans année canonique précise. Le modèle ne donne
      ni équipements historiques, ni rang, ni propriété automatique.</small></p>
  </details>;
}
