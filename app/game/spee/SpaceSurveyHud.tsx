import type {SpaceLog} from './space';
import {surveyInfo,type SurveyAction,type SurveyTarget} from './spaceSurvey';
import css from './SpaceSurveyHud.module.css';

const metres=(value:number)=>Math.round(value).toLocaleString('fr-FR')+' m';
const degrees=(r:number)=>Math.round(Math.abs(r)*180/Math.PI)+'°';
function guidance(t:SurveyTarget){
  if(t.ready)return 'Verrouillé';
  const horizontal=Math.abs(t.yaw)>.04?(t.yaw>0?'→ ':'← ')+degrees(t.yaw):'';
  const vertical=Math.abs(t.pitch)>.04?(t.pitch>0?'↑ ':'↓ ')+degrees(t.pitch):'';
  return [horizontal,vertical].filter(Boolean).join(' · ')||'Approche';
}

export function SpaceSurveyHud({log,onAction}:{log:SpaceLog;onAction:(action:SurveyAction)=>void}){
  const s=log.survey,info=surveyInfo(log);
  if(!s||!info)return null;
  const {aim,ore,warning,phase}=info;
  const drone=aim&&aim.id>=3;
  const done=phase==='complete',scan=phase==='scanning',safe=phase==='recovery';
  const alert=warning||s.impact>0||s.collision>0||!!log.warning;
  const title=done?'Secteur épuisé':safe?'Bouclier en recharge':scan?'Balayage orbital':
    aim?(drone?'Drone '+(aim.id-2):'Filon '+(aim.id+1))+' · '+metres(aim.range):'Prospection';
  const text=done?'Minerai transféré au hangar':safe?'Drones en veille · '+Math.ceil(s.recovering)+' s':
    s.collision?'Frein de proximité · recule':scan?'Recherche de minerai et de drones':
    warning?'Tir dans '+s.attack.toFixed(1)+' s · '+(s.scanner?'esquive':'L pour brouiller'):
    s.impact>0?'Impact sur le bouclier':s.impact<0?'Tir évité':
    log.warning?log.warning:info.blocked?'Tir bloqué · vaisseau-mère':aim?
      guidance(aim)+' · '+(drone?'Arrêt '+s.hits[aim.id]+'/2':
        s.stock[aim.id]+' minerai · '+s.hits[aim.id]+'/3'):'';
  return <section className={css.readout} aria-label="Prospection orbitale" data-survey-phase={phase}
    data-survey-target={aim?.id} data-survey-ore={ore} data-warning={alert}>
    <div className={css.row}>
      <strong>{title}</strong>
      <span>{ore}/6 extraits</span>
      <span className={css.shield}>Bouclier {Math.ceil(s.shield)} %</span>
    </div>
    <div className={css.bar} role="progressbar" aria-label="Bouclier" aria-valuenow={Math.ceil(s.shield)}
      aria-valuemin={0} aria-valuemax={100}><i style={{transform:'scaleX('+s.shield/100+')'}}/></div>
    <div className={css.hint}>{text}</div>
    <div className={css.controls}>
      {!done&&<>
        <button data-spee-action="survey-scan" disabled={!!(s.scanner||safe||scan)}
          onClick={e=>{onAction('scan');e.currentTarget.blur();}}>
          <kbd>L</kbd>{s.scanner?Math.ceil(s.scanner)+' s':s.active?'Brouiller':'Scanner'}
        </button>
        <button data-spee-action="survey-beam" disabled={!info.canFire}
          onClick={e=>{onAction('beam');e.currentTarget.blur();}}>
          <kbd>G</kbd>{drone?'Neutraliser':'Extraire'}
        </button>
      </>}
      <button data-spee-action="survey-leave" onClick={e=>{onAction('leave');e.currentTarget.blur();}}>
        {done?'Terminer':'Quitter'}
      </button>
    </div>
  </section>;
}
