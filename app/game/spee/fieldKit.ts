import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy.ts';
import {surfacePoint} from './planetSurface.ts';
import {cityPaving,cityRoof} from './planetObstacles.ts';
import {insideShip,baseBlocks,baseRoof,bays,canFit,doorway,inPlan,nearHull,roomAt,separated,stockLimit,validBase,
  type Habitat,type Bay} from './fieldHabitat.ts';
import type {PlanetFlight} from './planetFlight.ts';
import type {PlanetFrame} from './planetFrame.ts';

export const FIELD_KEY='spee.earth.field-kit.v2';
export const BACKUP_KEY=FIELD_KEY+'.previous';
const LEGACY_KEY='spee.earth.field-kit.v1';
export const supplies=['iron','quartz','carbon'] as const;
export type Material=typeof supplies[number];
export const names={iron:'Fer',quartz:'Quartz',carbon:'Carbone'};
export type Cargo=Record<Material,number>;
export type Station=LatLon & {id:number;outpost:boolean;stock:Cargo;base?:Habitat};
export type Deposit=LatLon & {id:string;material:Material;height:number;metres:number;heading:number};
type Observer=LatLon & Pick<PlanetFrame,'onFoot'|'ship'|'heading'>;
export const limits={ore:60,cells:6,sites:16,stock:24,market:99,depleted:4096};
const cargo=(iron=0,quartz=0,carbon=0):Cargo=>({iron,quartz,carbon});
export const total=(items:Cargo)=>items.iron+items.quartz+items.carbon;
export const capacity=(s:Kit)=>s.pack?20:12;
export const reach=(s:Kit)=>s.extractor?4.5:3;
export const recipes={
  beacon:{name:'Déployer une balise',cost:cargo(1,1)},
  post:{name:'Construire un avant-poste',cost:cargo(3,2,1)},
  pack:{name:'Étendre le paquetage',cost:cargo(3,0,2)},
  extractor:{name:'Améliorer l’extracteur',cost:cargo(2,2,1)},
  cell:{name:'Assembler une cellule de saut',cost:cargo(0,2,1)},
};
export const orders={
  survey:{name:'Ouvrir la piste',task:'Prélever un gisement et laisser une balise active.',cost:cargo(),cells:1,ore:2},
  repair:{name:'Réparer la baie',task:'Livrer trois unités de fer et deux de carbone au hangar.',cost:cargo(3,0,2),cells:1,ore:3},
  relay:{name:'Entre deux postes',task:'Maintenir un avant-poste et une seconde installation à 100 m ou plus.',cost:cargo(),cells:2,ore:5},
};
export type Order=keyof typeof orders;
export type Kit={
  version:2;revision:number;bag:Cargo;market:Cargo;ore:number;cells:number;
  pack:boolean;extractor:boolean;sites:Station[];depleted:string[];
  active:Order|null;completed:Order[];
};
export type FieldAction=
  |{type:'collect';id:string}
  |{type:'craft';recipe:keyof typeof recipes}
  |{type:'store'|'take'|'discard'|'sell'|'buy';item:Material}
  |{type:'build'|'remove';bay:Bay;id:number}
  |{type:'door'|'fuel'|'press'|'purge';id:number}
  |{type:'recycle';id:number}
  |{type:'accept';order:Order}
  |{type:'cancel'|'deliver'|'refine'};
export type Receipt={ok:boolean;message:string};

export function newKit():Kit{
  return {version:2,revision:0,bag:cargo(2,1),ore:0,cells:1,market:cargo(8,8,8),
    pack:false,extractor:false,sites:[],depleted:[],active:null,completed:[]};
}

const integer=(n:number,max:number)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const point=(p:LatLon)=>p&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180;
const keys=(value:unknown,list:string[])=>!!value&&typeof value==='object'&&!Array.isArray(value)&&
  Object.keys(value).length===list.length&&list.every(key=>Object.hasOwn(value,key));
