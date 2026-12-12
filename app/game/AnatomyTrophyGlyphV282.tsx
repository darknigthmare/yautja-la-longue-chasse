"use client";

import { useId, useState, type SVGProps } from 'react';
import { anatomyTrophyGeometryV282, type AnatomyTrophyGeometryOptionsV282 } from './systems/anatomyTrophyGeometryV282';
import { huntTrophySpritePreviewV284 } from './systems/huntTrophySpriteArtV284';

/** Uses the same registered part and paths as the piece held by the hunter. */
export function AnatomyTrophyGlyphV282({speciesId,partId,options,title,...props}: {
  speciesId:string;partId:string;options?:AnatomyTrophyGeometryOptionsV282;title?:string;
} & Omit<SVGProps<SVGSVGElement>,'children'>) {
  const [unavailableSource,setUnavailableSource]=useState<string|null>(null);
  const [loadedSource,setLoadedSource]=useState<string|null>(null);
  const clipId=useId();
  const geometry=anatomyTrophyGeometryV282(speciesId,partId,options);
  const registered=huntTrophySpritePreviewV284(speciesId,partId,options);
  const sprite=registered?.href===unavailableSource?null:registered;
  if(!geometry)return null;
  const box=(registered?.preserveParentFrame
    ?anatomyTrophyGeometryV282(speciesId,partId,{...options,excludedPartIds:[]})?.viewBox:null)??geometry.viewBox;
  return <svg {...props} viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
    preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden={title?undefined:true}
    role={title?'img':undefined} aria-label={title} data-anatomy-family-v282={geometry.family}
    data-anatomy-part-v282={geometry.partId}
    data-anatomy-sprite-v284={sprite?.href}
    data-anatomy-sprite-loaded-v284={!!sprite&&loadedSource===sprite.href||undefined}>
    {title&&<title>{title}</title>}
    <g data-anatomy-fallback-v284 style={sprite&&loadedSource===sprite.href?{display:'none'}:undefined}>
    {geometry.primitives.map(primitive=>primitive.kind==='path'
      ?<path key={primitive.id} d={primitive.d} fill={primitive.fill} stroke={primitive.stroke}
        strokeWidth={primitive.strokeWidth} strokeLinecap="round" strokeLinejoin="round"/>
      :<ellipse key={primitive.id} cx={primitive.cx} cy={primitive.cy} rx={primitive.rx} ry={primitive.ry}
        fill={primitive.fill} stroke={primitive.stroke} strokeWidth={primitive.strokeWidth}/>)}
    </g>
    {sprite&&<svg x={box.x} y={box.y} width={box.width} height={box.height}
      viewBox={sprite.viewBox} preserveAspectRatio="xMidYMid meet">
      {sprite.clipPolygon&&<defs><clipPath id={clipId} clipPathUnits="userSpaceOnUse">
        <polygon points={sprite.clipPolygon.map(point=>point.join(',')).join(' ')}/>
      </clipPath></defs>}
      <image href={sprite.href} width={sprite.width} height={sprite.height}
        clipPath={sprite.clipPolygon?`url(#${clipId})`:undefined}
        opacity={loadedSource===sprite.href?1:0}
        onLoad={()=>setLoadedSource(sprite.href)} onError={()=>setUnavailableSource(sprite.href)}/>
    </svg>}
  </svg>;
}

const partNames:Readonly<Record<string,string>>={head:'tête',skull:'crâne et colonne',spine:'colonne',limb:'avant-bras',
  finger:'index',ear:'oreille',eye:'œil ou capteur optique',tooth:'dent',hand:'main',mandible:'mandibule',
  claw:'griffe',horn:'corne',jaw:'mâchoire',component:'composant',bone:'pièce osseuse',hide:'peau',tissue:'tissu'};
export function anatomyMissingPartsLabelV282(ids:readonly string[]):string {
  return ids.map(id=>partNames[id]??id).join(', ');
}
