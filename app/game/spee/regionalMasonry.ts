import * as T from 'three';
import {Panels,block} from './Panels';
import {clad} from './matter';
import {U,spans,type Town} from './regionalLand';

type Front=Town['doorways'][number];
type Vector=[number,number,number];
const bronze=0x9b7046,edge=0xd4a465,copper=0x6a4830,iron=0x554b43,black=0x121419,ash=0x322c2c,
  lamp=0xffa442,fire=0xffda97,rock=0x524843,grain=0x393435,jade=0x84e8c1;
const signs=[-1,1],{PI,sin,cos}=Math;

/** Masonry reads the original wall heights and unprojected foundations.
 * Depth runs away from the door, along negative local Z. */
export class Masonry{
  readonly metal=new Panels();
  readonly stone=new Panels();
  readonly cheap=new Panels();
  box(tint:number,x:number,y:number,z:number,w:number,h:number,d:number){
    this.stone.box(tint,x,y,z,w,h,d);
  }
  plate(color:number,x:number,y:number,z:number,w:number,h:number,d:number){
    this.cheap.add(new T.BoxGeometry(w,h,d),color,x,y,z);
  }
  // Mitred, tapered buttress with slant equal to that of both end faces.
  post(tint:number,x:number,z:number,w:number,d:number,bottom:number,top:number,k=1,move=0,back=0,trim=false){
    const ring=(y:number,a:number,b:number,q:number):Vector[]=>[
      [a-w*q*.39,y,b-d*q*.5],[a-w*q*.5,y,b-d*q*.39],
      [a-w*q*.5,y,b+d*q*.39],[a-w*q*.39,y,b+d*q*.5],
      [a+w*q*.39,y,b+d*q*.5],[a+w*q*.5,y,b+d*q*.39],
      [a+w*q*.5,y,b-d*q*.39],[a+w*q*.39,y,b-d*q*.5],
    ];
    (trim?this.metal:this.stone).loft(tint,[ring(bottom,x,z,1),ring(top,x+move,z+back,k)]);
  }
  build(name:string){
    const g=new T.Group();
    g.name=name;
    for(const source of [this.stone,this.metal,this.cheap]){
      const matte=source===this.stone;
      const result=source.build(name,{metalness:matte?.04:.53,roughness:matte?.88:.41});
      for(const piece of [...result.children] as T.Mesh[]){
        if(matte){
          const m=piece.material as T.MeshStandardMaterial;
          piece.material=clad(new T.MeshStandardMaterial({roughness:.89,vertexColors:true}),'pebble',.91,.59);
          m.dispose();
        }
        piece.receiveShadow=true;g.add(piece);
      }
    }
    return g;
  }
}
function portal(w:Masonry,h:number,a:number,side:number,splay:boolean){
  const m=w.metal;
  // A deep embrasure, three lips and a pair of opposed bronze shutters.
  w.box(black,0,h*.5,-1.057,a*2+.3,h+.05,.14);
  for(const s of signs){
    m.box(iron,s*a*.51,h*.49,-.968,a*.955,h*.985,.056);
    m.box(copper,s*a*.061,h*.5,-.907,.055,h,.046);
    for(let i=0;i<5;i++){
      const y=h*(.12+i*.182);
      m.beam(bronze,[s*a*.16,y,-.92],[s*a*.83,y+h*.085,-.92],.079);
      m.beam(black,[s*a*.19,y-.055,-.89],[s*a*.84,y+h*.085-.055,-.89],.027);
    }
    w.box(ash,s*(a+.28),h*.5,-.59,.48,h,.96);
    for(let i=0;i<3;i++){
      const z=-.81+.318*i;
      m.box(i===2?bronze:iron,s*(a+.037),h*.5,z,.12,h,.114);
      m.box(i===2?fire:lamp,s*(a-.026),h*.53,z,.017,h*.41,.036,true);
    }
    const u=a+.22,v=splay?.39:0;
    w.post(iron,s*(u+v),-.24,.41,.42,-.07,h+.21,.96,-s*v,0,true);
    m.beam(bronze,[s*(u+v),.06,-.032],[s*u,h+.15,-.032],.123);
    for(let l=0;l<3;l++){
      const x=a+.03+.123*l,y=h+.02+.119*l,z=-.077-l*.019;
      m.beam(l===1?bronze:iron,[s*(x-.28),y,z],[s*x,y-.36,z],.081);
      m.box(l===1?bronze:iron,s*(x-.28)*.5,y,z,x-.28,.085,.12);
    }
    const col=a+side*.36;
    m.box(copper,col*s,h*.46,-.135,.24,.89,.16);
    m.box(lamp,col*s,h*.47,-.038,.082,.48,.042,true);
    m.add(new T.OctahedronGeometry(.087),edge,col*s,h*.565,-.033);
  }
  m.box(edge,0,h*.84,-.9,.053,.51,.027,true);
  for(let i=0;i<3;i++)w.box(i===2?bronze:rock,0,.032*i-.077,-.16-.295*i,2*a+.025,.11,.286);
}
function wall(w:Masonry,f:Front){
  const {width:width,depth:d,rise:h}=f;
  const door=f.mouth.clearHeight*U,a=f.mouth.clearWidth*.5*U;
  const height=h*.81,half=width*.5,unit=half-a;
  w.box(grain,0,height*.5-.275,-(d+1.04)/2,width*.89,height+.47,d-1.04);
  w.box(ash,0,(door+height)/2,-.62,width*.88,height-door,1.22);
  for(const s of signs){
    const span=half*.89-a;
    w.box(rock,s*(a+.5*span),height*.5-.221,-.717,span,height+.442,1.245);
    w.box(rock,s*(half*.895),height*.435,-d*.5,.39,height*.925,d*.87);
    for(let j=0;j<4;j++){
      w.box(j%2?rock:iron,s*(half*.905),height*(.18+j*.192),-d*.5,.42,height*.185,d*.84);
      w.box(j%2?iron:rock,s*(a+span*.5),height*(.12+j*.238),-.198,span*.99,.234*height,.26);
    }
    for(const end of [-.22,-.76]){
      const z=d*end;
      w.post(rock,s*half*.923,z,width*.077,.69,-.34,height,.85,-s*.13);
      w.metal.box(iron,s*(half-.082),height*.47,z,.16,height*.63,.32);
      w.metal.box(lamp,s*(half+.003),height*.63,z,.013,.59,.117,true);
    }
    w.metal.box(iron,s*half*.489,height*.69,-d-.017,width*.35,.43,.089);
    w.metal.box(lamp,s*half*.489,height*.69,-d-.07,width*.29,.088,.022,true);
  }
  portal(w,door,a,unit,f.building.artId==='civic-hall');
  return {a,door,height,half,d,h,width,unit};
}
export function facade(f:Front){
  const w=new Masonry(),m=w.metal;
  const {a,door,height,half,d,h,width,unit}=wall(w,f);
  const design=f.building.artId;
  const forge=design==='civic-forge',hall=design==='civic-hall',round=design==='house-c';
  if(round){
    // Six overlapping curved plates and three strakes. The ridge follows
    // the crown of the roof all the way to its projecting central tooth.
    const top=(x:number)=>h-.14-.044*width*Math.cosh(1.63*x/half)+.031*width;
    for(let i=0;i<6;i++)for(let j=0;j<10;j++){
      const left=width*(j/10-.5),right=left+width/10;
      const l=top(left),r=top(right),slope=Math.atan2(r-l,right-left);
      m.add(block(Math.hypot(right-left,r-l)+.013,.16,d/6-.017).rotateZ(slope),
        i%2?iron:grain,(right+left)/2,(r+l)/2,-(i+.5)*d/6);
    }
    for(const n of [-1,0,1]){
      const x=n*half*.72,y=top(x);
      m.box(bronze,x,y+.095,-d*.5,.34,.23,d+.07);
      m.box(iron,x,y+.2,-d*.5,.23,.058,d+.09);
      w.post(copper,x,-.084,.11,.15,y-.71,y+.2,3.8,0,-.013,true);
      m.box(lamp,x,y-.16,.062,.047,.29,.03,true);
    }
  }else if(hall){
    // Both ends rise beyond a low lintel. The brass fronton is radial.
    for(const s of signs){
      const size=width*.207,accent=width*.29;
      w.stone.add(block(size,.54,d*.951).rotateZ(s*.178),rock,s*(half-size*.51),height+.198,-d*.5);
      m.add(block(size,.113,d*.982).rotateZ(s*.178),bronze,s*(half-size*.51),height+.526,-d*.5);
      w.post(iron,s*accent,-.5,.522,.8,-.4,h-.09,.94,0,0,true);
      m.box(edge,accent*s,h*.54,-.076,.079,h*.77,.081);
      m.box(bronze,accent*s,h-.242,-d*.5,.63,.364,d-.15);
      for(let j=0;j<3;j++){
        m.beam(bronze,[s*(.14+j*.28),door+.343,-.006],[s*(.4+j*.44),height-.18-.129*j,-.006],.075);
        m.beam(copper,[s*(width*.388-.19*j),height-.01,-.015],[s*(width*.354-.2*j),height*.72,-.015],.11);
      }
    }
    w.box(iron,0,height-.01,-d*.5,width*.64,.45,d*.97);
    w.box(rock,0,height+.31,-d*.5,width*.61,.41,d-.16);
    m.box(bronze,0,height+.416,-.16,width*.594,.138,.3);
    m.add(new T.TorusGeometry(1.097,.126,7,30).rotateX(PI/2),bronze,0,height+.643,-d*.78);
    m.box(bronze,0,height-.45,-.03,.099,.963,.079);
  }else{
    const typeB=design==='house-b';
    w.box(rock,0,height-.07,-d*.5,width*.94,.48,d*.96);
    w.box(iron,0,height+.267,-d*.5,width*.965,.29,d*.98);
    w.box(bronze,0,height+.41,-d*.5,width*.935,.063,d*.951);
    w.box(rock,0,height+.49,-d*.5,width*.889,.178,d*.938);
    for(const s of signs){
      const x=half*.71,lo=half*(forge?.842:.89),inset=typeB?.29:.143;
      w.post(rock,s*lo,-.57,.96,.93,-.33,height,.6,-s*inset,-.08);
      w.post(iron,s*x,-.39,.51,.51,-.246,height,.76,0,0,true);
      w.post(copper,s*x,-.09,.195,.13,-.145,height,.91,0,0,true);
      m.box(edge,s*x,height*.51,-.028,.051,height*.72,.053);
      m.beam(bronze,[s*x,height*.71,-.085],[s*half*.944,height-.046,-.085],.174);
      m.box(iron,s*x,height*.275,-.07,.364,.882,.233);
      m.box(lamp,s*x,height*.275,.064,.073,.603,.043,true);
      for(let j=0;j<3;j++)m.box(iron,s*x,height*.61-.145*j,-.098,.39,.063,.172);
      m.box(bronze,s*half*(typeB?.26:.52),height+.566,-d*.5,.424,.265,d-.11);
      m.box(edge,s*half*(typeB?.26:.52),height+.708,-d*.5,.068,.024,d-.36);
      w.post(iron,s*(a+.58),-.561,.582,.997,-.16,.5,.75);
      if(forge){
        const x=s*half*.466;
        const stack=(x:number,y:number,z:number)=>{
          w.post(grain,x,z,1.077,.87,y,y+1.065,.757);
          m.box(iron,x,y+.913,z,.947,.137,.961);
          for(let j=-1;j<2;j++)m.box(lamp,x+j*.19,y+.61,z+.41,.092,.52,.094,true);
        };
        stack(x,h-1.10,-d*.785);
        for(let i=0;i<2;i++){
          const tx=s*(half*.588+i*.25);
          m.add(new T.CylinderGeometry(.136,.129,height*.723,8),copper,tx,height*.412,-.097);
          for(const j of [.22,.66])m.add(new T.CylinderGeometry(.162,.16,.148,8),bronze,tx,height*j,-.097);
        }
        m.beam(iron,[x,h-.333,-d*.71],[s*.38,h-.429,-d*.72],.19);
      }
    }
    if(forge){
      for(let i=0;i<9;i++){
        const tube=new T.CylinderGeometry(.604,.553,.787,12).rotateX(PI/2);
        m.add(tube,i%2?iron:copper,0,height+.429,-.713-i*.826);
      }
    }else{
      const k=typeB?.95:.45;
      w.box(iron,0,height+.582,-d*.51,width*k*.41,.482,d*.926);
      m.box(bronze,0,h-.136,-d*.5,.488,.232,d-.127);
      m.box(edge,0,h-.028,-d*.5,.118,.053,d-.2);
      w.post(iron,0,-.185,.53,.472,door+.05,height+.522,.83);
      m.box(bronze,0,(door+height)/2,-.028,.239,height-door,.27);
      m.box(lamp,0,(door+height)/2,.122,.066,.619,.048,true);
    }
    if(unit<.8)throw new RangeError('Seuil plus large que le mur');
  }
  const group=w.build(design);
  const bounds=new T.Box3().setFromObject(group);
  // Fit the crown and outermost quoins into the authoritative solid.
  // Leave the negative foundation buried to hide sub-pixel ground seams.
  const scale=new T.Vector3(f.width/(bounds.max.x-bounds.min.x),f.rise/bounds.max.y,f.depth/(bounds.max.z-bounds.min.z));
  group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.translate(0,0,-bounds.max.z).scale(scale.x,scale.y,scale.z);});
  return group;
}

