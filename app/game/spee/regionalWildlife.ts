import {earthHabitats,type Habitat} from './earthEcoregions.ts';
import {mammals,occurrences,rangeCell,type RegionalKind as K} from './regionalSpecies.ts';
import {wrapLongitude,type Site} from './geo.ts';
import type {EarthSpecies} from './planetEcology.ts';

type Stock=Exclude<EarthSpecies,'wolf'>;
export type FaunaSite=Pick<Site,'lat'|'lon'|'altitude'>&{biome:Site['biome']|'ocean';fresh?:boolean};
type Roster={prey:K[];hunters:K[]};
const group=(prey:K[],hunters:K[]=[]):Roster=>({prey,hunters});
const empty=group([]);

/** Hard exclusion precedes weighting. A captive occurrence, e.g. a kangaroo
 * in Paris, cannot introduce a population. This is a conservative set of
 * playable guilds, not an exhaustive range map. Endemic islands and the
 * transition between Florida and the Neotropics take precedence over realm. */
export function localGuild(site:FaunaSite,stock:Stock,zone?:Habitat):Roster{
  const {lat,altitude:h,biome}=site,lon=wrapLongitude(site.lon);
  if(!Number.isFinite(lat+lon+h)||biome==='ocean'||biome==='ice'||lat< -58||lat>75)return empty;
  zone??=earthHabitats.onLand(lat,lon);
  const {name='',id=-1,realm='',biome:cover=0}=zone??{};
  const wet=site.fresh||biome==='wetland'||cover===9||cover===14;
  const wood=biome==='forest'||cover>0&&cover<7;
  const ridge=h>1700||cover===10||biome==='mountain';
  const dry=cover===13||biome==='desert';
  const cold=cover===11||Math.abs(lat)>65;
  const cell=rangeCell(lat,lon);
  const found=(kind:K)=>occurrences(kind,cell)>0;
  if(!zone)return empty;
  if(name.startsWith('Madagascar')){
    if(lat< -21.5&&lon<47.6)return group(['maki-catta']);
    if(lat< -18.4||lat< -15.75&&lon<46.5)return group(['maki-roux']);
    return group(['maki-brun']);
  }
  if(realm==='Antarctica'||realm==='Oceania')return empty;
  if(realm==='Australasia'){
    if(/New Zealand|Rakiura|Fiordland|Westland|Canterbury|Southland|Nelson|Richmond|Kaikoura|Otago/.test(name)||
       lat< -33&&lat> -48&&lon>166&&lon<179){
      if(ridge&&lat< -43&&lon>168&&lon<171.5)return group(['tahr','cerf-elaphe']);
      return group(wood?['cerf-elaphe','sanglier']:['lapin','lievre','cerf-elaphe']);
    }
    if(id===156||id===157)return group(['anoa']);
    if(lat> -10.8&&lon>129&&lon<151.4){
      if(lon<=140&&h<1000&&/New Guinea|Vogelkop|Trans.Fly/.test(name))return group(['dorcopsis','sanglier']);
      return /New Guinea|Trans.Fly|Vogelkop/.test(name)?group(['sanglier']):empty;
    }
    if(/Tasmanian/.test(name)||lat< -39.5&&lat> -44&&lon>144&&lon<149)return group(['lapin','lievre']);
    if(lat> -10.5||lat< -39.5||lon<112||lon>154)return empty;
    if(lat> -19.6)return group(wet||wood?['wallaby-agile']:['wallaby-agile','kangourou-roux'],['dingo']);
    if(lon>145||lon>139&&lat< -29&&!dry)return group(['kangourou-gris','lapin'],['dingo','renard']);
    return group(dry?['kangourou-roux','dromadaire','lapin']:['kangourou-roux','lapin'],['dingo']);
  }
  if(realm==='Afrotropic'){
    if(id===13||id===20||id===31||id===67||id===68||id===91||id===105||lon< -18)return empty;
    if(lon>42&&lat>12)return group(['dromadaire','gazelle-dorcas'],['caracal']);
    if(lat>15||dry&&lat>11)return group(['gazelle-dorcas','dromadaire'],['caracal']);
    if(cover===1||cover===14)return group(['buffle','orycterope'],['leopard']);
    const savanna:K[]=lat< -15&&dry?['springbok','oryx','koudou','orycterope']:
      lat>9||lon<12?['phacochere','buffle','orycterope']:
      lat>=-4.9&&lat<2.1&&lon>32&&lon<39?['gazelle','zebre','gnou','antilope','girafe','phacochere']:
      ['antilope','zebre','gnou','phacochere','koudou'];
    if(wet&&!dry){
      savanna.unshift('buffle');
      if(found('hippopotame')||id===76)savanna.push('hippopotame');
    }
    for(const k of ['elephant','girafe','rhinoceros'] as const)if(found(k))savanna.push(k);
    const hunters:K[]=['hyene','leopard'];
    for(const k of ['lionne','guepard','lycaon'] as const)if(found(k))hunters.push(k);
    return group(savanna,hunters);
  }
  if(realm==='Nearctic'||id===581||lat>=24.35&&lat<31&&lon< -80&&lon> -87){
    const east=lon> -103;
    if(id===406)return empty;
    if(cold||lat>60||cover===6){
      const animals:K[]=cold?['renne']:['renne','elan'];
      if(cover===11&&lat>63&&(lon> -125||found('boeuf-musque')))animals.push('boeuf-musque');
      if(cold&&lon< -10&&lon> -126)animals.push('lievre-arctique');
      if(wet&&lat<65)animals.push('castor');
      return group(animals,lat>66?['loup','renard-arctique']:['loup','glouton']);
    }
    if(ridge&&lon< -103&&lat>=32)return group(['cerf-mulet','bighorn','wapiti'],['ombre-du-salar']);
    if(dry&&lat<37&&lon> -118&&lon< -101)return group(['cerf-mulet','pecari','antilocapre'],['ombre-du-salar']);
    if(wet||id===581)return group(lat>31?['castor','cerf-de-virginie','raton-laveur']:['cerf-de-virginie','raton-laveur'],
      found('ombre-du-salar')?['ombre-du-salar','ours-noir']:['ours-noir']);
    const plains:K[]=east?['cerf-de-virginie','raton-laveur']:['cerf-mulet','wapiti'];
    if(!wood&&lon< -98&&lat<52)plains.push('antilocapre');
    if(found('bison')&&!wood)plains.push('bison');
    if(found('elan')||lat>49)plains.push('elan');
    const hunters:K[]=east?['renard','ours-noir']:['ombre-du-salar','ours-noir'];
    if(lat>45&&found('loup'))hunters.push('loup');
    return group(plains,hunters);
  }
  if(realm==='Neotropic'){
    if(/Galápagos|Caribbean Islands|Cuba|Jamaica|Hispaniol|Puerto Ric|Antilles|Baham|Island|Leeward|Windward/.test(name)
       ||lat>15&&lon> -81&&lon< -60)return empty;
    if(lat>=8){
      if(dry&&lat>19)return group(['pecari','cerf-de-virginie'],['ombre-du-salar']);
      return group(['pecari','cerf-de-virginie','kinkajou'],['ocelot','nuit-ronde']);
    }
    if((ridge&&lon< -63||/puna|Andean|Atacama/i.test(name))&&lat< -9){
      return group(h>2950&&lat> -30?['vigogne','guanaco']:['guanaco'],['ombre-du-salar']);
    }
    if(lat< -31&&lon< -63)return group(dry&&lat> -47?['guanaco','mara']:['guanaco'],['ombre-du-salar']);
    if(lat< -35)return group(['lievre','cerf-elaphe'],['ombre-du-salar']);
    if(lon< -77&&lat> -12)return group(['pecari','kinkajou'],['ocelot']);
    if(wet)return group(lat< -12?['capybara','cerf-marais','pecari']:['capybara','tapir','pecari'],['nuit-ronde']);
    if(id===571||id===569||lat< -17&&(cover===7||cover===8)){
      return group(['cerf-pampa','capybara','cerf-marais'],['loup-criniere','ombre-du-salar']);
    }
    return group(wood?['pecari','agouti','tapir','kinkajou']:['pecari','capybara','tapir'],
      ['ocelot','nuit-ronde','ombre-du-salar']);
  }
  if(realm==='Indomalayan'){
    if(id===282||id===323)return group(['chital','sanglier'],['tigresse-du-delta']);
    if(id===229||id===230||id===288||id===289)return group(['sanglier-java','muntjac'],['leopard']);
    if(/Philippine|Luzon|Mindanao|Mindoro|Palawan|Nicobar|Andaman|Christmas|Nansei/.test(name))return empty;
    if(/Borneo/.test(name))return group(['sambar','muntjac']);
    if(/Sumatra/.test(name))return group(['sambar','muntjac','sanglier'],['tigresse-du-delta']);
    if(lon>119&&lat<22)return empty;
    if(ridge&&lat>25&&lon<95&&h>2200)return group(['tahr','bharal'],['leopard']);
    const india:K[]=lon<91?['chital','sambar','sanglier']:['sambar','muntjac','sanglier'];
    if(found('gaur'))india.push('gaur');
    if(found('elephant-asie'))india.push('elephant-asie');
    const cats:K[]=lon<100?['leopard']:[];
    if(found('tigresse-du-delta')&&id!==274&&id!==275&&id!==301)cats.push('tigresse-du-delta');
    if(wood&&lon>90&&lon<110)cats.push('nebulosa');
    return group(india,cats);
  }
  if(realm==='Palearctic'){
    if(id===711||id===729||id===787)return empty;
    if(id===788||id===789||id===790)return group(['mouflon','lapin']);
    if(lon>127&&lon<147&&lat<46&&lat>30)return group(['cerf-sika','sanglier'],['renard']);
    if(cold||lat>61){
      if(lon>5&&lon<41&&lat>64&&(cold||ridge))return group(['renne','lemming'],['loup','renard-arctique']);
      if(id===783)return group(['renne','boeuf-musque'],['renard-arctique']);
      return group(cold?['renne']:['renne','elan'],['loup','glouton']);
    }
    if(lon>=-18&&lon<=36&&lat<34.5)return group(['gazelle-dorcas','dromadaire'],['caracal']);
    if(lon>36&&lon<60&&lat<29)return group(['dromadaire','oryx-arabie'],['caracal']);
    if(lon>68&&lon<104&&lat>25&&lat<37&&h>1850){
      return group(lon>91?['bharal']:['bharal','tahr'],['loup']);
    }
    if(lon>=45&&lon<=122&&lat>36&&lat<55){
      if(ridge&&lon>69)return group(['argali'],['loup']);
      if(lon>=96&&(cover===8||dry))return group(['gazelle-mongole'],['loup']);
      if(lon<=90&&(cover===8||dry))return group(found('saiga')?['saiga','lievre']:['lievre'],['loup','renard']);
    }
    if(lon>110&&lat<45)return group(['cerf-sika','sanglier'],['renard']);
    if(ridge&&id===689)return group(['bouquetin','marmotte'],['loup','renard']);
    if(dry&&lon>36)return group(['mouflon','lievre'],['renard']);
    if(lat<39&&lon<38)return group(['sanglier','lapin','lievre'],['renard']);
    const family:K[]=stock==='boar'?['sanglier','blaireau']:stock==='deer'?
      ['chevreuil','cerf-elaphe','lievre']:['cerf-elaphe','sanglier','chevreuil'];
    if(lon>55)return group(['cerf-elaphe','sanglier','elan'],['loup','lynx']);
    const europe:K[]=['renard'];
    if(found('lynx'))europe.push('lynx');
    if(found('grand-dos'))europe.push('grand-dos');
    if(found('loup')||lon>15)europe.push('loup');
    return group(family,europe);
  }
  return empty;
}

