import * as T from 'three';
import {Panels,block,type PilotLamp} from './Panels';
import {frames} from './convoyPad';
import {SLED,BIKE,CARRIER,SKIMMER} from './motorLedger';
import {vehicleLiveryForV20} from '../systems/mobility/vehicleLiveryV20';
import type {OwnedMobility} from '../systems/mobility/garageLedger';
import type {DriverPose} from './HunterSpeederModel';

/** The four project plates use different scales. Each shell is registered
 * once to the closed transport envelope of Modeles_50. Controls, lift pads,
 * hold and nozzle origins use that same registration. Negative Z is forward. */
const sides=[-1,1] as const;
const {PI}=Math;
const bone=0xbfa17a,iron=0x5a5451,carbon=0x1d1b1b,recess=0x0d1114,shade=0x352d2a,hide=0x503327;
type Point=[number,number,number];
type Profile=[z:number,x:number,y:number,rx:number,ry:number];
type Mark={x:number;y:number;z:number};
const asPoint=(p:Point)=>({x:p[0],y:p[1],z:p[2]});
const collar=(r:number,h:number,n=12)=>new T.CylinderGeometry(r*.89,r,h,n).rotateX(PI/2);
const paint=(value:string|null,normal:number)=>value?parseInt(value.slice(1),16):normal;
function drives(owner?:OwnedMobility,light=false){
  const dye=vehicleLiveryForV20(owner);
  const metal=paint(dye.body,0x64584d),trim=paint(dye.trim,0xb68955),lamp=paint(dye.signal,0x7de3ff);
  const p=new Panels(),levels=new T.Vector4();
  const lampAt=(index:number):PilotLamp=>({level:levels,index});
  const jets:Mark[]=[],reverse:Mark[]=[],shoes:Mark[]=[];
  const studs=(s:number,x:number,y:number,z:number,n:number,gap:number)=>{
    if(light)return;
    for(let i=0;i<n;i++)p.add(new T.CylinderGeometry(.016,.019,.016,6).rotateZ(PI/2),bone,s*x,y,z+gap*i);
  };
  const lip=(c:number,pts:Point[],width=.019)=>{
    for(let i=1;i<pts.length;i++)p.beam(c,pts[i-1],pts[i],width);
  };
  function plating(s:number,rows:Profile[],color=metal,raised=true){
    // Chamfered tapered plate with a bright turned lip and recessed join.
    p.loft(color,rows.map(([z,x,y,w,h])=>{
      const ring:Point[]=[[s*(x-w),y-h*.3,z],[s*x,y-h,z],[s*(x+w),y-h*.29,z],
        [s*(x+.72*w),y+.52*h,z],[s*(x-.12*w),y+h,z],[s*(x-w),y+.5*h,z]];
      return s>0?ring:ring.reverse();
    }));
    if(!light&&raised){
      lip(trim,rows.map(([z,x,y,w,h])=>[s*(x+w*.74),y+.52*h,z]));
      lip(iron,rows.map(([z,x,y,w,h])=>[s*(x-.12*w),y+h,z]),.011);
    }
  }
  function lift(x:number,z:number,r:number){
    p.add(new T.CylinderGeometry(r*.91,r,.073,12),carbon,x,.044,z);
    p.add(new T.CylinderGeometry(r*.92,r*.76,.033,12),trim,x,.031,z);
    p.add(new T.CylinderGeometry(r*.73,r*.73,.016,16),lamp,x,.008,z,lampAt(0));
    shoes.push({x,y:.008,z});
  }
  function port(s:number,x:number,y:number,z:number,r:number,back=true){
    const sign=back?1:-1;
    const at=(d:number)=>z-sign*r*d;
    p.add(collar(1.11*r,1.9*r),iron,s*x,y,at(1.15));
    p.add(collar(1.18*r,.29*r),trim,s*x,y,at(.39));
    p.add(collar(r,.26*r),carbon,s*x,y,at(.16));
    p.add(collar(.76*r,.14*r),back?lamp:0xff9358,s*x,y,at(.07),lampAt(back?1:2));
    if(!light){
      for(const q of [.79,1.29,1.58])p.add(collar(1.115*r,.115*r),shade,s*x,y,at(q));
      p.add(new T.TorusGeometry(.79*r,.07*r,6,16),bone,s*x,y,z);
      p.add(collar(.39*r,.22*r),recess,s*x,y,at(.09));
    }
    (back?jets:reverse).push({x:s*x,y,z});
  }
  function gills(s:number,x:number,y:number,z:number,n:number,spacing=.082){
    if(light)return;
    for(let i=0;i<n;i++){
      const u=z+i*spacing;
      p.add(block(.046,.125,.043).rotateX(-.38),carbon,s*x,y,u);
      p.add(block(.011,.09,.015).rotateX(-.38),i%3===0?lamp:0xe69d55,s*(x+.025),y,u,lampAt(0));
    }
  }
  function control(a:Mark,b:Mark,w=.038){
    for(const s of sides){
      const o:Point=[s*a.x,a.y,a.z],joint:Point=[s*(b.x-.16),b.y-.012,b.z-.095];
      p.beam(carbon,o,joint,w*2);
      p.beam(trim,[o[0]+s*w,o[1],o[2]],joint,w*.85);
      p.beam(bone,joint,[s*(b.x+.09),b.y,b.z+.044],w);
      p.add(new T.CylinderGeometry(.041,.045,.157,12).rotateZ(PI/2).rotateY(-s*.41),hide,s*b.x,b.y,b.z);
      p.add(new T.SphereGeometry(.04,8,6),trim,s*(b.x+.093),b.y,b.z+.043);
    }
    p.add(block(.252,.075,.117).rotateX(-.39),carbon,0,b.y,b.z-.098);
    for(let i=-2;i<=2;i++)
      p.add(block(.028,.033,.071).rotateX(-.39),lamp,.041*i,b.y+.039,b.z-.076,lampAt(0));
  }
  function saddle(y:number,z:number,w:number){
    p.shell(hide,[[z-.54,0,y+.024,w*.39,.062],[z-.3,0,y-.06,w*.82,.092],
      [z+.08,0,y-.07,w,.083],[z+.23,0,y,w*.92,.122],[z+.42,0,y+.265,w*.74,.139]]);
    for(const s of sides)lip(trim,[[s*w*.42,y,z-.52],[s*w*.83,y-.045,z-.29],[s*w,y-.051,z+.08],
      [s*w*.94,y+.012,z+.23],[s*w*.7,y+.29,z+.42]],.034);
    if(!light)for(let i=0;i<5;i++)p.box(0x714338,0,y+.005,z-.22+i*.077,.315,.021,.022);
  }
  return {p,levels,lampAt,metal,trim,lamp,light,port,studs,lip,plating,lift,gills,control,saddle,jets,reverse,shoes};
}
type Bench=ReturnType<typeof drives>;
type Rig={pose:DriverPose;hold:Mark;bar?:{pivot:Point;grip:Point}};
function sled(q:Bench):Rig{
  const {p,metal,trim,lamp,plating,gills,lift,port,studs,lip}=q;
  p.shell(carbon,[[-1.147,0,.138,.016,.018],[-.65,0,.175,.28,.112],
    [-.14,0,.13,.376,.112],[.81,0,.133,.398,.119],[1.113,0,.155,.244,.092]]);
  p.shell(metal,[[-1.15,0,.15,.008,.009],[-.792,0,.24,.155,.067],[-.433,0,.241,.215,.105],
    [-.21,0,.174,.256,.07],[.82,0,.18,.305,.068],[1.15,0,.209,.179,.031]]);
  for(const s of sides){
    plating(s,[[-1.086,.041,.14,.012,.014],[-.51,.233,.172,.074,.084],[-.23,.312,.191,.063,.078],
      [.43,.334,.14,.066,.081],[.898,.307,.157,.093,.122],[1.137,.254,.215,.024,.021]]);
    p.box(carbon,s*.157,.233,.121,.229,.029,.743);
    p.add(block(.173,.018,.42),iron,s*.145,.249,.119);
    if(!q.light)for(let i=0;i<6;i++)p.box(recess,s*.147,.266,-.048+i*.064,.14,.013,.024);
    lip(trim,[[s*.116,.292,-.645],[s*.23,.296,-.424],[s*.262,.26,-.103],[s*.26,.25,.23],
      [s*.308,.259,.53],[s*.308,.284,.775]],.024);
    studs(s,.389,.15,.39,4,.087);
    p.beam(0xf07830,[s*.18,.128,-.824],[s*.306,.128,-.442],.033,q.lampAt(0));
    for(let i=0;i<3;i++)p.beam(trim,[s*(.22+i*.036),.102,-.67+i*.11],[s*(.21+i*.036),.235,-.701+i*.11],.024);
    p.beam(lamp,[s*.348,.088,.088],[s*.348,.088,.318],.018,q.lampAt(0));
    port(s,.278,.157,1.065,.083);
    port(s,.183,.131,-.782,.046,false);
    gills(s,.337,.142,-.312,3,.061);
    for(const z of [-.358,.627])lift(s*.204,z,.115);
  }
  p.add(block(.22,.047,.122),trim,0,.302,-.438);
  return {pose:{hip:{y:1.101,z:.151},grip:{x:.306,y:1.32,z:-.493},boot:{x:.173,y:.332,z:.113},
    tilt:.352,eye:{y:1.89,z:-.014},follow:6.42},
    hold:{x:0,y:.256,z:.818},bar:{pivot:[0,.287,-.428],grip:[.306,1.32,-.493]}};
}

