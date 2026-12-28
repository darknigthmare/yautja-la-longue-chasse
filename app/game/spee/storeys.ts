import type {Survey} from './planetObstacles.ts';
import building from './data/earthFacades.json' with {type:'json'};

/** What the tiles write when nobody has measured a building. */
export const unmeasured=5;
const across=16;
const place=(lat:number,lon:number)=>building.places.find(({box:[w,s,e,n]})=>lon>=w&&lon<e&&lat>=s&&lat<n);

/** Gives storeys to the houses whose height nobody surveyed, by how tightly their quarter is built.
 * Where a third of the neighbours are measured, the rest are the low annexes of a careful survey: they stay. */
export function* estimateHeights(survey:Survey):Generator<void,void>{
  const [west,south,east,north]=survey.bounds,known=place((south+north)/2,(west+east)/2);
  const [low,high]=known?.storeys??[1.2,3];
  const metres=111320*Math.cos((south+north)/2*Math.PI/180),wide=(east-west)*metres/across,deep=(north-south)*111320/across;
  const built=new Float64Array(across*across),count=new Uint16Array(across*across),measured=new Uint16Array(across*across);
  const homes:{at:number;size:number}[]=[];
  for(let i=0;i<survey.buildings.length;i++){
    if(i%512===511)yield;
    const {ring,height}=survey.buildings[i];
    let size=0,x=0,y=0;
    for(let j=0,k=ring.length-1;j<ring.length;k=j++){
      size+=(ring[k][0]-ring[0][0])*(ring[j][1]-ring[0][1])-(ring[j][0]-ring[0][0])*(ring[k][1]-ring[0][1]);x+=ring[j][0];y+=ring[j][1];
    }
    size=Math.abs(size)/2*metres*111320;
    const cell=(v:number,a:number,b:number)=>Math.min(across-1,Math.max(0,Math.floor((v/ring.length-a)/(b-a)*across)));
    const at=cell(y,south,north)*across+cell(x,west,east);
    homes.push({at,size});built[at]+=size;count[at]++;if(height!==unmeasured)measured[at]++;
  }
  for(let i=0;i<homes.length;i++){
    if(i%512===511)yield;
    const house=survey.buildings[i],{at,size}=homes[i];
    if(house.height!==unmeasured||house.minHeight||house.levels)continue;
    if(house.sacred){if(size>120)house.height=11;continue;}
    if(measured[at]>count[at]*.35)continue;
    const share=Math.min(1,Math.max(0,(built[at]/(wide*deep)-.1)/.42)),tight=share*share*(3-2*share);
    let seed=0;for(const c of String(house.id))seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
    const draw=(Math.imul(seed^seed>>>13,0x9e3779b1)>>>0)/4294967296;
    // A shed has one floor, and a hall or a market seldom more than two.
    const floors=size<20?1:Math.min(size>1600?2:Infinity,Math.max(1,Math.round(low+(high-low)*tight+(draw-.5)*(.9+1.9*tight))));
    house.height=Math.round((floors*3.15+.4)*100)/100;
  }
}
