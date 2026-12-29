import * as T from 'three';
import {Panels} from './Panels';
import {patina} from './flagshipPlates';
import {consoles,fixtures,partitions,siteOf,type Appliance} from './boardingPlan';

export const accents={mint:0x79ffdb,blue:0x63c6fb,gold:0xffbb60,hot:0xff4d24,cream:0xffedd9};
const {mint,blue,gold,hot,cream}=accents;
const voids=0x08131a,slate=0x374852,iron=0x1d2b37,alloy=0x75848b,white=0xb4bbb5;
const brass=0xb57640,oxide=0x874631,dark=0x132129;
const {sin,cos,PI}=Math,sides=[-1,1];
const base={roughness:.46,metalness:.27,onBeforeCompile:patina};
/** On a wall facing the player. A bevelled frame holds the fluted panels,
 * black service channel and the broken line of amber emergency lamps. */
function liner(b:Panels,x:number,z:number,length:number,transverse:boolean,s:number){
  const n=Math.max(1,Math.round(length/1.82)),w=length/n;
  const strip=(u:number,y:number,p:number,width:number,h:number,t:number,c:number,lit=false)=>
    b.box(c,x+(transverse?u:p*s),y,z+(transverse?p*s:u),transverse?width:t,h,transverse?t:width,lit);
  for(let i=0;i<n;i++){
    const u=-length/2+(i+.5)*w;
    strip(u,1.76,.006,w-.035,2.4,.039,i%2?slate:0x34434a);
    strip(u,.38,.03,w-.035,.65,.062,iron);
    strip(u,.68,.054,w*.82,.056,.025,alloy);
    strip(u,2.25,.04,w*.91,.38,.044,dark);
    strip(u,2.14,.073,w*.77,.04,.027,i%3?brass:alloy);
    strip(u,3.21,.087,w-.027,.63,.17,iron);
    strip(u,3.12,.177,w*.81,.092,.032,dark);
    strip(u,3.12,.198,w*.57,.034,.016,i%3?gold:cream,true);
    strip(u,1.01,.058,w-.012,.16,.069,iron);
    strip(u,.94,.096,w*.78,.018,.016,brass);
    strip(u-w*.46,1.82,.042,.08,2.98,.105,alloy);
    if(w>1.3)for(let k=-2;k<=2;k++){
      strip(u+w*.096*k,1.51+sin(k*1.41)*.08,.036,.031,.43+.14*cos(k*1.4),.022,iron);
    }
  }
}
/** A common service spine. Lighting strips are inset in the deck, never
 * used as floating markers. Articulated doors are separate draw calls. */
