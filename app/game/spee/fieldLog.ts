import { MONACO, OSM_SITES, SITES, VERDANT, type Site } from './geo';
import { SOLID_IDS, WORLD_SITES, bodyId } from './worlds';
import { VIADUCT,RIVIERA,resolveSite,stopCount } from './places';
import { hasOSM } from './osm';

const worlds=['earth',...SOLID_IDS];
const sites=[...SITES,...WORLD_SITES];
const byBody=new Map(worlds.map(id=>[id,sites.filter(site=>bodyId(site)===id)]));
const urban=new Set(OSM_SITES.map(site=>site.id));

// Derive the journal from debrief receipts, including legacy survey records.
// A second flight, another outcome or a partial collection never counts twice.
export function fieldLog(reports:readonly string[]) {
  const surveyed=new Set<string>(),bodies=new Set<string>(),tracked=new Set<string>();
  const samples=new Map<string,number>();
  let withdrawals=0,regional=0,levels=0;
  const animals=new Set<string>(),matched=new Set<string>();
  for(const receipt of reports){
    const [key,outcome]=receipt.split('/');
    const site=resolveSite(key);
    if(!site) continue;
    if(outcome==='withdraw'){withdrawals++;continue;}
    if(site===VIADUCT){
      if(outcome==='survey') bodies.add('earth');
      levels=Math.max(levels,outcome==='survey'?2:outcome==='upper'?1:0);
      continue;
    }
    if(site===RIVIERA){
      regional=Math.max(regional,outcome==='survey'?3:stopCount(Number(outcome.slice(-1))));
      if(outcome==='survey') bodies.add('earth');
      continue;
    }
    const living=/^(wild|sighting)[01]$/.test(outcome);
    if(living) animals.add(outcome.at(-1)!);
    if(outcome.startsWith('wild')) matched.add(outcome.at(-1)!);
    const complete=outcome==='survey'||outcome==='trail'||living;
    if(site.bodyId) {
      const n=complete?3:outcome==='partial2'?2:1;
      samples.set(key,Math.max(samples.get(key)??0,n));
    }
    if(!complete) continue;
    surveyed.add(key);
    bodies.add(bodyId(site));
    if(outcome==='trail') tracked.add(key);
  }
  const done=(s:Site)=>surveyed.has(s.id);
  const counters=[
    {label:'Mondes',value:bodies.size,total:worlds.length},
    {label:'Sites du catalogue',value:sites.filter(done).length,total:sites.length},
    {label:'Quartiers OSM',value:OSM_SITES.filter(done).length,total:urban.size},
  ];
  const sampleCount=[...samples.values()].reduce((a,b)=>a+b,0);
  const countTracked=tracked.size;
  const recommendations: {site:Site;goal:string}[]=[];
  const propose=(site:Site|undefined,goal:string)=>{
    if(!site||recommendations.some(entry=>entry.site===site)) return;
    recommendations.push({site,goal});
  };
  if(!tracked.has(VERDANT.id)) propose(VERDANT,'Analyser trois indices et observer la faune');
  if(!bodies.has('moon')) propose(resolveSite('moon-tsiolkovskiy'),'Rapporter les trois échantillons lunaires');
  if(!done(MONACO)) propose(MONACO,'Localiser la balise dans le port');
  for(const key of samples.keys()) if(!surveyed.has(key))
    propose(resolveSite(key),'Réunir les trois prélèvements en une sortie');
  for(const id of ['mars','titan','europa',...worlds]){
    if(bodies.has(id)) continue;
    const site=byBody.get(id)?.[0];
    propose(site,id==='earth'?'Terminer une reconnaissance terrestre':'Explorer un nouveau monde');
  }
  for(const site of sites) if(!done(site)) propose(site,hasOSM(site)?'Relever la balise urbaine':'Compléter le catalogue');
  return {counters,surveyed,tracked,countTracked,withdrawals,sampleCount,regional,levels,animals,matched,recommendations:recommendations.slice(0,3)};
}