/** A V67 span. The paving is exactly flush with the road surface and
 * the raised flanges match waysideBlocked. Both arches carry the deck. */
export function span(){
  const m=new Masonry(),p=m.metal,l=spans.beam,d=spans.deck;
  m.box(rock,0,-.75,0,l,1.26,d+.54);
  m.box(iron,0,-1.37,0,l,.24,d+.33);
  for(let i=0;i<10;i++){
    const x=l*((i+.5)/10-.5);
    m.box(i%2?rock:iron,x,-.085,0,l/10-.017,.18,d);
    for(const s of signs){
      m.box(i%2?ash:rock,x,-.785,s*(d/2+.24),l/10-.031,.937,.328);
      p.box(bronze,x,-.392,s*(d/2+.417),l/10-.014,.113,.09);
    }
  }
  for(const s of signs){
    const z=s*(d*.5+.095);
    m.box(rock,0,.151,z,l,.338,.349);
    p.box(bronze,0,.35,z,l,.161,.236);
    p.box(edge,0,.44,z,l,.047,.118);
    for(let i=-3;i<=3;i++){
      const x=i*l/6.1;
      p.box(iron,x,.269,z,.332,.914,.426);
      p.box(bronze,x,.727,z,.411,.13,.509);
      p.box(lamp,x,.585,z-s*.217,.13,.146,.039,true);
    }
    for(const y of [.338,.88])p.box(iron,0,y,z,l,.124,.119);
  }
  for(const sign of signs){
    const x=sign*l*.313;
    m.post(rock,x,0,5.88,d*.961,-13.21,-6,.62);
    m.post(ash,x,0,3.994,d*.769,-6,-2,1.15);
    m.box(rock,x,-1.925,0,6.43,1.225,d);
    for(const v of signs){
      m.stone.beam(iron,[x+v*1.14,-5,0],[x+v*4.616,-1.731,0],.778);
      for(const s of signs){
        const z=s*(d/2-.224);
        p.beam(bronze,[x+v*.63,-5.24,z],[x+v*3.764,-1.45,z],.314);
      }
    }
    for(const s of signs){
      const z=s*(d*.5+.31);
      m.post(copper,x,z,1.216,.48,-12.1,.364,.786,0,0,true);
      p.box(iron,x,-4.75,z+s*.234,.746,10.117,.264);
      for(const a of [-1,0,1])p.box(bronze,x+.227*a,-4.6,z+s*.38,.159,9.79,.139);
      p.box(iron,x,-3.18,z+s*.54,1.07,1.89,.32);
      p.box(edge,x,-3.18,z+s*.72,.603,1.432,.131);
      p.box(lamp,x,-3.18,z+s*.794,.221,1.14,.043,true);
    }
  }
  return m.build('Pont des processions');
}