function hall(b:Panels){
  b.box(voids,0,-.17,-.5,17.05,.281,29.3);
  b.box(dark,0,-.17,16.3,4.59,.281,4.77);
  b.box(iron,0,3.81,-.5,17.05,.36,29.3);
  b.box(iron,0,3.81,16.3,4.59,.36,4.77);
  for(let iz=0;iz<21;iz++){
    const z=-14.22+iz*1.6;
    for(let i=-5;i<=5;i++){
      if(z>14&&Math.abs(i)>1)continue;
      const x=i*1.54;
      b.box((iz+i)%3?0x3c474f:0x46525b,x,-.057,z,1.525,.112,1.581);
      const spine=Math.abs(i)===1;
      if(spine){
        b.box(dark,x,.002,z,.21,.012,1.57);
        b.box(iz%4===0?cream:brass,x,.011,z,.038,.014,1.11,iz%4===0);
        b.box(iron,x,.009,z+.66,.28,.021,.054);
      }else if(!i){
        for(const s of sides)b.box(iron,s*.56,.002,z,.024,.009,1.46);
        if(iz%3===0)for(const s of sides)b.beam(brass,[.31*s,.004,z+.08],[0,.004,z-.11],.042);
      }
    }
    for(const s of sides){
      const x=s*1.12;
      b.box(slate,x,3.62,z,1.15,.22,1.505);
      if(iz%2===0){
        b.box(brass,x,3.48,z,.18,.09,.96);
        b.box(iz%4?cream:blue,x,3.43,z,.11,.041,.88,true);
      }
    }
    b.box(slate,0,3.52,z,.93,.34,1.52);
    for(let k=0;k<4;k++)b.box(iron,0,3.32,z-.52+k*.36,.76,.064,.13);
  }
  for(const o of partitions){
    b.box(iron,o.x,o.height/2,o.z,o.w,o.height,o.d);
    const across=o.w>o.d;
    for(const sign of sides){
      if(Math.abs(o.x)>8&&Math.sign(o.x)===sign||o.z===-15&&sign===-1)continue;
      liner(b,o.x+(across?0:o.w/2*sign),o.z+(across?o.d/2*sign:0),Math.max(o.d,o.w),across,sign);
    }
  }
  // Strong silhouette changes at each intersection. Parallel pipes meet
  // the same door posts on both sides, away from the head-clearance zone.
  for(const s of sides){
    for(let i=0;i<3;i++){
      b.add(new T.CylinderGeometry(.062,.062,32.7,8).rotateX(PI/2),i===2?brass:dark,s*(1.75+i*.151),3.22+i*.13,1.71);
    }
    for(const z of [-8,-1,7,14,18.16]){
      b.box(slate,s*1.9,1.82,z,.36,3.64,.42);
      b.box(dark,s*1.69,1.43,z,.16,2.85,.54);
      for(const k of sides)b.box(k===1?gold:mint,s*1.67,1.56,z+k*.29,.046,1.5,.04,true);
      b.beam(iron,[s*1.61,2.56,z],[s*.75,3.37,z],.41);
      for(const k of sides)b.beam(brass,[s*1.61,2.55,z+k*.207],[s*.75,3.36,z+k*.207],.073);
    }
    for(const z of [-4,4,11]){
      const x=2.35*s;
      b.box(iron,x,3.244,z,.68,.72,2.8);
      b.box(gold,x,2.878,z,.44,.036,1.36,true);
      for(const side of sides){
        b.box(slate,x,1.42,z+side*1.21,.63,2.87,.185);
        b.box(brass,x,1.44,z+side*1.1,.64,2.84,.069);
        b.box(s===1?blue:gold,x-.32*s,1.62,z+side*1.14,.052,.85,.063,true);
      }
      for(const dx of [3.7,6.12,8.03]){
        b.box(slate,dx*s,3.53,z,.36,.19,5.55);
        b.box(dx>5?cream:mint,dx*s,3.39,z,.12,.089,2.36,true);
      }
    }
  }
  // The aft sealing hatch is in the same position as the orbital collar.
  for(const s of sides){
    b.box(iron,s*.731,1.55,18.25,1.42,3.1,.16);
    b.box(slate,s*.731,1.55,18.09,1.22,2.9,.26);
    b.box(gold,s*.158,1.79,17.95,.064,1.66,.044,true);
  }
  b.add(new T.TorusGeometry(1.38,.108,8,28),brass,0,1.59,17.96);
  b.add(new T.TorusGeometry(1.23,.032,5,28),mint,0,1.59,17.95,true);
}
function cases(b:Panels){
  for(const o of fixtures){
    const {x,z,w,d,height:h}=o;
    if(consoles.some(a=>a.x===x&&a.z===z))continue;
    b.box(iron,x,h/2,z,w,h,d);
    for(const s of sides){
      b.box(slate,x,h*.49,z+s*d*.497,w*.79,h*.76,.089);
      b.box(oxide,x+s*w*.33,h/2,z,.085,h+.06,d+.136);
      for(let j=0;j<3;j++)b.box(white,x+(j-1)*.124,h*.65,z+s*(d/2+.055),.038,h*.19,.027);
      b.box(brass,x+s*(w/2-.063),h*.08,z,.19,h*.13,d+.1);
    }
  }
}
function post(b:Panels,k:Appliance){
  const {x,z}=siteOf(k),s=x<0?-1:1;
  if(k==='airlock')return;
  if(k==='crew'){
    b.box(iron,x,.5,z,1.26,.98,2.64);
    b.box(alloy,x,.86,z,1.52,.23,2.85);
    b.box(slate,x,1.04,z,1.32,.19,2.57);
    for(const i of [-1,0,1]){
      b.add(new T.TorusGeometry(.678,.086,6,16,PI),alloy,x,1.16,z+i*.82);
      b.add(new T.TorusGeometry(.62,.026,6,16,PI),mint,x,1.16,z+i*.82,true);
    }
  }else if(k==='record'){
    b.box(iron,x,.54,z,3.45,1.13,1.24);
    b.box(slate,x,1.07,z,3.56,.155,1.42);
    b.add(new T.TorusGeometry(.62,.078,7,24).rotateX(PI/2),alloy,x,1.23,z);
    for(let i=0;i<5;i++){
      b.add(new T.TorusGeometry(.16+.064*i,.018,6,28).rotateX(PI/2),mint,x,1.25,z,true);
      b.add(new T.TorusGeometry(.33+.06*i,.009,6,28).rotateY(i*.5),mint,x,1.85,z,true);
    }
    for(const side of sides)for(let i=0;i<15;i++){
      b.box(i%3?blue:gold,x+side*(.83+.18*(i%5)),1.18,z-.34+Math.floor(i/5)*.177,.124,.063,.071,true);
    }
  }else if(k==='cell'||k==='pressure'||k==='sentry'||k==='tow'){
    const c=k==='cell'?gold:k==='tow'?cream:k==='pressure'?blue:hot;
    b.box(iron,x,.94,z,1.2,1.88,2.1);
    b.box(alloy,x,1.93,z,1.39,.14,2.27);
    for(const j of [-1,0,1]){
      b.add(new T.CylinderGeometry(.22,.22,1.84,14),dark,x-s*.52,.91,z+j*.63);
      for(let i=0;i<8;i++){
        b.add(new T.CylinderGeometry(.23,.23,.062,14),i%3?brass:alloy,x-s*.52,.13+i*.213,z+j*.63);
      }
      b.box(c,x-s*.75,1.15,z+j*.63,.021,1.06,.078,true);
      b.box(iron,x,2.17,z+j*.63,1.03,.35,.47);
      b.box(c,x-s*.53,2.24,z+j*.63,.038,.052,.23,true);
    }
    b.add(new T.CylinderGeometry(.42,.42,.15,18).rotateZ(PI/2),iron,x-s*.82,1.08,z);
    b.add(new T.TorusGeometry(.353,.035,6,26).rotateY(PI/2),c,x-s*.89,1.08,z,true);
    for(let j=0;j<3;j++){
      const a=PI*j/3;
      b.beam(alloy,[x-s*.927,1.08+cos(a)*.29,z+sin(a)*.29],[x-s*.927,1.08-cos(a)*.29,z-sin(a)*.29],.052);
    }
    if(k==='tow')for(const side of sides){
      b.add(new T.TorusGeometry(.46,.13,7,24),brass,x,2.66,z+side*.49);
    }
  }else{
    b.box(iron,x,.45,z,1.3,.9,1.04);
    b.box(brass,x,.91,z,1.38,.155,1.09);
    b.box(dark,x,1.04,z,.83,.14,.76);
    b.add(new T.CylinderGeometry(.265,.32,.14,7),gold,x,1.18,z,true);
    for(let i=0;i<4;i++)b.add(new T.BoxGeometry(.091,.44,.084).rotateY(i*.54),alloy,x-.21+i*.14,1.39,z);
  }
}
export function courierDeck(){
  const b=new Panels();
  hall(b);cases(b);
  for(const s of consoles)post(b,s.kind);
  return b.build('courier-interior',base);
}
export function iris(s:number){
  const b=new Panels();
  b.box(iron,0,1.8,0,1.15,3.6,.24);
  b.box(slate,0,1.65,0,1.09,3.22,.3);
  for(const t of sides){
    b.box(brass,s*.47,1.74,t*.151,.105,3.42,.09);
    for(let i=0;i<6;i++)b.add(new T.BoxGeometry(.56,.087,.075).rotateZ(-s*.41),i%2?hot:gold,-s*.13,.68+.31*i,t*.16,true);
  }
  return b.build('bridge-bulkhead',base);
}
export function sentinel(){
  const b=new Panels();
  b.add(new T.DodecahedronGeometry(.312,1).scale(1.3,.91,1),iron,0,0,0);
  b.add(new T.SphereGeometry(.21,16,10).scale(.7,.73,1),voids,0,0,-.19);
  for(const s of sides){
    b.add(new T.TorusGeometry(.256,.048,7,17).rotateX(1.29),alloy,s*.46,.08,.019);
    b.add(new T.TorusGeometry(.22,.017,6,17).rotateX(1.29),gold,s*.46,.08,.019,true);
    b.beam(slate,[s*.17,.25,.12],[s*.49,.14,.17],.14);
    b.beam(brass,[s*.19,-.12,-.16],[s*.302,-.3,-.25],.087);
    b.beam(iron,[s*.302,-.3,-.25],[s*.161,-.38,-.394],.066);
    for(let j=0;j<5;j++)b.box(j===1?hot:oxide,s*(.192+j*.037),.09-j*.024,-.231,.035,.23,.089,j===1);
  }
  return b.build('courier-sentry',base);
}
