/** Local Z is the long axis of a boat, vehicle or aircraft. All dimensions
 * in metres. Panels batches each rigid article into a shell and its lamps. */
import * as T from 'three';
import {Panels} from './Panels';
import type {CampProp} from './earthScenery';

const iron=0x424746,tire=0x232527,bronze=0xad733a,rust=0x854633,linen=0xc6b796;
const steel=0x94988c,moss=0x71714a,white=0xe3dcc8,red=0xae3322,glass=0x20363c,amber=0xff9948,cyan=0x6ffff2;
const {sin,cos,PI}=Math;
type V=[number,number,number];
const sides=[-1,1];
function cable(p:Panels,line:V[],color:number,r=.014){
  const c=new T.CatmullRomCurve3(line.map(([x,y,z])=>new T.Vector3(x,y,z)));
  p.add(new T.TubeGeometry(c,Math.min(44,Math.max(4,line.length*3)),r,6),color,0,0,0);
}
function hoop(p:Panels,z:number,y:number,r:number,color:number,x=0){
  p.add(new T.TorusGeometry(r,.024,5,21),color,x,y,z);
}
function drum(p:Panels,x:number,z:number,r=.246){
  p.add(new T.CylinderGeometry(r,r,.76,12),rust,x,.38,z);
  for(const y of [.05,.24,.52,.73])p.add(new T.CylinderGeometry(r+.01,r+.01,.038,12),iron,x,y,z);
}
function crate(p:Panels,x:number,y:number,z:number,w:number,h:number,d:number){
  p.box(moss,x,y+h*.50,z,w,h*.94,d);
  p.box(0x858052,x,y+h*.91,z,w+.02,.078,d+.024);
  for(const s of sides){
    p.box(iron,x+w*.35*s,y+h*.5,z,.047,h+.032,d+.049);
    p.box(tire,x,y+h*.6,z+d*.52*s,w*.25,.05,.024);
    p.box(linen,x-w*.202,y+h*.41,z+d*.52*s,.099,.063,.021);
  }
  p.box(bronze,x,y+.042,z,w+.013,.055,d+.012);
}

/** Bush utility floatplane. The high wing leaves the pilot visible under the struts. */
function floatplane(p:Panels){
  const hull=0xd6c9a7;
  p.shell(hull,[[-3.72,0,1.53,.39,.39],[-3.28,0,1.5,.57,.53],[-2.2,0,1.48,.67,.64],
    [.48,0,1.56,.64,.59],[2.65,0,1.77,.35,.36],[4.67,0,2.1,.135,.156]]);
  p.shell(red,[[-3.845,0,1.55,.383,.394],[-3.48,0,1.55,.514,.49],[-3.13,0,1.53,.58,.54]]);
  p.shell(glass,[[-2.48,0,1.801,.61,.184],[-1.88,0,1.959,.676,.406],[.49,0,1.957,.6,.358],
    [1.046,0,1.912,.492,.185]]);
  p.shell(iron,[[-4.18,0,1.54,.034,.035],[-3.84,0,1.54,.144,.143]]);
  p.box(white,0,2.36,-.67,10.94,.152,1.61);
  p.box(steel,0,2.332,-1.426,10.953,.096,.21);
  p.box(hull,0,2.056,4.114,3.8,.103,1.019);
  p.beam(red,[0,2.08,4.053],[0,3.535,4.375],.251);
  p.box(hull,0,2.798,4.41,.148,1.402,.65);
  p.box(red,0,3.47,4.49,.157,.21,.705);
  for(const s of sides){
    const x=s*1.04;
    p.shell(0x858e89,[[-3.54,x,.53,.065,.09],[-2.93,x,.326,.266,.24],[-1.87,x,.275,.312,.27],
        [.418,x,.251,.295,.242],[2.178,x,.286,.232,.183],[2.841,x,.32,.126,.112]]);
    p.box(red,x,.408,-.119,.576,.06,4.8);
    for(const z of [-1.6,.044]){
      p.beam(iron,[s*.494,1.219,z],[x,.44,z+.17],.073);
      p.beam(iron,[s*.449,1.213,z],[s*3.59,2.311,z*.57-.35],.049);
      p.beam(steel,[s*.031,.98,z],[x,.45,z+.174],.046);
    }
    for(const z of [-1.86,-1.11,-.341,.383])p.box(hull,s*.614,1.99,z,.064,.66,.058);
    p.beam(red,[s*.622,1.59,-2.95],[s*.282,1.833,2.97],.114);
    p.box(red,s*5.182,2.372,-.679,.659,.154,1.601);
    p.box(red,s*1.8,2.07,4.15,.202,.121,1.021);
    p.box(s===1?0x91ffc8:0xff6645,s*5.49,2.38,-1.11,.07,.07,.104,true);
    p.beam(tire,[0,1.54,-3.96],[s*.77,1.54+s*.792,-3.96],.091);
    p.beam(amber,[.68*s,1.54+.7*s,-3.96],[.77*s,1.54+.792*s,-3.96],.093);
    p.box(iron,0,.4,.742*s,2.11,.071,.071);
  }
}