function bike(q:Bench):Rig{
  const {p,metal,trim,port,plating,lift,studs,lip,gills}=q;
  p.shell(carbon,[[-1.88,0,.512,.083,.05],[-1.356,0,.622,.363,.245],[-.518,0,.551,.438,.425],
    [.115,0,.47,.379,.313],[.682,0,.472,.365,.325],[1.535,0,.414,.554,.279],[1.99,0,.507,.388,.162]]);
  p.shell(metal,[[-2.1,0,.51,.015,.011],[-1.623,0,.754,.243,.139],[-1.08,0,.92,.376,.182],
    [-.682,0,.952,.398,.212],[-.31,0,.765,.236,.163]]);
  p.shell(iron,[[.645,0,.481,.329,.28],[.98,0,.746,.351,.494],[1.447,0,.674,.51,.525],
    [1.759,0,.575,.44,.319],[2.028,0,.51,.155,.14]]);
  for(const s of sides){
    // Split forward knife, shock beam and aerodynamic brow.
    plating(s,[[-2.048,.596,.211,.008,.01],[-1.618,.594,.246,.056,.028],
      [-1.183,.577,.255,.128,.097],[-.745,.553,.316,.172,.177],[-.367,.488,.371,.12,.099]],iron);
    plating(s,[[-2.098,.023,.512,.008,.009],[-1.355,.248,.72,.155,.171],
      [-.934,.372,.824,.154,.193],[-.607,.419,.849,.126,.178],[-.272,.312,.656,.049,.097]]);
    p.beam(carbon,[s*.325,.633,-1.022],[s*.559,.297,-.956],.165);
    p.beam(trim,[s*.376,.488,-.885],[s*.52,.378,-.39],.062);
    p.beam(iron,[s*.32,.408,-.5],[s*.532,.456,.095],.124);
    p.add(collar(.112,.48),carbon,s*.586,.271,-.693);
    for(let i=0;i<5;i++)p.add(collar(.131,.036),i===0?trim:iron,s*.586,.271,-.851+.067*i);
    gills(s,.476,.778,-1.049,5);
    port(s,.586,.261,-1.107,.076,false);
    // Foot supports do not follow the steering assembly.
    p.box(iron,s*.496,.298,.277,.311,.089,.51);
    for(let i=0;i<5;i++)p.box(shade,s*.536,.349,.1+.079*i,.186,.018,.031);
    plating(s,[[-.499,.34,.526,.072,.118],[-.017,.399,.51,.122,.157],
      [.358,.317,.56,.117,.103],[.773,.36,.594,.093,.142],[1.134,.45,.942,.183,.334],
      [1.561,.461,.984,.15,.235],[1.972,.552,.918,.027,.039]]);
    lip(bone,[[s*.34,.68,-.52],[s*.371,.57,-.16],[s*.395,.56,.115],[s*.339,.688,.744],
      [s*.419,1.158,1.208],[s*.437,1.278,1.35]],.044);
    p.beam(iron,[s*.036,.34,.811],[s*.445,.529,1.371],.183);
    gills(s,.55,.618,1.302,5);
    studs(s,.511,.543,-.081,5,.059);
    lift(s*.27,-.626,.178);lift(s*.281,1.133,.182);
    port(s,.309,.51,2.1,.195);
  }
  p.shell(metal,[[.8,0,1.085,.266,.045],[1.081,0,1.31,.284,.154],
    [1.289,0,1.311,.312,.123],[1.493,0,.962,.347,.14]]);
  q.saddle(.827,.374,.279);
  const grip=asPoint([.422,1.062,-.656]);
  q.control(asPoint([.184,1.001,-.768]),grip);
  return {pose:{hip:{y:.908,z:.383},boot:{x:.526,y:.432,z:.283},grip,tilt:.838,
    eye:{y:1.602,z:-.163},follow:7.38},hold:{x:0,y:1.028,z:1.716}};
}
function carrier(q:Bench):Rig{
  const {p,metal,trim,lift,plating,gills,port,lip}=q;
  p.shell(shade,[[-1.425,0,.286,.215,.056],[-.911,0,.27,.823,.216],
    [.685,0,.28,.881,.219],[1.448,0,.286,.932,.215],[1.691,0,.246,.56,.139]]);
  p.box(carbon,0,.272,.314,1.414,.122,2.229);
  for(let n=0;n<11;n++){
    const z=-.682+n*.198;
    p.box(n%3===0?iron:metal,0,.34,z,1.198,.055,.183);
    if(!q.light)for(const s of sides)p.box(shade,s*.371,.37,z,.11,.015,.102);
  }
  p.shell(metal,[[-1.356,0,.362,.076,.045],[-1.083,0,.367,.342,.152],
    [-.942,0,.555,.192,.243],[-.871,0,.517,.122,.204]]);
  for(const s of sides){
    // Inward-curled loading horns with a ribbed outer guard.
    plating(s,[[-1.7,.273,.115,.011,.014],[-1.492,.439,.192,.076,.121],
      [-1.271,.53,.225,.116,.169],[-.854,.47,.277,.18,.18],[-.527,.412,.293,.123,.177]],iron);
    plating(s,[[-1.49,.746,.093,.014,.006],[-1.244,.832,.199,.065,.132],[-1.047,.774,.291,.122,.156],
      [-.814,.703,.369,.193,.198],[-.42,.651,.378,.199,.117],[-.157,.671,.324,.082,.113]]);
    plating(s,[[-1.18,.469,.472,.012,.013],[-.767,.519,.477,.254,.112],
      [-.41,.63,.424,.208,.113],[.196,.697,.303,.149,.166],[1.18,.732,.293,.137,.236],
      [1.464,.695,.352,.127,.148],[1.69,.548,.374,.052,.025]]);
    p.box(carbon,s*.736,.283,.793,.257,.293,.921);
    gills(s,.852,.262,.527,8,.084);
    gills(s,.774,.42,-.899,3,.056);
    for(let i=0;i<3;i++)p.add(collar(.159,.066),i===2?trim:iron,s*.732,.324,.071+i*.083);
    const top:Point[]=[[s*.57,.49,-.41],[s*.665,.62,.096],[s*.665,.62,1.364],[s*.534,.528,1.493]];
    lip(trim,top,.033);
    for(const z of [.06,.691,1.364])p.beam(iron,[s*.655,.343,z],[s*.666,.613,z],.05);
    for(const z of [-.516,1.178])lift(s*.527,z,.205);
    port(s,.579,.275,1.622,.133);
    port(s,.325,.31,-1.094,.071,false);
  }
  p.box(metal,0,.517,1.45,.897,.377,.237);
  p.box(trim,0,.461,1.695,.226,.143,.062);
  const grip=asPoint([.34,.854,-.927]);
  q.control(asPoint([.119,.469,-1.041]),grip,.045);
  p.box(hide,0,.541,-.117,.529,.204,.54);
  p.box(iron,0,.648,.068,.546,.348,.132);
  return {pose:{hip:{y:.724,z:-.157},boot:{x:.367,y:.436,z:-.571},grip,tilt:.643,
    eye:{y:1.503,z:-.341},follow:7.48},hold:{x:0,y:.382,z:.856}};
}