const validCargo=(items:Cargo)=>keys(items,[...supplies])&&supplies.every(k=>integer(items[k],limits.market));
const order=(id:unknown):id is Order=>typeof id==='string'&&Object.hasOwn(orders,id);

// Longitude counts shrink with the WGS84 parallel. Survey cells keep their
// stable identity across visits, different headings and the date line.
const bands=1_900_000;
const columns=(row:number)=>Math.max(1,Math.round(2*bands*Math.sin(Math.PI*(row+.5)/bands)));
function depositId(id:string){
  if(typeof id!=='string'||!/^\d{1,7}\.\d{1,7}$/.test(id))return false;
  const [row,col]=id.split('.').map(Number);
  return row<bands&&col<columns(row)&&id===row+'.'+col;
}

export function validKit(value:unknown):value is Kit{
  const s=value as Kit;
  if(!keys(s,Object.keys(newKit()))||s.version!==2||!integer(s.revision,Number.MAX_SAFE_INTEGER-1)||
      typeof s.pack!=='boolean'||typeof s.extractor!=='boolean'||!validCargo(s.market)||!validCargo(s.bag)||
      total(s.bag)>capacity(s)||!integer(s.cells,limits.cells)||!integer(s.ore,limits.ore)||
      !Array.isArray(s.depleted)||s.depleted.length>limits.depleted||!s.depleted.every(depositId)||
      new Set(s.depleted).size!==s.depleted.length||
      !Array.isArray(s.completed)||s.completed.length>3||!s.completed.every(order)||
      new Set(s.completed).size!==s.completed.length||
      s.active!==null&&(!order(s.active)||s.completed.includes(s.active))||
      !Array.isArray(s.sites)||s.sites.length>limits.sites)return false;
  for(let i=0;i<s.sites.length;i++){
    const p=s.sites[i];
    if(!keys(p,['id','lat','lon','outpost','stock',...(p?.base?['base']:[])])||
      p.base&&(!p.outpost||!validBase(p.base))||!point(p)||!integer(p.id,s.revision)||!p.id||
      typeof p.outpost!=='boolean'||!validCargo(p.stock)||total(p.stock)>(p.outpost?stockLimit(p):0))return false;
    for(let j=0;j<i;j++){
      const prior=s.sites[j];
      if(prior.id===p.id||!separated(prior,p))return false;
    }
  }
  return true;
}

function safe(p:LatLon,radius:number) {
  const h=surfacePoint(p.lat,p.lon);
  return !h.wet&&h.shore>radius+.65&&!(h.harbour&&h.shore<12&&h.height<12)&&
    cityRoof(p.lat,p.lon,radius)===null&&!cityPaving(p.lat,p.lon);
}
const clearShip=(p:Observer,q:LatLon,extra=0)=>!p.ship||inverseGeo(p.ship,q).metres>=8.6+extra;

export function fieldDeposits(observer:Observer,state:Kit,distance=32):Deposit[]{
  if(!observer.onFoot||!point(observer)||!observer.ship||!Number.isFinite(distance)||distance<0)return [];
  const radius=Math.min(40,distance);
  const mid=Math.min(bands-1,Math.floor((observer.lat+90)*bands/180));
  const result:Deposit[]=[];
  for(let row=Math.max(0,mid-5);row<=Math.min(bands-1,mid+5);row++){
    const count=columns(row);
    const origin=Math.floor((observer.lon+180)*count/360);
    for(let i=-6;i<Math.min(7,count-6);i++){
      const col=((origin+i)%count+count)%count;
      let seed=Math.imul(row,0x6c078965)^Math.imul(col,0x5f356495)^0x3e91ce51;
      const random=()=>{
        seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
        return (seed>>>0)/4294967296;
      };
      const lat=(row+.21+random()*.58)*180/bands-90;
      const lon=(col+.21+random()*.58)*360/count-180;
      const id=row+'.'+col,p={lat,lon};
      const route=inverseGeo(observer,p);
      if(route.metres>radius||state.depleted.includes(id)||!clearShip(observer,p)||!safe(p,.65))continue;
      if(state.sites.length&&baseRoof(state,p,1.65)!==null)continue;
      const {height,polar}=surfacePoint(lat,lon);
      if((polar??0)>1)continue; // Floating ice cannot expose a bedrock deposit.
      const material=supplies[Math.floor(random()*supplies.length)];
      result.push({...p,id,height,material,...route});
    }
  }
  return result.sort((a,b)=>a.metres-b.metres);
}