function skiff(p:Panels){
  p.shell(tire,[[-2.529,0,.638,.105,.094],[-2.152,0,.411,.591,.268],
    [-1.53,0,.36,.91,.35],[1.84,0,.35,.88,.34],[2.17,0,.392,.738,.287]]);
  p.box(0x7b6f54,0,.682,0,1.429,.043,3.504);
  for(const s of sides){
    p.box(iron,s*.802,.648,.13,.114,.117,3.607);
    p.beam(iron,[s*.802,.648,-1.67],[0,.721,-2.51],.118);
    p.box(linen,0,.772,s*.954,1.411,.066,.328);
  }
  p.box(0x565749,.35,.907,.364,.497,.58,.455);
  p.box(glass,.35,1.254,.114,.495,.275,.051);
  p.box(tire,0,.484,2.36,.281,.879,.274);
  p.box(iron,0,.876,2.387,.496,.378,.595);
  p.box(red,0,.921,2.385,.501,.061,.604);
  p.beam(iron,[0,.884,2.08],[-.182,.918,1.631],.047);
  hoop(p,-1.24,.952,.279,red);
}

function lorry(p:Panels){
  p.box(iron,0,.747,0,2.01,.332,6.21);
  p.box(0x7a764c,0,1.296,-2.094,2.34,1.05,2.16);
  p.box(glass,0,2.032,-1.989,2.252,.673,1.809);
  p.box(moss,0,2.36,-2.057,2.353,.147,1.964);
  p.box(iron,0,1.195,-3.182,1.39,.582,.104);
  p.box(moss,0,1.024,1.105,2.313,.276,4.153);
  for(const s of sides){
    for(const z of [-2.143,1.307,2.417]){
      p.add(new T.CylinderGeometry(.512,.512,.317,18).rotateZ(PI/2),tire,s*1.023,.502,z);
      p.add(new T.CylinderGeometry(.277,.277,.356,10).rotateZ(PI/2),steel,s*1.026,.502,z);
    }
    for(const z of [-2.864,-1.186])p.box(moss,1.123*s,2.031,z,.112,.716,.137);
    p.box(iron,s*1.32,2.143,-2.639,.287,.303,.163);
    p.box(white,s*.884,1.097,-3.194,.305,.195,.09,true);
    p.box(bronze,1.113*s,1.529,1.105,.108,.698,4.106);
    for(const z of [-.808,.83,2.91])p.box(iron,1.181*s,1.544,z,.068,.806,.08);
    for(const z of [-.116,1.385])crate(p,s*.494,1.158,z,.915,.884,1.387);
  }
}

function shelter(p:Panels,tower:boolean){
  for(const s of sides){
    for(const t of sides){
      p.box(bronze,s*1.612,1.389,t*1.938,.147,2.876,.167);
      p.beam(0x6e5136,[1.61*s,2.846,1.926*t],[s*.888,2.104,1.926*t],.086);
      p.beam(0x6e5136,[1.61*s,2.822,1.926*t],[1.603*s,2.16,1.24*t],.103);
    }
    p.add(new T.BoxGeometry(2.352,.083,4.716).rotateZ(-s*.291),tower?iron:0x84806b,1.051*s,3.098,0);
    for(let i=0;i<16;i++){
      const z=4.48*(i/15-.5);
      p.beam(steel,[.019*s,3.46,z],[2.146*s,2.82,z],.024);
    }
    p.box(rust,1.67*s,1.034,0,.066,.85,3.97);
  }
  for(const y of [.11,.213])p.box(0x775335,0,y,0,3.373,.117,4.042);
  if(!tower){crate(p,-.612,.241,-.572,.93,.6,1.194);drum(p,.66,-1.5);}
  else for(let i=0;i<12;i++)p.box(iron,1.368,.24+i*.214,-1.813,.647,.054,.096);
}

