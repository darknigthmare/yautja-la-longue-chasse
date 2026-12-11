import type { SVGProps } from 'react';
import { anatomyTrophyGeometryV282, type AnatomyTrophyGeometryOptionsV282 } from './systems/anatomyTrophyGeometryV282';

/** Uses the same registered part and paths as the piece held by the hunter. */
export function AnatomyTrophyGlyphV282({speciesId,partId,options,title,...props}: {
  speciesId:string;partId:string;options?:AnatomyTrophyGeometryOptionsV282;title?:string;
} & Omit<SVGProps<SVGSVGElement>,'children'>) {
  const geometry=anatomyTrophyGeometryV282(speciesId,partId,options);
  if(!geometry)return null;
  const box=geometry.viewBox;
  return <svg {...props} viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
    preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden={title?undefined:true}
    role={title?'img':undefined} aria-label={title} data-anatomy-family-v282={geometry.family}
    data-anatomy-part-v282={geometry.partId}>
    {title&&<title>{title}</title>}
    {geometry.primitives.map(primitive=>primitive.kind==='path'
      ?<path key={primitive.id} d={primitive.d} fill={primitive.fill} stroke={primitive.stroke}
        strokeWidth={primitive.strokeWidth} strokeLinecap="round" strokeLinejoin="round"/>
      :<ellipse key={primitive.id} cx={primitive.cx} cy={primitive.cy} rx={primitive.rx} ry={primitive.ry}
        fill={primitive.fill} stroke={primitive.stroke} strokeWidth={primitive.strokeWidth}/>)}
  </svg>;
}

const partNames:Readonly<Record<string,string>>={head:'tête',skull:'crâne et colonne',spine:'colonne',limb:'avant-bras',
  finger:'index',ear:'oreille',eye:'œil ou capteur optique',tooth:'dent',hand:'main',mandible:'mandibule',
  claw:'griffe',horn:'corne',jaw:'mâchoire',component:'composant',bone:'pièce osseuse',hide:'peau',tissue:'tissu'};
export function anatomyMissingPartsLabelV282(ids:readonly string[]):string {
  return ids.map(id=>partNames[id]??id).join(', ');
}
