import * as T from 'three';
import {finishOf,socketList,sockets,type Finish,type Socket,type Survivor} from './exoClinic';
import {hunterLook,type HunterLook} from './yautjaRoster';
import {Forge,type Joint,type Stuff} from './yautjaForge';
import {hide} from './yautjaBody';
import {J} from './yautjaArmour';
import {nativeFit,type Fitting,type Pack} from './tailor';

export type LimbFit={site:Socket;finish:Finish;damaged:boolean};
export type DressView={id:string;key:string;fit:Fitting;limbs:LimbFit[]};
const worn=new WeakMap<Survivor,{revision:number;view:DressView}>();
export function dressView(p:Survivor,preview?:Fitting):DressView{
  const c=worn.get(p);
  if(!preview&&c?.revision===p.revision&&c.view.id===p.hunter)return c.view;
  const fit=preview??p.dress??nativeFit();
  const limbs=socketList.map(site=>({site,finish:finishOf(p,site),
    damaged:!!p.care.limbs[sockets[site]].prosthesis?.damaged})).filter(v=>v.finish!=='none');
  const key=[fit.plate,fit.armour,fit.alloy,fit.pack,...limbs.map(v=>v.site+v.finish+Number(v.damaged))].join('/');
  const view={id:p.hunter,key,fit,limbs};
  if(!preview)worn.set(p,{revision:p.revision,view});
  return view;
}
export function tailored(base:HunterLook,d?:DressView){
  if(!d)return base;
  const {plate,armour}=d.fit;
  return {...base,mask:(plate?hunterLook(plate):base).mask,suit:(armour?hunterLook(armour):base).suit};
}
export function bench(build:HunterLook['build']){
  const {limb}=hide(build);
  return new Forge({scout:limb.trunk,'shoulder-1':limb['arm-1'],shoulder1:limb.arm1,'elbow-1':limb['fore-1'],
    elbow1:limb.fore1,'hip-1':limb['thigh-1'],hip1:limb.thigh1,'knee-1':limb['shin-1'],knee1:limb.shin1,
    'ankle-1':limb['foot-1'],ankle1:limb.foot1});
}

const metal=(hex:string):Stuff=>[hex,.32,.71];
const matte=(hex:string):Stuff=>[hex,.58,.09];
const black=metal('#292f35'),steel=metal('#96a8b0'),metalWarm=metal('#d7a663'),gasket=matte('#1b1b20');
const ember=matte('#ed6141'),jade=matte('#42e2c2');
const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const palette={
  'clan-forged':[metal('#735239'),metalWarm,matte('#564138')],
  'bionic-hunter':[metal('#4e636f'),steel,jade],
  'field-repair':[metal('#664338'),metal('#b87951'),matte('#917453')],
  relic:[matte('#d3c4a1'),metal('#d8b15d'),matte('#688773')],
} as const;

/** Each half is made in its own bone space. The black seal and taper of
 * the socket remain visible when the joint bends or the hand closes. */
function sleeve(f:Forge,part:LimbFit,s:-1|1){
  const arm=part.site.endsWith('Arm');
  const upper=J(arm?'shoulder':'hip',s),lower=J(arm?'elbow':'knee',s);
  const a=s*Math.PI/2,damaged=part.damaged;
  const style=part.finish as keyof typeof palette;
  const [main,rim,inner]=palette[style],light=damaged?ember:inner;
  const joint=(j:Joint,top:number,end:number,upper:boolean)=>{
    const start=upper?.012:.009;
    f.plate(j,{y:[top,end],a:[-Math.PI,Math.PI],off:start,cols:18,rows:6},gasket);
    const y0=top-.013,y1=end+.017;
    const worn=style==='field-repair',fluted=style==='clan-forged',ivory=style==='relic',alloy=style==='bionic-hunter';
    // The wrist computer and the opposite blade mount keep their clearances.
    const out=!upper&&arm?.021:!upper?.024:.019;
    const width=arm&&!upper?.62:1.04;
    f.plate(j,{y:[y0,y1],a:[a-width,a+width],off:out,dome:.006,point:worn?.04:.15,rows:6,cols:9},main);
    f.belt(j,y0,.016,rim,start+.004).belt(j,y1,.016,black,start+.004);
    for(const dir of [-1,1]){
      const theta=a+dir*width;
      f.cord(j,[y0,(2*y0+y1)/3,(y0+2*y1)/3,y1].map((y,i)=>f.over(j,y,theta-dir*.1*i,out+.008)),
        .0044,alloy?steel:rim,9);
    }
    const length=y0-y1;
    if(alloy){
      for(const q of [-1,1]){
        const theta=a+.29*q;
        f.cord(j,[y0,y0-length*.26,y1+length*.28,y1].map(y=>f.over(j,y,theta,out+.014)),.006,black,10);
        f.cord(j,[.26,.54,.75].map(t=>f.over(j,y0-length*t,theta,out+.02)),.003,light,8);
      }
    }else if(worn){
      for(const sign of [-1,1])f.strap(j,[[y0-.01,a-sign*1.1],[y0-length*.44,a],[y1,a+sign*1.1]],.024,inner,{off:out+.012,steps:9});
      for(const u of [.22,.72])f.stud(j,f.over(j,y0-u*length,a+.41,out+.015),.009,rim);
    }else{
      const n=fluted?3:2;
      for(let i=0;i<n;i++){
        const y=y0-i*length/n,h=length/n;
        f.plate(j,{y:[y,y-h*.72],a:[a-.75*width,a+.75*width],off:out+.01,dome:.007,
          point:ivory?.64:.3,wave:.014,rows:3,cols:6},i===0?rim:main);
      }
      f.stud(j,f.over(j,y0-.04,a,out+.023),.011,ivory?light:rim);
    }
  };
  joint(upper,arm?-.115:-.075,arm?-.35:-.42,true);
  joint(lower,arm?-.018:-.034,arm?-.315:-.395,false);
  const c=f.over(lower,arm?-.014:-.004,a,.018);
  const hinge=(radius:number,x:number,stuff:Stuff)=>f.add(lower,new T.CylinderGeometry(radius,radius,.011,14)
    .rotateZ(Math.PI/2).translate(c.x+s*x,c.y,c.z),stuff);
  hinge(.048,0,black);hinge(.039,.008,rim);hinge(.028,.016,main);hinge(.011,.024,damaged?ember:light);
  if(!arm){
    const j=J('ankle',s);
    f.plate(j,{y:[.01,-.032],a:[a-1.6,a+1.6],off:.008,rows:3,cols:10},main);
    f.cord(j,[V(s*.072,-.033,.044),V(s*.084,.012,-.018),V(s*.049,.013,-.092)],.007,rim,10);
  }
}

