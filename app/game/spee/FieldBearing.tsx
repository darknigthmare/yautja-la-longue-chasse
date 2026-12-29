import type {WorldHazard} from '../systems/worldBlueprints';
import type {surveyStatus} from './fieldSurvey';
import css from './ExoHud.module.css';

export type FieldBearingData=ReturnType<typeof surveyStatus>;
const danger:Record<WorldHazard['kind'],string>={
  'deep-mud':'Vase','predatory-flora':'Plantes carnivores','flash-flood':'Crue',
  'thin-ice':'Glace mince','falling-ice':'Chute de glace',whiteout:'Blizzard',
  lava:'Lave','steam-vent':'Vapeur','ash-squall':'Cendres','tidal-surge':'Marée',
  'sand-collapse':'Sable instable','glass-storm':'Verre en suspension','heat-burst':'Chaleur',
  'rogue-wave':'Lame de fond','electrical-surge':'Arc électrique','abyssal-vent':'Évent',
  'spore-cloud':'Spores','mycelial-snare':'Mycélium','acid-bloom':'Acide',
  'gravity-pulse':'Gravité','nanite-field':'Nanites','laser-grid':'Lasers',
};
export function FieldBearing({cue,act}:{cue:NonNullable<FieldBearingData>;act:(a:'scan'|'interact')=>void}){
  const {w,plan,line,way,turn,warning,threat,aiming,trap,goal,reached}=cue;
  const n=way.distance,label=n>999?Math.round(n/1000).toLocaleString('fr-FR')+' km':n.toFixed(n>=100?0:1).replace('.',',')+' m';
  const action=reached&&goal&&(goal.action==='scan'||goal.action==='interact')?goal.action:aiming>=0?'scan':undefined;
  const mark=w.contacts[threat];
  return <div className={css.field} data-survey={goal?.role??(w.aboard?'aboard':'approach')} data-warning={warning||!!mark||undefined}>
    <div><b style={{transform:'rotate('+turn+'rad)'}}>↑</b> {label}　·　{w.stamps.length}/{plan.goals.length}</div>
    <div>{line}</div>
    <em>{mark?'Esquive · '+(mark.timer/60).toFixed(1)+' s':warning?
      danger[plan.trap.kind]+(trap.ahead?' · Écartez-vous':' · Danger'):cue.route}</em>
    {reached&&goal?.action==='hold'&&<div>Rester immobile · {Math.ceil((goal.hold-w.held)/60)} s
      <progress max={goal.hold} value={w.held}/></div>}
    {action&&<button data-survey-action={action} onClick={e=>{act(action);e.currentTarget.blur();}}>
      {action==='scan'?reached&&goal?.action==='scan'?'X · Scanner':'X · Observer':'E · Activer'}</button>}
  </div>;
}
