import {
  earthFieldDangerAt,earthFieldTile,type EarthFieldContract,type EarthFieldView,type EarthFieldPoint,
} from '../systems/earthFieldContracts';
import {openCells} from './earthTraverse';
import {dutyGoal} from './earthLedger';

type Point=Pick<EarthFieldPoint,'x'> & {lane:number};
const xy=({x,lane}:Point)=>(x*20+10)+','+(lane*20+10);
export function EarthStrip({c,v,path=[],player,angle=0}:{c:EarthFieldContract;v?:EarthFieldView;path?:EarthFieldPoint[];player?:Point;angle?:number}){
  const n=c.tiles[0].length,goal=v?dutyGoal(c,v):undefined;
  const inside=player&&player.x>=-.6&&player.x<=n-.4&&player.lane>=-.6&&player.lane<=2.6;
  return <svg viewBox={`-2 -2 ${20*n+4} 64`} role="img" aria-label="Passages du terrain, cinq mètres par case" data-track-strip={c.id}>
    {openCells(c).map(p=>{
      const at=xy(p),cover=earthFieldTile(c,p)==='+';
      const gate=c.gates?.some(g=>xy(g.at)===at&&!v?.completed.includes(g.after));
      const risk=v?earthFieldDangerAt(c,v,p):c.hazards?.some(h=>h.cells.some(q=>xy(q)===at));
      return <g key={at} transform={'translate('+at+')'}>
        <rect x={-9.2} y={-9.2} rx="2" width={18.4} height={18.4} fill={risk?'#823928':cover?'#275753':'#17313c'}/>
        {cover&&<path d="M-7 3v4h14V3" stroke="#77c9ab" strokeWidth="1.5" fill="none"/>}
        {gate&&<path d="m-5-5 10 10M5-5-5 5" stroke="#f8a983" strokeWidth="2"/>}
        {risk&&<path d="M0-7 6 4H-6Z" fill="#ff9875"/>}
      </g>;
    })}
    {path.length>1&&<polyline points={path.map(xy).join(' ')} stroke="#7cf6d2" strokeWidth="1.6" strokeDasharray="3 2" fill="none"/>}
    {c.exits.map(p=><circle key={xy(p)} transform={'translate('+xy(p)+')'} r="6.7" fill="none" stroke="#85e0fb" strokeWidth="1.6"/>)}
    {c.goals.map((q,i)=>{
      const done=v?.completed.includes(q.id);
      if(v&&q!==goal&&!done)return null;
      return <g key={q.id} transform={'translate('+xy(q.at)+')'}>
        <rect x="-5.5" y="-5.5" width="11" height="11" fill={done?'#45716e':'#f8d18c'} transform="rotate(45)"/>
        <text y="3" textAnchor="middle" fill="#051117" fontSize="9" fontWeight={800}>{done?'✓':i+1}</text>
      </g>;
    })}
    {v&&<circle transform={'translate('+xy(v)+')'} r="8" strokeWidth="1.3" fill="none" stroke="#7cf6d2"/>}
    {player&&inside&&<path transform={`translate(${xy(player)}) rotate(${angle*180/Math.PI})`} d="M9 0-5-5-3 0-5 5Z" fill="#edfff8" stroke="#081214" strokeWidth="1.7"/>}
  </svg>;
}