/** Recessed lenses live in the bare-head layer, behind a closed mask.
 * The iris of the other eye, the eyelids and jaw rig remain independent. */
function lens(f:Forge,p:LimbFit,s:-1|1){
  const clan=p.finish==='clan-sensor';
  const pivot=V(.045*s,.113,-.121),ring=clan?metalWarm:steel;
  const rotate=(g:T.BufferGeometry,d:number)=>{
    g.translate(0,0,-d).rotateZ(.27*s).rotateY(-.21*s).translate(pivot.x,pivot.y,pivot.z);return g;
  };
  f.add('neck',rotate(new T.SphereGeometry(.017,16,10).scale(1.13,.91,.74),.001),black);
  f.add('neck',rotate(new T.TorusGeometry(.015,.0038,6,clan?8:18),.007),ring);
  f.add('neck',rotate(new T.TorusGeometry(.0095,.0016,5,14),.012),steel);
  f.add('neck',rotate(new T.SphereGeometry(.0085,12,8).scale(1,1,.62),.012),p.damaged?ember:clan?matte('#fff09a'):jade);
  f.add('neck',rotate(new T.SphereGeometry(.0032,10,6),.016),black);
  for(const z of [-1,1]){
    const a=V(.059*s,.117+z*.01,-.13),b=V(.079*s,.119+z*.021,-.11),c=V(.098*s,.12+z*.014,-.073);
    f.cord('neck',[a,b,c],.0037,ring,9);
    f.stud('neck',b,.0053,ring);
  }
}
function spine(f:Forge,pack:Pack,bulk:number){
  const z=.134*bulk;
  f.block('scout',[0,.403,z],[.188,.31,.069],black);
  for(const s of [-1,1] as const){
    const x=s*.097;
    f.cord('scout',[V(x,.216,z),V(x,.39,z+.038),V(x,.55,z),V(x*.84,.592,z-.07)],.014,steel,15);
    if(pack==='lens'){
      const y=.38;
      f.add('scout',new T.CylinderGeometry(.054,.054,.292,14).translate(x*.62,y,z+.064),black);
      for(const h of [-.118,-.09,.091,.119])f.add('scout',new T.CylinderGeometry(.058,.058,.018,14)
        .translate(x*.62,y+h,z+.064),metalWarm);
    }
  }
  if(pack==='lens')return;
  for(let i=0;i<5;i++){
    const y=.26+.059*i;
    f.block('scout',[0,y,z+.069],[.154-i*.008,.045,.04],i%2?steel:metalWarm,[.18,0,0]);
    if(pack==='mantle')f.spike('scout',V(0,y,z+.09),V(0,.43,1),.022,.094-i*.009,matte('#ead6ac'),-.09);
    else for(const s of [-1,1])f.block('scout',[s*.033,y,z+.089],[.021,.016,.005],jade);
  }
}

export function fittings(look:HunterLook,d:DressView){
  const f=bench(look.build);
  for(const p of d.limbs){
    const s=p.site.startsWith('left')?-1:1;
    if(p.site.endsWith('Eye'))lens(f,p,s);else sleeve(f,p,s);
  }
  if(d.fit.pack!=='native')spine(f,d.fit.pack,look.build.bulk);
  return f.build();
}
