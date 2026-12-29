import {localAir} from './regionalClimate';
import tuning from './data/exoSky.json';
import {climateOf,climateTuning,furyOf} from './exoClimate';
import {countryOf} from './exoReserve';
import {surfaceFrame,type ExoPoint} from './exoTerrain';
import {seedOf} from './starCatalog';

export type Fall='rain'|'snow'|'ash'|'spore'|'sand';
export type ExoWeather={
  kind:'clear'|'cloud'|'storm'|Fall;name:string;
  /** Share of the sky under cloud, amount falling, wet ground, mist and airborne grit, all 0 to 1. */
  cover:number;fall:number;wet:number;fog:number;grit:number;
  /** Mean wind and gust, m/s. The bearing belongs to the hunt, which the animals smell. */
  wind:number;gust:number;
  /** Instant light of a stroke inside the clouds, 0 to 1. */
  flash:number;
  /** How hard the storm of this world blows here, 0 in fair weather. */
  fury:number;
  falling:Fall;base:number;depth:number;
  slopeTint?:number;slopeBlend?:number;snow?:number;
};
type Biome=(typeof tuning.biomes)['jungle'];
const biomes=tuning.biomes as unknown as Record<string,Biome>;
const names:Record<ExoWeather['kind'],string>={clear:'Ciel dégagé',cloud:'Nuageux',storm:'Orage',rain:'Pluie',snow:'Neige',
  ash:'Pluie de cendre',spore:'Nuée de spores',sand:'Vent de sable'};
const smooth=(a:number,b:number,n:number)=>{const t=Math.min(1,Math.max(0,(n-a)/(b-a)));return t*t*(3-2*t);};
const {sin,cos}=Math;

/** Travelling fronts on the unit sphere, from 0 (dry) to 1 (the heart of a depression). */
function front(seed:number,p:ExoPoint,time:number){
  const {up}=surfaceFrame(p),k=57.3/tuning.front.degrees,w=2*Math.PI/(tuning.front.minutes*60);
  const a=(seed%997)*.63,t=time*w;
  const {x,y,z}=up;
  return .5+.27*sin(k*(.71*x-.52*y+.47*z)-t+a)+.16*sin(k*(1.31*y+.62*z-.83*x)-1.61*t+2.1*a)
    +.07*cos(k*(2.7*x+1.9*z)-2.7*t+.7*a);
}

/** Weather of a distant world. Same world, place and time: same sky. Nothing is stored. */
export function exoWeather(world:{id:string;biome:string},p:ExoPoint,time:number):ExoWeather{
  const seed=seedOf('exo-weather-'+world.id),b=biomes[world.biome]??biomes.ruins,country=countryOf(world.id),still=country?.world.settled;
  if(still&&country){
    const w:ExoWeather={kind:still.cover>.34?'cloud':'clear',name:still.cover>.34?names.cloud:names.clear,cover:still.cover,fall:0,wet:0,falling:b.fall as Fall,flash:0,fury:0,fog:still.fog,grit:0,
    wind:still.wind,gust:still.wind*(1.25+.15*sin(time*.23)),base:b.base,depth:b.depth};
    const u=surfaceFrame(p).up,r=country.radius,q=country.local(u.x*r,u.y*r,u.z*r);
    if(q.far<country.edge){
      localAir(q.x,q.z,w,time);
      w.kind=w.fall>.07?w.falling:w.cover>.34?'cloud':'clear';w.name=names[w.kind];
    }
    return w;
  }
  const [low,high]=b.cover,now=front(seed,p,time);
  const cover=low+(high-low)*smooth(.14,.86,now);
  const climate=climateOf(world),fury=furyOf(now);
  const amount=(f:number)=>smooth(b.from,Math.min(1,b.from+.26),f);
  const fall=Math.max(amount(now),fury),falling=b.fall as Fall;
  // The ground dries more slowly than the sky clears.
  const wet=falling==='rain'?Math.max(fall,.85*amount(front(seed,p,time-70)),.6*amount(front(seed,p,time-160)),.3*amount(front(seed,p,time-280))):0;
  const storm=Math.max(smooth(b.storm-.08,b.storm+.05,now),climate.flash?fury:0);
  const breath=.5+.3*sin(time*.23+seed%7)+.2*sin(time*.071+seed%11);
  const wind=b.wind*(.55+.9*now)+7*storm+(falling==='sand'?9*fall:0)+climateTuning.storm.wind*fury*(climate.wind?1:.35);
  // Strokes come in short trains, separated by calm. The envelope never flickers above 4 Hz.
  const beat=time*.19+seed%5,train=smooth(.8,1,sin(beat)*sin(beat*.37+1));
  const flash=storm*train*Math.max(0,sin(time*7.3))**6;
  const kind=fall>.08?(storm>.5?'storm':falling):cover>.34?'cloud':'clear';
  return {kind,name:fury>.5?climate.stormName:names[kind],cover,fall,wet,falling,flash,fury,
    fog:Math.min(1,b.fog*(.5+.8*now)+.3*fall+climateTuning.storm.fog*fury),
    grit:Math.max(falling==='sand'||falling==='ash'?fall:falling==='spore'?.35*fall:0,climate.grit*fury),
    wind,gust:wind*(1+.5*breath),base:b.base,depth:b.depth*(.75+.5*storm+.25*now)};
}

/** The storm over a place, or the next one the mask can see coming. `in` is 0 while it blows. */
export function exoStorm(world:{id:string},p:ExoPoint,time:number):{in:number;for:number|null}|null{
  if(countryOf(world.id)?.world.settled)return null;
  const seed=seedOf('exo-weather-'+world.id),{lookS,stepS,farS}=climateTuning.storm,at=(s:number)=>furyOf(front(seed,p,time+s))>.5;
  if(at(0)){for(let s=stepS;s<=farS;s+=stepS)if(!at(s))return {in:0,for:s};return {in:0,for:null};}
  for(let s=stepS;s<=lookS;s+=stepS)if(at(s))return {in:s,for:null};
  return null;
}
