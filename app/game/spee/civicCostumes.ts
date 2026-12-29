import * as T from 'three';
import {homeworldCivilianArtV72,type HomeworldCivilianRoleV72 as Role} from '../systems/homeworldIdentityV72';
import {HOMEWORLD_GEOMETRY_V64} from '../systems/homeworldGeometryV64';
import {J,type Suit} from './yautjaArmour';
import type {Forge,Stuff} from './yautjaForge';
import {hold,yautja,type NativeCostume} from './yautjaHunter';
import {type HunterLook} from './yautjaRoster';
import {Panels} from './Panels';

const {PI,sin,cos,abs}=Math;
const dye=(color:string):Stuff=>[color,.81,.008];
const metal=(color:string):Stuff=>[color,.38,.68];
const bronze=metal('#a97b46'),gold=metal('#f3c574'),leather=dye('#59331e'),ivory:Stuff=['#e3ce9f',.55,.04],
  iron=metal('#55515a'),black=metal('#272630'),wine=dye('#721b1f'),azure=dye('#164447'),chalk=dye('#ded1b1');
const suits:Record<Role,Partial<Suit>&{cloth:Stuff}>={
  chief:{cloth:wine,trim:gold,metal:bronze,belt:'ornate',pauldron:[{side:1,n:2},{side:-1,n:2}],collar:'mantle',
    cape:'cloth',skirt:'robe',straps:'cross',extra:['girdle']},
  artisan:{cloth:dye('#673c27'),gauntlet:{kind:'wrapped'},extra:['pouches'],straps:'broad',skirt:'robe'},
  healer:{cloth:chalk,trim:azure,collar:'scarf',extra:['flasks','satchel'],skirt:'robe'},
  archivist:{cloth:dye('#3b3e46'),trim:bronze,collar:'chain',skirt:'robe',straps:'diagonal'},
  guard:{cloth:dye('#2f313b'),metal:iron,cuirass:'panelled',gauntlet:{kind:'layered'},belt:'plates',
    pauldron:[{side:-1,n:2},{side:1,n:2}],shin:{n:2,knee:true},extra:['pouches'],front:'tasset',collar:'scarf'},
  courier:{cloth:dye('#b88042'),straps:'broad',extra:['pack','satchel'],skirt:'shorts'},
  instructor:{cloth:dye('#282731'),belt:'ornate',extra:['girdle'],gauntlet:{kind:'wrapped'},skirt:'shorts'},
  apprentice:{cloth:dye('#393130'),belt:'wrap',skirt:'shorts',extra:['sash']},
  'dock-officer':{cloth:dye('#30333a'),straps:'broad',pauldron:[{side:-1,n:1}],skirt:'robe',extra:['pouches']},
  'forge-master':{cloth:dye('#925533'),gauntlet:{kind:'wrapped'},extra:['pouches'],skirt:'robe',straps:'broad'},
  witness:{cloth:dye('#72635b'),gauntlet:{kind:'wrapped'},cape:'cloth',collar:'scarf',skirt:'robe',belt:'wrap'},
  herald:{cloth:chalk,trim:wine,extra:['belt-skull','rope'],skirt:'robe'},
  'arena-steward':{cloth:dye('#d79229'),collar:'mantle',metal:black,pauldron:[{side:-1,n:3,big:1.04}],extra:['pouches'],skirt:'robe'},
  'rite-keeper':{cloth:dye('#563143'),trim:gold,collar:'scarf',skirt:'robe',cape:'cloth',pauldron:[{side:1,n:1},{side:-1,n:1}]},
};
const skin={
  ochre:['#edc586','#b4773d','#52301e'],ash:['#dbd1bc','#847e79','#342f34'],
  moss:['#cbcc94','#787844','#27311f'],brick:['#d6976f','#a1533d','#4b211c'],
};
const colours:Record<Role,keyof typeof skin>={chief:'ochre',artisan:'ochre',healer:'moss',archivist:'ash',guard:'ash',
  courier:'ochre',instructor:'ochre',apprentice:'ochre','dock-officer':'moss','forge-master':'ash',witness:'brick',herald:'ochre',
  'arena-steward':'moss','rite-keeper':'ash'};
const forms=new Map<Role,NativeCostume>();
const both=[-1,1] as const;
const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
export const villageRole=(id:string):Role=>id==='guide'?'rite-keeper':id==='keeper'||id==='foreign-keeper'?'archivist':id==='artisan'?'artisan':
  id==='healer'?'healer':id.startsWith('apprentice')?'apprentice':id.startsWith('watcher')?'guard':
  id.startsWith('porter')?'courier':'instructor';
export const civilHeight=(role:Role)=>homeworldCivilianArtV72(role).heightWorld*
  HOMEWORLD_GEOMETRY_V64.adultMetres/HOMEWORLD_GEOMETRY_V64.adultHeight;
/** The fourteen profiles are original kit from the game's two V72 role
 * atlases. Their 112, 100 and 82 units are measured before projection. */
