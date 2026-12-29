import type {Patrol} from './trailPlan';
import type {Who} from './humanSkin';
import {campaignBeasts,lineages,type BeastPlan,type SnarePlan,type Lineage} from './exoLineages';
import {seedOf} from './starCatalog';
import {ecologyV8EnemyForId} from '../ecologyV8';

export const epithet=(s:string)=>s.split('--').at(-1)!;
export function unbloodedSuit(id:string){
  if(/duelist/.test(id))return 'arena-duelist';
  if(/plasma-gunner/.test(id))return 'steel-captain';
  if(/netmaster|trapper/.test(id))return 'bone-gatherer';
  if(/butcher/.test(id))return 'red-blade';
  if(/initiate/.test(id))return 'captive';
  if(/stalker/.test(id))return 'woodland-envoy';
  if(/relic|treasure/.test(id))return 'tomb-warden';
  if(/deserter/.test(id))return 'carved-outcast';
  return 'exile';
}
export function soldierSkin(id:string,biome:string):Who{
  const sniper=/sniper|harpooner/.test(id),frost=biome==='ice',synth=/synth|automaton/.test(id);
  const female=sniper||/vey|scientist|engineer|zealot|xenobiologist/.test(id);
  const heavy=/heavy|trooper|juggernaut|marine|commando|patrol|vey/.test(id);
  const skin=seedOf(id)%4;
  return {body:female?heavy?'proie-eclaireuse':'proie-tireuse':heavy?'proie-milicien':'proie-mercenaire',
    weapon:sniper?'precision':heavy?'lourd':'court',
    skin:synth?'#b4bdb9':id==='boss-jungle-vey'?'#ad714d':['#9e6954','#d29a76','#775448','#af7656'][skin],
    coat:synth?'#7b8c89':frost?'#c2cacb':biome==='desert'?'#887052':heavy?'#43463d':'#5f6255',
    legs:frost?'#879196':biome==='desert'?'#524638':'#3e3a32',hair:frost?'#866844':'#241f1c'};
}
function plan(p:Patrol,s:string):BeastPlan{
  if(/eel|serpent|snake|leech|burrow|bore|worm|vine|liana/.test(s))return 'ondoyant';
  if(/octopus|swarm|lantern|mosquito/.test(s)&&p.y)return 'flotteur';
  if(p.y||/manta|gull|wing|bat|fin|vermin|vulture/.test(s))return 'voilier';
  if(/beetle|crab|tick|spider|scorpion|scarab|octopus/.test(s))return 'octopode';
  if(/armor|carapace|shell|croc|turtle|mud-crusher/.test(s))return 'carapace';
  if(/leaper|hound|frog|toad|spring|rat|cat/.test(s))return 'bondisseur';
  if(/strider|jackal|runner/.test(s))return 'galopeur';
  if(/grazer|goat|ram|carrier|herdling/.test(s))return 'bossu';
  if(/ape|macaque|xeno|assimilated|brute/.test(s))return 'dresse';
  if(/crawler|chameleon|stalker|lizard/.test(s))return 'rodeur';
  if(/parasite|vermin|scavenger/.test(s))return 'trotteur';
  return 'griffeur';
}
function snare(s:string):SnarePlan{
  if(/turret|shoot|dart|pod/.test(s))return 'canon';
  if(/thorn|cactus|aloe/.test(s))return 'herisson';
  if(/jaw|carnivore|trap|blossom/.test(s))return 'gueule';
  if(/kelp|anemone|coral|reed/.test(s))return 'fouet';
  if(/vine|ivy|root|rope/.test(s))return 'etrangleuse';
  if(/bladder|bulb|sponge|node/.test(s))return 'urne';
  return 'leurre';
}
const palettes:Record<string,[string,string,string]>={
  swamp:['#304335','#556952','#7ec497'],ice:['#526680','#b5cadb','#5acfeb'],
  desert:['#9e6744','#473138','#f2bf74'],jungle:['#4b5538','#a88c45','#e58b39'],
  volcano:['#4a3031','#231e2a','#ff6f21'],ocean:['#263452','#3d6c92','#65dfe7'],
  fungal:['#481a3b','#8c4858','#ffc3c0'],ruins:['#44413b','#886d4e','#ffad35'],
};
/** Use an authored campaign body when available. Resolve the other
 * plans from the individual, not the visit number or the spawn slot. */
export function trailLineage(p:Patrol,biome:string):Lineage{
  const s=epithet(p.species),key=seedOf(p.species);
  const base=campaignBeasts.find(b=>b.kin===s||s.startsWith(b.kin+'-')||
    (s.startsWith('cryostalker')&&b.kin==='cryostalker-alpha'));
  if(base)return base;
  const wild=lineages(),v=ecologyV8EnemyForId(p.species);
  const shore=v?.homePlanetId??biome;
  const choices=p.fixed?wild.snare.filter(l=>l.plan===snare(s)):wild.beast.filter(l=>l.plan===plan(p,s));
  const l=choices[key%choices.length]??wild.beast[0];
  const hues:[string,string,string]=s.includes('xeno')?['#1a1b22','#394051','#a4a599']:
    palettes[biome]??palettes.jungle;
  return {...l,id:'v34/'+shore+'/'+biome+'/'+p.species,name:p.name,seed:key,hues,
    pattern:(key>>>7)%7};
}