function rope(p:Panels){
  // Free end, two travelled strands, carabiner, belay drum and anchor.
  p.add(new T.CylinderGeometry(.068,.086,3.86,8),iron,0,1.857,0);
  p.beam(iron,[0,3.721,0],[.545,3.842,.046],.068);
  p.beam(steel,[0,3.188,0],[.457,3.803,.039],.041);
  hoop(p,.037,3.776,.106,bronze,.543);
  p.add(new T.CylinderGeometry(.148,.148,.312,12).rotateX(PI/2),iron,.08,.644,0);
  for(let i=0;i<5;i++)hoop(p,-.113+.046*i,.644,.166,linen,.08);
  cable(p,[[.064,.796,0],[.137,2.382,0],[.445,3.808,.07],[.575,3.86,.076],
    [.643,3.692,.06],[.563,.645,.093],[.422,.183,.275]],0xe4c892,.022);
  const coil:V[]=Array.from({length:56},(_,i)=>[.592+.29*cos(i*.54),.056+i*.002,.24+.26*sin(i*.54)]);
  cable(p,coil,0xebd2a8,.024);
  for(const y of [.828,2.82])p.box(red,0,y,0,.149,.124,.144);
}

function lookout(p:Panels,kind:CampProp){
  const radio=kind==='relay',cam=kind==='camera';
  if(radio||cam){
    p.box(iron,0,1.411,0,.074,2.964,.074);
    for(const s of sides)p.beam(steel,[0,1,0],[.442*s,.02,.168],.041);
    p.box(iron,0,.136,0,.498,.31,.36);
    p.box(0x756345,0,.78,0,.437,.45,.393);
    if(cam){
      p.box(steel,0,2.782,.159,.322,.281,.631);
      p.box(tire,0,2.755,.48,.263,.185,.064);
      p.add(new T.CylinderGeometry(.062,.066,.132,12).rotateX(PI/2),glass,0,2.766,.54);
      p.box(0xff5634,.083,2.813,.526,.027,.02,.026,true);
      p.beam(iron,[0,2.356,0],[0,2.61,.326],.069);
    }else{
      p.add(new T.CylinderGeometry(.485,.187,.219,16,1,true).rotateX(PI*.323),steel,0,2.316,.223);
      p.beam(iron,[0,2.177,0],[0,2.666,.751],.046);
      p.box(white,0,2.664,.746,.127,.086,.146);
      for(const s of sides)p.beam(steel,[s*.423,2.397,.235],[0,2.672,.748],.016);
      p.box(amber,0,2.943,0,.09,.113,.09,true);
      cable(p,[[0,.69,0],[.33,.282,.346],[.36,.06,.748],[.114,.01,1.382]],tire,.026);
    }
    return;
  }
  p.box(iron,0,.919,0,1.011,.088,.72);
  for(const s of sides)p.box(tire,s*.425,.451,0,.097,.933,.552);
  if(kind==='monitor'){
    p.box(iron,0,1.362,-.156,.86,.585,.157);
    p.box(glass,0,1.365,-.069,.806,.534,.029);
    for(let i=0;i<8;i++){
      const len=.111+(i*53%77)*.005;
      p.box(i%3?cyan:amber,-.33+len/2,1.206+i*.045,-.045,len,.012,.01,true);
    }
    p.box(tire,.056,.994,.23,.613,.061,.16);
    for(let i=0;i<5;i++)p.box(steel,i*.086-.133,1.033,.232,.057,.032,.066);
  }else{
    p.box(0x604027,.052,.979,0,.631,.046,.428);
    p.box(linen,.083,1.006,0,.59,.022,.39);
    for(const x of [-.08,.208])for(let i=0;i<6;i++)p.box(iron,x,1.018,.126-i*.049,.18,.005,.009);
    p.add(new T.CylinderGeometry(.074,.056,.23,10),steel,-.404,1.063,-.186);
  }
}
function ancient(p:Panels){
  const r:V[][]=Array.from({length:5},(_,i)=>Array.from({length:8},(_,j)=>{
    const a=PI*.25*j,k=.74+.13*sin(i*31+j*19)-.095*i;
    return [cos(a)*k,.19+i*.34+.119*cos(i*11+j),-sin(a)*k*.714];
  }));
  p.loft(0x786c5d,r);
  p.add(new T.DodecahedronGeometry(.66,0).scale(1.11,.513,.857),0x6a5845,.114,.169,0);
  p.box(iron,0,.996,.351,.422,.621,.041);
  for(const x of [-1,0,1]){
    p.box(bronze,.121*x,.969,.383,.082,.513,.022);
    for(let j=0;j<4;j++)p.beam(amber,[.118*x-.03,.82+j*.086,.402],
      [.118*x+.023,.895+j*.088,.402],.014,true);
  }
}
function litFire(p:Panels){
  p.add(new T.CylinderGeometry(.318,.26,.538,10),iron,0,.257,0);
  p.add(new T.CylinderGeometry(.32,.321,.042,10),amber,0,.512,0,true);
  for(let i=0;i<10;i++){
    const a=i*PI/5;
    p.add(new T.OctahedronGeometry(1).scale(.074,.142+.098*cos(13*i),.086).rotateZ(.27*sin(a)),
      i%3?0xff9638:0xffdd9b,.174*sin(a),.602,.179*cos(a),true);
  }
  for(const s of sides)p.beam(tire,[s*.206,.526,-.276],[-s*.193,.571,.213],.078);
}