export function civicCostume(role:Role):NativeCostume{
  const old=forms.get(role);if(old)return old;
  const [pale,mid,dark]=skin[colours[role]],chief=role==='chief',child=role==='apprentice',
    silver=role==='archivist'||role==='rite-keeper',short=role==='forge-master'||role==='witness'||child;
  const suit:Suit={metal:bronze,trim:role==='apprentice'?wine:bronze,leather,cuirass:'tunic',
    foot:'bare',belt:'leather',gauntlet:{kind:'bracer'},back:'cloth',shin:{n:1,bound:true},...suits[role]};
  const look:HunterLook={id:'foyer-'+role,name:role,source:'V72',text:'',height:civilHeight(role),
    // The silhouettes already sculpted for the player and city statues.
    build:chief||role==='guard'?{bulk:1.05,belly:1.02}:{bulk:1,belly:1},
    crown:role==='guard'?'plated':'classic',jaws:chief?'tusked':'classic',eyes:role==='witness'?'#ff8b38':'#f0c066',
    skin:{pale,mid,dark,spot:'#281910',net:'#181615',bare:true,pattern:0,scale:102,wet:.39,
      weave:child?'#352c24':undefined,sleeves:child},
    locks:{from:'rim',color:silver?'#ada698':chief?'#2a1010':'#1c1816',long:short?.255:chief?.695:.478,
      count:short?34:chief?58:44,uneven:.12,thick:short?.0116:.0135,taper:.63,band:chief?'sleeve':'ring',
      ring:chief?'#d29750':'#ad885b',rings:chief?4:2,tied:role==='forge-master'?'high':undefined},suit};
  const kit={look,adorn:(f:Forge)=>insignia(f,suit,role)};forms.set(role,kit);return kit;
}
function apron(f:Forge,role:Role,w:Suit){
  const high=role==='chief'||role==='healer'||role==='archivist'||role==='herald'||role==='rite-keeper';
  const width=high?.183:.171,len=high?.79:role==='apprentice'?.285:.436;
  const cloth=role==='healer'?azure:w.cloth,tone=role==='herald'?wine:role==='apprentice'?wine:bronze;
  // Two overlapping panels tied above the hips. The embroidered hem and
  // its wearer share the flap joint when the legs bend.
  for(const s of both){
    const at=(u:number,v:number,l:number)=>{
      const x=(s<0?v-1:v)*(width+u*.026)-s*.008;
      return V(x,-u*(len-.036*abs(x)/width)-.06*u*v*(1-v),
        -.091-.063*u-l+.021*Math.sin(x*41+u*.55)-s*.007+.14*x*x);
    };
    f.sheet('flap-1',at,cloth,{rows:12,cols:10,rim:.19});
    for(const a of [.04,.88]){
      f.sheet('flap-1',(u,v,l)=>at(u,a+v*.046,l+.012),tone,{rows:10,cols:2,thick:.003});
    }
    const n=high?4:2;
    for(let i=0;i<n;i++)for(const d of both){
      const y=.83-i*.084;
      f.cord('flap-1',[at(y,.46,.017),at(y-.054,.46+.301*d,.017)],.0046,tone,4);
    }
    if(high)for(let i=0;i<6;i++)f.spike('flap-1',at(.985,i/6+.061,.012),V(0,-1,.03),.005,.046,bronze);
  }
}
function token(f:Forge,y:number,r:number,trim:Stuff){
  const c=f.over('scout',y,0,.071);
  f.add('scout',new T.CylinderGeometry(r,r,.018,16).rotateX(PI/2).translate(c.x,c.y,c.z),trim);
  f.add('scout',new T.TorusGeometry(r*.81,.005,5,20).translate(c.x,c.y,c.z-.011),gold);
  for(const s of both)for(const dy of [-.22,.13,.48])
    f.cord('scout',[V(0,c.y+dy*r,c.z-.014),V(s*r*.45,c.y+(dy-.35)*r,c.z-.014)],.0035,black,4);
}
function insignia(f:Forge,w:Suit,role:Role){
  apron(f,role,w);
  if(role==='chief'){
    token(f,.12,.089,bronze);token(f,.485,.053,bronze);
    for(const s of both){
      const j=J('shoulder',s);
      // A single row of bound fangs over the shoulder, above the heavy mantle.
      for(let i=-3;i<=3;i++){
        const a=i*.485,x=s*.148*cos(a),z=.148*sin(a);
        const p=V(x,.034,z);
        f.stud(j,p,.039,gold);f.spike(j,p,V(s*cos(a)*.5,-1,sin(a)*.51),.031,.16+.079*cos(i*1.72),ivory,-.021);
      }
      f.strap('scout',[[.655,s*.83],[.54,s*.42],[.48,0]],.045,gold,{steps:10,off:.062});
      for(let i=0;i<5;i++){
        const a=(i+1)*s*.213,p=f.over('scout',.08,a,.063);
        f.stud('scout',p,.022,gold);f.spike('scout',p,V(.3*s,-1,-.38),.017,.12-abs(a)*.05,ivory);
      }
    }
  }else if(role==='witness'){
    // Hood open towards the face, three folds behind the jaw.
    f.sheet('scout',(u,v,l)=>{
      const a=v*4.89+.693,b=.086+u*1.927,r=.247+.032*sin(3*a+u)+l;
      return V(r*sin(b)*sin(a),.943+.34*cos(b),-r*sin(b)*cos(a)+.002);
    },dye('#585761'),{rows:14,cols:26,thick:.012});
  }else if(role==='healer'){
    f.strap('scout',[[.674,.84],[.422,.24],[.188,-.61]],.111,chalk,{steps:24,off:.053});
    f.strap('scout',[[.666,.74],[.403,.19],[.18,-.67]],.014,bronze,{steps:20,off:.061});
  }else if(role==='artisan'||role==='forge-master'){
    f.plate('scout',{y:[.53,.145],a:[-.72,.72],off:.036,dome:.006},leather);
    for(const s of both)f.stud('scout',f.over('scout',.511,.637*s,.053),.015,bronze);
    f.plate('scout',{y:[.455,.344],a:[-.29,.29],off:.056},w.cloth);
  }else if(role==='herald'){
    for(let i=0;i<4;i++){
      const y=.585-i*.098;
      for(const s of both)f.strap('scout',[[y,0],[y-.076,s*.212]],.021,wine,{steps:9,off:.042});
    }
  }else if(role==='apprentice'){
    f.belt('scout',.12,.071,wine,.043);f.belt('scout',.09,.025,wine,.055);
  }else{
    token(f,role==='instructor'?.115:.503,role==='guard'?.041:.05,bronze);
  }
}
/** The ruler's staff, registers, scrolls and tools move with the fingers. */
function attribute(role:Role){
  const m=new Panels(),gold=0xd4a15b,dark=0x422a1b;
  if(role==='chief'){
    for(let i=0;i<2;i++)m.add(new T.CylinderGeometry(.019,.016,1.02,10),dark,0,i-.53,0);
    for(const y of [-.99,-.48,-.41,.18,.27,.68,.77,.94]){
      m.add(new T.CylinderGeometry(.03,.026,.035,10),gold,0,y,0);
      m.add(new T.TorusGeometry(.025,.007,6,12).rotateX(PI/2),gold,0,y+.024,0);
    }
    m.add(new T.IcosahedronGeometry(.081,1).scale(.75,1.45,.75),gold,0,1.053,0);
    for(const s of both)m.add(new T.ConeGeometry(.026,.159,7).rotateZ(-s*.36),0xe6cf9e,s*.058,1.082,0);
  }else if(role==='herald'||role==='arena-steward'){
    m.add(new T.CylinderGeometry(.031,.035,.42,12),role==='herald'?0xe0ce9f:dark,0,0,0);
    for(const s of both)m.add(new T.CylinderGeometry(.041,.041,.045,12),gold,0,s*.197,0);
  }else if(role==='rite-keeper'||role==='dock-officer'||role==='archivist'){
    m.box(gold,0,-.116,0,.048,.347,.241);
    m.box(role==='rite-keeper'?0x296764:0x393834,0,-.124,0,.055,.307,.215);
    for(const z of [-1,0,1])for(const s of both)m.box(0xc9a375,.031*s,-.106,.048*z,.01,.154+.017*z,.016);
  }else if(role==='forge-master'||role==='artisan'){
    m.add(new T.CylinderGeometry(.018,.016,.377,9),dark,0,-.05,0);
    m.box(0x525051,0,-.255,0,.088,.087,.195);
    m.box(0x805038,0,-.255,0,.09,.092,.078);
    for(const s of both)m.box(0xa6a59f,0,-.255,.097*s,.092,.1,.036);
  }else return;
  return m.build('Attribut · '+role);
}
export function residentBody(role:Role){
  const costume=civicCostume(role),group=yautja(undefined,undefined,costume),item=attribute(role);
  if(role==='apprentice'){group.scale.x*=.88;group.scale.z*=.92;}
  if(item){
    hold(group,-1,true);
    const arm=group.getObjectByName('elbow-1')!;
    item.position.set(.025,-.386,.006);
    arm.add(item);group.userData.attribute=item;
  }
  return group;
}
const orientation=new T.Quaternion(),foot=new T.Vector3(),base=new T.Vector3();
export function setAttributePose(g:T.Group,role:Role){
  const item=g.userData.attribute as T.Group|undefined;if(!item)return;
  const arm=item.parent!;
  if(role==='chief'){
    arm.rotation.x=.88;
    g.getObjectByName('shoulder-1')!.rotation.z=-.42;
    arm.getWorldQuaternion(orientation);
    item.quaternion.copy(orientation.invert());
    const height=item.getWorldPosition(foot).y-g.getWorldPosition(base).y;
    item.scale.y=height/(1.04*g.scale.y);
  }else if(role==='rite-keeper'||role==='archivist'||role==='dock-officer')arm.rotation.x=.51;
  else if(role==='forge-master'||role==='artisan')arm.rotation.x=.33;
}