function skimmer(q:Bench):Rig{
  const {p,metal,trim,port,lift,gills,plating,lamp,lip}=q;
  p.shell(carbon,[[-2.58,0,.305,.068,.04],[-2.041,0,.26,.427,.167],
    [-1.368,0,.317,.65,.225],[.18,0,.324,.53,.264],[1.622,0,.241,.624,.211],[2.43,0,.36,.359,.147]]);
  p.shell(metal,[[-2.7,0,.339,.02,.027],[-1.765,0,.505,.299,.234],[-1.221,0,.561,.335,.203],[-.704,0,.427,.298,.089]]);
  p.shell(metal,[[.497,0,.336,.328,.169],[1.327,0,.534,.474,.34],[1.883,0,.673,.568,.443],
    [2.236,0,.681,.483,.367],[2.7,0,.593,.081,.05]]);
  for(const s of sides){
    // Down-curved sand runners, their underslung field vanes and tail sail.
    plating(s,[[-2.642,.439,.157,.01,.01],[-2.157,.517,.312,.104,.116],
      [-1.428,.667,.41,.267,.233],[-1.047,.704,.384,.381,.267],
      [-.194,.836,.327,.352,.22],[.632,.847,.278,.348,.171],
      [1.451,.954,.251,.246,.117],[1.744,1.076,.206,.025,.032]]);
    plating(s,[[-1.81,.32,.544,.041,.045],[-1.157,.433,.595,.194,.152],
      [-.304,.623,.544,.247,.118],[.318,.715,.464,.201,.088],[.758,.91,.359,.05,.058]],iron);
    plating(s,[[-2.19,.224,.36,.016,.013],[-1.423,.363,.414,.157,.141],[-.671,.535,.462,.091,.114]],trim,false);
    gills(s,.914,.364,-1.257,4,.075);
    for(let i=0;i<5;i++){
      const t=i*.321;
      lip(iron,[[s*.472,.587,-.812+t],[s*.762,.533,-.513+t],[s*1.092,.42,-.266+t]],.019);
    }
    lip(trim,[[s*.31,.474,.672],[s*.42,.778,1.661],[s*.412,1.013,1.937],[s*.417,.97,2.184],[s*.281,.692,2.487]],.047);
    p.beam(lamp,[s*.529,.628,1.756],[s*.527,.719,2.067],.095,q.lampAt(0));
    p.beam(lamp,[s*.751,.312,1.522],[s*1.153,.248,1.622],.043,q.lampAt(1));
    p.box(iron,s*.46,.46,-.206,.205,.088,.485);
    port(s,.237,.266,2.467,.137);
    port(s,.392,.232,-2.034,.071,false);
    lift(s*.38,-1.051,.174);lift(s*.467,.998,.208);
  }
  q.saddle(.71,.182,.266);
  p.box(hide,0,.663,.811,.437,.116,.536);
  const grip=asPoint([.401,.943,-.761]);
  q.control(asPoint([.216,.651,-1.025]),grip);
  return {pose:{hip:{y:.797,z:.193},grip,boot:{x:.501,y:.564,z:-.191},tilt:.817,
    eye:{y:1.518,z:-.246},follow:8.61},hold:{x:0,y:.759,z:.869}};
}
function upgrades(q:Bench,m:OwnedMobility,d:{width:number;height:number;length:number}){
  const u=m.upgrades,h=d.height*.365,w=d.width*.392,l=d.length*.35;
  for(const s of sides){
    for(let i=0;i<u.armor;i++){
      const z=-(i+1)*l*.18;
      q.plating(s,[[z-.16,w*.92,h,.049,h*.37],[z,w,h,.067,h*.51],[z+.057,w*.99,h,.049,h*.43]],iron);
    }
    for(let i=0;i<u.drive;i++)q.p.add(collar(.057,.12),q.trim,s*w,h,l-i*.143);
    for(let i=0;i<u.cooling;i++)q.p.add(block(.062,.156,.047).rotateX(-.37),q.trim,s*w,h+.051,.016+i*.071);
    for(let i=0;i<u.cargo;i++){
      const z=l+i*.082;
      q.p.add(new T.TorusGeometry(.042,.012,5,9),bone,s*w,h+.112,z);
    }
  }
}
/** Rigid targets on the deployed handle. Fold toward the tail at rest
 * with the same hinge for all blades and decorative clamps. */
