"use client";

import type { SaveGame } from "./types";
import { galacticChronologyV1, HISTORICAL_AVP_EVENT_YEAR_V1,
  HISTORICAL_FILM_FATES_V1 } from "./systems/galacticChronologyV1";

import { KNOWN_YOUNG_BLOOD_COMPANIONS_V1 } from "./systems/knownYoungBloodCompanionsV1";
import { historicalDeparturePendingV1 } from "./systems/historicalDepartureV1";

/** Read-only clock derived from real completed routes, not the browser time.
 * No date buttons or fake "jump to film" purchases. */
export default function GalacticChronologyPanelV1({ save }: { save: SaveGame }) {
  const t=galacticChronologyV1(save);
  const before=t.year!==null&&t.year<HISTORICAL_AVP_EVENT_YEAR_V1;
  const after=t.year!==null&&t.year>=HISTORICAL_AVP_EVENT_YEAR_V1;
  const living=HISTORICAL_FILM_FATES_V1.filter(person=>t.year!==null&&t.year<person.fateYear);
  const departed=HISTORICAL_FILM_FATES_V1.filter(person=>t.year!==null&&t.year>=person.fateYear);
  const historicalSuccessors=KNOWN_YOUNG_BLOOD_COMPANIONS_V1.filter(heir=>
    heir.sourceStatus.startsWith("original-memorial") &&
    HISTORICAL_FILM_FATES_V1.some(person=>person.successorId===heir.id&&t.year!==null&&t.year>=person.fateYear));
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
      {t.completedVoyageSequence} arrivée(s) identifiées dans le journal.
      {t.nextYear!==null?" Prochain cycle : "+t.nextYear+" dans "+t.nextVoyages+" arrivée(s) validée(s).":
        "Dernier cycle de l'échelle actuellement disponible."}
    </p>
    {t.status!=="mainline" && <p>Termine un accès au voyage spatial et un journal de route valide avant de rencontrer les chasseurs de l'histoire principale.</p>}
    <div data-historical-yautja-phase={t.year===null?"unreached":after?"avp-fate":departed.length?"early-film-events":"alive"}>
      <strong>{t.year===null?"Aucun ancrage galactique attesté":
        before?"Le monde évolue avant le rite AVP de 2004":
          "Le rite AVP appartient au passé, les chasseurs survivants conservent leurs propres chroniques"}</strong>
      {!!living.length && <ul>{living.map(person=><li key={person.id}>
        {person.sourceCharacter} — encore vivant sur la ligne principale jusqu'au départ pour {person.film} en {person.fateYear},
        sous conditions de contrat et d'alcôve
      </li>)}</ul>}
      {!!departed.length && <ul>{departed.map(person=><li key={person.id}>
        {person.sourceCharacter} — départ historique de {person.film} ({person.fateYear}) déjà passé.
        Aucun contrat n'annule sa destinée, aucune arme n'est transférée
      </li>)}</ul>}
      {!!historicalSuccessors.length && <p>Représentants mémoriels originaux ouverts après leur époque :
        {" "}{historicalSuccessors.map(x=>x.name).join(", ")}.
        Ils conservent des identités séparées, sans relation familiale canonique supposée.</p>}
      {historicalDeparturePendingV1(save) && <p role="status">
        Un ancien équipage doit encore être réconcilié : le prochain voyage validé libérera son quartier.
        Il est déjà indisponible en chasse et invisible à bord après l'événement.
      </p>}
    </div>
    <p><small>Les autres personnages ont leurs propres continuités : Exalted et Dark sont des invités de fan-game,
      Dek/Thia/Bud appartiennent au futur lointain de Badlands sans année canonique précise. Le modèle ne donne
      ni équipements historiques, ni rang, ni propriété automatique.</small></p>
  </details>;
}