function foot(f:PlanetFlight){
  if(!point(f)||f.onFoot!==true||f.deck==='train'||f.deck==='tunnel'||!f.ship||!point(f.ship)||f.recall||f.landing||f.agl!==0||
      !Number.isFinite(f.ship.heading)||insideShip(f.ship,f)||
      !Number.isFinite(f.heading)||!Number.isFinite(f.altitude))return false;
  const terrain=surfacePoint(f.lat,f.lon);
  return !terrain.wet&&Math.abs(terrain.height-f.altitude)<.05&&cityRoof(f.lat,f.lon,.42)===null;
}
function sight(f:PlanetFlight,p:LatLon,s?:Kit) {
  const line=inverseGeo(f,p);
  const count=Math.ceil(line.metres/.3);
  const end=surfacePoint(p.lat,p.lon).height+.25;
  for(let i=1;i<count;i++){
    const t=i/count,q=advanceGeo(f,line.heading,t*line.metres);
    const h=f.altitude+1.75;
    if(f.ship&&insideShip(f.ship,q)||s&&baseBlocks(s,q,.07))return false;
    if(Math.max(surfacePoint(q.lat,q.lon).height,cityRoof(q.lat,q.lon,.05)??-Infinity)>=h+(end-h)*t)return false;
  }
  return true;
}
export function stationClear(p:LatLon){
  if(!safe(p,1.45))return false;
  const height=surfacePoint(p.lat,p.lon).height;
  for(let i=0;i<8;i++){
    const q=advanceGeo(p,i*Math.PI/4,1.3);
    const ground=surfacePoint(q.lat,q.lon);
    if(ground.wet||Math.abs(ground.height-height)>.32||cityPaving(q.lat,q.lon))return false;
  }
  return true;
}
export function nearbyStation(f:PlanetFlight,state:Kit) {
  if(!foot(f))return;
  return state.sites.find(p=>{
    if(p.base){
      if(roomAt(p,f))return true;
      if(inverseGeo(p,f).metres>4.5)return false;
      const {x,z}=inPlan(p,f);
      return Math.abs(x)<=1.58&&z>=2.5;
    }
    return inverseGeo(p,f).metres<=4&&clearShip(f,p)&&stationClear(p)&&sight(f,p);
  });
}
export function stationPoint(f:PlanetFlight,state:Kit) {
  if(!foot(f))return;
  for(const turn of [0,1,-1,2,-2,3,-3,4]){
    const p=advanceGeo(f,f.heading+turn*Math.PI/4,2.75);
    if(clearShip(f,p,1.6)&&stationClear(p)&&sight(f,p,state)&&baseRoof(state,p,2.4)===null&&
      state.sites.every(site=>inverseGeo(site,p).metres>=8))return p;
  }
}
function affordable(s:Kit,items:Cargo){return supplies.every(k=>s.bag[k]>=items[k]);}
function spend(s:Kit,items:Cargo){for(const k of supplies)s.bag[k]-=items[k];}
export function readyOrder(s:Kit,id:Order) {
  if(id==='survey')return s.depleted.length>0&&s.sites.length>0;
  if(id==='repair')return affordable(s,orders[id].cost);
  return s.sites.some(a=>a.outpost&&s.sites.some(b=>inverseGeo(a,b).metres>=100));
}
const fail=(message:string):Receipt=>({ok:false,message});
const done=(message:string):Receipt=>({ok:true,message});

