import {
  FLIGHT_CLIFFS_XVIII, WYRM_GALLERIES_XVIII, WYRM_ESCORT_XIX, mountEscortGuideXIX, type MountTerrainStateXVIII,
} from './systems/mobility/mountTerrainXVIII';
import type {MountRideCourseV156} from './systems/mobility/mountRidingV156';

export default function MountTerrainMapXVIII({course,terrain}:{course:MountRideCourseV156;terrain:MountTerrainStateXVIII}) {
  const guide=mountEscortGuideXIX(course);
  const layout=terrain.kind==='flight'?FLIGHT_CLIFFS_XVIII:guide?WYRM_ESCORT_XIX:WYRM_GALLERIES_XVIII;
  const {depot,gates}=layout;
  return <>
    {terrain.kind==='flight'?<>
      <rect width="1000" height="620" rx="18" fill="#112631"/>
      <path d="M0 284 L221 112 388 186 592 28 815 194 1000 74 V0 H0Z" fill="#203c4a"/>
      <path d="M0 601 L205 351 354 442 550 280 741 396 1000 209 V620 H0Z" fill="#1b333b"/>
      <path d="M0 363 Q348 225 695 392 T1000 311 M0 381 Q348 243 695 410 T1000 330" fill="none" stroke="#7caeaf" opacity=".18" strokeWidth="6"/>
      {FLIGHT_CLIFFS_XVIII.crags.map(crag=><g key={crag.x}>
        <rect x={crag.x-14} y={crag.y-14} width={crag.w+28} height={crag.h+28} rx="14" fill="none" stroke="#a68157" strokeDasharray="4 7"/>
        <path d={`M${crag.x} ${crag.y+crag.h} v${-crag.h*.56} l${crag.w*.24} ${-crag.h*.44} h${crag.w*.48} l${crag.w*.28} ${crag.h*.45} v${crag.h*.55}Z`} fill="#514a44" stroke="#b99362" strokeWidth="2"/>
        <path d={`M${crag.x+16} ${crag.y+crag.h-14} l${crag.w*.25} ${-crag.h*.66} h${crag.w*.45}`} fill="none" stroke="#a7845c" opacity=".5" strokeWidth="2"/>
        <text x={crag.x+crag.w/2} y={crag.y+crag.h*.6} fill="#f1d6b3" fontSize="19" textAnchor="middle">{crag.height} u</text>
      </g>)}
      {FLIGHT_CLIFFS_XVIII.currents.map(c=><g key={c.x} data-mount-current>
        <circle cx={c.x} cy={c.y} r={c.radius} fill="#4fa29d" fillOpacity=".15" stroke="#71b9bf" strokeDasharray="9 11"/>
        <path d={`M${c.x-44} ${c.y+48} q38 12 70 -18 l-16 0 m16 0 l-4 16`} fill="none" stroke="#81cacc" strokeWidth="4"/>
      </g>)}
      <circle cx={gates[2].x} cy={gates[2].y} r={gates[2].radius} fill="#324845" stroke="#add9bf" strokeDasharray="5 7" strokeWidth="4"/>
      <text x={gates[2].x} y={gates[2].y-76} fill="#c6e3cf" textAnchor="middle" fontSize="17">PERCHOIR</text>
    </>:<>
      <rect width="1000" height="620" rx="18" fill="#251c17"/>
      {WYRM_GALLERIES_XVIII.soil.map(r=><rect key={r.x} x={r.x} y={r.y} width={r.w} height={r.h} rx="9" fill={terrain.underground?'#855c3d':'#5e4434'}/>)}
      <path d={guide?'M140 490 H782':'M141 498 H784 V145 H145Z'} fill="none" stroke="#ddae76" strokeWidth="3" strokeDasharray="4 13" opacity=".6"/>
      {WYRM_GALLERIES_XVIII.rock.map(r=><g key={r.x}>
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="11" fill="#3e3732" stroke="#87684e" strokeWidth="4"/>
        <path d={`M${r.x+14} ${r.y+r.h-24} l${(r.w-26)*.42} -36 12 -29 ${(r.w-26)*.4} -43`} fill="none" stroke="#a38062" strokeWidth="3" opacity=".6"/>
      </g>)}
      <text x="470" y="321" textAnchor="middle" fill="#dcc29d" fontSize="19">ROCHE DURE</text>
      {terrain.cavityFound&&<ellipse data-mount-cavity cx={gates[1].x} cy={gates[1].y} rx="64" ry="78" fill="#35273b" stroke="#c9a6db" strokeWidth="3"/>}
      {terrain.opening&&<g data-mount-opening><ellipse cx={terrain.opening.x} cy={terrain.opening.y} rx="26" ry="18" fill="#251e1e" stroke="#e9bf88" strokeWidth="4"/>
        <text x={terrain.opening.x} y={terrain.opening.y-28} fill="#f3d2a8" fontSize="17" textAnchor="middle">OUVERTURE</text></g>}
    </>}
    <circle cx={depot.x} cy={depot.y} r={depot.radius} fill="#25453f" stroke="#9bd8b9" strokeWidth="3"/>
    <text x={depot.x} y={depot.y+depot.radius+23} textAnchor="middle" fill="#c6ebd8" fontSize="17">{terrain.kind==='flight'?'CORNICHE':'REFUGE'}</text>
    {gates.map((g,i)=>{
      if(guide?(i===1&&course.checkpoint>=2)||(i===2&&course.checkpoint<2):terrain.kind==='burrow'&&i===1&&!terrain.cavityFound)return null;
      return <g key={g.title}>
        <circle cx={g.x} cy={g.y} r={g.radius} fill="none" stroke={i<course.checkpoint?'#83d1ae':i===course.checkpoint?'#ffdf9a':'#ab9981'} strokeWidth={i===course.checkpoint?4:2}/>
        <text x={g.x} y={g.y+7} textAnchor="middle" fill="#fff" fontSize="23">{i+1}</text>
      </g>;
    })}
    {guide&&<g data-wyrm-guide transform={`translate(${guide.x} ${guide.y})`}>
      <ellipse cy="13" rx="12" ry="6" fill="#1d1918"/>
      <path d="M-8 10 V-2 L-5 -7 H5 L8 -2 V10 M-3 10 V5 M3 10 V5" fill="#554247" stroke="#ffe4ae" strokeWidth="2" strokeLinejoin="round"/>
      <circle cy="-12" r="5" fill="#e8ce97" stroke="#4f3a3d" strokeWidth="2"/>
      <text y="-25" fill="#fff1d1" textAnchor="middle" fontSize="16" stroke="#291f19" strokeWidth="3" paintOrder="stroke">Guide</text>
    </g>}
  </>;
}