function weighted(list:readonly K[],cell:number,u:number){
  // Photographed places must not overwhelm the rest of the Earth. Presence
  // adds at most a factor of three. Sampling effort is not animal density.
  const weight=(k:K)=>1+Math.min(2,Math.log2(1+occurrences(k,cell))*.53);
  let total=0;
  for(const k of list)total+=weight(k);
  let cursor=u*total;
  for(const k of list)if((cursor-=weight(k))<0)return k;
  return list.at(-1);
}

export function regionalBand(site:FaunaSite,stock:Stock,draw:number,hunt:number,wolf:boolean){
  const pool=localGuild(site,stock);
  const cell=rangeCell(site.lat,site.lon);
  const kind=weighted(pool.prey,cell,draw);
  if(!kind)return null;
  let predator:K|undefined;
  if((hunt<.067||wolf)&&pool.hunters.length){
    const foot=mammals[kind].foot;
    const suitable=pool.hunters.filter(k=>{
      if(k==='loup'&&wolf)return true;
      if(k==='renard-arctique')return kind==='lemming'||kind==='lievre-arctique';
      if(kind==='lemming')return false;
      if(k==='renard'||k==='ocelot'||k==='caracal'||k==='loup-criniere')return foot<.095;
      if(k==='lycaon'||k==='dingo')return foot<.365;
      if(k==='hyene'||k==='lionne')return foot<.198;
      return foot<.155;
    });
    predator=wolf&&suitable.includes('loup')?'loup':weighted(suitable,cell,(hunt*15)%1);
  }
  return {kind,predator};
}