function specimen(p:Panels,tag:string){
  const hive=tag==='reine'||tag==='oeufs';
  for(let j=0;j<(hive?3:2);j++){
    const x=(j-(hive?1:.5))*.561,z=.314*cos(j*22),scale=tag==='reine'&&j===1?1.54:1;
    p.add(new T.IcosahedronGeometry(.44,1).scale(.71,scale*1.333,.78),0x3e4330,x,scale*.474,z);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      cable(p,[[x+.434*cos(a),0,z+.41*sin(a)],[x+.281*cos(a),.38*scale,z+.271*sin(a)],
        [x+.13*cos(a),.974*scale,z+.114*sin(a)]],0x222326,.031);
    }
    p.add(new T.SphereGeometry(.15,9,6).scale(1,.29,1),hive?0xd89855:0xb8db4c,x,1.026*scale,z,true);
  }
}
function residue(p:Panels,kind:CampProp){
  if(kind==='trace'){
    for(let i=0;i<5;i++){
      const x=.097*(i%2?.9:-.9),z=1.09-.478*i;
      p.add(new T.CircleGeometry(.069,8).rotateX(-PI/2).scale(1,1,1.13),0x513f2a,x,.042,z);
      for(let j=0;j<4;j++)p.add(new T.CircleGeometry(.028,6).rotateX(-PI/2),
        0x4a3622,x-.072+j*.048,.043,z-.09+.006*(j-1)**2);
    }
  }else if(kind==='trap'){
    hoop(p,.015,.25,.23,steel);
    for(let i=0;i<6;i++)p.add(new T.ConeGeometry(.029,.086,4),steel,.05*i-.13,.069,.069);
    for(const s of sides)p.box(iron,0,.062,.1*s,.462,.056,.054);
    cable(p,[[0,.056,0],[.43,.048,.282],[.667,.021,.063]],0x62574b,.024);
  }else if(kind==='brush'||kind==='pool'){
    for(let i=0;i<26;i++){
      const a=i*2.39,x=.614*sin(a),z=.991*cos(a),h=.493+.317*sin(41*a);
      p.add(new T.ConeGeometry(.029,h,4).rotateZ(.39*cos(a)),i%2?0x797e35:0x9a8b48,x,.417*h,z);
      if(i%3===0)p.add(new T.CylinderGeometry(.019,.024,.186,6),0x865431,x,h+.013,z);
    }
    p.beam(0x736344,[-.62,.02,.24],[.411,.217,-.392],.099);
  }else{
    p.add(new T.DodecahedronGeometry(.217,0).scale(1,.83,1.3),linen,0,.146,.039);
    for(const s of sides){
      p.add(new T.SphereGeometry(.058,6,5),tire,.086*s,.203,.224);
      for(const z of [-.382,-.172])p.beam(white,[-.36,.069,z-.069*s],[.414,.078,z+.098*s],.042);
    }
  }
}