export function marker(tone:number=lamp,light=true){
  const k=new Masonry(),m=k.metal;
  k.post(rock,0,0,1.212,1.08,-.234,.29,.813);
  k.post(iron,0,0,.834,.843,.29,.973,.83);
  for(const s of signs)for(const v of signs){
    k.post(bronze,.297*s,.297*v,.145,.145,.81,2.1,1.34,.041*s,.041*v,true);
    if(v===1)m.beam(bronze,[0,.371,s*.38],[s*.278,.582,s*.38],.054);
  }
  m.add(new T.OctahedronGeometry(.284).scale(1,2.04,1),tone,0,1.463,0,light);
  m.box(bronze,0,1.991,0,.852,.118,.854);
  k.post(rock,0,0,1.09,1.016,2.048,2.3,.81);
  m.box(edge,0,2.341,0,.799,.068,.784);
  return k.build('Balise de territoire');
}

export function exhibit(f:Town['fixtures'][number]){
  const art=f.artId;
  if(art==='beacon')return marker(f.id.includes('ward')?jade:lamp);
  const k=new Masonry(),m=k.metal,{w,d,h}=f;
  if(art==='rock-plant'){
    for(let j=0;j<12;j++){
      const a=j*PI/6,x=sin(a)*.35,z=cos(a)*.35;
      k.stone.add(new T.DodecahedronGeometry(.37).rotateZ(j*.41),j%2?rock:grain,x,.165,z);
      const leaf=new T.ConeGeometry(.113,1.016+j%3*.22,5).scale(1,1,.42).rotateX(.1+j%4*.19).rotateY(a);
      m.add(leaf,j%3?0x9b4524:0xad742a,x,.901,z);
    }
  }else if(art==='chest'){
    k.box(grain,0,h*.4,0,w,h*.8,d);
    k.box(iron,0,h*.845,0,w*1.025,h*.283,d*1.04);
    for(const s of signs){
      m.box(bronze,s*w*.323,h*.51,0,.145,h*1.04,d+.153);
      m.box(copper,0,h*.679,s*d*.507,w+.11,.057,.12);
    }
    m.box(black,0,h*.54,d*.544,.393,.422,.157);
    m.box(lamp,0,h*.63,d*.586,.177,.054,.051,true);
  }else if(art==='workshop'){
    k.box(rock,0,h*.495,0,w,h*.988,d);
    m.box(black,0,h*.531,d*.497,w*.5,h*.613,.108);
    for(let i=-3;i<=3;i++)m.box(i?lamp:fire,i*.161,h*.524,d*.54,.091,h*.414,.071,true);
    for(const s of signs)k.post(iron,s*w*.43,0,.471,d*1.069,-.153,h,.825);
    m.add(new T.CylinderGeometry(.448,.566,.091,14),bronze,-w*.16,h,0);
    m.add(new T.CylinderGeometry(.393,.401,.054,14),lamp,-w*.16,h+.045,0,true);
    for(let i=0;i<4;i++)m.box(copper,w*.22+i*.147,h+.031,0,.115,.119,d*.745);
  }else{
    k.box(rock,0,h-.121,0,w,.242,d);
    for(const s of signs){
      k.post(iron,w*s*.37,0,w*.167,d*.995,-.2,h-.213,.74);
      m.box(bronze,w*s*.353,h-.127,0,.152,.264,d+.05);
      if(art==='table')m.add(new T.CylinderGeometry(.315,.21,.172,14),bronze,s*.644,h+.086,.1);
    }
  }
  return k.build(art);
}