// The hangar has no flight. All terrestrial actions re-sample the live
// terrain and the requested deposit. Coordinates never come from the UI.
function apply(s:Kit,f:PlanetFlight|undefined,action:FieldAction):Receipt {
  const surface=!!f;
  if(surface&&!foot(f))return fail('Pose-toi et termine la manœuvre avant d’utiliser le matériel.');
  if('item' in action&&!supplies.includes(action.item))return fail('Matériau inconnu.');
  switch(action.type){
    case 'collect':{
      if(!f)return fail('Rejoins un gisement à pied.');
      const item=fieldDeposits(f,s).find(d=>d.id===action.id);
      if(!item)return fail('Ce gisement est inaccessible ou déjà prélevé.');
      if(item.metres>reach(s))return fail('Approche à '+reach(s).toLocaleString('fr')+' m ou moins.');
      if(item.metres>.85&&Math.cos(item.heading-f.heading)<.45)return fail('Tourne-toi vers le gisement.');
      if(!sight(f,item,s))return fail('La ligne de vue est bloquée.');
      const amount=Math.min(capacity(s)-total(s.bag),s.extractor?3:2);
      if(!amount)return fail('Paquetage plein. Dépose ou échange des matériaux.');
      s.bag[item.material]+=amount;
      s.depleted.push(item.id);
      if(s.depleted.length>limits.depleted)s.depleted.shift();
      return done(names[item.material]+' · +'+amount+' dans le paquetage.');
    }
    case 'craft':{
      const k=action.recipe;
      if(!Object.hasOwn(recipes,k))return fail('Plan inconnu.');
      const recipe=recipes[k];
      if(!affordable(s,recipe.cost))return fail('Matériaux insuffisants.');
      if(k==='beacon'){
        if(!f||s.sites.length>=limits.sites)return fail('Déploie à pied, dans la limite de 16 sites.');
        const position=stationPoint(f,s);
        if(!position)return fail('Cherche un sol dégagé, plat et sec, à distance des autres balises.');
        s.sites.push({lat:position.lat,lon:position.lon,id:s.revision+1,outpost:false,stock:cargo()});
      }else{
        const site=f&&nearbyStation(f,s);
        if(k==='post'){
          if(!site||site.outpost)return fail('Rejoins une balise à moins de 4 m.');
          site.outpost=true;
        }else{
          if(f&&(!site?.outpost||site.base&&roomAt(site,f)!=='hall'))return fail('Un atelier du hangar ou un avant-poste est nécessaire.');
          if(k==='cell'){
            if(s.cells>=limits.cells)return fail('Réserve de cellules pleine.');
            s.cells++;
          }else{
            if(s[k])return fail('Amélioration déjà installée.');
            s[k]=true;
          }
        }
      }
      spend(s,recipe.cost);
      return done(recipe.name+' · terminé.');
    }
    case 'build':
    case 'remove':{
      const post=f&&nearbyStation(f,s);
      if(!f?.ship||!post?.outpost||post.id!==action.id||!Object.hasOwn(bays,action.bay))return fail('Rejoins le poste concerné.');
      const key=action.bay,plan=bays[key],base=post.base;
      if(action.type==='remove'){
        if(!base?.rooms.includes(key))return fail('Module absent.');
        if(key==='hall'){
          if(base.rooms.length>1)return fail('Démonte les ailes avant le vestibule.');
          if(roomAt(post,f)||doorway(post,f))return fail('Sors au sud et recule au-delà du seuil.');
          delete post.base;
        }else{
          if(roomAt(post,f)!=='hall')return fail('Démonte les ailes depuis le vestibule.');
          if(key==='store'&&total(post.stock)>24)return fail('Ramène le stock à 24 unités.');
          if(key==='grid'&&(base.power||base.rooms.includes('forge')))return fail('Épuise ou coupe le courant et démonte la forge.');
          base.rooms=base.rooms.filter(id=>id!==key);
          if(nearHull(post,f))return fail('Éloigne-toi de la cloison.');
        }
        if(total(s.bag)>=capacity(s))return fail('Garde une place libre dans le paquetage.');
        s.bag.iron++;return done(plan.name+' démonté · 1 fer récupéré.');
      }
      if(base?.rooms.includes(key))return fail('Module déjà installé.');
      if(key!=='hall'&&(!base||roomAt(post,f)!=='hall'))return fail('Construis les ailes depuis le vestibule.');
      if(key==='forge'&&!base?.rooms.includes('grid'))return fail('Il faut un générateur pour alimenter la forge.');
      if(!affordable(s,plan))return fail('Matériaux insuffisants.');
      if(base)base.rooms.push(key);
      else post.base={rooms:['hall'],power:0,open:true};
      if(!canFit(post,key,s,f.ship))return fail('Emprise encombrée ou pente excessive. Laisse au moins 13,2 m entre la navette et le centre du module.');
      if(nearHull(post,f)||key==='hall'&&roomAt(post,f))return fail('Place-toi entre 3,2 et 4 m au sud du poste.');
      spend(s,plan);return done(plan.name+' installé · entrée au sud.');
    }
    case 'door':
    case 'fuel':
    case 'press':
    case 'purge':{
      const post=f&&nearbyStation(f,s);
      if(!f||!post?.base||action.id!==post.id)return fail('Rejoins cette installation.');
      const base=post.base,room=roomAt(post,f);
      if(action.type==='door'){
        if(room&&room!=='hall')return fail('Commande du sas dans le vestibule.');
        if(doorway(post,f))return fail('Dégage le seuil du sas.');
        base.open=!base.open;return done(base.open?'Sas ouvert.':'Sas fermé. Sortie manuelle disponible.');
      }
      if(action.type==='press'){
        if(room!=='forge'||!base.power||!s.bag.iron||!s.bag.quartz||s.cells>=limits.cells)
          return fail('Dans la forge, prévois fer, quartz, énergie et une place libre.');
        base.power--;s.bag.iron--;s.bag.quartz--;s.cells++;
        return done('Forge · +1 cellule de saut.');
      }
      if(room!=='grid')return fail('Rejoins le générateur à l’ouest.');
      if(action.type==='purge'){
        if(!base.power)return fail('Réserve vide.');
        base.power=0;return done('Énergie résiduelle dissipée.');
      }
      if(!s.bag.carbon||base.power>6)return fail('Il faut un carbone et trois places dans la réserve.');
      s.bag.carbon--;base.power+=3;return done('Réseau alimenté · +3 énergie.');
    }
    case 'store':
    case 'take':{
      const post=f&&nearbyStation(f,s);
      if(!post?.outpost||post.base&&(!f||roomAt(post,f)!==(post.base.rooms.includes('store')?'store':'hall')))
        return fail('Rejoins le dépôt de cet avant-poste.');
      const storing=action.type==='store';
      const source=storing?s.bag:post.stock,dest=storing?post.stock:s.bag;
      if(!source[action.item])return fail('Matériau absent.');
      if(total(dest)>=(storing?stockLimit(post):capacity(s)))return fail('Stockage plein.');
      source[action.item]--;dest[action.item]++;
      return done(names[action.item]+(storing?' déposé.':' repris.'));
    }
    case 'recycle':{
      const post=f&&nearbyStation(f,s);
      if(!post||post.id!==action.id)return fail('Rejoins ce site à moins de 4 m.');
      if(post.base)return fail('Démonte les modules avant le poste.');
      if(total(post.stock))return fail('Vide le dépôt avant de démonter le poste.');
      if(total(s.bag)>=capacity(s))return fail('Libère une place pour récupérer le fer.');
      s.sites.splice(s.sites.indexOf(post),1);s.bag.iron++;
      return done('Site démonté · 1 fer récupéré.');
    }
    case 'discard':
      if(!s.bag[action.item])return fail('Matériau absent.');
      s.bag[action.item]--;return done('Une place libérée.');
    case 'sell':
    case 'buy':{
      if(f)return fail('Le troc se fait au hangar.');
      const item=action.item;
      if(action.type==='sell'){
        if(s.bag[item]<2||s.market[item]>limits.market-2||s.ore===limits.ore)return fail('Échange indisponible.');
        s.bag[item]-=2;s.market[item]+=2;s.ore++;
      }else{
        if(!s.ore||!s.market[item]||total(s.bag)>=capacity(s))return fail('Échange indisponible.');
        s.ore--;s.market[item]--;s.bag[item]++;
      }
      return done('Échange conclu avec la réserve du hangar.');
    }
    case 'refine':
      if(f||s.ore<3||s.cells>=limits.cells)return fail('Au hangar, prévois trois minerais et une place libre.');
      s.ore-=3;s.cells++;return done('Cellule de saut prête.');
    case 'accept':
      if(f||!order(action.order)||s.active||s.completed.includes(action.order))return fail('Contrat indisponible.');
      s.active=action.order;return done('Contrat accepté.');
    case 'cancel':
      if(f||!s.active)return fail('Aucun contrat à annuler au hangar.');
      s.active=null;return done('Contrat annulé. Ton matériel est conservé.');
    case 'deliver':{
      const id=s.active;
      if(f||!id||!readyOrder(s,id))return fail('Remplis le contrat puis retourne au hangar.');
      const job=orders[id];
      if(s.ore+job.ore>limits.ore||s.cells+job.cells>limits.cells)return fail('Libère de la place pour la récompense.');
      spend(s,job.cost);
      s.ore+=job.ore;s.cells+=job.cells;s.completed.push(id);s.active=null;
      return done('Contrat rempli · '+job.cells+' cellule(s) et '+job.ore+' minerais.');
    }
    default:return fail('Commande inconnue.');
  }
}