function laboratory(p:Panels,kind:CampProp){
  if(kind==='glass'||kind==='door'){
    for(const s of sides){
      p.box(steel,s*1.35,1.56,0,.32,3.291,.462);
      p.box(iron,s*1.26,1.51,.19,.18,2.911,.237);
      p.box(amber,s*1.273,1.418,.319,.058,1.513,.04,true);
    }
    p.box(iron,0,3.081,0,2.886,.42,.471);
    p.box(white,0,2.947,.255,1.935,.038,.045,true);
    if(kind==='glass'){
      p.box(glass,0,1.48,0,2.493,2.829,.063);
      p.box(steel,0,.429,0,2.516,.977,.352);
      p.box(steel,.17,1.508,0,.06,2.79,.154);
    }
  }else if(kind==='bars'){
    for(const y of [.05,2.48])p.box(iron,0,y,0,1.85,.141,1.851);
    for(const s of sides){
      for(let i=0;i<8;i++){
        p.box(steel,.901*s,1.265,i*.245-.854,.036,2.43,.036);
        p.box(steel,.121+i*.116*s,1.265,.889,.031,2.43,.032);
        p.box(steel,i*.248-.858,1.269,-.886,.036,2.43,.036);
      }
    }
    p.box(red,.622,1.445,.934,.222,.356,.083);
  }else if(kind==='straps'){
    for(const x of [-.26,.26])hoop(p,.16,.891,.081,iron,x);
    p.box(steel,0,.988,0,.849,.084,.286);
    p.box(iron,0,.489,0,.204,.973,.128);
    p.box(iron,0,.065,0,.697,.121,.634);
  }else{
    p.box(steel,0,1.16,0,.934,2.36,.74);
    p.box(olive,0,1.16,.386,.817,2.155,.076);
    p.box(iron,.284,1.084,.438,.104,.414,.033);
    p.box(cyan,.284,1.145,.456,.04,.066,.013,true);
    for(let i=0;i<7;i++)p.box(tire,0,1.787+.041*i,.431,.546,.022,.021);
  }
}
const olive=0x5d6969;

export function makeArticle(kind:CampProp,tag:string){
  const p=new Panels();
  switch(kind){
    case 'skiff':skiff(p);break;
    case 'floatplane':floatplane(p);break;
    case 'lorry':lorry(p);break;
    case 'cable':rope(p);break;
    case 'shelter':case 'stand':shelter(p,kind==='stand');break;
    case 'fieldbook':case 'relay':case 'camera':case 'monitor':case 'table':lookout(p,kind);break;
    case 'stone':ancient(p);break;
    case 'embers':litFire(p);break;
    case 'hive':specimen(p,tag);break;
    case 'glass':case 'door':case 'locker':case 'bars':case 'straps':laboratory(p,kind);break;
    case 'pool':case 'brush':case 'trace':case 'bones':case 'trap':residue(p,kind);break;
    case 'supply':
      crate(p,0,.017,0,.874,.713,1.325);
      crate(p,.031,.751,-.058,.763,.288,.973);
      drum(p,.422,.841);
      break;
    case 'cache':
      crate(p,.031,.015,0,.85,.569,.663);
      p.box(tire,0,.721,.114,.372,.21,.206);
      p.box(amber,.089,.748,.224,.111,.036,.023,true);
      p.beam(iron,[-.128,.809,.12],[-.217,1.41,.148],.018);
      break;
    case 'drone':
      p.box(iron,0,0,0,.338,.215,.247);
      p.add(new T.IcosahedronGeometry(.098,1),glass,0,-.139,0);
      for(const s of sides)for(const t of sides){
        p.beam(steel,[0,0,0],[.311*s,.068,.343*t],.044);
        p.add(new T.TorusGeometry(.164,.019,5,14).rotateX(PI/2),iron,.311*s,.068,.343*t);
        p.box(s===1?amber:cyan,.301*s,.089,.343*t,.046,.026,.067,true);
      }
      break;
    case 'standpipe':
      for(const s of sides){
        p.box(iron,1.83*s,.603,0,.076,1.3,.085);
        p.box(cyan,1.83*s,1.277,0,.114,.146,.119,true);
      }
      break;
  }
  return p.build(tag,{roughness:.71,metalness:.1});
}
