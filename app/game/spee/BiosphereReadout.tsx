import {biosphereAudit,lifeNow,SENSE_RANGE} from './biosphere';
import type {SpaceLog} from './space';
import css from './BiosphereReadout.module.css';

export function BiosphereReadout({log}:{log:SpaceLog}){
  const a=biosphereAudit(log);
  if(!a)return null;
  const signal=lifeNow(log)||(a.fleeing?'Fuite':a.tracking?'Chasse':a.moving?'Migration':'');
  return <details className={css.audit} data-biosphere="" data-grazers={a.grazers}
    data-hunters={a.hunters} data-stress={a.stress} data-food={a.food} data-life={lifeNow(log)||undefined}>
    <summary aria-label="Bilan de la biosphère">
      Faune {a.grazers+a.hunters}{a.stress>0?<em> · Sol {a.stress} %</em>:signal&&' · '+signal}
    </summary>
    <div className={css.sheet} data-biosphere-report="">
      <strong>Présences à {SENSE_RANGE} m</strong>
      <dl>
        <dt>Herbivores</dt><dd>{a.grazers}</dd>
        <dt>Prédateurs</dt><dd>{a.hunters}</dd>
        <dt>Dont juvéniles</dt><dd>{a.juveniles}</dd>
        {a.generation>0&&<><dt>Génération locale</dt><dd>{a.generation}</dd></>}
        <dt>En fuite</dt><dd>{a.fleeing}</dd>
        <dt>En chasse</dt><dd>{a.tracking}</dd>
      </dl>
      <strong>Milieux proches</strong>
      <dl>
        <dt>Réserve végétale</dt><dd>{a.food} %</dd>
        <dt>Matière organique</dt><dd>{a.litter} %</dd>
        <dt>Stress maximal du sol</dt><dd>{a.stress} %</dd>
        <dt>Forages de surface</dt><dd>{a.drills}</dd>
        {a.pioneers>0&&<><dt>Pâturages pionniers</dt><dd>{a.pioneers}</dd></>}
        {a.regrowing>0&&<><dt>Pâturages en reprise</dt><dd>{a.regrowing}</dd></>}
        {a.restored>0&&<><dt>Couvert régénéré</dt><dd>{a.restored}</dd></>}
        {a.evacuations>0&&<><dt>Départs après éboulement</dt><dd>{a.evacuations}</dd></>}
        <dt>Naissances</dt><dd>{a.births}</dd>
        <dt>Prises des prédateurs</dt><dd>{a.kills}</dd>
        <dt>Autres décès</dt><dd>{a.losses}</dd>
        <dt>Départs en migration</dt><dd>{a.migrations}</dd>
        {(a.arrivals>0||a.departures>0)&&<>
          <dt>Arrivées d’autres régions</dt><dd>{a.arrivals}</dd>
          <dt>Départs vers une autre région</dt><dd>{a.departures}</dd>
        </>}
      </dl>
      {a.awaySeconds>0&&<>
        <strong>Dont en votre absence</strong>
        <dl data-absence={a.awaySeconds}>
          <dt>Temps cumulé maximal</dt><dd>{Math.floor(a.awaySeconds/60)} min {a.awaySeconds%60} s</dd>
          <dt>Naissances</dt><dd>{a.awayBirths}</dd>
          <dt>Prises des prédateurs</dt><dd>{a.awayKills}</dd>
          <dt>Autres décès</dt><dd>{a.awayLosses}</dd>
          <dt>Départs en migration</dt><dd>{a.awayMigrations}</dd>
        </dl>
      </>}
    </div>
  </details>;
}
