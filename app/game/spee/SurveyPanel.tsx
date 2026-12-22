import { BODY } from './solar';
import { utc } from './SolarPanel';
import type { Expedition, Frame } from './Expedition';
import css from './SpeeMode.module.css';

export function duration(seconds:number) {
  const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60;
  return (hours>=24?Math.floor(hours/24)+' j ':'')+(hours?hours%24+' h ':'')+
    (minutes||hours?minutes+' min ':'')+(!hours?Math.floor(seconds%60)+' s':'');
}
const km=(m:number)=>Math.round(m/1000).toLocaleString('fr-FR')+' km';

export function Transit({game,f}:{game:Expedition;f:Frame}) {
  const {s,crossing:t}=f;
  if(!t) return null;
  const fraction=t.travel/t.total;
  return <>
    <div className={css.mission}>
      <div className={css.eyebrow}>{s.abort?'Retour d’urgence':'Navigation'} <i/> {Math.floor(100*fraction)} %</div>
      <h2>{s.abort?'Cap sur ':BODY[s.location].name+' → '}{BODY[t.destination].name}</h2>
      <small>{km(t.speed)}/s · ×{f.elapsedRate.toLocaleString('fr-FR')}</small>
    </div>
    <div className={css.telemetry}>
      <small>Distance restante</small><strong>{km(t.remaining)}</strong>
      <small>Arrivée {utc(f.jd+t.eta/86400).replace('T',' ')} UTC</small>
    </div>
    <div className={css.transit}>
      <strong>{duration(t.eta)} de vol</strong>
      <progress aria-label="Distance parcourue" value={fraction} max={1}/>
      <small>Propulsion fictive · Cible agrandie</small>
      <div className={css.row}>
        <button data-spee-action="fast" aria-pressed={s.fast} onClick={()=>game.command('fast')}><kbd>F</kbd>{s.fast?'Ralentir':'Accélérer'}</button>
        {!s.abort&&<button data-spee-action="back" onClick={()=>game.command('back')}><kbd>X</kbd>Demi-tour</button>}
      </div>
    </div>
  </>;
}

export function SurveyMap({f}:{f:Frame}) {
  const {s,samples}=f;
  const anchor=s.insertion==='ship'?s.ship:s.zone;
  const toSVG=({x,z}:{x:number;z:number})=>
    [75+x,25+z] as const;
  const points=[...samples,anchor];
  const [x,y]=toSVG(s.player);
  const [a,b]=toSVG(anchor);
  const markerX=Math.max(6,Math.min(x,144)),markerY=Math.max(6,Math.min(104,y));
  return <div className={css.minimap+' '+css.survey}>
    <svg viewBox="0 0 150 110" role="img" aria-label="Dépôts et point de retour, nord en haut">
      <g stroke="#98dbff33" fill="none">
        {[20,40,60,80].map(r=><circle key={r} cx={75} cy={25} r={r}/>)}
        <path d="M75 0V110M0 25H150"/>
      </g>
      <polyline stroke="#96d7d766" strokeWidth="1" strokeDasharray="3,3" fill="none"
        points={[anchor,...points].map(p=>toSVG(p).join(',')).join(' ')}/>
      <g fill="#e1fff7" fontSize="9" fontFamily="monospace">
        <path d={`M${a} ${b-5}l5 5-5 5-5-5Z`} fill="#fff"/>
        <text x="8" y="13">N ↑</text>
        <text x="108" y="101">20 m</text>
        <path d="M10 100h20" stroke="#fff"/>
        {samples.map((p,i)=>{
          const [sx,sy]=toSVG(p);
          return <g key={i} transform={`translate(${sx} ${sy})`}>
            <circle r={7} fill={i<s.samples?'#25504b':i===s.samples?'#ffc775':'#38505a'}/>
            <text textAnchor="middle" y={3} fill={i===s.samples?'#161c1a':'white'}>{i<s.samples?'✓':i+1}</text>
          </g>;
        })}
      </g>
      <path d="M0 -7L5 5 0 3-5 5Z" fill="#6dfbe8" stroke="#072d30"
        transform={`translate(${markerX} ${markerY}) rotate(${s.yaw*180/Math.PI})`}/>
    </svg>
  </div>;
}
