"use client";

import type { SaveGame } from "./types";
import { galacticChronologyV1, HISTORICAL_AVP_EVENT_YEAR_V1,
  HISTORICAL_AVP_DEPARTURE_IDS_V1 } from "./systems/galacticChronologyV1";
import { HISTORICAL_YOUNG_BLOODS_V1 } from "./systems/historicalYoungBloodsV1";
import { KNOWN_YOUNG_BLOOD_COMPANIONS_V1 } from "./systems/knownYoungBloodCompanionsV1";
import { historicalDeparturePendingV1 } from "./systems/historicalDepartureV1";

/** Read-only clock derived from real completed routes, not the browser time.
 * No date buttons or fake "jump to film" purchases. */
export default function GalacticChronologyPanelV1({ save }: { save: SaveGame }) {
  const t=galacticChronologyV1(save);
  const before=t.year!==null&&t.year<HISTORICAL_AVP_EVENT_YEAR_V1;
  const after=t.year!==null&&t.year>=HISTORICAL_AVP_EVENT_YEAR_V1;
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
    <div data-historical-yautja-phase={before?"alive":after?"film-fate":"unreached"}>
      <strong>{before?"Les Young Blood de Bouvetøya sont encore vivants":
        after?"Le rite de Bouvetøya appartient au passé":"Aucun ancrage galactique attesté"}</strong>
      {before && <ul>{HISTORICAL_YOUNG_BLOODS_V1.map(person=><li key={person.id}>
        {person.name} — recrutables sous conditions avant l'appel du rite de 2004, puis départ obligatoire
      </li>)}</ul>}
      {after && <p>Scar, Celtic et Chopper sont partis pour le rite historique de 2004. Leur destin filmique n'est pas modifié par un contrat.
        Les trois nouveaux porteurs de mémoire deviennent accessibles selon rang, honneur et quêtes :
        {" "}{KNOWN_YOUNG_BLOOD_COMPANIONS_V1.filter(x=>x.sourceStatus.startsWith("original-memorial")).map(x=>x.name).join(", ")}.</p>}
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