function handle(q:Bench,part:NonNullable<Rig['bar']>){
  const p=new Panels(),[x,y,z]=part.pivot,[w,h,d]=part.grip;
  const tip:Point=[0,h-y,d-z];
  for(const s of sides){
    const l:Point=[s*.119,0,0],u:Point=[s*.172,h-y-.073,d-z];
    p.beam(carbon,l,u,.054);p.beam(q.trim,[l[0]+s*.03,.011,0],[u[0]+s*.029,u[1],u[2]],.018);
    for(let i=0;i<5;i++)p.box(i===2?q.trim:iron,s*(.124+i*.009),.083+i*.168,-.004-i*.012,.076,.031,.072);
    p.beam(q.trim,u,tip,.067);
    p.beam(iron,[s*.146,tip[1],tip[2]],[s*.364,tip[1],tip[2]],.049);
    p.add(new T.CylinderGeometry(.036,.038,.15,10).rotateZ(PI/2),hide,s*w,tip[1],tip[2]);
    p.add(block(.039,.037,.023),q.lamp,s*.111,tip[1]+.01,tip[2]+.041,q.lampAt(0));
  }
  p.box(q.metal,...tip,.237,.117,.127);
  p.add(block(.159,.066,.015),q.lamp,0,tip[1],tip[2]+.073,q.lampAt(0));
  const result=p.build('Guidon repliable');result.position.set(x,y,z);
  return result;
}
const names:Record<string,string>={[SLED]:'Grav-Sled',[BIKE]:'Glisseur de clan',[SKIMMER]:'Skimmer',[CARRIER]:'Porteur'};
export function convoyFrame(id:string,owner?:OwnedMobility,light=false){
  const size=frames.get(id);
  if(!size||owner&&owner.id!==id)throw Error('Châssis absent du registre');
  const q=drives(owner,light);
  const design=id===SLED?sled(q):id===BIKE?bike(q):id===SKIMMER?skimmer(q):carrier(q);
  if(owner)upgrades(q,owner,size);
  const hull=q.p.build(names[id]);
  const tiller=design.bar?handle(q,design.bar):undefined;
  const deploy=(ratio:number)=>{if(tiller)tiller.rotation.x=1.695*(1-ratio);};
  if(tiller){hull.add(tiller);deploy(0);}
  const box=new T.Box3().setFromObject(hull,true),range=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  const scale=new T.Vector3(size.width/range.x,size.height/range.y,size.length/range.z);
  hull.scale.copy(scale);hull.position.set(-center.x,-box.min.y,-center.z).multiply(scale);
  const register=(v:Mark)=>new T.Vector3(v.x,v.y,v.z).multiply(scale).add(hull.position);
  const a=design.pose,grip=register(a.grip),boot=register(a.boot),hold=register(design.hold);
  const dy=boot.y-a.boot.y,hip={y:a.hip.y+dy,z:a.hip.z*scale.z+hull.position.z};
  const pose:DriverPose={...a,hip,grip,boot,eye:{y:a.eye.y+dy,z:a.eye.z*scale.z+hull.position.z}};
  const root=new T.Group();root.name=names[id];root.add(hull);
  const {levels,lamp}=q;
  return {root,pose,hold,deploy,levels,lamp,tiller,jets:q.jets.map(register),reverse:q.reverse.map(register),shoes:q.shoes.map(register)};
}
