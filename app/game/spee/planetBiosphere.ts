import type {Site} from './geo.ts';
import type {LatLon} from './planetGeodesy.ts';
import type {EarthAnimal} from './planetEcology.ts';
import type {LifeCycle} from './planetLife.ts';

export type FieldPatch=LatLon & {
  altitude:number;distance:number;biome:Site['biome'];seed:number;cover:number;bloom:number;
  remains:number;trampled:number;pollination:number;
};
export type HabitatSignal={
  id:string;name:string;web:LifeCycle['web'];moving:boolean;display:boolean;held:boolean;
};
export type BiosphereReading={
  line:string;details:string;forage:number;young:number;predators:number;moving:number;
};

const percent=(x:number)=>Math.round(x*100)+' %';
/** A local sample of rendered individuals. The date/biomass reading concerns
 * the closest herd only. Neither simulation nor rewards depend on visibility. */
export function summarize(animals:EarthAnimal[],signals:HabitatSignal[]):BiosphereReading|null{
  const nearest=animals[0];
  if(!nearest||nearest.distance>100)return null;
  const herd=signals.find(s=>nearest.id.startsWith(s.id+'-'));
  if(!herd)return null;
  const {web}=herd;
  let young=0,predators=0,moving=0,count=0,yearlings=0;
  let chase=false,feeding=false,nonWolf=false;
  for(const a of animals){
    if(a.distance>100)break;
    count++;
    if(a.juvenile)young++;
    if(a.yearling)yearlings++;
    if(a.species==='wolf'){
      predators++;
      chase ||= a.state==='chase'||a.state==='stalk';
      feeding ||= a.state==='feed';
      nonWolf ||= a.state==='feed'&&!!a.kind&&a.kind!=='loup';
    }
    if(a.migration)moving++;
  }
  const cue=feeding?(nonWolf?'Prédateur en train de manger':'Repas du loup'):chase?'Chasse en cours':herd.held?'Passage fermé':
    herd.moving?'Migration':web.stress>.1?'Troupeau méfiant':web.remains>0?'Restes de proie':
    herd.display?'Parade':web.forage<.18?'Pénurie':web.bloom>.35?'Floraison':'Pâture';
  const line=cue+' · Couvert '+percent(web.forage);
  const local=count+(count===1?' animal':' animaux')+' à moins de 100 m · '+young+(young>1?' jeunes':' jeune')+
    ' · '+yearlings+' d’un an · '+predators+(predators>1?' prédateurs':' prédateur')+' · '+moving+' en migration';
  const activity=web.stress>0?' · Pression '+percent(web.stress):'';
  const ground=web.trampled>.01?' · Piétinement '+percent(web.trampled):web.pollination>.15?' · Pollinisation':'';
  const remains=web.remains>0?' · Décomposition '+percent(1-web.remains):'';
  const compost=web.recycled>0?' · Fertilisation '+percent(web.recycled):'';
  const details=local+' · '+herd.name+' · Brouté '+percent(web.consumed)+activity+ground+remains+compost;
  return {line,details,forage:web.forage,young,predators,moving};
}