type StoragePort=Pick<Storage,'getItem'|'setItem'>;
const blocked='Stockage indisponible. Aucun transfert effectué.';
export const archiveLimit=180000;
const schema='spee/earth-field-kit';

// Detect an incomplete or damaged transfer. This is a local integrity check,
// not a signature. Only exact fields and game invariants decide admissibility.
function checksum(text:string){
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  return (h>>>0).toString(16).padStart(8,'0');
}
function decodeKit(text:string|null,legacy=false):Kit|undefined{
  if(!text||text.length>150000)return;
  try{
    const record=JSON.parse(text);
    if(legacy){
      if(record?.version!==1||!Array.isArray(record.sites)||record.sites.some((p:Station)=>p?.base))return;
      record.version=2;
    }
    if(validKit(record))return record;
  }catch{return;}
}
export function readArchive(text:string){
  if(typeof text!=='string'||text.length>archiveLimit)return;
  try{
    const box=JSON.parse(text);
    if(!keys(box,['schema','version','payload','checksum'])||box.schema!==schema||box.version!==1||
       typeof box.payload!=='string'||box.checksum!==checksum(box.payload))return;
    return decodeKit(box.payload);
  }catch{return;}
}
export class FieldKit {
  private state=newKit();
  private saved:string|null=null;
  private storage?:StoragePort;
  private listeners=new Set<()=>void>();
  warning='';
  constructor(storage?:StoragePort){
    try{
      this.storage=storage??globalThis.localStorage;
      if(!this.storage)throw Error();
      const raw=this.storage.getItem(FIELD_KEY);
      this.saved=raw;
      const record=decodeKit(raw);
      if(record){this.state=record;return;}
      if(raw){
        let version;
        try{version=JSON.parse(raw.slice(0,150001))?.version;}catch{/* truncated record */}
        if(typeof version==='number'&&version!==2)throw Error();
      }
      const fallback=this.previous();
      if(fallback){
        this.state=fallback;this.warning='Équipement récupéré depuis le secours local.';
        return;
      }
      if(raw!==null)throw Error();
      const old=this.storage.getItem(LEGACY_KEY);
      if(old===null)return;
      const migrated=decodeKit(old,true);
      if(!migrated)throw Error();
      this.state=migrated;
    }catch{
      this.storage=undefined;
      this.warning='Sauvegarde inaccessible ou incompatible. Équipement limité à cette session.';
    }
  }
  previous(){
    try{return decodeKit(this.storage?.getItem(BACKUP_KEY)??null);}catch{return;}
  }
  exportArchive(){
    const payload=JSON.stringify(this.state);
    return JSON.stringify({schema,version:1,payload,checksum:checksum(payload)});
  }
  importArchive(text:string,revision:number):Receipt{
    const record=readArchive(text);
    if(!record)return fail('Archive endommagée ou incompatible.');
    return this.replace(record,revision);
  }
  restorePrevious(revision:number):Receipt{
    const prior=this.previous();
    return prior?this.replace(prior,revision):fail('Aucun secours exploitable.');
  }
  private replace(next:Kit,revision:number){
    if(revision!==this.state.revision)return fail('Équipement modifié. Recommence la lecture.');
    next.revision=Math.max(next.revision,revision);
    return this.commit(next)?done(this.storage?'Progression restaurée. État antérieur conservé en secours.':
      'Progression restaurée pour cette session seulement.'):fail(this.warning||blocked);
  }
  snapshot=()=>this.state;
  subscribe=(notify:()=>void)=>{
    this.listeners.add(notify);
    return ()=>{this.listeners.delete(notify);};
  };
  private commit(s:Kit){
    s.revision++;
    if(!validKit(s))return false;
    if(this.storage){
      try{
        const raw=this.storage.getItem(FIELD_KEY);
        if(raw!==this.saved){
          this.warning='Équipement modifié dans un autre onglet. Recharge la page.';
          return false;
        }
        const text=JSON.stringify(s);
        const previous=this.storage.getItem(BACKUP_KEY);
        this.storage.setItem(BACKUP_KEY,JSON.stringify(this.state));
        try{
          this.storage.setItem(FIELD_KEY,text);
        }catch{
          // A full disk must not erase the very copy being restored.
          if(previous!==null)this.storage.setItem(BACKUP_KEY,previous);
          this.warning=blocked;return false;
        }
        this.saved=text;this.warning='';
      }catch{this.warning=blocked;return false;}
    }
    this.state=s;
    for(const notify of this.listeners)notify();
    return true;
  }
  run(f:PlanetFlight|undefined,action:FieldAction,revision:number):Receipt {
    if(revision!==this.state.revision)return fail('Équipement modifié. Vérifie le nouvel inventaire.');
    const next=structuredClone(this.state);
    const result=apply(next,f,action);
    if(!result.ok)return result;
    return this.commit(next)?result:fail(this.warning||blocked);
  }
  creditOre(units:number){
    if(!Number.isSafeInteger(units)||units<=0)return 0;
    const amount=Math.min(units,limits.ore-this.state.ore);
    if(amount&&this.commit({...this.state,ore:this.state.ore+amount}))return amount;
    return 0;
  }
  useCell(){
    if(!this.state.cells)return false;
    return this.commit({...this.state,cells:this.state.cells-1});
  }
}

let kit:FieldKit|undefined;
export function fieldKit(){return kit??=new FieldKit();}
export const creditOre=(units:number)=>fieldKit().creditOre(units);
export const useCell=()=>fieldKit().useCell();
export const cellCount=()=>fieldKit().snapshot().cells;
